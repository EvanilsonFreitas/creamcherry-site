// Auditoria automatizada de acessibilidade com axe-core (WCAG 2.0, 2.1 e 2.2, níveis A e AA, mais boas práticas).
// Cobre todas as páginas em desktop e celular, além de estados interativos. Não substitui a revisão manual.
'use strict';
const { AxeBuilder } = require('@axe-core/playwright');
const { BASE, PAGINAS, NAVEGADORES, contexto, percorrer, subirServidor, gravar } = require('./comum.cjs');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VISTAS = { desktop: { width: 1440, height: 900 }, movel: { width: 390, height: 844 } };
const ESTADOS = [
  { nome: 'menu aberto', pagina: 'index.html', vista: 'movel', agir: p => p.click('[data-abre-menu]') },
  { nome: 'contato com erros', pagina: 'pages/suporte.html', vista: 'desktop', agir: p => p.click('form[data-form="contato"] button[type="submit"]') },
  { nome: 'atacado com erros', pagina: 'pages/atacado.html', vista: 'movel', agir: p => p.click('form[data-form="atacado"] button[type="submit"]') },
  { nome: 'atacado com item e CEP fora de SP', pagina: 'pages/atacado.html', vista: 'desktop', agir: async p => { await p.selectOption('[data-itens] select', 'pistache'); await p.fill('#cep', '20040020'); await p.waitForFunction(() => document.getElementById('cidadeEstado').value !== ''); } },
  { nome: 'envio confirmado (diálogo)', pagina: 'pages/suporte.html', vista: 'desktop', agir: async p => { await p.fill('#formName', 'Teste'); await p.fill('#formEmail', 'teste@exemplo.test'); await p.selectOption('#formSubject', { index: 1 }); await p.fill('#formMessage', 'Teste'); await p.click('form[data-form="contato"] button[type="submit"]'); await p.locator('dialog.dialogo[open]').waitFor(); } },
  { nome: 'envio com falha', pagina: 'pages/suporte.html', vista: 'desktop', api: { status: 500, corpo: { success: false } }, agir: async p => { await p.fill('#formName', 'Teste'); await p.fill('#formEmail', 'teste@exemplo.test'); await p.selectOption('#formSubject', { index: 1 }); await p.fill('#formMessage', 'Teste'); await p.click('form[data-form="contato"] button[type="submit"]'); await p.locator('[data-status] .aviso--erro').waitFor(); } },
  // V2.2.0: loja (carrinho, montagem, detalhe do produto e escolha de produto por sabor)
  { nome: 'carrinho vazio aberto', pagina: 'index.html', vista: 'movel', agir: async p => { await p.click('[data-abre-carrinho]'); await p.locator('.gav.aberta').waitFor(); await p.waitForTimeout(400); } },
  { nome: 'escolha de produto por sabor', pagina: 'index.html', vista: 'desktop', agir: async p => { await p.locator('[data-loja-sabor="pistache"]').click(); await p.locator('.cfg.aberta .esc-prod').first().waitFor(); await p.waitForTimeout(400); } },
  { nome: 'montagem aberta', pagina: 'pages/cardapio.html', vista: 'movel', agir: async p => { await p.locator('.pcard__mais').first().click(); await p.locator('.cfg.aberta .sabor-op').first().waitFor(); await p.waitForTimeout(400); } },
  { nome: 'detalhe do produto', pagina: 'pages/cardapio.html?produto=acai', vista: 'desktop', agir: async p => { await p.locator('.det__nome').waitFor(); await p.waitForTimeout(300); } },
  { nome: 'carrinho com itens e mensagem', pagina: 'pages/cardapio.html?produto=copo', vista: 'desktop', agir: async p => { await p.locator('.det__cfg .sabor-op').first().click(); await p.click('.det__cta .cfg__add'); await p.click('[data-abre-carrinho]'); await p.locator('.gav.aberta .gav__item').waitFor(); await p.click('.gav__vermsg'); await p.waitForTimeout(400); } },
  { nome: 'busca global aberta (desktop)', pagina: 'index.html', vista: 'desktop', agir: async p => { await p.click('[data-abre-busca]'); await p.locator('#busca-global[open]').waitFor(); await p.waitForTimeout(400); } },
  { nome: 'busca global com resultados (desktop)', pagina: 'pages/sobre.html', vista: 'desktop', agir: async p => { await p.click('[data-abre-busca]'); await p.fill('#busca-global-campo', 'sorvete'); await p.locator('.busca-global__item').first().waitFor(); await p.waitForTimeout(400); } },
  { nome: 'busca global sem resultados (desktop)', pagina: 'pages/suporte.html', vista: 'desktop', agir: async p => { await p.click('[data-abre-busca]'); await p.fill('#busca-global-campo', 'qwxzk'); await p.locator('[data-busca-vazio]').waitFor(); await p.waitForTimeout(400); } },
  { nome: 'busca global aberta (movel)', pagina: 'index.html', vista: 'movel', agir: async p => { await p.click('[data-abre-busca]'); await p.locator('#busca-global[open]').waitFor(); await p.waitForTimeout(400); } },
  { nome: 'busca global com resultados (movel)', pagina: 'pages/sobre.html', vista: 'movel', agir: async p => { await p.click('[data-abre-busca]'); await p.fill('#busca-global-campo', 'sorvete'); await p.locator('.busca-global__item').first().waitFor(); await p.waitForTimeout(400); } },
  { nome: 'busca global sem resultados (movel)', pagina: 'pages/suporte.html', vista: 'movel', agir: async p => { await p.click('[data-abre-busca]'); await p.fill('#busca-global-campo', 'qwxzk'); await p.locator('[data-busca-vazio]').waitFor(); await p.waitForTimeout(400); } },
  { nome: 'cardápio sem resultados', pagina: 'pages/cardapio.html?q=zzzz', vista: 'movel', agir: async () => {} },
  { nome: 'ajuda com respostas abertas', pagina: 'pages/suporte.html', vista: 'movel', agir: p => p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })) },
];

