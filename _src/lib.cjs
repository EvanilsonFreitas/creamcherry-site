'use strict';
// Utilitários e componentes compartilhados das páginas.
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const CONFIG = require(path.join(ROOT, 'js/config.js'));
const CATALOGO = require(path.join(ROOT, 'js/catalog-data.js'));
const MANIFESTO = require(path.join(ROOT, 'tools/imagens/manifesto.json'));
const LOJA = require(path.join(ROOT, '_src/loja/index.cjs'));
// Versão dos favicons: os arquivos mantêm os nomes do site anterior (cujos ícones tinham fundo preto).
// Mudar este valor obriga navegadores e o iPhone a buscar os ícones de novo, em vez da cópia guardada.
const ICONES_VERSAO = '20261203';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Variantes de cada imagem, a partir do manifesto do processamento.
const IMAGENS = {};
for (const m of MANIFESTO) {
  const base = m.arquivo.replace(/-\d+$/, '');
  (IMAGENS[base] = IMAGENS[base] || []).push(m);
}
for (const v of Object.values(IMAGENS)) v.sort((a, b) => a.largura - b.largura);
const usadas = new Set();

function foto(ctx, base, { alt = '', sizes = '100vw', prioridade = false, imediata = false, classe = '', attrs = '' } = {}) {
  const v = IMAGENS[base];
  if (!v) throw new Error('Imagem ausente no manifesto: ' + base);
  usadas.add(base);
  const set = ext => v.map(x => `${ctx.r}${x.arquivo}.${ext} ${x.largura}w`).join(', ');
  // Reserva para navegadores sem srcset: a menor variante com pelo menos 400 px.
  const padrao = v.find(x => x.largura >= 400) || v[v.length - 1];
  // prioridade: a imagem principal da primeira tela. imediata: visível de início, sem disputar com a principal.
  const carga = prioridade ? 'fetchpriority="high" decoding="async"' : imediata ? 'fetchpriority="low" decoding="async"' : 'loading="lazy" decoding="async"';
  return `<picture${classe ? ` class="${classe}"` : ''}><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${ctx.r}${padrao.arquivo}.webp" width="${padrao.largura}" height="${padrao.altura}" alt="${esc(alt)}" ${carga}${attrs ? ' ' + attrs : ''}></picture>`;
}

// Imagem simples (V2.2.0): um <img> com srcset em WebP, para os layouts que estilizam o próprio <img>.
function imagem(ctx, base, { alt = '', classe = '', sizes = '100vw', prioridade = false, attrs = '', avif = false } = {}) {
  const v = IMAGENS[base];
  if (!v) throw new Error('Imagem ausente no manifesto: ' + base);
  usadas.add(base);
  const maior = v[v.length - 1];
  const srcset = v.length > 1 ? ` srcset="${v.map(x => `${ctx.r}${x.arquivo}.webp ${x.largura}w`).join(', ')}" sizes="${sizes}"` : '';
  const carga = prioridade ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
  const tag = `<img${classe ? ` class="${classe}"` : ''} src="${ctx.r}${maior.arquivo}.webp"${srcset} width="${maior.largura}" height="${maior.altura}" alt="${esc(alt)}" ${carga}${attrs ? ' ' + attrs : ''}>`;
  // avif: true (imagem principal da página) também oferece AVIF, mais leve, com o WebP como reserva.
  return avif ? `<picture><source type="image/avif" srcset="${v.map(x => `${ctx.r}${x.arquivo}.avif ${x.largura}w`).join(', ')}" sizes="${sizes}">${tag}</picture>` : tag;
}

// Bola de um produto: usa a foto oficial quando existir; senão, a imagem ilustrativa.
const imagemProduto = p => p.fotoOficial || `images/produtos/bolas/${p.bola}`;
const ehIlustrativa = p => !p.fotoOficial;
const altProduto = p => ehIlustrativa(p) ? `Bola de sorvete: ${p.nome} (imagem ilustrativa)` : p.nome;

