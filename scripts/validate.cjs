// Validação estática sem dependências: node scripts/validate.cjs
// Confere páginas geradas, caminhos, âncoras, SEO básico, catálogo, configuração e regras editoriais.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(root, f), 'utf8');
const listar = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.html')).map(f => (dir === '.' ? f : `${dir}/${f}`));
const paginas = [...listar('.'), ...listar('pages'), ...listar('pages/sabores')];
const erros = [];
const falha = (arquivo, msg) => erros.push(`${arquivo}: ${msg}`);
// V2.3.0: endereços antigos que só encaminham (sem conteúdo próprio, fora do sitemap e com noindex).
const ENCAMINHAMENTOS = { 'pages/onde-pedir.html': '../index.html#onde-pedir' };
for (const [arq, destino] of Object.entries(ENCAMINHAMENTOS)) {
  const i = paginas.indexOf(arq);
  if (i < 0) continue;
  paginas.splice(i, 1);
  const h = fs.readFileSync(path.join(root, arq), 'utf8');
  if (!/<meta name="robots" content="noindex/.test(h)) falha(arq, 'encaminhamento sem noindex');
  if (!h.includes(`url=${destino}"`) || !h.includes(`href="${destino}"`)) falha(arq, 'encaminhamento sem destino ' + destino);
  if (/<(script|form|iframe)/.test(h)) falha(arq, 'encaminhamento com conteúdo ativo');
}

// Termos que não podem aparecer na interface pública (pendências internas e afirmações não comprovadas).
const PROIBIDOS = [
  [/\[\s*a (validar|confirmar)/i, 'marcador interno'], [/pend[eê]ncia/i, 'marcador de pendência'], [/conte[uú]do em produ[cç][aã]o/i, 'conteúdo em produção'],
  [/\bem breve\b/i, 'seção vazia (“em breve”)'], [/lorem ipsum/i, 'texto de preenchimento'], [/\bTODO\b|\bFIXME\b/, 'anotação de desenvolvimento'],
  [/premiad|\bpr[eê]mios?\b|\bpremia[cç]/i, 'referência a premiação'], [/\+\s?80\b/, 'número não comprovado'], [/\b4[.,]9\b/, 'nota não comprovada'],
  [/00\.000\.000/, 'CNPJ fictício'], [/desde (19|20)\d\d|há d[eé]cadas|tradi[cç][aã]o (de|em) fam[ií]lia|receita de fam[ií]lia|milhares de clientes/i, 'história não comprovada'],
  [/ser[aá] substitu[ií]d|fot(o|os|ografia) ofici(al|ais) (n[aã]o|ainda)|enquanto (as|a) fotos?/i, 'aviso de conteúdo provisório'],
  [/vegan/i, 'alegação vegana não confirmada'], [/\bbelga\b|sicilian|pistache[ -]italiano/i, 'origem não confirmada'],
  [/doce de leite|c[eé]u azul/i, 'sabor sem venda confirmada'], [/depoimento/i, 'depoimento'],
];
const textoVisivel = html => html
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]*?\s(?:alt|title|aria-label|placeholder)="([^"]*)"[^>]*>/gi, ' $1 ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const html = new Map(paginas.map(p => [p, ler(p)]));
const idsDe = new Map([...html].map(([p, h]) => [p, [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])]));
const titulos = new Map(), descricoes = new Map();
const config = require(path.join(root, 'js/config.js'));
let referencias = 0, ancoras = 0;
const externos = new Set();