(async () => {
  const servidor = await subirServidor();
  const navegador = await NAVEGADORES.chromium();
  const resultados = [];
  const revisar = new Map();
  const auditar = async (page, rotulo) => {
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const violacoes = r.violations.map(v => ({ regra: v.id, impacto: v.impact, ajuda: v.help, ocorrencias: v.nodes.length, exemplos: v.nodes.slice(0, 4).map(n => `${n.target.join(' ')} — ${(n.any[0] || n.all[0] || n.none[0] || {}).message || ''}`) }));
    r.incomplete.forEach(v => { const a = revisar.get(v.id) || { ocorrencias: 0, motivos: {} }; a.ocorrencias += v.nodes.length; for (const no of v.nodes) { const c = (no.any[0] || no.all[0] || no.none[0] || {}); const chave = (c.data && c.data.messageKey) || c.id || '?'; (a.motivos[chave] ||= []).length < 6 && a.motivos[chave].push(`${rotulo}: ${no.target.join(' ')}`); } revisar.set(v.id, a); });
    resultados.push({ caso: rotulo, aprovadas: r.passes.length, violacoes });
  };
  const abrir = async (vista, arquivo, api) => {
    const { ctx, rede } = await contexto(navegador, { viewport: VISTAS[vista] });
    if (api) Object.assign(rede.api, api);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/${arquivo}`, { waitUntil: 'load' });
    await percorrer(page);
    return { ctx, page };
  };
  for (const vista of Object.keys(VISTAS)) for (const arquivo of PAGINAS) {
    const { ctx, page } = await abrir(vista, arquivo);
    await auditar(page, `${arquivo} (${vista})`);
    await ctx.close();
  }
  for (const e of ESTADOS) {
    const { ctx, page } = await abrir(e.vista, e.pagina, e.api);
    await e.agir(page);
    await page.waitForTimeout(500);
    await auditar(page, `estado: ${e.nome}`);
    await ctx.close();
  }
  await navegador.close();
  servidor.close();

  const porRegra = new Map();
  for (const r of resultados) for (const v of r.violacoes) {
    const a = porRegra.get(v.regra) || { ...v, ocorrencias: 0, casos: [] };
    a.ocorrencias += v.ocorrencias; a.casos.push(r.caso); porRegra.set(v.regra, a);
  }
  gravar('a11y.json', { data: new Date().toISOString(), tags: TAGS, casos: resultados.length, violacoes: [...porRegra.values()], revisaoManual: Object.fromEntries(revisar), resultados });
  console.log(`axe-core: ${resultados.length} casos auditados, ${porRegra.size} regra(s) violada(s).`);
  for (const v of porRegra.values()) console.log(`- ${v.regra} [${v.impacto}] ${v.ajuda}: ${v.ocorrencias} ocorrência(s) em ${v.casos.length} caso(s)\n    ${v.casos.slice(0, 3).join('; ')}\n    ${v.exemplos.join('\n    ')}`);
  if (revisar.size) console.log('Itens que o axe marca para revisão manual:', Object.fromEntries([...revisar].map(([k, v]) => [k, v.ocorrencias])));
  process.exit(porRegra.size ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
