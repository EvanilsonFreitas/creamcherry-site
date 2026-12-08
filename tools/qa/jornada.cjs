// Jornada comercial V2.2.0 (Home ou Cardápio → detalhe → montagem → carrinho → cotação pelo WhatsApp), pela interface.
// Uso: node tools/qa/jornada.cjs [--navegador=chromium]
// SEGURANÇA: rede isolada (comum.cjs); o link do WhatsApp é conferido, nunca aberto; nenhum formulário é enviado.
'use strict';
const { BASE, NAVEGADORES, contexto, vigiar, subirServidor, gravar } = require('./comum.cjs');
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const navegadores = args.navegador ? args.navegador.split(',') : ['chromium'];

(async () => {
  const servidor = await subirServidor();
  const todos = [];
  for (const nomeNav of navegadores) {
    const navegador = await NAVEGADORES[nomeNav]();
    const { ctx } = await contexto(navegador, { viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const problemas = vigiar(page);
    const res = [];
    const ok = (nome, cond, extra = '') => res.push({ nome, ok: !!cond, extra: String(extra || '') });
    const n = sel => page.locator(sel).count();
    const txt = sel => page.locator(sel).first().innerText().catch(() => '');
    const contador = async () => (await page.locator('.cabecalho__contador').isHidden()) ? 0 : +(await txt('.cabecalho__contador'));
    const esperar = () => page.waitForTimeout(120);
    const buscar = async q => { await page.fill('#cbusca', q); await esperar(); };
    const nomesCards = () => page.locator('.pgrid .pcard__nome').allInnerTexts();
    const escolherSabor = async nome => { await page.locator('.det__cfg .sabor-op, .cfg.aberta .sabor-op', { hasText: nome }).first().click(); await esperar(); };

    await page.goto(`${BASE}/pages/cardapio.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    // Catálogo, busca e filtros
    ok('Catálogo inicial: 6 produtos', (await n('.pgrid .pcard')) === 6, await txt('.cresult__barra'));
    await buscar('milk'); ok('Busca por produto ("milk")', (await nomesCards()).join() === 'Milkshake');
    await buscar('pistache'); ok('Busca por sabor ("pistache") → produtos compatíveis', (await n('.pgrid .pcard')) === 5 && (await n('.cresult__sabor')) === 1, (await nomesCards()).join(', '));
    await buscar('acai'); ok('Busca sem acento ("acai")', (await nomesCards()).includes('Açaí no copo'));
    await buscar('xyz'); ok('Estado sem resultados', (await n('.cvazio')) === 1);
    await page.click('.cvazio__btn'); await esperar(); ok('Limpar filtros', (await n('.pgrid .pcard')) === 6);
    await page.locator('.cfiltros .cchip', { hasText: 'Sorvetes' }).click(); await esperar();
    ok('Filtro de categoria Sorvetes', (await n('.pgrid .pcard')) === 3 && page.url().includes('cat=sorvetes'), page.url());
    await page.click('.cresult__limpar'); await esperar();

    // Detalhe e montagem
    await buscar('pistache');
    await page.locator('.pcard', { hasText: 'Sorvete no copo' }).locator('.pcard__btn').click(); await esperar();
    ok('Cardápio → detalhe com endereço próprio', (await n('.det')) === 1 && page.url().includes('produto=copo'), page.url());
    ok('Detalhe preserva o sabor buscado', (await page.locator('.det__cfg .sabor-op--sel .sabor-op__nome').allInnerTexts()).join() === 'Pistache');
    ok('Detalhe sem tamanhos ou complementos inventados', (await n('.det__cfg .opcoes')) === 0 && (await txt('.det__apres')).includes('cotação'));
    await escolherSabor('Pistache');
    ok('Botão bloqueado sem sabor', (await page.locator('.det__cta .cfg__add').getAttribute('aria-disabled')) === 'true' && (await txt('.det__cta .cfg__falta')).includes('1 sabor'));
    await page.click('.det__cta .cfg__add', { force: true }); await esperar();
    ok('Bloqueado não adiciona', (await contador()) === 0);
    await escolherSabor('Morango Fresco'); await escolherSabor('Pistache');
    await page.click('.det__cta .passo button[aria-label="Mais uma unidade"]'); await esperar();
    await page.click('.det__cta .cfg__add'); await esperar();
    ok('Adiciona produto configurado (quantidade 2)', (await contador()) === 2);
    ok('Aviso de item adicionado', (await n('.aviso-carrinho.aviso--visivel')) === 1, await txt('.aviso-carrinho'));
    ok('Detalhe continua aberto e a montagem reinicia', (await n('.det')) === 1 && (await n('.det__cfg .sabor-op--sel')) === 0);
    await escolherSabor('Pistache'); await escolherSabor('Morango Fresco'); await page.click('.det__cta .cfg__add'); await esperar();
    ok('Configuração idêntica (ordem diferente) agrupa', (await contador()) === 3);
    await escolherSabor('Limão'); await page.click('.det__cta .cfg__add'); await esperar();
    ok('Configuração diferente fica separada', (await contador()) === 4);
    await page.click('.det__voltar'); await esperar();
    ok('Voltar ao cardápio', (await n('.det')) === 0 && !page.url().includes('produto='), page.url());
    await page.goBack(); await esperar();
    ok('Voltar do navegador reabre o produto', (await n('.det')) === 1 && page.url().includes('produto=copo'), page.url());
    await page.goForward(); await esperar();

    // Montagem rápida pelo "+"
    await page.click('.cresult__limpar').catch(() => {}); await esperar();
    await page.locator('.pcard', { hasText: 'Açaí no copo' }).locator('.pcard__mais').click(); await esperar();
    ok('"+" abre a montagem no painel (açaí com sabor definido)', (await n('.cfg.aberta')) === 1 && (await n('.cfg.aberta .sabor-fixo')) === 1);
    await page.click('.cfg.aberta .cfg__add'); await esperar();
    ok('Açaí entra no carrinho', (await contador()) === 5);

    // Carrinho
    await page.click('[data-abre-carrinho]'); await page.waitForTimeout(300);
    ok('Carrinho abre e trava a rolagem', (await n('.gav.aberta')) === 1 && await page.evaluate(() => document.documentElement.classList.contains('loja-travada')));
    ok('Foco vai para o fechar', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('gav__fecha')));
    ok('Item mostra o resumo das opções', (await txt('.gav__item')).includes('Morango Fresco e Pistache'), await txt('.gav__item .gav__det'));
    await page.locator('.gav__item').first().locator('.gav__editar').click(); await esperar();
    ok('Editar reabre a montagem com as escolhas', (await n('.cfg.aberta')) === 1 && (await n('.cfg.aberta .sabor-op--sel')) === 2);
    await escolherSabor('Chocolate'); await page.click('.cfg.aberta .cfg__add'); await page.locator('.gav.aberta .gav__item').first().waitFor({ state: 'visible' }); await page.waitForTimeout(400);
    const dets = await page.locator('.gav__item .gav__det').allInnerTexts();
    ok('Edição altera só aquele item', dets.length === 3 && dets[0].includes('Chocolate') && !dets[1].includes('Chocolate'), dets.join(' | '));
    await page.locator('.gav__item').nth(1).locator('.passo button[aria-label^="Mais um"]').click(); await esperar();
    ok('Alterar quantidade', (await contador()) === 6);
    ok('Quantidade 1: "−" desativado', await page.locator('.gav__item').nth(2).locator('.passo button').first().isDisabled());
    await page.locator('.gav__item').nth(2).locator('.gav__rem').click(); await esperar();
    ok('Remover', (await n('.gav__item')) === 2 && (await n('.gav__desfazer')) === 1);
    await page.click('.gav__desfazer button'); await esperar();
    ok('Desfazer', (await n('.gav__item')) === 3);
    await page.click('.gav__vermsg'); await esperar();
    ok('Prévia da mensagem', (await n('.comanda .comanda__lista li')) === 3);
    const href = await page.locator('.gav__enviar').getAttribute('href');
    const msg = decodeURIComponent((href.split('?text=')[1] || ''));
    ok('Link do WhatsApp oficial (não aberto)', href.startsWith('https://wa.me/5511989582586?text='));
    ok('Mensagem estruturada, sem preços', msg.startsWith('Olá, CreamCherry! Gostaria de uma cotação') && msg.includes('1. Sorvete no copo') && msg.includes('• Quantidade: 3') && !/R\$|preço/i.test(msg), msg.replace(/\n/g, ' ⏎ '));
    ok('Mensagem pede tamanhos, valores e disponibilidade', /tamanhos, os valores e a disponibilidade\?$/.test(msg));

    // Persistência e outra aba
    await page.reload({ waitUntil: 'networkidle' });
    ok('Persistência (recarregar mantém o carrinho)', (await contador()) === 6);
    const aba2 = await ctx.newPage(); await aba2.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
    await page.click('[data-abre-carrinho]'); await esperar();
    await page.locator('.gav__item').nth(2).locator('.gav__rem').click(); await page.waitForTimeout(400);
    const c2 = await aba2.locator('.cabecalho__contador').innerText();
    ok('Sincronização entre abas', c2 === '5', c2);
    await aba2.close();
    await page.click('.gav__limpar'); await esperar();
    ok('Confirmação antes de limpar', (await n('.gav__confirma')) === 1);
    await page.click('.gav__confirma .sim'); await esperar();
    ok('Limpar', (await contador()) === 0 && (await n('.gav__vazio')) === 1);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    ok('Esc fecha e o foco volta ao botão do carrinho', (await n('.gav.aberta')) === 0 && await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-abre-carrinho')));

    // Dados antigos ou corrompidos
    await page.evaluate(() => localStorage.setItem('creamcherry.carrinho', JSON.stringify({ v: 1, itens: [{ id: 'morango', qtd: 2 }] })));
    await page.reload({ waitUntil: 'networkidle' });
    ok('Formato antigo (só sabores) é descartado', (await contador()) === 0);
    await page.evaluate(() => localStorage.setItem('creamcherry.carrinho', '{x'));
    await page.reload({ waitUntil: 'networkidle' });
    ok('Dado corrompido não quebra', (await contador()) === 0 && (await n('.pgrid .pcard')) === 6);

    // Endereços diretos
    await page.goto(`${BASE}/pages/cardapio.html?produto=acai`, { waitUntil: 'networkidle' });
    ok('Endereço direto do produto (?produto=acai)', (await txt('.det__nome')) === 'Açaí no copo');
    await page.goto(`${BASE}/pages/cardapio.html?cat=acai`, { waitUntil: 'networkidle' });
    ok('Endereço com categoria (?cat=acai)', (await n('.pgrid .pcard')) === 1);
    await page.goto(`${BASE}/pages/cardapio.html?linha=gelattos`, { waitUntil: 'networkidle' });
    ok('Links antigos de linha (?linha=gelattos)', (await n('.sgrid .stile')) === 4);
    const ficha = await page.locator('.stile__ficha').first().getAttribute('href');
    const r = await page.request.get(new URL(ficha, page.url()).href);
    ok('"Ver ficha" leva à ficha do sabor', r.ok(), ficha);
    await page.locator('.det__compartilhar').count();

    // Home
    await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
    await page.locator('.p1 [data-loja-sabor="pistache"]').click(); await esperar();
    ok('Sabores populares → escolha de produto compatível', (await n('.cfg.aberta .esc-prod')) === 5);
    await page.locator('.cfg.aberta .esc-prod', { hasText: 'Milkshake' }).click(); await esperar();
    ok('Sabor vem marcado no produto', (await page.locator('.cfg.aberta .sabor-op--sel .sabor-op__nome').allInnerTexts()).join() === 'Pistache');
    await page.click('.cfg.aberta .cfg__add'); await esperar();
    ok('Produto entra pela Home', (await contador()) === 1);
    await page.locator('.p2 li:not([inert]) [data-loja-produto="acai_power"]').first().click(); await esperar();
    ok('Produtos favoritos: açaí abre a montagem', (await txt('.cfg.aberta .cfg__nome')) === 'Açaí no copo');
    await page.click('.cfg.aberta .cfg__fecha'); await esperar();
    ok('Fechar não adiciona nada', (await contador()) === 1 && (await n('.cfg.aberta')) === 0);
    await page.locator('#car-sabores ~ *').count();
    await page.click('[data-car-prox="car-sabores"]');
    ok('Carrossel avança', (await page.locator('#car-sabores').getAttribute('style')).includes('--i: 1'));

    ok('Sem erros no console', problemas.length === 0, problemas.join(' | '));
    await ctx.close(); await navegador.close();
    for (const x of res) console.log(`${x.ok ? 'OK   ' : 'FALHA'} [${nomeNav}] ${x.nome}${x.extra && !x.ok ? ' — ' + x.extra : ''}`);
    console.log(`\n${nomeNav}: ${res.filter(x => x.ok).length} de ${res.length} verificações passaram.`);
    todos.push(...res.map(x => ({ navegador: nomeNav, ...x })));
  }
  gravar('jornada.json', todos);
  servidor.close();
  process.exitCode = todos.every(x => x.ok) ? 0 : 1;
})();