for (const [arquivo, h] of html) {
  const pasta = path.posix.dirname(arquivo);
  const nao404 = arquivo !== '404.html';

  for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (m[1].includes('application/ld+json')) { try { JSON.parse(m[2]); } catch (e) { falha(arquivo, 'JSON-LD inválido: ' + e.message); } }
    else if (!m[1].includes('src=')) { try { new vm.Script(m[2]); } catch (e) { falha(arquivo, 'script inline inválido: ' + e.message); } }
  }

  // Caminhos locais (src, href, srcset) e âncoras
  const alvos = [...h.matchAll(/\s(?:src|href)="([^"]*)"/g)].map(m => m[1]);
  for (const m of h.matchAll(/\ssrcset="([^"]+)"/g)) alvos.push(...m[1].split(',').map(s => s.trim().split(/\s+/)[0]));
  for (const bruto of alvos) {
    const alvo = bruto.replace(/&amp;/g, '&');
    if (!alvo) { falha(arquivo, 'href/src vazio'); continue; }
    if (/^(https?:)?\/\//i.test(alvo)) { externos.add(alvo); continue; }
    if (/^[a-z]+:/i.test(alvo)) continue;
    const [semHash, hash] = alvo.split('#');
    const caminho = semHash.split('?')[0];
    let destino = arquivo;
    if (caminho) {
      destino = caminho.startsWith('/') ? caminho.slice(1) : path.posix.join(pasta, caminho);
      if (destino === '' || destino.endsWith('/')) destino += 'index.html';
      if (!fs.existsSync(path.join(root, destino))) { falha(arquivo, 'caminho ausente ' + alvo); continue; }
      referencias++;
    }
    if (hash !== undefined && destino.endsWith('.html')) {
      if (!idsDe.get(destino)?.includes(hash)) falha(arquivo, 'âncora inexistente ' + alvo);
      else ancoras++;
    }
  }
  for (const m of h.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel="noopener noreferrer"/.test(m[0])) falha(arquivo, 'link em nova aba sem rel seguro');

  // Estrutura e SEO
  if (!/<html\b[^>]*lang="pt-BR"/.test(h)) falha(arquivo, 'sem lang="pt-BR"');
  if (!/<main\b[^>]*id="conteudo"/.test(h)) falha(arquivo, 'sem <main id="conteudo">');
  if (!/class="pular"[^>]*href="#conteudo"|href="#conteudo"[^>]*class="pular"/.test(h)) falha(arquivo, 'sem link para pular ao conteúdo');
  const h1 = (h.match(/<h1\b/g) || []).length;
  if (h1 !== 1) falha(arquivo, `esperado um h1, há ${h1}`);
  let anterior = 0;
  for (const m of h.replace(/<template[\s\S]*?<\/template>/g, '').replace(/<footer[\s\S]*<\/footer>/, '').matchAll(/<h([1-6])\b/g)) {
    const n = Number(m[1]);
    if (anterior && n > anterior + 1) falha(arquivo, `salto de título h${anterior} → h${n}`);
    anterior = n;
  }
  const ids = idsDe.get(arquivo);
  const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (repetidos.length) falha(arquivo, 'ids repetidos: ' + [...new Set(repetidos)].join(', '));
  for (const m of h.matchAll(/\s(?:aria-controls|aria-describedby|aria-labelledby|for)="([^"]+)"/g)) for (const id of m[1].split(' ')) if (!ids.includes(id)) falha(arquivo, 'referência a id inexistente: ' + id);
  for (const m of h.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="/.test(m[0])) falha(arquivo, 'img sem alt: ' + m[0].slice(0, 90));
    if (!/\swidth="\d+"/.test(m[0]) || !/\sheight="\d+"/.test(m[0])) falha(arquivo, 'img sem dimensões: ' + m[0].slice(0, 90));
  }

  const titulo = h.match(/<title>([^<]*)<\/title>/)?.[1] || '';
  const descricao = h.match(/<meta name="description" content="([^"]*)"/)?.[1] || '';
  if (titulo.length < 15 || titulo.length > 70) falha(arquivo, `título com ${titulo.length} caracteres`);
  if (descricao.length < 50 || descricao.length > 170) falha(arquivo, `descrição com ${descricao.length} caracteres`);
  if (titulos.has(titulo)) falha(arquivo, 'título repetido de ' + titulos.get(titulo));
  if (descricoes.has(descricao)) falha(arquivo, 'descrição repetida de ' + descricoes.get(descricao));
  titulos.set(titulo, arquivo); descricoes.set(descricao, arquivo);
  const canonico = h.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (nao404) {
    const esperado = config.site + '/' + (arquivo === 'index.html' ? '' : arquivo);
    if (canonico !== esperado) falha(arquivo, `canonical ${canonico} ≠ ${esperado}`);
    for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) if (!h.includes(`property="${p}"`)) falha(arquivo, 'sem ' + p);
  } else if (!/name="robots" content="noindex/.test(h)) falha(arquivo, '404 deve ser noindex');

  const visivel = textoVisivel(h);
  for (const [re, motivo] of PROIBIDOS) { const achado = visivel.match(re); if (achado) falha(arquivo, `${motivo}: “${visivel.slice(Math.max(0, achado.index - 30), achado.index + 50)}”`); }
}

