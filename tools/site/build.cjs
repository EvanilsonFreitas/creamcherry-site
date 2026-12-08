'use strict';
// Gera as páginas estáticas, o CSS, o sitemap e o robots.txt. Sem dependências: node tools/site/build.cjs
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, '_src');
const L = require(path.join(SRC, 'lib.cjs'));
const { construirIndice } = require('./indice.cjs');

// Só grava o que mudou; repete se o sincronizador de arquivos (OneDrive) estiver segurando o arquivo.
const escrever = (rel, conteudo) => {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === conteudo) return;
  for (let tentativa = 1; ; tentativa++) {
    try { fs.writeFileSync(f, conteudo); return; } catch (erro) {
      if (tentativa >= 6) throw erro;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250 * tentativa);
    }
  }
};

// CSS: concatena _src/css em ordem alfabética.
const css = fs.readdirSync(path.join(SRC, 'css')).filter(f => f.endsWith('.css')).sort()
  .map(f => fs.readFileSync(path.join(SRC, 'css', f), 'utf8').replace(/\r\n/g, '\n')).join('\n');
// Minificação conservadora (V2.2.0, o CSS dobrou com as camadas novas e bloqueia a renderização): tira comentários e
// espaços em volta de { } ; e quebras de linha. Não mexe em seletores (o espaço antes de ":" é um combinador) nem em calc().
const minificar = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').trim();
escrever('css/site.css', '/* Gerado por tools/site/build.cjs a partir de _src/css. Não edite. */\n' + minificar(css) + '\n');

// A frente de franquias saiu do site na V2.2.0 (o endereço antigo cai na página 404; a API não mudou).
const modulos = ['inicio', 'cardapio', 'sabores', 'sobre', 'atacado', 'suporte', 'privacidade', 'nao-encontrada'];
// 1) Monta o conteúdo de todas as páginas.
const montadas = modulos.flatMap(nome => {
  const fabrica = require(path.join(SRC, 'paginas', nome + '.cjs'));
  // O caminho do arquivo define o prefixo relativo; a 404 usa caminhos absolutos (é servida em qualquer URL).
  const profundidade = { sabores: 2, cardapio: 1, sobre: 1, atacado: 1, suporte: 1, privacidade: 1, inicio: 0 }[nome];
  const ctx = { r: nome === 'nao-encontrada' ? '/' : '../'.repeat(profundidade) };
  return [].concat(fabrica(ctx)).map(pg => ({ ctx, pg }));
});

// 2) Índice da busca global, a partir desse conteúdo.
const indice = JSON.stringify(construirIndice({
  paginas: montadas.map(m => m.pg), catalogo: L.CATALOGO, config: L.CONFIG,
  canais: L.canaisDePedido(), mapa: L.mapaUrl(), whatsapp: L.wa('Olá, CreamCherry!'), loja: L.LOJA.D,
})) + '\n';
escrever('js/busca-indice.json', indice);

// Loja (cardápio por produtos e carrinho): dados, modelos e lógica para o navegador.
escrever('js/loja-dados.js', L.LOJA.dadosJs());

// Versão para invalidar cache, derivada do conteúdo de CSS, JS e do índice.
const hash = crypto.createHash('sha1').update(css).update(indice);
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort()) hash.update(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').replace(/\r\n/g, '\n'));
const versao = hash.digest('hex').slice(0, 8);

// 3) Grava as páginas.
const geradas = [];
for (const { ctx, pg } of montadas) {
  ctx.versao = versao;
  escrever(pg.arquivo, L.documento(ctx, pg));
  geradas.push(pg);
}

// Páginas que saíram do site.
for (const antiga of ['pages/franquias.html']) if (fs.existsSync(path.join(ROOT, antiga))) fs.unlinkSync(path.join(ROOT, antiga));

// V2.3.0: a página "Onde pedir" saiu (os canais estão na Home, seção #onde-pedir). O endereço antigo vira só um
// encaminhamento mínimo, fora do sitemap e do índice da busca, com noindex: sem infraestrutura de redirecionamento.
escrever('pages/onde-pedir.html', `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Canais de pedido | CreamCherry</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${L.CONFIG.site}/">
<meta http-equiv="refresh" content="0; url=../index.html#onde-pedir">
</head>
<body>
<p>Os canais de pedido da CreamCherry estão na <a href="../index.html#onde-pedir">página inicial</a>.</p>
</body>
</html>
`);

// Remove fichas de sabores que saíram do catálogo.
const dirSabores = path.join(ROOT, 'pages/sabores');
const validas = new Set(geradas.map(g => g.arquivo));
for (const f of fs.readdirSync(dirSabores)) if (!validas.has('pages/sabores/' + f)) fs.unlinkSync(path.join(dirSabores, f));

const indexaveis = geradas.filter(g => !g.semIndexar);
escrever('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexaveis.map(g => `  <url><loc>${L.urlCanonica(g.arquivo)}</loc></url>`).join('\n')}\n</urlset>\n`);
escrever('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${L.CONFIG.site}/sitemap.xml\n`);

console.log(`${geradas.length} páginas geradas (versão ${versao}). Imagens referenciadas: ${L.usadas.size}.`);
module.exports = { geradas, usadas: L.usadas };
