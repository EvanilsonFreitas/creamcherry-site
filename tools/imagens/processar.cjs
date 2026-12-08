// Processa os originais de assets-source/fotografia e grava versões web em images/.
// Uso: node processar.cjs            (tudo)
// Não altera os originais.
const sharp = require('sharp'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, 'assets-source/fotografia');

// A sombra de contato das bolas vem em cinza claro semitransparente, que vira halo
// sobre fundos escuros ou vermelhos. Aqui ela é escurecida, sem tocar no objeto:
// só pixels translúcidos, pouco saturados e na base do quadro.
async function corrigirSombra(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const base = [34, 9, 14];
  for (let y = Math.floor(H * 0.74); y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, a = data[i + 3];
      if (a === 0 || a >= 235) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const wSat = Math.max(0, Math.min(1, (60 - sat) / 30));
      const wAlpha = Math.max(0, Math.min(1, (235 - a) / 60));
      const w = wSat * wAlpha;
      if (!w) continue;
      for (let k = 0; k < 3; k++) data[i + k] = Math.round(data[i + k] * (1 - w) + base[k] * w);
      data[i + 3] = Math.round(a * (1 - 0.2 * w));
    }
  }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

const SAIDAS = []; // [origem, destino sem extensão, larguras, opções]
// Sabores sem comercialização confirmada não vão para o site (ver docs/pendencias-da-marca.md).
const NAO_PUBLICAR = new Set(['bola-doce-de-leite.png', 'bola-ceu-azul.png']);
// Nome publicado sem termo de origem não confirmado (o arquivo original mantém o nome entregue).
const NOME_PUBLICO = { 'bola-chocolate-belga': 'bola-chocolate', 'bola-pistache-italiano': 'bola-pistache', 'bola-limao-siciliano': 'bola-limao' };
for (const f of fs.readdirSync(path.join(SRC, 'bolas')).filter(f => f.endsWith('.png') && !NAO_PUBLICAR.has(f))) {
  const nome = f.replace('.png', '');
  SAIDAS.push([`bolas/${f}`, `images/produtos/bolas/${NOME_PUBLICO[nome] || nome}`, [200, 400, 600, 800, 1254], { bola: true }]);
}
// Fotos oficiais dos produtos (quando existirem): basta colocá-las em assets-source/fotografia/oficiais/
// e preencher `fotoOficial` no catálogo com images/produtos/oficiais/<nome do arquivo sem extensão>.
const OFICIAIS = path.join(SRC, 'oficiais');
if (fs.existsSync(OFICIAIS)) {
  for (const f of fs.readdirSync(OFICIAIS).filter(f => /\.(png|jpe?g|webp|tiff?)$/i.test(f))) {
    SAIDAS.push([`oficiais/${f}`, `images/produtos/oficiais/${f.replace(/\.[^.]+$/, '')}`, [400, 800, 1254], {}]);
  }
}
const FOTOS = {
  'editorial/editorial-taca-chocolate.png': ['images/editorial-2026/taca-chocolate', [800, 1200, 1536]],
  'hero/hero-casquinha-duo.jpg': ['images/hero/hero-casquinha-duo', [600, 1000, 1600]],
  'categorias/categoria-acai-copo.jpg': ['images/categorias/categoria-acai-copo', [500, 900, 1400], { crop: { ratio: 1, x: 0.5, y: 0.5, zoom: 1.12 } }],
  'categorias/categoria-complementos.jpg': ['images/categorias/categoria-complementos', [500, 900, 1400], { crop: { ratio: 1, x: 0.5, y: 0.52, zoom: 1 } }],
  'sobremesas/sobremesa-acai-tigela.jpg': ['images/sobremesas/sobremesa-acai-tigela', [600, 1000, 1600]],
  'momentos/momento-maos-casquinhas.jpg': ['images/momentos/momento-maos-casquinhas', [600, 1000, 1600], { crop: { ratio: 0.8, x: 0.5, y: 0.5, zoom: 1.06 } }],
  'momentos/momento-pausa.jpg': ['images/momentos/momento-pausa', [600, 1000, 1600], { crop: { ratio: 0.8, x: 0.47, y: 0.5, zoom: 1 } }],
  'momentos/momento-acai.jpg': ['images/momentos/momento-acai', [600, 1000, 1600], { crop: { ratio: 0.8, x: 0.5, y: 0.55, zoom: 1.05 } }],
  'ingredientes/ingrediente-cerejas.jpg': ['images/ingredientes/ingrediente-cerejas', [400, 800], { crop: { ratio: 1, x: 0.5, y: 0.5, zoom: 1.05 } }],
  'ingredientes/ingrediente-morango.jpg': ['images/ingredientes/ingrediente-morango', [400, 800], { crop: { ratio: 1, x: 0.55, y: 0.42, zoom: 1.1 } }],
  'ingredientes/ingrediente-cacau.jpg': ['images/ingredientes/ingrediente-cacau', [400, 800], { crop: { ratio: 1, x: 0.6, y: 0.46, zoom: 1.1 } }],
  'ingredientes/ingrediente-baunilha.jpg': ['images/ingredientes/ingrediente-baunilha', [400, 800], { crop: { ratio: 1, x: 0.5, y: 0.5, zoom: 1 } }],
  'ingredientes/ingrediente-pistache.jpg': ['images/ingredientes/ingrediente-pistache', [400, 800], { crop: { ratio: 1, x: 0.5, y: 0.55, zoom: 1 } }],
  'ingredientes/ingrediente-limao-siciliano.jpg': ['images/ingredientes/ingrediente-limao', [400, 800], { crop: { ratio: 1, x: 0.45, y: 0.76, zoom: 1.25 } }],
  // recorte fechado: os cantos do fundo vermelho escurecem
  'ingredientes/ingrediente-maracuja.jpg': ['images/ingredientes/ingrediente-maracuja', [400, 800], { crop: { ratio: 1, x: 0.5, y: 0.615, zoom: 1.9 } }],
  'ingredientes/ingrediente-amendoim.jpg': ['images/ingredientes/ingrediente-amendoim', [400, 800], { crop: { ratio: 1, x: 0.5, y: 0.5, zoom: 1.1 } }],
  'ingredientes/ingrediente-acai.jpg': ['images/ingredientes/ingrediente-acai', [400, 800], { crop: { ratio: 1, x: 0.5, y: 0.45, zoom: 1.15 } }],
};
for (const [src, [dest, widths, opts]] of Object.entries(FOTOS)) SAIDAS.push([src, dest, widths, opts || {}]);
// Vitrine da hero: os três milkshakes enviados pelo responsável, com fundo transparente. São pequenos
// (cerca de 370 px de altura): ficam no tamanho original, com menos compressão, e sem ampliação.
// V2.2.0: fotos da Home e dos produtos do cardápio (enviadas pelo responsável). Sem recorte nem aparo:
// o enquadramento dos cards usa as medidas do arquivo original. Nunca ampliadas.
const V22 = {
  'hero-dois-copos.png': ['images/v22/hero-dois-copos', [433]],
  'hero-potes.png': ['images/v22/hero-potes', [600, 800, 1000, 1537], { normal: true }],
  'selo-qualidade.png': ['images/v22/selo-qualidade', [95]],
  'picole-amarelo.png': ['images/v22/picole-amarelo', [600, 941]],
  'sobremesa-calda.png': ['images/v22/sobremesa-calda', [400, 597]],
  'gotas-chocolate.png': ['images/v22/gotas-chocolate', [301]],
  'mao-casquinha.png': ['images/v22/mao-casquinha', [187]],
  'menina-picole.png': ['images/v22/menina-picole', [534]],
  'menino-banner.png': ['images/v22/menino-banner', [800, 1200, 1914]],
  'bola-chocolate.png': ['images/v22/bola-chocolate', [168]],
  'pote.png': ['images/v22/produtos/pote', [258]],
  'copo-acai.png': ['images/v22/produtos/copo-acai', [170]],
  'bubble-waffle.png': ['images/v22/produtos/bubble-waffle', [198]],
  'casquinha-baunilha.webp': ['images/v22/produtos/casquinha-baunilha', [400, 800, 1254]],
  'copo-sorvete-verde.webp': ['images/v22/produtos/copo-sorvete-verde', [400, 800, 1254]],
};
// Recortes de produto: compressão mais leve (nítida). Fotos de fundo opaco (normal: true): compressão padrão do site.
for (const [src, [dest, widths, op]] of Object.entries(V22)) SAIDAS.push(['v22/' + src, dest, widths, op && op.normal ? {} : { nitida: true }]);
for (const nome of ['milkshake-farofa', 'milkshake-biscoito', 'milkshake-caramelo']) SAIDAS.push([`milkshakes/${nome}.png`, `images/milkshakes/${nome}`, [600], { aparar: true, nitida: true }]);
// V2.3.0: abertura do Sobre nós (foto de Svitlana na Unsplash, licença Unsplash; registro em docs/privado) e taça de três sabores (Atacado · Buffets).
SAIDAS.push(['v23/cones-morango.jpg', 'images/v23/cones-morango', [600, 900, 1200], {}]);
SAIDAS.push(['editorial/editorial-taca-tres-sabores.png', 'images/v23/taca-tres-sabores', [800, 1200], {}]);


