// QA visual: monta folhas de contato sobre fundos creme, vermelho e escuro e mede o alfa.
// Uso: node qa-sheet.cjs <saida.png> <fundo hex> <arquivos...>
const sharp = require('sharp'), path = require('node:path');
(async () => {
  const [out, bg, ...files] = process.argv.slice(2);
  const cell = 330, cols = 6, rows = Math.ceil(files.length / cols);
  const comps = [];
  for (let i = 0; i < files.length; i++) {
    const img = await sharp(files[i]).resize(cell, cell, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const label = Buffer.from(`<svg width="${cell}" height="22"><text x="${cell / 2}" y="16" font-family="Arial" font-size="14" text-anchor="middle" fill="#888">${path.basename(files[i]).replace(/\.\w+$/, '')}</text></svg>`);
    const x = (i % cols) * cell, y = Math.floor(i / cols) * (cell + 22);
    comps.push({ input: img, left: x, top: y }, { input: label, left: x, top: y + cell });
  }
  await sharp({ create: { width: cols * cell, height: rows * (cell + 22), channels: 3, background: bg } }).composite(comps).png().toFile(out);
})();
