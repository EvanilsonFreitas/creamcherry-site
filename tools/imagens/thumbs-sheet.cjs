// Folha de contato com rótulos. Uso: node thumbs-sheet.cjs <pasta> <saida.png> <id...>
const sharp = require('sharp'), path = require('node:path');
(async () => {
  const [dir, out, ...ids] = process.argv.slice(2);
  const W = 300, H = 260, cols = 6, rows = Math.ceil(ids.length / cols), comps = [];
  for (let i = 0; i < ids.length; i++) {
    const x = (i % cols) * (W + 6), y = Math.floor(i / cols) * (H + 26);
    try { comps.push({ input: await sharp(path.join(dir, ids[i] + '.jpg')).resize(W, H, { fit: 'inside' }).toBuffer(), left: x, top: y }); } catch {}
    comps.push({ input: Buffer.from(`<svg width="${W}" height="22"><text x="4" y="16" font-family="Arial" font-size="15" fill="#000">${ids[i]}</text></svg>`), left: x, top: y + H + 2 });
  }
  await sharp({ create: { width: cols * (W + 6), height: rows * (H + 26), channels: 3, background: '#ddd' } }).composite(comps).png().toFile(out);
})();