async function recortar(buffer, { ratio, x, y, zoom }) {
  const { width: W, height: H } = await sharp(buffer).metadata();
  let w = Math.min(W, H * ratio) / zoom, h = w / ratio;
  w = Math.round(w); h = Math.round(h);
  const left = Math.max(0, Math.min(W - w, Math.round(W * x - w / 2)));
  const top = Math.max(0, Math.min(H - h, Math.round(H * y - h / 2)));
  return sharp(buffer).extract({ left, top, width: w, height: h }).toBuffer();
}

(async () => {
  const manifesto = [];
  for (const [src, dest, widths, opts] of SAIDAS) {
    const file = path.join(SRC, src);
    if (!fs.existsSync(file)) { console.log('ausente', src); continue; }
    let buf = opts.bola ? await corrigirSombra(file) : await sharp(file).rotate().toBuffer();
    if (opts.crop) buf = await recortar(buf, opts.crop);
    if (opts.aparar) buf = await sharp(buf).trim({ threshold: 1 }).png().toBuffer();
    const { width: W } = await sharp(buf).metadata();
    fs.mkdirSync(path.dirname(path.join(ROOT, dest)), { recursive: true });
    const feitos = new Set();
    for (const alvo of widths) {
      const w = Math.min(alvo, W); // nunca ampliar
      if (feitos.has(w)) continue; feitos.add(w);
      const base = sharp(buf).resize({ width: w, withoutEnlargement: true });
      const a = await base.clone().webp({ quality: opts.nitida ? 94 : 84, alphaQuality: opts.nitida ? 100 : 95, effort: 5 }).toFile(path.join(ROOT, `${dest}-${w}.webp`));
      const b = await base.clone().avif({ quality: opts.nitida ? 78 : 58, effort: 4 }).toFile(path.join(ROOT, `${dest}-${w}.avif`));
      manifesto.push({ origem: src, arquivo: `${dest}-${w}`, largura: a.width, altura: a.height, webpKB: Math.round(a.size / 1024), avifKB: Math.round(b.size / 1024) });
    }
  }
  fs.writeFileSync(path.join(__dirname, 'manifesto.json'), JSON.stringify(manifesto, null, 1));

  // Logotipo: as versões são geradas por marca.cjs, a partir do arquivo mestre.

  // Imagem de compartilhamento (Open Graph): logotipo branco sobre o vermelho da marca e a foto
  // editorial ao lado, sem etiqueta sobre a foto (o site informa no rodapé que as imagens são ilustrativas).
  const og = path.join(SRC, 'editorial/editorial-taca-tres-sabores.png');
  if (fs.existsSync(og)) {
    const FOTO = 640, FAIXA = 1200 - FOTO;
    const inteira = await sharp(og).resize({ height: 630 }).png().toBuffer();
    const { width } = await sharp(inteira).metadata();
    const foto = await sharp(inteira).extract({ left: Math.round((width - FOTO) / 2), top: 0, width: FOTO, height: 630 }).toBuffer();
    const logo = await sharp(path.join(ROOT, 'images/marca/creamcherry-branco-4000.png')).resize({ width: 470 }).toBuffer();
    const { height } = await sharp(logo).metadata();
    await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#C8102E' } })
      .composite([{ input: foto, left: FAIXA, top: 0 }, { input: logo, left: Math.round((FAIXA - 470) / 2), top: Math.round((630 - height) / 2) }])
      .jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(ROOT, 'images/og-creamcherry-2026.jpg'));
  }
  const soma = k => manifesto.reduce((t, m) => t + m[k], 0);
  console.log(`${manifesto.length} variantes; WebP ${(soma('webpKB') / 1024).toFixed(1)} MB, AVIF ${(soma('avifKB') / 1024).toFixed(1)} MB`);
})();