// JavaScript
const scripts = fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'));
for (const f of scripts) {
  const codigo = ler('js/' + f);
  try { new vm.Script(codigo, { filename: f }); } catch (e) { falha('js/' + f, e.message); }
  // Textos exibidos pelo script (sem comentários) seguem as mesmas regras editoriais.
  const semComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const [re, motivo] of PROIBIDOS) if (re.test(semComentarios)) falha('js/' + f, motivo + ' em texto de script');
}

// Segredos no que é publicado
const publicados = [...paginas, ...scripts.map(f => 'js/' + f), 'css/site.css'];
const SEGREDOS = /(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY|(?:api[_-]?key|secret|password|senha|token)\s*[:=]\s*['"][^'"]{8,}['"])/i;
for (const f of publicados) if (SEGREDOS.test(ler(f))) falha(f, 'possível segredo exposto');

// Catálogo
const cat = require(path.join(root, 'js/catalog-data.js'));
const manifesto = JSON.parse(ler('tools/imagens/manifesto.json'));
const unico = (lista, campo) => { const v = lista.map(x => x[campo]); if (new Set(v).size !== v.length) falha('catalogo', campo + ' repetido'); };
unico(cat.PRODUTOS, 'slug'); unico(cat.PRODUTOS, 'atacadoId'); unico(cat.PRODUTOS, 'nome');
const ids = lista => new Set(lista.map(x => x.id));
for (const p of cat.PRODUTOS) {
  for (const c of ['slug', 'atacadoId', 'nome', 'categoria', 'linha', 'fundo', 'bola', 'resumo', 'texto', 'sugestao', 'disponibilidade']) if (typeof p[c] !== 'string' || !p[c]) falha('catalogo', `${p.slug}: campo ${c}`);
  if (!ids(cat.CATEGORIAS).has(p.categoria) || !ids(cat.LINHAS).has(p.linha) || !p.perfis.every(x => ids(cat.PERFIS).has(x))) falha('catalogo', p.slug + ': classificação inválida');
  if (!p.combina.every(s => cat.PRODUTOS.some(x => x.slug === s && s !== p.slug))) falha('catalogo', p.slug + ': combinação inválida');
  if (!['consultar', 'disponivel', 'indisponivel', 'oculto'].includes(p.disponibilidade)) falha('catalogo', p.slug + ': disponibilidade');
  if (p.disponibilidade !== 'oculto' && !html.has(`pages/sabores/${p.slug}.html`)) falha('catalogo', p.slug + ': sem ficha gerada');
  for (const w of [400, 800]) if (!fs.existsSync(path.join(root, `images/produtos/bolas/${p.bola}-${w}.webp`))) falha('catalogo', `${p.slug}: imagem ${w}`);
  if (p.fotoOficial && !fs.existsSync(path.join(root, p.fotoOficial + '-400.webp'))) falha('catalogo', p.slug + ': foto oficial ausente');
  if (!manifesto || !JSON.stringify(manifesto).includes(p.bola)) falha('catalogo', p.slug + ': bola fora do manifesto');
}
for (const f of listar('pages/sabores')) if (!cat.PRODUTOS.some(p => f === `pages/sabores/${p.slug}.html`)) falha(f, 'ficha sem produto no catálogo');
const cardapio = html.get('pages/cardapio.html');
// V2.2.0: o cardápio mostra os produtos (com endereço próprio) e os sabores como opções, com link para as fichas.
const LOJA = require(path.join(root, '_src/loja/index.cjs'));
const cartoes = [...cardapio.matchAll(/<a class="pcard__btn" href="\?produto=([a-z-]+)"/g)].map(m => m[1]);
if (JSON.stringify(cartoes) !== JSON.stringify(LOJA.D.prods.map(p => p.id))) falha('pages/cardapio.html', `${cartoes.length} produtos (esperado ${LOJA.D.prods.length})`);
const fichas = [...cardapio.matchAll(/<a class="stile__ficha" href="\.\.\/pages\/sabores\/([a-z-]+)\.html"/g)].map(m => m[1]);
if (fichas.length !== cat.PRODUTOS.filter(p => p.disponibilidade !== 'oculto').length) falha('pages/cardapio.html', `${fichas.length} sabores com ficha`);
for (const p of LOJA.D.prods) for (const u of [p.foto]) if (!fs.existsSync(path.join(root, u.replace('__RAIZ__', '')))) falha('loja', `${p.id}: foto ausente ${u}`);

