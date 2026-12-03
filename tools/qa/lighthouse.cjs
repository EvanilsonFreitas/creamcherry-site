// Lighthouse local (Chrome instalado), em modo celular e desktop.
// Condições: servidor local com gzip e cache de 10 min; limitação simulada padrão do Lighthouse.
// São medições de laboratório: não substituem dados de uso real e podem variar entre máquinas.
//   node tools/qa/lighthouse.cjs [--execucoes=3] [--paginas=index.html,pages/cardapio.html]
'use strict';
const os = require('node:os');
const { BASE, subirServidor, gravar } = require('./comum.cjs');

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const EXECUCOES = Number(args.execucoes || 3);
const PAGINAS = args.paginas ? args.paginas.split(',') : ['index.html', 'pages/cardapio.html', 'pages/sabores/pistache.html', 'pages/sobre.html', 'pages/atacado.html', 'pages/franquias.html', 'pages/onde-pedir.html', 'pages/suporte.html', 'pages/privacidade.html'];
const CATEGORIAS = ['performance', 'accessibility', 'best-practices', 'seo'];
const mediana = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];

(async () => {
  const { default: lighthouse, desktopConfig } = await import('lighthouse');
  const chromeLauncher = await import('chrome-launcher');
  const servidor = await subirServidor();
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-first-run', '--disable-extensions'] });
  const resultados = [];
  let versao = '';
  try {
    for (const perfil of ['celular', 'desktop']) for (const arquivo of PAGINAS) {
      const execucoes = [];
      for (let i = 0; i < EXECUCOES; i++) {
        const { lhr } = await lighthouse(`${BASE}/${arquivo}`, { port: chrome.port, output: 'json', onlyCategories: CATEGORIAS, logLevel: 'error' }, perfil === 'desktop' ? desktopConfig : undefined);
        if (lhr.runtimeError) throw new Error(lhr.runtimeError.message);
        versao = lhr.lighthouseVersion;
        const m = id => lhr.audits[id]?.numericValue;
        execucoes.push({
          notas: Object.fromEntries(CATEGORIAS.map(c => [c, Math.round(lhr.categories[c].score * 100)])),
          lcp: m('largest-contentful-paint'), cls: m('cumulative-layout-shift'), tbt: m('total-blocking-time'), fcp: m('first-contentful-paint'), peso: m('total-byte-weight'),
          reprovadas: CATEGORIAS.flatMap(c => lhr.categories[c].auditRefs.filter(r => r.weight > 0).map(r => lhr.audits[r.id]).filter(a => a.score !== null && a.score < 0.9).map(a => `${c}: ${a.id}${a.displayValue ? ' (' + a.displayValue + ')' : ''}`)),
        });
      }
      const linha = {
        perfil, pagina: arquivo,
        notas: Object.fromEntries(CATEGORIAS.map(c => [c, mediana(execucoes.map(e => e.notas[c]))])),
        lcpMs: Math.round(mediana(execucoes.map(e => e.lcp))), cls: Number(mediana(execucoes.map(e => e.cls)).toFixed(3)),
        tbtMs: Math.round(mediana(execucoes.map(e => e.tbt))), fcpMs: Math.round(mediana(execucoes.map(e => e.fcp))), pesoKB: Math.round(mediana(execucoes.map(e => e.peso)) / 1024),
        faixaPerformance: [Math.min(...execucoes.map(e => e.notas.performance)), Math.max(...execucoes.map(e => e.notas.performance))],
        reprovadas: [...new Set(execucoes.flatMap(e => e.reprovadas))],
      };
      resultados.push(linha);
      const n = linha.notas;
      console.log(`${perfil.padEnd(8)} ${arquivo.padEnd(38)} Perf ${n.performance} · A11y ${n.accessibility} · BP ${n['best-practices']} · SEO ${n.seo} | LCP ${(linha.lcpMs / 1000).toFixed(2)}s CLS ${linha.cls} TBT ${linha.tbtMs}ms ${linha.pesoKB}KB`);
      if (linha.reprovadas.length) console.log('    ' + linha.reprovadas.join('\n    '));
    }
  } finally {
    try { await chrome.kill(); } catch { /* no Windows a pasta temporária do perfil pode ficar ocupada */ }
    servidor.close();
  }
  gravar('lighthouse.json', { data: new Date().toISOString(), lighthouse: versao, execucoesPorPagina: EXECUCOES, valores: 'mediana', maquina: `${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, ${Math.round(os.totalmem() / 1e9)} GB, ${os.type()} ${os.release()}`, resultados });
})().catch(e => { console.error(e); process.exit(2); });
