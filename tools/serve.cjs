// Servidor estático local, sem dependências: node tools/serve.cjs [porta]
// Imita o essencial do GitHub Pages: gzip em texto, cache de 10 min e 404.html.
// Não publica o que o Jekyll excluiria (documentação, ferramentas, fontes de geração).
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const PORTA = Number(process.argv[2] || process.env.PORT || 4173);
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const BLOQUEADOS = /^(?:\.|_|docs$|tools$|scripts$|assets-source$|node_modules$|package(?:-lock)?\.json$)|\.md$/i;

const resolver = url => {
  let rel;
  try { rel = decodeURIComponent(url.split(/[?#]/)[0]); } catch { return null; }
  const partes = rel.split('/').filter(Boolean);
  if (partes.some(p => p === '..' || BLOQUEADOS.test(p))) return null;
  let arquivo = path.join(ROOT, ...partes);
  if (fs.existsSync(arquivo) && fs.statSync(arquivo).isDirectory()) arquivo = path.join(arquivo, 'index.html');
  return fs.existsSync(arquivo) ? arquivo : null;
};

const servidor = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  let arquivo = resolver(req.url);
  const status = arquivo ? 200 : 404;
  if (!arquivo) arquivo = path.join(ROOT, '404.html');
  const tipo = TIPOS[path.extname(arquivo).toLowerCase()] || 'application/octet-stream';
  let corpo = fs.readFileSync(arquivo);
  const cabecalhos = { 'Content-Type': tipo, 'Cache-Control': 'max-age=600' };
  if (/text|json|xml|javascript|svg/.test(tipo) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    corpo = zlib.gzipSync(corpo);
    cabecalhos['Content-Encoding'] = 'gzip';
    cabecalhos.Vary = 'Accept-Encoding';
  }
  cabecalhos['Content-Length'] = corpo.length;
  res.writeHead(status, cabecalhos);
  res.end(req.method === 'HEAD' ? undefined : corpo);
});

if (require.main === module) servidor.listen(PORTA, '127.0.0.1', () => console.log(`CreamCherry em http://localhost:${PORTA}`));
module.exports = { iniciar: porta => new Promise(ok => servidor.listen(porta, '127.0.0.1', () => ok(servidor))) };
