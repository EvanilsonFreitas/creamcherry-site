// Mede dimensões, caixa do objeto (alfa > 128), halo (alfa parcial) e alfa nos cantos.
const sharp = require('sharp'), path = require('node:path');
(async () => {
  for (const f of process.argv.slice(2)) {
    const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, solid = 0, faint = 0, edgeAlpha = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = data[(y * W + x) * 4 + 3];
      if (a > 200) { solid++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      else if (a > 4) faint++;
      if ((x < 4 || y < 4 || x >= W - 4 || y >= H - 4) && a > 4) edgeAlpha++;
    }
    console.log([path.basename(f), `${W}x${H}`, `obj ${x1 - x0 + 1}x${y1 - y0 + 1}`, `larg ${(100 * (x1 - x0 + 1) / W).toFixed(1)}%`, `alt ${(100 * (y1 - y0 + 1) / H).toFixed(1)}%`, `centro ${(100 * (x0 + x1) / 2 / W).toFixed(0)},${(100 * (y0 + y1) / 2 / H).toFixed(0)}`, `parcial ${(100 * faint / (W * H)).toFixed(1)}%`, `bordaQuadro ${edgeAlpha}`].join(' | '));
  }
})();