const ICONES = {
  seta: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  baixo: '<path d="m6 9 6 6 6-6"/>',
  'seta-esq': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  externo: '<path d="M8 16 18 6M10 6h8v8"/>',
  menu: '<path d="M4 8h16M4 16h16"/>',
  fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  conversa: '<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9 9.2c0 3 2.8 5.8 5.8 5.8l1-1.6-2.1-1-1 1c-1.1-.4-2.1-1.4-2.5-2.5l1-1-1-2.1L9 9.2z" fill="currentColor" stroke="none"/>',
  maos: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4-2l-2.6-3.6a1.6 1.6 0 0 1 2.5-2L8 15"/>',
  confere: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const icone = (nome, classe = 'icone') => `<svg class="${classe}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONES[nome]}</svg>`;

const seta = (href, texto, extra = '') => `<a class="seta" href="${href}"${extra}><span>${texto}</span>${icone('seta')}</a>`;
const EXT = 'target="_blank" rel="noopener noreferrer"';
const aviso_nova_aba = '<span class="so-leitor"> (abre em nova aba)</span>';

const wa = mensagem => `https://wa.me/${CONFIG.whatsapp}${mensagem ? '?text=' + encodeURIComponent(mensagem) : ''}`;
const MSG_PEDIDO = 'Olá, CreamCherry! Gostaria de fazer um pedido.';
const mapaUrl = () => { const e = CONFIG.endereco; return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${e.rua}, ${e.bairro}, ${e.cidade} - ${e.uf}, ${e.cep}`); };

function canaisDePedido(mensagem = MSG_PEDIDO) {
  const d = CONFIG.delivery;
  return [
    d.keeta && { id: 'keeta', nome: 'Keeta', url: d.keeta, desc: 'Abre a CreamCherry na Keeta.' },
    d.food99 && { id: '99food', nome: '99Food', url: d.food99, desc: 'Abre a CreamCherry no 99Food.' },
    CONFIG.whatsapp && { id: 'whatsapp', nome: 'WhatsApp', url: wa(mensagem), desc: 'Converse com a equipe e tire dúvidas antes de pedir.' },
  ].filter(Boolean);
}
const listaCanais = (mensagem, { descricoes = true } = {}) => `<ul class="canais" role="list">${canaisDePedido(mensagem).map(c =>
  `<li class="canal"><a href="${esc(c.url)}" ${EXT} data-canal="${c.id}"><span class="canal__nome">${c.nome}${aviso_nova_aba}</span>${descricoes ? `<span class="canal__desc">${c.desc}</span>` : ''}${icone('seta')}</a></li>`).join('')}</ul>`;

const faq = (itens, { aberto = -1 } = {}) => `<div class="faq">${itens.map((q, i) =>
  `<details${i === aberto ? ' open' : ''}${q.id ? ` id="${q.id}"` : ''}><summary>${q.p}</summary><div class="faq__resposta">${q.r}</div></details>`).join('')}</div>`;

/* ─────────────── Estrutura da página ─────────────── */
const NAVEGACAO = [
  { id: 'cardapio', nome: 'Cardápio', href: 'pages/cardapio.html' },
  { id: 'onde-pedir', nome: 'Onde pedir', href: 'pages/onde-pedir.html' },
  { id: 'sobre', nome: 'Sobre', href: 'pages/sobre.html' },
  { id: 'atacado', nome: 'Atacado', href: 'pages/atacado.html' },
  { id: 'suporte', nome: 'Ajuda', href: 'pages/suporte.html' },
];

const SUBMENU_CARDAPIO = [
  { nome: 'Todos os produtos', href: 'pages/cardapio.html' },
  { nome: 'Sorvetes', href: 'pages/cardapio.html?cat=sorvetes' },
  { nome: 'Milkshakes', href: 'pages/cardapio.html?cat=milkshakes' },
  { nome: 'Açaí', href: 'pages/cardapio.html?cat=acai' },
  { nome: 'Sobremesas', href: 'pages/cardapio.html?cat=sobremesas' },
  { nome: 'Os 16 sabores', href: 'pages/cardapio.html#sabores-titulo' },
];

const urlCanonica = arquivo => CONFIG.site + '/' + (arquivo === 'index.html' ? '' : arquivo);

// Logotipo oficial em vetor (versões geradas por tools/imagens/marca.cjs).
const logo = (r, versao, alt, attrs = '') => `<img src="${r}images/marca/creamcherry-${versao}.svg" width="480" height="111" alt="${alt}"${attrs}>`;

const organizacao = () => ({
  '@context': 'https://schema.org', '@type': 'Organization', '@id': CONFIG.site + '/#organizacao', name: 'CreamCherry Sobremesas', url: CONFIG.site + '/',
  logo: CONFIG.site + '/images/marca/creamcherry-vermelho-640.png', email: CONFIG.email, telephone: '+' + CONFIG.whatsapp,
  address: { '@type': 'PostalAddress', streetAddress: CONFIG.endereco.rua, addressLocality: CONFIG.endereco.cidade, addressRegion: CONFIG.endereco.uf, postalCode: CONFIG.endereco.cep, addressCountry: 'BR' },
  sameAs: Object.values(CONFIG.redes).filter(Boolean),
});

const trilhaJsonLd = itens => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: itens.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nome, item: urlCanonica(it.arquivo) })) });

const trilha = (ctx, itens) => `<nav class="trilha wrap" aria-label="Você está em"><ol>${itens.map((it, i) =>
  i === itens.length - 1 ? `<li><span aria-current="page">${esc(it.nome)}</span></li>` : `<li><a href="${ctx.r}${it.arquivo}">${esc(it.nome)}</a></li>`).join('')}</ol></nav>`;

// Busca global: a interface está em todas as páginas; o índice só é baixado quando ela é aberta.
const ATALHOS_BUSCA = [['pages/cardapio.html', 'Cardápio'], ['pages/onde-pedir.html', 'Onde pedir'], ['pages/atacado.html', 'Atacado'], ['pages/suporte.html', 'Central de ajuda']];
const dialogoBusca = ({ r, versao }) => `<dialog class="busca-global" id="busca-global" aria-labelledby="busca-global-titulo" data-raiz="${r}" data-indice="${r}js/busca-indice.json?v=${versao}">
  <div class="busca-global__caixa">
    <div class="busca-global__topo"><h2 id="busca-global-titulo">Buscar no site</h2><button type="button" class="busca-global__fecha" data-fecha-busca><span class="so-leitor">Fechar busca</span>${icone('fechar')}</button></div>
    <div class="busca-global__campo">${icone('busca')}<input type="text" inputmode="search" id="busca-global-campo" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="busca-global-lista" aria-label="O que você procura?" placeholder="Sabor, entrega, atacado…" maxlength="80" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div>
    <p class="so-leitor" role="status" aria-live="polite" data-busca-status></p>
    <div class="busca-global__corpo" data-busca-corpo>
      <p class="busca-global__aviso" data-busca-aviso hidden></p>
      <div id="busca-global-lista" role="listbox" aria-label="Resultados da busca" hidden></div>
      <div class="busca-global__inicio" data-busca-inicio><p>Digite para procurar sabores, linhas, canais de pedido, perguntas e informações da CreamCherry.</p><ul role="list" aria-label="Atalhos">${ATALHOS_BUSCA.map(([u, n]) => `<li><a class="chip" href="${r}${u}">${n}</a></li>`).join('')}</ul></div>
      <div class="busca-global__vazio" data-busca-vazio hidden><p><strong data-busca-vazio-titulo>Nada encontrado</strong></p><p data-busca-vazio-texto>Confira a grafia ou tente uma palavra mais geral.</p><ul role="list" aria-label="Onde procurar"><li><a class="chip" href="${r}pages/cardapio.html">Ver o cardápio</a></li><li><a class="chip" href="${r}pages/suporte.html">Central de ajuda</a></li></ul></div>
    </div>
    <p class="busca-global__dicas" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> fechar</span></p>
  </div>
</dialog>`;

function documento(ctx, pg) {
  const r = ctx.r;
  const canonica = urlCanonica(pg.arquivo);
  const ogImagem = CONFIG.site + '/' + (pg.og || 'images/og-creamcherry-2026.jpg');
  const jsonld = [organizacao(), ...(pg.jsonld || [])];
  const atual = n => (pg.nav === n.id ? ` aria-current="${pg.arquivo === n.href ? 'page' : 'true'}"` : '');
  const navItem = n => n.id === 'cardapio'
    ? `<li class="nav__com-sub" data-sub><a href="${r}${n.href}"${atual(n)}>${n.nome}</a><button type="button" class="nav__abre-sub" aria-expanded="false" aria-controls="sub-cardapio"><span class="so-leitor">Mostrar as categorias do cardápio</span>${icone('baixo')}</button><ul class="nav__sub" id="sub-cardapio">${SUBMENU_CARDAPIO.map(s => `<li><a href="${r}${s.href}">${s.nome}</a></li>`).join('')}</ul></li>`
    : `<li><a href="${r}${n.href}"${atual(n)}>${n.nome}</a></li>`;
  const contato = CONFIG.endereco;
  const redes = Object.entries(CONFIG.redes).filter(([, u]) => u);
  return `<!DOCTYPE html>
<!-- Gerado por tools/site/build.cjs a partir de _src/. Não edite este arquivo. -->
<html lang="pt-BR" class="sem-js">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.replace('sem-js','js')</script>
<title>${esc(pg.titulo)}</title>
<meta name="description" content="${esc(pg.descricao)}">
${pg.semIndexar ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonica}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="CreamCherry Sobremesas">
<meta property="og:title" content="${esc(pg.titulo)}">
<meta property="og:description" content="${esc(pg.descricao)}">
<meta property="og:url" content="${canonica}">
<meta property="og:image" content="${ogImagem}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(pg.ogAlt || 'Logotipo CreamCherry ao lado de uma taça com bolas de sorvete e cerejas (imagem ilustrativa)')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#C8102E">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${r}images/favicon.ico?v=${ICONES_VERSAO}" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="${r}images/favicon-32.png?v=${ICONES_VERSAO}">
<link rel="icon" type="image/png" sizes="192x192" href="${r}images/favicon-192.png?v=${ICONES_VERSAO}">
<link rel="apple-touch-icon" sizes="180x180" href="${r}images/favicon-180.png?v=${ICONES_VERSAO}">
<link rel="preload" href="${r}fonts/caprasimo-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${r}fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}css/site.css?v=${ctx.versao}">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body class="${pg.classe || ''}" data-raiz="${r}">
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<aside class="aviso-topo" aria-label="Informações da CreamCherry">
  <p class="aviso-topo__ponta">Sorvetes, gelattos e açaí</p>
  <p><a href="${r}pages/onde-pedir.html">Peça na Keeta, no 99Food ou no WhatsApp</a></p>
  <p class="aviso-topo__ponta">${contato.cidade} · <a href="tel:+${CONFIG.whatsapp}">${CONFIG.telefone}</a></p>
</aside>
<header class="cabecalho" data-cabecalho>
  <div class="cabecalho__interno">
    <a class="marca" href="${r}index.html">${logo(r, 'vermelho', 'CreamCherry, página inicial')}</a>
    <nav class="nav" aria-label="Principal"><ul>${NAVEGACAO.map(navItem).join('')}</ul></nav>
    <div class="cabecalho__acoes">
      <button type="button" class="cabecalho__busca" data-abre-busca aria-haspopup="dialog" aria-expanded="false" aria-controls="busca-global"><span class="so-leitor">Buscar no site</span>${icone('busca')}</button>
      <button type="button" class="cabecalho__carrinho" data-abre-carrinho aria-haspopup="dialog" aria-label="Abrir lista, vazia">${LOJA.I.sacola}<span class="cabecalho__contador" hidden>0</span></button>
      <a class="btn btn--cereja cabecalho__pedir" href="${r}pages/onde-pedir.html">Pedir agora${icone('seta')}</a>
      <button type="button" class="abre-menu" data-abre-menu aria-haspopup="dialog" aria-expanded="false" aria-controls="menu"><span class="so-leitor">Abrir menu</span>${icone('menu')}</button>
    </div>
  </div>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
  <div class="menu__topo">
    ${logo(r, 'branco', 'CreamCherry', ' loading="lazy"')}
    <button type="button" class="menu__fecha" data-fecha-menu><span class="so-leitor">Fechar menu</span>${icone('fechar')}</button>
  </div>
  <div class="menu__rolagem">
    <nav aria-label="Menu principal"><ul>${[{ id: 'inicio', nome: 'Início', href: 'index.html' }, ...NAVEGACAO].map(n => `<li><a href="${r}${n.href}"${pg.nav === n.id ? ' aria-current="page"' : ''}>${n.nome}${icone('seta')}</a></li>`).join('')}</ul></nav>
    <div class="botoes"><a class="btn btn--cereja btn--bloco" href="${r}pages/onde-pedir.html">Pedir agora</a><a class="btn btn--linha btn--bloco" style="--b-fg:var(--creme);--b-borda:var(--creme)" href="${esc(wa(MSG_PEDIDO))}" ${EXT}>Falar no WhatsApp${aviso_nova_aba}</a></div>
    <p class="menu__contato">${contato.rua}<br>${contato.bairro}, ${contato.cidade}<br>${CONFIG.telefone}</p>
  </div>
</dialog>
${dialogoBusca(ctx)}
<main id="conteudo" tabindex="-1">
${pg.conteudo}
</main>
<footer class="rodape" data-rodape>
  <div class="wrap">
    <div class="rodape__chamada">
      <p>Já escolheu o seu sabor?</p>
      <div class="botoes"><a class="btn btn--branco" href="${r}pages/cardapio.html">Ver o cardápio${icone('seta')}</a><a class="btn btn--linha" href="${r}pages/onde-pedir.html">Ver onde pedir</a></div>
    </div>
    <div class="rodape__grade">
      <div class="rodape__marca">${logo(r, 'branco', 'CreamCherry', ' loading="lazy"')}<p>Sorvetes, açaí e sobremesas geladas em São Paulo.</p></div>
      <nav aria-labelledby="r-explorar"><h2 id="r-explorar">Explorar</h2><ul><li><a href="${r}pages/cardapio.html">Cardápio</a></li><li><a href="${r}pages/onde-pedir.html">Onde pedir</a></li><li><a href="${r}pages/sobre.html">Sobre a CreamCherry</a></li></ul></nav>
      <nav aria-labelledby="r-empresas"><h2 id="r-empresas">Empresas</h2><ul><li><a href="${r}pages/atacado.html">Atacado e encomendas</a></li></ul></nav>
      <nav aria-labelledby="r-ajuda"><h2 id="r-ajuda">Atendimento</h2><ul><li><a href="${r}pages/suporte.html">Central de ajuda</a></li><li><a href="${r}pages/suporte.html#contato">Fale conosco</a></li><li><a href="${r}pages/privacidade.html">Privacidade</a></li></ul></nav>
      <div class="rodape__contato"><h2>Contato</h2><address>${contato.rua}<br>${contato.bairro}, ${contato.cidade} · ${contato.uf}<br><a href="tel:+${CONFIG.whatsapp}">${CONFIG.telefone}</a><br><a href="mailto:${CONFIG.email}">${CONFIG.email}</a></address>
        ${redes.length ? `<ul>${redes.map(([n, u]) => `<li><a href="${esc(u)}" ${EXT}>${n[0].toUpperCase() + n.slice(1)}${aviso_nova_aba}</a></li>`).join('')}</ul>` : ''}</div>
    </div>
    <div class="rodape__base"><p class="rodape__legal"><span>© 2026 CreamCherry · CNPJ ${CONFIG.empresa.cnpj}</span><span>Imagens meramente ilustrativas.</span></p><button type="button" class="libras" data-libras>${icone('maos')}<span data-libras-texto>Ativar tradução em Libras</span></button></div>
  </div>
</footer>
${LOJA.camadas(r)}
${pg.semWhats ? '' : `<a class="whats" data-whats href="${esc(wa(MSG_PEDIDO))}" ${EXT}>${icone('conversa')}<span class="so-leitor">Falar com a CreamCherry no WhatsApp (abre em nova aba)</span></a>`}
<script src="${r}js/config.js?v=${ctx.versao}" defer></script>
<script src="${r}js/site.js?v=${ctx.versao}" defer></script>
<script src="${r}js/busca.js?v=${ctx.versao}" defer></script>
<script src="${r}js/loja-dados.js?v=${ctx.versao}" defer></script>
<script src="${r}js/loja.js?v=${ctx.versao}" defer></script>
${(pg.scripts || []).map(s => `<script src="${r}js/${s}?v=${ctx.versao}" defer></script>`).join('\n')}
</body>
</html>
`;
}

module.exports = { LOJA, ROOT, CONFIG, CATALOGO, IMAGENS, usadas, esc, logo, foto, imagem, imagemProduto, ehIlustrativa, altProduto, icone, seta, EXT, aviso_nova_aba, wa, MSG_PEDIDO, mapaUrl, canaisDePedido, listaCanais, faq, trilha, trilhaJsonLd, urlCanonica, documento };
