// Gera todas as versões do logotipo a partir de UM arquivo: assets-source/marca/creamcherry-mestre.svg.
// As versões usam exatamente os mesmos traçados; mudam apenas as cores.
// Uso: node marca.cjs
const sharp = require('sharp'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const MESTRE = path.join(ROOT, 'assets-source/marca/creamcherry-mestre.svg');
const SAIDA = path.join(ROOT, 'images/marca');

const COR = { cereja: '#C8102E', tinta: '#2A1215', bordo: '#8F0B22', branco: '#FFFFFF', preto: '#000000' };
const mono = c => ({ lettering: c, anel: c, cerejas: c });
const VERSOES = {
  'vermelho': mono(COR.cereja),
  'marrom': mono(COR.tinta),
  'bordo': mono(COR.bordo),
  'branco': mono(COR.branco),
  'preto': mono(COR.preto),
  'marrom-simbolo-vermelho': { lettering: COR.tinta, anel: COR.cereja, cerejas: COR.cereja },
  // Versão oficial com cerejas brancas: somente os traçados da matriz, sem preenchimento. As cerejas
  // brancas pedem fundo escuro (marrom escuro): em fundo claro elas desaparecem.
  'vermelho-cerejas-brancas': { lettering: COR.cereja, anel: COR.cereja, cerejas: COR.branco },
  // Alternativa cromática: o interior do anel preenchido de vermelho, para as cerejas brancas em fundo
  // claro. O preenchimento não faz parte da matriz; não substitui a versão oficial.
  'alternativa-selo-preenchido': { disco: COR.cereja, lettering: COR.cereja, anel: COR.cereja, cerejas: COR.branco },
};
const LARGURA_ALTA = 4000, LARGURA_WEB = 640;

// Favicons: o símbolo original das cerejas (arquivo oficial em alta resolução, com transparência
// real), sem alterar o desenho. Só é enquadrado num quadrado com folga mínima.
const SIMBOLO = path.join(ROOT, 'assets-source/marca/simbolo-original.png');
const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 };
async function icone(lado, { fundo, folga = .015 } = {}) {
  const justo = await sharp(SIMBOLO).trim({ threshold: 1 }).png().toBuffer();
  const util = Math.round(lado * (1 - 2 * folga));
  const desenho = await sharp(justo).resize({ width: util, height: util, fit: 'contain', background: TRANSPARENTE }).png().toBuffer();
  const antes = Math.floor((lado - util) / 2);
  let img = sharp(await sharp(desenho).extend({ top: antes, left: antes, bottom: lado - util - antes, right: lado - util - antes, background: TRANSPARENTE }).png().toBuffer());
  if (fundo) img = img.flatten({ background: fundo });
  return img.png({ compressionLevel: 9 }).toBuffer();
}
// .ico com várias resoluções, cada uma guardada como PNG.
function montarIco(itens) {
  const cabeca = Buffer.alloc(6 + 16 * itens.length);
  cabeca.writeUInt16LE(1, 2); cabeca.writeUInt16LE(itens.length, 4);
  let posicao = cabeca.length;
  itens.forEach(([lado, png], i) => {
    const o = 6 + 16 * i;
    cabeca[o] = lado % 256; cabeca[o + 1] = lado % 256;
    cabeca.writeUInt16LE(1, o + 4); cabeca.writeUInt16LE(32, o + 6);
    cabeca.writeUInt32LE(png.length, o + 8); cabeca.writeUInt32LE(posicao, o + 12);
    posicao += png.length;
  });
  return Buffer.concat([cabeca, ...itens.map(([, png]) => png)]);
}
async function favicons() {
  const salvar = (nome, dados) => fs.writeFileSync(path.join(ROOT, 'images', nome), dados);
  for (const lado of [32, 192]) salvar(`favicon-${lado}.png`, await icone(lado));
  const ico = montarIco(await Promise.all([16, 32, 48].map(async lado => [lado, await icone(lado)])));
  salvar('favicon.ico', ico);
  // Cópia na raiz: navegadores, leitores e buscadores pedem /favicon.ico mesmo sem a tag <link>.
  fs.writeFileSync(path.join(ROOT, 'favicon.ico'), ico);
  // Ícone de tela inicial do iPhone: o iOS pinta de preto o que for transparente; por isso o fundo
  // é o vermelho da marca, que mantém visível o aro branco do símbolo.
  salvar('favicon-180.png', await icone(180, { fundo: COR.cereja, folga: .07 }));
}

(async () => {
  const mestre = fs.readFileSync(MESTRE, 'utf8');
  const caixa = mestre.match(/viewBox="([^"]+)"/)[1];
  const [, , largura, altura] = caixa.split(' ').map(Number);
  const traco = id => mestre.match(new RegExp(`<path id="${id}"[^>]* d="([^"]+)"`))[1];
  const ORDEM = ['disco', 'lettering', 'anel', 'cerejas']; // de baixo para cima
  fs.mkdirSync(SAIDA, { recursive: true });

  for (const [nome, cores] of Object.entries(VERSOES)) {
    const camadas = ORDEM.filter(id => cores[id]).map(id => `<path fill="${cores[id]}" fill-rule="evenodd" d="${traco(id)}"/>`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caixa}" width="${largura}" height="${altura}" role="img" aria-label="CreamCherry"><title>CreamCherry</title>${camadas.join('')}</svg>\n`;
    const base = path.join(SAIDA, `creamcherry-${nome}`);
    fs.writeFileSync(base + '.svg', svg);
    for (const w of [LARGURA_ALTA, LARGURA_WEB]) {
      // densidade proporcional: o SVG é desenhado já no tamanho final, sem ampliar pixels
      const img = sharp(Buffer.from(svg), { density: 72 * w / largura }).resize({ width: w });
      const png = await img.clone().png({ compressionLevel: 9 }).toBuffer();
      fs.writeFileSync(`${base}-${w}.png`, png);
      await sharp(png).webp({ lossless: true, effort: 6 }).toFile(`${base}-${w}.webp`);
    }
  }
  await favicons();
  console.log(`${Object.keys(VERSOES).length} versões em images/marca (viewBox ${caixa}).`);
})();
