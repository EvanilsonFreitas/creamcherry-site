// Capturas de página inteira e regressão visual local (Chromium/Chrome).
//   node tools/qa/visual.cjs --gravar     grava a linha de base em tools/qa/saida/base/
//   node tools/qa/visual.cjs              compara com a linha de base e gera diferenças
//   node tools/qa/visual.cjs --evidencias grava JPEGs de evidência em docs/gate02/evidencias/
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('../imagens/node_modules/sharp');
const { ROOT, SAIDA, BASE, PAGINAS, NAVEGADORES, contexto, percorrer, subirServidor, gravar } = require('./comum.cjs');

const modo = process.argv.includes('--gravar') ? 'gravar' : process.argv.includes('--evidencias') ? 'evidencias' : 'comparar';
const filtro = process.argv.find(a => a.startsWith('--paginas='))?.split('=')[1];
const VISTAS = [{ id: 'desktop', width: 1440, height: 900 }, { id: 'tablet', width: 768, height: 1024 }, { id: 'movel', width: 390, height: 844, isMobile: true, hasTouch: true }];
const TOLERANCIA = 0.001; // fração de pixels diferentes aceita (suavização de fontes)
const nomeDe = arquivo => arquivo.replace(/\.html$/, '').replace(/^pages\//, '').replace(/\//g, '-');

const diferenca = async (a, b, saida) => {
  const [x, y] = await Promise.all([a, b].map(f => sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  if (x.info.width !== y.info.width || x.info.height !== y.info.height) return { fracao: 1, motivo: `tamanho ${x.info.width}×${x.info.height} → ${y.info.width}×${y.info.height}` };
  const marca = Buffer.from(y.data);
  let n = 0;
  for (let i = 0; i < x.data.length; i += 4) {
    if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 30) { n++; marca[i] = 0; marca[i + 1] = 90; marca[i + 2] = 255; }
  }
  if (n) await sharp(marca, { raw: { width: y.info.width, height: y.info.height, channels: 4 } }).png().toFile(saida);
  return { fracao: n / (x.info.width * x.info.height) };
};

(async () => {
  const servidor = await subirServidor();
  const navegador = await NAVEGADORES.chromium();
  const base = path.join(SAIDA, 'base'), atual = path.join(SAIDA, 'atual'), dif = path.join(SAIDA, 'diferencas');
  const evid = path.join(ROOT, 'docs/gate02/evidencias');
  const destino = modo === 'gravar' ? base : atual;
  [destino, dif, modo === 'evidencias' ? evid : atual].forEach(d => fs.mkdirSync(d, { recursive: true }));
  const resultados = [];
  for (const vista of VISTAS) {
    if (modo === 'evidencias' && vista.id === 'tablet') continue;
    const { id, ...opcoes } = vista;
    const { ctx } = await contexto(navegador, { viewport: { width: opcoes.width, height: opcoes.height }, isMobile: !!opcoes.isMobile, hasTouch: !!opcoes.hasTouch });
    const page = await ctx.newPage();
    for (const arquivo of PAGINAS) {
      if (filtro && !filtro.split(',').some(f => nomeDe(arquivo) === f)) continue;
      if (modo === 'evidencias' && arquivo.startsWith('pages/sabores/') && !arquivo.endsWith('pistache.html')) continue;
      await page.goto(`${BASE}/${arquivo}`, { waitUntil: 'load' });
      await percorrer(page);
      // Elementos que dependem da posição de rolagem ficam fora das capturas, para o resultado ser estável.
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important} .whats{display:none!important} .cabecalho,.filtros,.linhas__intro,.ficha__bandeja,.formulario-comercial__intro{position:relative!important;top:auto!important}' });
      await page.waitForTimeout(250);
      const nome = `${nomeDe(arquivo)}--${id}`;
      const png = await page.screenshot({ fullPage: true });
      if (modo === 'evidencias') {
        const meta = await sharp(png).metadata();
        await sharp(png).resize({ width: id === 'desktop' ? 960 : Math.min(390, meta.width) }).jpeg({ quality: 72, mozjpeg: true }).toFile(path.join(evid, nome + '.jpg'));
        continue;
      }
      fs.writeFileSync(path.join(destino, nome + '.png'), png);
      if (modo === 'comparar') {
        const ref = path.join(base, nome + '.png');
        if (!fs.existsSync(ref)) { resultados.push({ nome, ok: false, motivo: 'sem linha de base' }); continue; }
        const r = await diferenca(ref, path.join(atual, nome + '.png'), path.join(dif, nome + '.png'));
        resultados.push({ nome, ok: r.fracao <= TOLERANCIA, fracao: Number(r.fracao.toFixed(5)), motivo: r.motivo });
      }
    }
    await ctx.close();
    console.log(`  ${id}: concluído`);
  }
  await navegador.close();
  servidor.close();
  if (modo === 'comparar') {
    const falhas = resultados.filter(r => !r.ok);
    gravar('visual.json', { data: new Date().toISOString(), tolerancia: TOLERANCIA, total: resultados.length, diferentes: falhas.length, resultados });
    console.log(`Regressão visual: ${resultados.length - falhas.length}/${resultados.length} iguais à linha de base.`);
    if (falhas.length) { console.log(falhas.map(f => `- ${f.nome}: ${f.motivo || (f.fracao * 100).toFixed(2) + '%'}`).join('\n')); process.exit(1); }
  } else console.log(`Capturas gravadas em ${path.relative(ROOT, modo === 'gravar' ? base : evid)}.`);
})().catch(e => { console.error(e); process.exit(2); });