// Sitemap, robots e publicação
const sitemap = ler('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort();
const esperados = paginas.filter(p => p !== '404.html').map(p => config.site + '/' + (p === 'index.html' ? '' : p)).sort();
if (JSON.stringify(locs) !== JSON.stringify(esperados)) falha('sitemap.xml', 'diverge das páginas indexáveis');
if (!ler('robots.txt').includes(config.site + '/sitemap.xml')) falha('robots.txt', 'sem sitemap');
if (ler('CNAME').trim() !== new URL(config.site).host) falha('CNAME', 'domínio diverge de config.site');
const jekyll = ler('_config.yml');
for (const item of ['docs/', 'tools/', 'scripts/', 'assets-source/', '"**/*.md"']) if (!jekyll.includes(item)) falha('_config.yml', 'não exclui ' + item);

// Configuração e integrações
if (!/^55\d{10,11}$/.test(config.whatsapp)) falha('js/config.js', 'WhatsApp em formato inválido');
for (const u of [config.site, config.api, ...Object.values(config.delivery).filter(Boolean), ...Object.values(config.redes).filter(Boolean)]) if (new URL(u).protocol !== 'https:') falha('js/config.js', 'URL sem HTTPS ' + u);

const css = ler('css/site.css');
if (!/prefers-reduced-motion/.test(css)) falha('css/site.css', 'sem prefers-reduced-motion');
for (const m of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) if (!/^(data:|https?:)/.test(m[1]) && !fs.existsSync(path.join(root, 'css', m[1]))) falha('css/site.css', 'url ausente ' + m[1]);

// Índice da busca global: todo destino interno precisa existir (página, âncora e filtro).
const busca = JSON.parse(ler('js/busca-indice.json'));
const catalogo = require(path.join(root, 'js/catalog-data.js'));
const FILTROS = { cat: LOJA.D.cats, linha: catalogo.LINHAS, perfil: catalogo.PERFIS, produto: LOJA.D.prods };
for (const item of busca.itens) {
  const onde = `busca “${item.t}”`;
  if (!busca.grupos.includes(item.g)) falha(onde, 'grupo desconhecido ' + item.g);
  if (/^[a-z]+:/i.test(item.u)) { if (!/^(https:|mailto:|tel:)/.test(item.u)) falha(onde, 'protocolo não permitido ' + item.u); continue; }
  const [semHash, ancora] = item.u.split('#');
  const [destino, consulta] = semHash.split('?');
  if (!html.has(destino)) { falha(onde, 'página ausente ' + item.u); continue; }
  if (ancora && !idsDe.get(destino).includes(ancora)) falha(onde, 'âncora inexistente ' + item.u);
  for (const [chave, valor] of new URLSearchParams(consulta || '')) if (!FILTROS[chave]?.some(x => x.id === valor)) falha(onde, 'filtro inexistente ' + item.u);
}
for (const p of catalogo.PRODUTOS) if (!busca.itens.some(i => i.u === `pages/sabores/${p.slug}.html`)) falha('busca', 'sabor fora do índice: ' + p.slug);

if (process.argv.includes('--externos')) console.log([...externos].sort().join('\n'));
if (erros.length) {
  console.error(`FALHOU: ${erros.length} problema(s)\n- ` + erros.join('\n- '));
  process.exit(1);
}
console.log(`OK: ${paginas.length} páginas, ${scripts.length} scripts, ${referencias} caminhos locais, ${ancoras} âncoras, ${cat.PRODUTOS.length} produtos, ${busca.itens.length} entradas na busca, ${externos.size} URLs externas distintas.`);
