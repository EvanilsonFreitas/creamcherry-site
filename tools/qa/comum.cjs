// Utilidades compartilhadas pelos testes locais.
// SEGURANÇA DOS TESTES: nenhuma requisição sai da máquina. A API de formulários e o ViaCEP são simulados;
// qualquer outro destino externo é bloqueado. Nenhum formulário real é enviado.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright');
const servidor = require('../serve.cjs');

const ROOT = path.resolve(__dirname, '../..');
const SAIDA = path.join(__dirname, 'saida');
const PORTA = 4180;
const BASE = `http://127.0.0.1:${PORTA}`;
const config = require(path.join(ROOT, 'js/config.js'));
const API = new URL(config.api).host;

const PAGINAS = ['index.html', ...['pages', 'pages/sabores'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.html')).map(f => `${d}/${f}`)).filter(f => f !== 'pages/onde-pedir.html'), '404.html']; // V2.3.0: onde-pedir.html só encaminha para a Home

const NAVEGADORES = {
  chromium: () => chromium.launch({ channel: 'chrome' }),
  // PW_FIREFOX_PATH permite apontar outro executável (ver docs/testes.md, seção Windows).
  firefox: () => firefox.launch(process.env.PW_FIREFOX_PATH ? { executablePath: process.env.PW_FIREFOX_PATH } : {}),
  webkit: () => webkit.launch(),
};

const CEPS = {
  '01001000': { cep: '01001-000', logradouro: 'Praça da Sé', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' },
  '20040020': { cep: '20040-020', logradouro: 'Praça Marechal Floriano', bairro: 'Centro', localidade: 'Rio de Janeiro', uf: 'RJ' },
  '13990000': { cep: '13990-000', logradouro: '', bairro: '', localidade: 'Espírito Santo do Pinhal', uf: 'SP' },
  '99999999': { erro: true },
};

/** Cria um contexto com a rede isolada. `rede.api` decide como a API simulada responde. */
async function contexto(navegador, opcoes = {}) {
  const ctx = await navegador.newContext({ locale: 'pt-BR', reducedMotion: 'reduce', ...opcoes });
  const rede = { envios: [], despertar: 0, bloqueadas: [], api: { status: 200, corpo: { success: true }, atraso: 0, falhar: false }, cepFalha: false };
  await ctx.route('**/*', async rota => {
    const req = rota.request();
    const url = new URL(req.url());
    if (url.hostname === '127.0.0.1' || url.protocol === 'data:' || url.protocol === 'blob:') return rota.continue();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,accept,idempotency-key', 'Access-Control-Allow-Methods': 'POST,GET,OPTIONS' };
    if (url.host === API) {
      if (req.method() === 'OPTIONS') return rota.fulfill({ status: 204, headers: cors });
      if (req.method() !== 'POST') { rede.despertar++; return rota.fulfill({ status: 200, headers: cors, body: 'ok' }); }
      rede.envios.push({ caminho: url.pathname, dados: req.postDataJSON(), chave: req.headers()['idempotency-key'] });
      const r = { ...rede.api };
      if (r.atraso) await new Promise(ok => setTimeout(ok, r.atraso));
      if (r.falhar) return rota.abort('connectionrefused').catch(() => {});
      return rota.fulfill({ status: r.status, headers: cors, contentType: typeof r.corpo === 'string' ? 'text/html' : 'application/json', body: typeof r.corpo === 'string' ? r.corpo : JSON.stringify(r.corpo) }).catch(() => {});
    }
    if (url.hostname === 'viacep.com.br') {
      if (rede.cepFalha) return rota.abort('connectionrefused');
      const cep = url.pathname.split('/')[2];
      return rota.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(CEPS[cep] || { erro: true }) });
    }
    rede.bloqueadas.push(url.host);
    return rota.abort('blockedbyclient');
  });
  return { ctx, rede };
}

/** Registra erros de console, exceções e recursos locais com falha. */
function vigiar(page) {
  const problemas = [];
  page.on('pageerror', e => problemas.push('exceção: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') problemas.push('console: ' + m.text()); });
  page.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400 && !r.url().includes('inexistente')) problemas.push(`HTTP ${r.status()} ${r.url().slice(BASE.length)}`); });
  return problemas;
}

/** Percorre a página para disparar imagens preguiçosas e revelações. */
async function percorrer(page) {
  await page.evaluate(async () => {
    const passo = Math.max(300, innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
    document.querySelectorAll('img[loading="lazy"]').forEach(i => { if (i.offsetParent !== null) i.loading = 'eager'; });
    document.querySelectorAll('.revelar').forEach(e => e.classList.add('visivel'));
    await Promise.all([...document.images].filter(i => i.offsetParent !== null && !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
    // Garante que as imagens já estejam decodificadas antes de qualquer captura.
    await Promise.all([...document.images].filter(i => i.offsetParent !== null).map(i => Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 5000))])));
    await document.fonts.ready;
    scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 150));
  });
}

const subirServidor = () => servidor.iniciar(PORTA);
const gravar = (nome, dados) => { fs.mkdirSync(SAIDA, { recursive: true }); fs.writeFileSync(path.join(SAIDA, nome), typeof dados === 'string' ? dados : JSON.stringify(dados, null, 2)); };

module.exports = { ROOT, SAIDA, BASE, config, PAGINAS, NAVEGADORES, contexto, vigiar, percorrer, subirServidor, gravar };
