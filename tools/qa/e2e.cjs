// Testes de layout e funcionais em Chromium (Chrome instalado), Firefox e WebKit.
// Uso: node tools/qa/e2e.cjs [--navegador=chromium] [--so=layout|funcional] [--filtro=texto]
'use strict';
const assert = require('node:assert/strict');
const { BASE, config, PAGINAS, NAVEGADORES, contexto, vigiar, percorrer, subirServidor, gravar } = require('./comum.cjs');

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const LARGURAS = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
const navegadores = args.navegador ? args.navegador.split(',') : Object.keys(NAVEGADORES);

/* ───────── Layout ───────── */
const medirLayout = () => {
  const cw = document.documentElement.clientWidth;
  const nome = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const visivel = e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('[hidden], dialog:not([open]), .so-leitor, .armadilha'); };
  const contido = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
  const todos = [...document.body.querySelectorAll('*')].filter(visivel);

  // Elementos que ultrapassam a janela sem estar em área recortada ou rolável (recortes decorativos não contam).
  const estouro = todos.filter(e => { const r = e.getBoundingClientRect(); return (r.right > cw + 1 || r.left < -1) && !contido(e) && !e.matches('.pular'); }).map(nome);
  // Texto cortado: caixas com recorte cujo conteúdo textual é maior que a caixa.
  const cortado = todos.filter(e => { const s = getComputedStyle(e); return s.overflowX === 'hidden' && e.scrollWidth > e.clientWidth + 2 && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); }).map(nome);
  // Texto de botões, títulos e rótulos maior que a própria caixa.
  const apertado = todos.filter(e => e.matches('h1,h2,h3,h4,.btn,.chip,label,legend,summary') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(nome);
  const imagens = [...document.images].filter(i => visivel(i) && i.complete && i.naturalWidth === 0).map(i => i.currentSrc || i.src);
  // WCAG 2.2 AA (2.5.8): alvos de ao menos 24×24; links dentro de frases são exceção.
  const interativos = todos.filter(e => e.matches('a[href],button,input:not([type=hidden]),select,textarea,summary'));
  const alvo = e => { if (e.matches('input[type=checkbox],input[type=radio]')) { const l = e.closest('label') || document.querySelector(`label[for="${e.id}"]`); if (l) return l.getBoundingClientRect(); } if (e.matches('a') && e.closest('.produto__nome')) return e.closest('.produto').getBoundingClientRect(); return e.getBoundingClientRect(); };
  const emFrase = e => e.matches('a') && getComputedStyle(e).display === 'inline' && e.parentElement && e.parentElement.textContent.trim().length > e.textContent.trim().length + 8;
  const pequenos = interativos.filter(e => { const r = alvo(e); return !emFrase(e) && !e.matches('.pular') && (r.width < 24 || r.height < 24); }).map(e => `${nome(e)} ${Math.round(alvo(e).width)}×${Math.round(alvo(e).height)} “${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}”`);
  return { rolagem: document.documentElement.scrollWidth - cw, estouro: [...new Set(estouro)].slice(0, 8), cortado: [...new Set(cortado)].slice(0, 8), apertado: [...new Set(apertado)].slice(0, 8), imagens, pequenos: [...new Set(pequenos)].slice(0, 12) };
};

async function layout(navegador, nome, resultados) {
  const larguras = nome === 'chromium' ? LARGURAS : [375, 768, 1440];
  for (const largura of larguras) {
    const movel = largura < 768;
    const { ctx } = await contexto(navegador, { viewport: { width: largura, height: movel ? 760 : 900 }, ...(movel && nome !== 'firefox' ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    const problemas = vigiar(page);
    let falhas = 0;
    for (const arquivo of PAGINAS) {
      problemas.length = 0;
      await page.goto(`${BASE}/${arquivo}`, { waitUntil: 'load' });
      await percorrer(page);
      const m = await page.evaluate(medirLayout);
      const detalhes = [...problemas];
      if (m.rolagem > 0) detalhes.push(`rolagem horizontal de ${m.rolagem}px`);
      for (const [k, rotulo] of [['estouro', 'ultrapassa a janela'], ['cortado', 'texto cortado'], ['apertado', 'texto maior que a caixa'], ['imagens', 'imagem quebrada'], ['pequenos', 'alvo menor que 24px']]) if (m[k].length) detalhes.push(`${rotulo}: ${m[k].join(' | ')}`);
      if (detalhes.length) falhas++;
      resultados.push({ grupo: 'layout', navegador: nome, caso: `${arquivo} @${largura}`, ok: !detalhes.length, detalhe: detalhes.join('\n    ') });
    }
    console.log(`  ${nome} ${largura}px: ${PAGINAS.length - falhas}/${PAGINAS.length} páginas sem problemas`);
    await ctx.close();
  }
}

/* ───────── Funcionais ───────── */
const testes = [];
const teste = (nome, fn, opcoes = {}) => testes.push({ nome, fn, opcoes });
const ir = (page, caminho) => page.goto(`${BASE}/${caminho}`, { waitUntil: 'load' });
const movel = { viewport: { width: 390, height: 760 } };
const produtos = page => page.locator('.pgrid .pcard').count();
const ate = async (fn, msg, ms = 4000) => { const fim = Date.now() + ms; for (;;) { if (await fn()) return; if (Date.now() > fim) assert.fail(msg); await new Promise(r => setTimeout(r, 60)); } };

teste('menu móvel abre, prende o foco, fecha com Esc e devolve o foco', async ({ page }) => {
  await ir(page, 'index.html');
  const botao = page.locator('[data-abre-menu]');
  await botao.click();
  assert.equal(await page.locator('#menu').evaluate(d => d.open), true);
  assert.equal(await botao.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.evaluate(() => !!document.activeElement.closest('#menu')), true, 'foco fora do menu');
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest('#menu')), true, 'foco escapou do menu para a página'); }
  await page.keyboard.press('Escape');
  await ate(async () => (await botao.getAttribute('aria-expanded')) === 'false', 'menu não fechou');
  assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-abre-menu')), true, 'foco não voltou ao botão');
}, movel);

teste('menu móvel navega e o botão de fechar funciona', async ({ page }) => {
  await ir(page, 'index.html');
  await page.click('[data-abre-menu]');
  await page.click('[data-fecha-menu]');
  assert.equal(await page.locator('#menu').evaluate(d => d.open), false);
  await page.click('[data-abre-menu]');
  await page.locator('#menu a', { hasText: 'Cardápio' }).first().click();
  await page.waitForURL(/cardapio\.html/);
}, movel);

teste('link de pular conteúdo é o primeiro foco e fica visível', async ({ page, navegador }) => {
  await ir(page, 'index.html');
  // O WebKit, como o Safari, não leva Tab a links por padrão: ali conferimos a ordem no documento.
  if (navegador === 'webkit') {
    assert.equal(await page.evaluate(() => document.querySelector('a[href],button,input,summary').getAttribute('href')), '#conteudo');
    await page.locator('.pular').focus();
  } else await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#conteudo');
  await ate(async () => page.locator('.pular').evaluate(a => a.getBoundingClientRect().top >= 0), 'link de pular continua fora da tela');
});

teste('sabores populares: o nome leva à ficha e o "+" abre a escolha de produto', async ({ page }) => {
  await ir(page, 'index.html');
  assert.equal(await page.locator('.p1 .sabor').count(), 16);
  await page.locator('.p1 .sabor__nome a', { hasText: 'Chocolate' }).click();
  await page.waitForURL(/sabores\/chocolate\.html/);
  await ir(page, 'index.html');
  await page.locator('.p1 [data-loja-sabor="chocolate"]').click();
  await ate(async () => (await page.locator('.cfg.aberta .esc-prod').count()) > 0, 'a escolha de produto não abriu');
});
teste('cardápio: 6 produtos, busca sem acento, contagem e URL', async ({ page }) => {
  await ir(page, 'pages/cardapio.html');
  assert.equal(await produtos(page), 6);
  await page.fill('#cbusca', 'acai');
  await ate(async () => (await produtos(page)) === 1, 'busca por “acai” deveria achar 1 produto');
  assert.match(page.url(), /q=acai/);
  assert.match(await page.textContent('.cresult__barra'), /^1 produto/);
});
teste('cardápio: categoria, sabor, estado vazio e limpeza', async ({ page }) => {
  await ir(page, 'pages/cardapio.html');
  await page.locator('.cfiltros .cchip', { hasText: 'Milkshakes' }).click();
  await ate(async () => (await produtos(page)) === 1, 'categoria Milkshakes');
  assert.match(page.url(), /cat=milkshakes/);
  await page.fill('#cbusca', 'zzzz');
  await ate(async () => page.locator('.cvazio').isVisible(), 'estado vazio não apareceu');
  await page.click('.cvazio__btn');
  await ate(async () => (await produtos(page)) === 6, 'limpar deveria mostrar os 6 produtos');
  await page.locator('.csabores .cchip', { hasText: 'Gelattos' }).click();
  await ate(async () => (await page.locator('.sgrid .stile').count()) === 4, 'linha Gelattos na seção de sabores');
}, movel);
teste('cardápio: links antigos ?cat=, ?linha= e ?perfil= continuam funcionando', async ({ page }) => {
  await ir(page, 'pages/cardapio.html?cat=gelattos');
  assert.equal(await page.locator('.sgrid .stile').count(), 4, '?cat=gelattos (linha) filtra os sabores');
  assert.equal(await produtos(page), 6);
  await ir(page, 'pages/cardapio.html?cat=veganos');
  assert.equal(await produtos(page), 6, 'categoria inexistente mostra todos os produtos');
  await ir(page, 'pages/cardapio.html?perfil=refrescantes');
  const n = await page.locator('.sgrid .stile').count();
  assert.ok(n > 0 && n < 16, 'perfil filtra os sabores: ' + n);
  await ir(page, 'pages/cardapio.html?cat=acai');
  assert.equal(await produtos(page), 1);
});
teste('cardápio: humor filtra os sabores e o sabor abre a escolha de produto', async ({ page }) => {
  await ir(page, 'pages/cardapio.html');
  await page.locator('.csabores .cchip', { hasText: 'Intensos' }).click();
  await ate(async () => (await page.locator('.sgrid .stile').count()) < 16, 'humor não filtrou');
  await page.locator('.sgrid .stile__btn').first().click();
  await ate(async () => (await page.locator('.cfg.aberta .esc-prod').count()) > 0, 'a escolha de produto não abriu');
});
teste('cardápio sem JavaScript mostra os produtos e os 16 sabores com link para as fichas', async ({ page }) => {
  await ir(page, 'pages/cardapio.html');
  assert.equal(await page.locator('.pgrid .pcard').count(), 6);
  assert.equal(await page.locator('.pgrid a.pcard__btn[href*="produto="]').count(), 6);
  assert.equal(await page.locator('.sgrid a[href*="sabores/"]').count(), 16);
  assert.equal(await page.locator('.cabecalho__carrinho').isVisible(), false, 'carrinho não aparece sem JavaScript');
}, { javaScriptEnabled: false });
teste('sem JavaScript a navegação principal fica disponível no celular', async ({ page }) => {
  await ir(page, 'index.html');
  assert.equal(await page.locator('.cabecalho a', { hasText: 'Cardápio' }).first().isVisible(), true);
}, { ...movel, javaScriptEnabled: false });

teste('ficha de sabor: pedido pelo WhatsApp leva o nome do sabor', async ({ page }) => {
  await ir(page, 'pages/sabores/pistache.html');
  const href = await page.locator('.ficha a[data-canal="whatsapp"]').getAttribute('href');
  assert.ok(href.startsWith(`https://wa.me/${config.whatsapp}`));
  assert.match(decodeURIComponent(href), /o sabor Pistache|Pistache/);
  for (const canal of ['keeta', '99food']) assert.equal(await page.locator(`.ficha a[data-canal="${canal}"]`).count(), 1, canal);
  assert.equal(await page.locator('.ficha a[data-canal="ifood"]').count(), 0, 'o iFood não é mais canal');
});

teste('ajuda: busca, assunto, estado vazio e âncora de pergunta', async ({ page }) => {
  await ir(page, 'pages/suporte.html');
  const total = await page.locator('[data-grupo-faq] details').count();
  await page.fill('#busca-faq', 'alerg');
  await ate(async () => { const n = await page.locator('[data-grupo-faq] details:visible').count(); return n > 0 && n < total; }, 'busca não filtrou');
  await page.fill('#busca-faq', 'qwxz');
  await ate(async () => page.locator('[data-faq-vazio]').isVisible(), 'sem estado vazio');
  await page.click('.aj-vazio [data-faq-limpar]');
  await ate(async () => (await page.locator('[data-grupo-faq] details:visible').count()) === total, 'limpar não restaurou');
  await page.click('[data-assunto="atacado"]');
  assert.equal(await page.locator('[data-grupo-faq]:visible').count(), 1);
  await ir(page, 'index.html');
  await ir(page, 'pages/suporte.html#gelatto');
  assert.equal(await page.locator('#gelatto').evaluate(d => d.open), true);
});

const preencherContato = async page => {
  await page.fill('#formName', 'Pessoa de Teste');
  await page.fill('#formEmail', 'teste@exemplo.test');
  await page.selectOption('#formSubject', { index: 1 });
  await page.fill('#formMessage', 'Mensagem de teste automatizado.');
};
const enviar = (page, tipo) => page.click(`form[data-form="${tipo}"] button[type="submit"]`);
const aviso = (page, tipo) => page.locator(`form[data-form="${tipo}"] [data-status]`);

teste('hero: título novo, contagem dos sabores do cardápio e botões para o cardápio', async ({ page }) => {
  for (const [largura, altura] of [[320, 640], [360, 780], [390, 844], [834, 1112], [1024, 700], [1280, 680], [1920, 1080]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await ir(page, 'index.html');
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const um = s => document.querySelector(s), texto = e => e.textContent.replace(/\s+/g, ' ').trim();
      const conta = um('.heroi__placa p').getBoundingClientRect(), botao = um('.heroi__placa .btn').getBoundingClientRect();
      return { titulo: texto(um('#heroi-titulo')), placa: texto(um('.heroi__placa p')), botao: texto(um('.heroi__placa .btn')), destino: um('.heroi__placa .btn').getAttribute('href'),
        cta: texto(um('.heroi__pe .btn')), ctaDestino: um('.heroi__pe .btn').getAttribute('href'), mesmaLinha: botao.top < conta.bottom && botao.bottom > conta.top,
        semFaixa: !um('.faixa-pedido'), foto: um('.heroi__foto').alt };
    });
    const onde = `${largura}×${altura}`;
    assert.equal(m.titulo, 'A felicidade tem muitos sabores.', onde);
    assert.equal(m.placa, '16 Sabores no cardápio', onde);
    assert.match(m.botao, /^Saiba mais/, onde);
    assert.match(m.destino, /pages\/cardapio\.html$/, onde);
    assert.match(m.cta, /^Cardápio/, onde);
    assert.match(m.ctaDestino, /pages\/cardapio\.html$/, onde);
    assert.ok(m.mesmaLinha, onde + ': o botão da placa caiu para outra linha');
    assert.ok(m.semFaixa, onde + ': a faixa de delivery abaixo da hero foi removida na V2.2.0');
    assert.match(m.foto, /Dois potes/, onde);
  }
});
teste('logotipo: versão oficial por fundo no cabeçalho, no menu, no rodapé e nos metadados', async ({ page }) => {
  for (const pagina of ['index.html', 'pages/sobre.html', 'pages/cardapio.html', 'pages/sabores/pistache.html', '404.html']) {
    await ir(page, pagina);
    for (const [onde, versao] of [['.marca img', 'vermelho'], ['.menu__topo img', 'branco'], ['.rodape__marca img', 'branco']]) {
      const img = page.locator(onde);
      assert.ok((await img.getAttribute('src')).endsWith(`images/marca/creamcherry-${versao}.svg`), `${pagina} ${onde}`);
      assert.match(await img.getAttribute('alt'), /^CreamCherry/, `${pagina} ${onde}`);
    }
    // carregou e mantém a proporção do desenho (1775 × 411)
    const m = await page.locator('.marca img').evaluate(async i => { await i.decode(); const r = i.getBoundingClientRect(); return { natural: i.naturalWidth, razao: r.width / r.height }; });
    assert.ok(m.natural > 0 && Math.abs(m.razao - 1775 / 411) < .05, `${pagina}: logotipo distorcido ou ausente ${JSON.stringify(m)}`);
    const html = await page.content();
    assert.ok(!html.includes('images/logos/'), pagina + ': ainda usa o logotipo anterior');
    assert.ok((await page.locator('meta[property="og:image"]').getAttribute('content')).endsWith('/images/og-creamcherry-2026.jpg'), pagina);
    assert.ok((await page.locator('link[rel="icon"]').first().getAttribute('href')).includes('favicon'), pagina);
  }
  await ir(page, 'index.html');
  const dados = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(' ');
  assert.ok(dados.includes('/images/marca/creamcherry-vermelho-640.png'), 'dados estruturados');
  for (const arquivo of ['images/marca/creamcherry-vermelho-640.png', 'images/og-creamcherry-2026.jpg', 'images/marca/creamcherry-branco.svg']) assert.equal((await page.request.get(new URL(arquivo, page.url()).href)).status(), 200, arquivo);
  await ir(page, 'pages/sobre.html');
  assert.ok((await page.locator('.sb-manif__assina img').getAttribute('src')).endsWith('creamcherry-branco.svg'));
});

teste('logotipo: tamanho da V2.2.0 no cabeçalho (cerca de 15% menor), sem encostar no que vem depois; favicons transparentes', async ({ page }) => {
  // V2.2.0: logotipo reduzido por decisão aprovada e carrinho ao lado da lupa. Piso: 153 px (180 − 15%) a partir de 390 px; 130 px abaixo disso.
  for (const largura of [320, 360, 390, 600, 1024, 1184, 1280, 1920]) {
    await page.setViewportSize({ width: largura, height: 800 });
    await ir(page, 'index.html');
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const logo = document.querySelector('.marca img').getBoundingClientRect();
      const vizinhos = [...document.querySelectorAll('.cabecalho__interno > *')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.left >= logo.right - 1);
      return { largura: logo.width, folga: Math.min(...vizinhos.map(r => r.left)) - logo.right, rolagem: document.documentElement.scrollWidth - innerWidth };
    });
    assert.ok(m.largura >= (largura >= 390 ? 153 : 130), `${largura}: logotipo com ${Math.round(m.largura)} px`);
    assert.ok(m.folga >= 8 && m.rolagem <= 0, `${largura}: folga ${Math.round(m.folga)} px, rolagem ${m.rolagem}`);
  }
  for (const arquivo of ['images/favicon-32.png', 'images/favicon-192.png']) {
    const cantos = await page.evaluate(async src => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      return [[0, 0], [img.width - 1, 0], [0, img.height - 1], [img.width - 1, img.height - 1]].map(([a, b]) => x.getImageData(a, b, 1, 1).data[3]);
    }, arquivo);
    assert.deepEqual(cantos, [0, 0, 0, 0], arquivo + ': cantos opacos');
  }
});
teste('favicon: transparente em 16, 32 e 48 px, igual na raiz e com versão que renova o cache', async ({ page }) => {
  await ir(page, 'index.html');
  const icones = await page.evaluate(() => [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(l => ({ rel: l.rel, href: l.href })));
  assert.equal(icones.length, 4, 'quatro ícones declarados');
  for (const { href } of icones) assert.match(href, /\?v=\d{8}$/, href + ': sem versão para renovar o cache');
  const m = await page.evaluate(async lista => {
    const pixels = async blob => {
      const img = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, img.width, img.height).data;
      let escurosOpacos = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 60 && d[i + 1] < 60 && d[i + 2] < 60) escurosOpacos++;
      const canto = (a, b) => [...d.slice((b * img.width + a) * 4, (b * img.width + a) * 4 + 4)];
      return { lado: img.width, cantos: [canto(0, 0), canto(img.width - 1, 0), canto(0, img.height - 1), canto(img.width - 1, img.height - 1)], escurosOpacos };
    };
    const saida = {};
    for (const { href } of lista) {
      const b = await (await fetch(href, { cache: 'no-store' })).blob();
      if (href.includes('.ico')) {
        const v = new DataView(await b.arrayBuffer()), n = v.getUint16(4, true);
        saida.ico = [];
        for (let i = 0; i < n; i++) { const o = 6 + 16 * i; saida.ico.push(await pixels(b.slice(v.getUint32(o + 12, true), v.getUint32(o + 12, true) + v.getUint32(o + 8, true), 'image/png'))); }
      } else saida[href.split('/').pop().split('?')[0]] = await pixels(b);
    }
    return saida;
  }, icones);
  assert.deepEqual(m.ico.map(e => e.lado), [16, 32, 48], 'o .ico traz 16, 32 e 48 px');
  for (const e of [...m.ico, m['favicon-32.png'], m['favicon-192.png']]) {
    assert.ok(e.cantos.every(c => c[3] === 0), `${e.lado} px: cantos não transparentes ${JSON.stringify(e.cantos)}`);
    assert.equal(e.escurosOpacos, 0, `${e.lado} px: pixels pretos opacos`);
  }
  // Tela inicial do iPhone: fundo vermelho da marca, nunca preto.
  assert.ok(m['favicon-180.png'].cantos.every(c => c[3] === 255 && c[0] > 150 && c[1] < 60), 'ícone do iPhone sem o fundo vermelho');
  assert.equal(m['favicon-180.png'].escurosOpacos, 0, 'ícone do iPhone com pixels pretos');
  // /favicon.ico é lido fora da página: o isolamento de rede do navegador não deixa a página buscá-lo.
  const raiz = await page.request.get(`${BASE}/favicon.ico`), ico = await page.request.get(icones.find(i => i.href.includes('.ico')).href);
  assert.equal(raiz.status(), 200, '/favicon.ico ausente');
  assert.ok((await raiz.body()).equals(await ico.body()), '/favicon.ico diferente de images/favicon.ico');
});

teste('imagens: sem etiquetas sobre as fotos e uma única observação no rodapé', async ({ page }) => {
  for (const pagina of PAGINAS) {
    await ir(page, pagina);
    const m = await page.evaluate(() => {
      const visivel = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const textos = [...document.querySelectorAll('main *')].filter(e => e.childElementCount === 0 && /^\s*imagens? (meramente )?ilustrativas?/i.test(e.textContent) && visivel(e)).map(e => e.textContent.trim().slice(0, 60));
      const rodape = [...document.querySelectorAll('.rodape *')].filter(e => e.childElementCount === 0 && e.textContent.trim() === 'Imagens meramente ilustrativas.');
      return { textos, rodape: rodape.length, etiquetas: document.querySelectorAll('.etiqueta, main figcaption').length, semAlt: [...document.querySelectorAll('main img')].filter(i => !i.hasAttribute('alt')).length };
    });
    assert.deepEqual(m.textos, [], pagina + ': texto de imagem ilustrativa no conteúdo');
    assert.equal(m.etiquetas, 0, pagina + ': etiqueta ou legenda sobre foto');
    assert.equal(m.rodape, 1, pagina + ': falta a observação no rodapé');
    assert.equal(m.semAlt, 0, pagina + ': imagem sem texto alternativo');
  }
});

teste('canais de pedido: só Keeta, 99Food e WhatsApp, sem iFood e sem espaço vazio', async ({ page }) => {
  for (const pagina of PAGINAS) {
    await ir(page, pagina);
    const html = await page.content();
    assert.ok(!/ifood/i.test(html), pagina + ': ainda cita o iFood');
    for (const href of await page.locator('a[data-canal="keeta"]').evaluateAll(as => as.map(a => a.href))) assert.equal(href, config.delivery.keeta, pagina + ': link da Keeta desatualizado');
  }
  assert.ok(!/ifood/i.test(await (await page.request.get(new URL('js/busca-indice.json', page.url()).href)).text()), 'o índice da busca ainda cita o iFood');
  for (const [largura, altura] of [[320, 640], [390, 844], [834, 1112], [1280, 800], [1920, 1080]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await ir(page, 'index.html');
    assert.deepEqual(await page.locator('.amarelo__canais a[data-canal]').evaluateAll(as => as.map(a => a.dataset.canal)), ['keeta', '99food', 'whatsapp'], largura + ': faixa amarela');
  }
});
// Posição real na tela da faixa de favoritos: a 6.ª forma (de 20) e o comprimento de uma volta (cinco formas).
const faseFav = page => page.locator('#car-favoritos').evaluate(c => { const l = [...c.querySelectorAll('.car__faixa > li')]; return { x: l[5].getBoundingClientRect().left, v: l[10].offsetLeft - l[5].offsetLeft, t: performance.now() }; });
// Deslocamento entre duas leituras, descontando a troca invisível por uma volta equivalente (mesma imagem).
const andou = (a, b) => { const v = a.v; let d = (a.x - b.x) % v; if (d > v / 2) d -= v; if (d < -v / 2) d += v; return d; };
// Caixa de uma forma inteira dentro da janela (as ativas incluem uma de cada lado, ainda fora da tela).
const formaVisivel = page => page.locator('#car-favoritos').evaluate(c => { const j = c.querySelector('.car__janela').getBoundingClientRect(); const r = [...c.querySelectorAll('.car__faixa > li')].map(li => li.getBoundingClientRect()).find(r => r.left >= j.left + 20 && r.right <= j.right - 20); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
// Gesto de toque real (Chromium): touchStart, movimentos e touchEnd pelo protocolo de entrada do navegador.
const deslizar = async (page, ctx, de, para, { passos = 12, soltar = true } = {}) => {
  const cdp = page._cdp || (page._cdp = await ctx.newCDPSession(page));
  const pt = p => [{ x: Math.round(p.x), y: Math.round(p.y), id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(de) });
  for (let k = 1; k <= passos; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt({ x: de.x + (para.x - de.x) * k / passos, y: de.y + (para.y - de.y) * k / passos }) }); await page.waitForTimeout(16); }
  if (soltar) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return cdp;
};
teste('produtos favoritos (V2.3.2): a faixa anda em movimento linear contínuo, em loop, e Play/Pause, setas, hover e teclado se comportam', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); // a suíte usa "reduzir movimento" por padrão
  await ir(page, 'index.html');
  const car = page.locator('#car-favoritos');
  await car.scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  assert.equal(await page.locator('#car-favoritos li').count(), 20);
  assert.equal(await page.locator('.v23-fav__cel').isVisible(), false, 'no desktop o controle de pausa fica só no cabeçalho da seção');
  await page.waitForTimeout(1200);
  // velocidade constante, sem paradas: 12 leituras da posição real na tela, a cada 250 ms
  const passos = [];
  let a = await faseFav(page); const t0 = a.t;
  for (let k = 0; k < 12; k++) { await page.waitForTimeout(250); const b = await faseFav(page); passos.push(andou(a, b)); a = b; }
  const vel = passos.reduce((s, d) => s + d, 0) / ((a.t - t0) / 1000); // tempo medido pelo relógio da página
  assert.ok(vel >= 25 && vel <= 40, 'velocidade fora de 25–40 px/s: ' + vel.toFixed(1));
  assert.ok(passos.every(d => d > 3), 'a faixa parou entre leituras: ' + passos.map(d => d.toFixed(1)).join(' '));
  // seta: vai suavemente à próxima forma (mais que o movimento normal) e a faixa continua andando depois
  let p0 = await faseFav(page);
  await page.click('[data-car-prox="car-favoritos"]'); await page.mouse.move(2, 2);
  await page.waitForTimeout(900);
  let p1 = await faseFav(page);
  assert.ok(andou(p0, p1) > 60, 'a seta não avançou uma forma: ' + andou(p0, p1).toFixed(1));
  await page.waitForTimeout(1500);
  assert.ok(andou(p1, await faseFav(page)) > 15, 'depois da seta, a faixa não voltou a andar');
  p0 = await faseFav(page);
  await page.click('[data-car-ant="car-favoritos"]'); await page.mouse.move(2, 2);
  await page.waitForTimeout(900);
  assert.ok(andou(p0, await faseFav(page)) < -60, 'a seta de voltar não recuou');
  assert.equal(await page.locator('#car-favoritos li:not([inert])').evaluateAll(l => { const j = l[0].closest('.car__janela').getBoundingClientRect(); const fora = l.filter(li => { const r = li.getBoundingClientRect(); return r.right <= j.left || r.left >= j.right; }); return fora.length <= 2 && l.length <= 9; }), true, 'só as formas visíveis (e uma de cada lado) ficam ativas');
  // Play/Pause: para na hora, mantém a posição e retoma do mesmo ponto, sem salto
  const pausa = page.locator('.cab--p2 [data-car-pausa]');
  await pausa.click(); await page.mouse.move(2, 2);
  assert.equal(await pausa.getAttribute('aria-pressed'), 'true');
  assert.ok(await pausa.locator('.car-pausa__play').isVisible(), 'pausado: o botão mostra "reproduzir"');
  p0 = await faseFav(page); await page.waitForTimeout(3000);
  assert.ok(Math.abs(andou(p0, await faseFav(page))) < 1, 'a pausa pedida deve manter a posição');
  // a pausa pedida resiste a hover, foco e setas
  const caixa = await formaVisivel(page);
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2); await page.mouse.move(2, 2);
  await page.click('[data-car-prox="car-favoritos"]'); await page.mouse.move(2, 2);
  await page.waitForTimeout(900);
  p0 = await faseFav(page); await page.waitForTimeout(2000);
  assert.ok(Math.abs(andou(p0, await faseFav(page))) < 1, 'hover e seta não podem desfazer a pausa pedida');
  await pausa.click(); await page.mouse.move(2, 2);
  assert.equal(await pausa.getAttribute('aria-pressed'), 'false');
  assert.ok(await pausa.locator('.car-pausa__pausa').isVisible(), 'rodando: o botão mostra "pausar"');
  await page.waitForTimeout(150);
  p1 = await faseFav(page);
  assert.ok(Math.abs(andou(p0, p1)) < 6, 'ao retomar, a faixa saltou: ' + andou(p0, p1).toFixed(1));
  await page.waitForTimeout(2000);
  assert.ok(andou(p1, await faseFav(page)) > 25, 'ao retomar, a faixa não voltou a andar');
  // hover sobre uma forma pausa; fora dela, não
  const c2 = await formaVisivel(page);
  await page.mouse.move(c2.x + c2.width / 2, c2.y + c2.height / 2);
  await page.waitForTimeout(200);
  p0 = await faseFav(page); await page.waitForTimeout(2500);
  assert.ok(Math.abs(andou(p0, await faseFav(page))) < 1, 'o mouse sobre uma forma deve pausar');
  // cursor parado dentro da faixa: ou a faixa fica parada, ou anda sem parar; nunca alterna (efeito de travamento)
  for (const fr of [.1, .3, .5, .7, .9]) {
    await page.mouse.move(2, 2); await page.waitForTimeout(900);
    const jj = await page.locator('#car-favoritos .car__janela').boundingBox();
    await page.mouse.move(jj.x + jj.width * fr, jj.y + jj.height * .5);
    await page.waitForTimeout(200);
    const ds = []; let q = await faseFav(page);
    for (let k = 0; k < 14; k++) { await page.waitForTimeout(250); const r = await faseFav(page); ds.push(andou(q, r)); q = r; }
    assert.ok(ds.every(d => Math.abs(d) < 1) || ds.slice(3).every(d => d > 3), `cursor parado em ${fr}: a faixa alternou entre parar e andar (${ds.map(d => d.toFixed(1)).join(' ')})`);
  }
  // foco por teclado pausa (e a forma focada fica inteira na janela)
  await page.mouse.move(2, 2);
  await page.locator('[data-car-pausa="car-favoritos"]').first().focus();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(700);
  assert.ok(await page.evaluate(() => { const e = document.activeElement, j = document.querySelector('#car-favoritos .car__janela').getBoundingClientRect(), r = e.getBoundingClientRect(); return !!e.closest('#car-favoritos') && r.left >= j.left - 1 && r.right <= j.right + 1; }), 'o foco por teclado deve cair numa forma visível');
  p0 = await faseFav(page); await page.waitForTimeout(2500);
  assert.ok(Math.abs(andou(p0, await faseFav(page))) < 1, 'o foco por teclado deve pausar');
  // arrastar com o mouse: a faixa segue o ponteiro, sem abrir a montagem, e depois volta a andar
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(400);
  const j = await page.locator('#car-favoritos .car__janela').boundingBox();
  p0 = await faseFav(page);
  await page.mouse.move(j.x + j.width * .6, j.y + 6); await page.mouse.down();
  await page.mouse.move(j.x + j.width * .5, j.y + 8, { steps: 6 }); await page.mouse.move(j.x + j.width * .6 - 160, j.y + 8, { steps: 4 });
  p1 = await faseFav(page);
  assert.ok(Math.abs(andou(p0, p1) - 160) < 20, 'a faixa deveria seguir o arraste: ' + andou(p0, p1).toFixed(1));
  await page.mouse.up(); await page.mouse.move(2, 2);
  assert.equal(await page.locator('.cfg.aberta').count(), 0, 'o arraste não pode abrir a montagem');
  await page.waitForTimeout(1500);
  assert.ok(andou(p1, await faseFav(page)) > 15, 'depois do arraste, a faixa não voltou a andar');
  // o "+" segue abrindo a montagem: com o mouse sobre a forma, a faixa para e o clique acerta o botão
  const acai = () => page.locator('#car-favoritos').evaluate(c => { const j = c.querySelector('.car__janela').getBoundingClientRect(); const b = [...c.querySelectorAll('[data-loja-produto="acai_power"]')].find(b => { const r = b.closest('li').getBoundingClientRect(); return r.left >= j.left && r.right <= j.right; }); if (!b) return null; const r = b.closest('li').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  for (let k = 0; k < 6 && !(await acai()); k++) { await page.click('[data-car-prox="car-favoritos"]'); await page.waitForTimeout(900); }
  const pa = await acai();
  await page.mouse.move(pa.x, pa.y); await page.waitForTimeout(200);
  await page.locator('.p2 li:not([inert]) [data-loja-produto="acai_power"]').evaluateAll(bs => { const j = document.querySelector('#car-favoritos .car__janela').getBoundingClientRect(); bs.forEach(b => { const r = b.getBoundingClientRect(); b.toggleAttribute('data-alvo-teste', r.left >= j.left && r.right <= j.right); }); });
  await page.locator('[data-alvo-teste]').first().click();
  await ate(async () => (await page.locator('.cfg.aberta .cfg__nome').textContent().catch(() => '')) === 'Açaí no copo', 'o "+" do açaí não abriu a montagem');
});
teste('produtos favoritos (V2.3.2): com "reduzir movimento", sem movimento automático; as setas trocam de forma sem animação', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ir(page, 'index.html');
  await page.locator('#car-favoritos').scrollIntoViewIfNeeded();
  const p0 = await faseFav(page);
  await page.waitForTimeout(4000);
  assert.ok(Math.abs(andou(p0, await faseFav(page))) < 1, 'com "reduzir movimento", a faixa não pode andar sozinha');
  assert.equal(await page.locator('[data-car-pausa]:visible').count(), 0);
  await page.click('[data-car-prox="car-favoritos"]');
  await page.waitForTimeout(100);
  assert.ok(andou(p0, await faseFav(page)) > 120, 'a seta deveria trocar de forma');
});
teste('onde pedir (V2.3.0): a página saiu; o endereço antigo leva à seção de canais da Home', async ({ page }) => {
  await ir(page, 'pages/onde-pedir.html');
  await page.waitForURL(/index\.html#onde-pedir$/);
  assert.ok(await page.locator('#onde-pedir').isVisible());
  assert.deepEqual(await page.locator('#onde-pedir a[data-canal]').evaluateAll(as => as.map(a => a.dataset.canal)), ['keeta', '99food', 'whatsapp']);
  for (const pagina of PAGINAS) {
    await ir(page, pagina);
    assert.equal(await page.locator('a[href*="onde-pedir.html"]').count(), 0, pagina + ': ainda aponta para a página Onde pedir');
  }
  for (const pagina of ['pages/sobre.html', 'pages/suporte.html']) {
    await ir(page, pagina);
    await page.click('.cabecalho__pedir');
    await page.waitForURL(/index\.html#onde-pedir$/);
  }
});
teste('dados da empresa: CNPJ, endereço, WhatsApp e e-mail iguais à configuração em todas as páginas', async ({ page }) => {
  const { empresa, endereco } = config;
  const numero = config.whatsapp.replace(/\D/g, '');
  for (const pagina of PAGINAS) {
    await ir(page, pagina);
    const m = await page.evaluate(() => ({
      rodape: document.querySelector('.rodape__legal')?.textContent || '',
      wa: [...new Set([...document.querySelectorAll('a[href*="wa.me/"]')].map(a => new URL(a.href).pathname.replace(/\D/g, '')))],
      ld: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(s => [].concat(JSON.parse(s.textContent))).filter(o => o['@type'] === 'Organization'),
      corpo: document.body.innerText,
    }));
    assert.ok(m.rodape.includes('CNPJ ' + empresa.cnpj), pagina + ': CNPJ ausente no rodapé');
    assert.ok(m.wa.every(n => n === numero), pagina + ': WhatsApp diferente da configuração ' + m.wa.join(','));
    assert.equal(m.ld.length, 1, pagina + ': dados estruturados da organização');
    assert.equal(m.ld[0].address.streetAddress, endereco.rua, pagina + ': rua nos dados estruturados');
    assert.equal(m.ld[0].address.postalCode, endereco.cep, pagina + ': CEP nos dados estruturados');
    assert.equal(m.ld[0].email, config.email, pagina + ': e-mail nos dados estruturados');
    if (pagina !== 'pages/privacidade.html') assert.ok(!m.corpo.includes(empresa.razaoSocial), pagina + ': razão social fora da política de privacidade');
  }
  await ir(page, 'pages/privacidade.html');
  const texto = await page.locator('main').innerText();
  for (const parte of [empresa.razaoSocial, 'CNPJ ' + empresa.cnpj, endereco.rua, 'CEP ' + endereco.cep, config.email, empresa.retencao]) assert.ok(texto.includes(parte), 'privacidade sem: ' + parte);
});

teste('hero: título, foto e chamada para o cardápio na primeira tela de um notebook', async ({ page }) => {
  await ir(page, 'index.html');
  for (const sel of ['#heroi-titulo', '.heroi__foto', '.heroi__pe .btn']) assert.ok(await page.locator(sel).evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }), sel + ' fora da primeira tela');
}, { viewport: { width: 1440, height: 900 } });
teste('hero: a foto fica dentro da vitrine e o título não a cobre', async ({ page }) => {
  for (const [largura, altura] of [[320, 640], [390, 844], [834, 1112], [1024, 700], [1280, 680], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await ir(page, 'index.html');
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const caixa = s => document.querySelector(s).getBoundingClientRect();
      const tela = caixa('.heroi__tela'), foto = caixa('.heroi__foto'), titulo = caixa('#heroi-titulo'), painel = caixa('.heroi__painel'), vitrine = caixa('.heroi__vitrine');
      const sobrepoe = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return { dentro: foto.left >= tela.left - 1 && foto.right <= tela.right + 1 && foto.top >= tela.top - 1 && foto.bottom <= tela.bottom + 1, cobre: sobrepoe(titulo, tela), noPainel: vitrine.left >= painel.left - 1 && vitrine.right <= painel.right + 1 };
    });
    const onde = `${largura}×${altura}`;
    assert.ok(m.dentro, onde + ': a foto sai da vitrine');
    assert.ok(!m.cobre, onde + ': o título cobre a foto');
    assert.ok(m.noPainel, onde + ': vitrine fora do painel');
  }
});
teste('sabores populares: setas do carrossel avançam, voltam e param nas pontas', async ({ page }) => {
  await ir(page, 'index.html');
  const ant = page.locator('[data-car-ant="car-sabores"]'), prox = page.locator('[data-car-prox="car-sabores"]');
  assert.equal(await ant.isDisabled(), true);
  await prox.click();
  assert.match(await page.getAttribute('#car-sabores', 'style'), /--i: 1/);
  await ant.click();
  assert.match(await page.getAttribute('#car-sabores', 'style'), /--i: 0/);
  for (let i = 0; i < 12; i++) if (!(await prox.isDisabled())) await prox.click();
  assert.equal(await prox.isDisabled(), true, 'a seta para no último grupo');
});
teste('toque (V2.3.2): Sabores populares e Produtos favoritos deslizam com o dedo, sem travar a rolagem vertical nem gerar cliques', async ({ page, ctx }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ir(page, 'index.html');
  // Sabores populares: carrossel por posições
  const sab = page.locator('#car-sabores');
  await sab.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const i = () => sab.evaluate(c => +c.style.getPropertyValue('--i'));
  let j = await page.locator('#car-sabores .car__janela').boundingBox();
  const meio = j.y + j.height * .45;
  // durante o gesto, a faixa acompanha o dedo
  let cdp = await deslizar(page, ctx, { x: j.x + j.width * .8, y: meio }, { x: j.x + j.width * .45, y: meio }, { soltar: false });
  assert.ok(await sab.evaluate(c => parseFloat(c.style.getPropertyValue('--arrasto')) < -60), 'a faixa deveria acompanhar o dedo');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  assert.ok((await i()) >= 1, 'deslizar para a esquerda deveria avançar');
  assert.equal(await page.locator('.cfg.aberta').count(), 0, 'o deslize não pode abrir a montagem');
  const depois = await i();
  await deslizar(page, ctx, { x: j.x + j.width * .3, y: meio }, { x: j.x + j.width * .75, y: meio });
  await page.waitForTimeout(600);
  assert.ok((await i()) < depois, 'deslizar para a direita deveria voltar');
  // gesto vertical sobre o carrossel rola a página e não mexe nele
  const y0 = await page.evaluate(() => scrollY), i0 = await i();
  await deslizar(page, ctx, { x: j.x + j.width * .5, y: meio + 60 }, { x: j.x + j.width * .52, y: meio - 160 });
  await page.waitForTimeout(700);
  assert.ok((await page.evaluate(() => scrollY)) > y0 + 60, 'o gesto vertical deveria rolar a página');
  assert.equal(await i(), i0, 'o gesto vertical não pode mover o carrossel');
  // toque simples no "+" continua abrindo a escolha do produto
  await sab.scrollIntoViewIfNeeded();
  await page.locator('.p1 [data-loja-sabor]').first().tap();
  await ate(async () => (await page.locator('.cfg.aberta').count()) === 1, 'o toque no "+" de Sabores populares não abriu a montagem');
  await page.locator('.cfg.aberta .cfg__fecha').tap();
  await ate(async () => (await page.locator('.cfg.aberta').count()) === 0, 'o painel não fechou');

  // Produtos favoritos: arraste livre, pausa durante o toque e retomada sem salto
  const car = page.locator('#car-favoritos');
  await car.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  j = await page.locator('#car-favoritos .car__janela').boundingBox();
  const y = j.y + j.height * .5;
  let p0 = await faseFav(page);
  cdp = await deslizar(page, ctx, { x: j.x + j.width * .75, y }, { x: j.x + j.width * .75 - 150, y }, { soltar: false });
  let p1 = await faseFav(page);
  assert.ok(Math.abs(andou(p0, p1) - 150) < 25, 'a faixa deveria seguir o dedo: ' + andou(p0, p1).toFixed(1));
  await page.waitForTimeout(600);
  assert.ok(Math.abs(andou(p1, await faseFav(page))) < 1, 'durante o toque, o movimento automático pausa');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await page.locator('.cfg.aberta').count(), 0, 'o deslize não pode abrir a montagem');
  p1 = await faseFav(page);
  await page.waitForTimeout(150);
  assert.ok(Math.abs(andou(p1, await faseFav(page))) < 3, 'ao soltar, a faixa não pode saltar');
  await page.waitForTimeout(2600);
  assert.ok(andou(p1, await faseFav(page)) > 10, 'depois do toque, a passagem deveria retomar');
  p0 = await faseFav(page);
  await deslizar(page, ctx, { x: j.x + j.width * .2, y }, { x: j.x + j.width * .2 + 140, y });
  assert.ok(andou(p0, await faseFav(page)) < -100, 'deslizar para a direita deveria recuar');
  // gesto vertical sobre a faixa rola a página
  const y1 = await page.evaluate(() => scrollY);
  await deslizar(page, ctx, { x: j.x + j.width * .5, y: y + 40 }, { x: j.x + j.width * .5 + 8, y: y - 160 });
  await page.waitForTimeout(700);
  assert.ok((await page.evaluate(() => scrollY)) > y1 + 60, 'o gesto vertical deveria rolar a página');
  // com a pausa pedida, o toque não a desfaz
  await car.scrollIntoViewIfNeeded();
  await page.locator('.v23-fav__cel [data-car-pausa]').tap();
  await deslizar(page, ctx, { x: j.x + j.width * .7, y: (await page.locator('#car-favoritos .car__janela').boundingBox()).y + 60 }, { x: j.x + j.width * .3, y: (await page.locator('#car-favoritos .car__janela').boundingBox()).y + 60 });
  p0 = await faseFav(page); await page.waitForTimeout(2600);
  assert.ok(Math.abs(andou(p0, await faseFav(page))) < 1, 'o toque não pode desfazer a pausa pedida');
  // o "+" responde ao toque
  await page.locator('.p2 li:not([inert]) [data-loja-produto]').first().tap();
  await ate(async () => (await page.locator('.cfg.aberta').count()) === 1, 'o "+" de Produtos favoritos não abriu a montagem no toque');
}, { ...movel, hasTouch: true, isMobile: true, somente: 'chromium' });
teste('sabores populares (V2.3.4): janela na largura da hero da Home, primeiro e último sabor inteiros, "+" livres', async ({ page }) => {
  for (const [largura, altura] of [[1920, 1080], [1366, 768], [1024, 768], [768, 1024], [390, 844], [320, 640]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await ir(page, 'index.html');
    await page.evaluate(() => document.querySelector('#car-sabores').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    const medir = () => page.evaluate(() => {
      const R = e => e.getBoundingClientRect(), jan = R(document.querySelector('#car-sabores .car__janela')), hero = R(document.querySelector('.heroi__painel'));
      const cards = [...document.querySelectorAll('#car-sabores .sabor')].map(R), dentro = r => r.left >= jan.left - .5 && r.right <= jan.right + .5;
      const cobertos = [...document.querySelectorAll('#car-sabores .mais')].filter(m => { const r = R(m); if (r.left < jan.left || r.right > jan.right) return false; return [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]].some(([x, y]) => { const e = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !e || !(e === m || m.contains(e)); }); }).length;
      return { esq: jan.left - hero.left, dir: jan.right - hero.right, primeiro: dentro(cards[0]), ultimo: dentro(cards[cards.length - 1]), cobertos };
    });
    const onde = `${largura}×${altura}`, m0 = await medir();
    assert.ok(Math.abs(m0.esq) < 1 && Math.abs(m0.dir) < 1, `${onde}: janela fora das bordas da hero (${m0.esq.toFixed(1)} / ${m0.dir.toFixed(1)})`);
    assert.ok(m0.primeiro, onde + ': o primeiro sabor deveria aparecer inteiro');
    assert.equal(m0.cobertos, 0, onde + ': "+" encoberto no início');
    const prox = page.locator('[data-car-prox="car-sabores"]');
    for (let k = 0; k < 20 && !(await prox.isDisabled()); k++) await prox.click();
    await page.mouse.move(1, 1); await page.waitForTimeout(600);
    const m1 = await medir();
    assert.ok(m1.ultimo, onde + ': o último sabor deveria aparecer inteiro no fim');
    assert.equal(m1.cobertos, 0, onde + ': "+" encoberto no fim');
  }
});
teste('produtos favoritos: açaí e milkshake abrem a montagem no toque', async ({ page }) => {
  await ir(page, 'index.html');
  await page.locator('.p2 li:not([inert]) [data-loja-produto="acai_power"]').first().tap();
  await ate(async () => (await page.locator('.cfg.aberta .cfg__nome').textContent().catch(() => '')) === 'Açaí no copo', 'a montagem do açaí não abriu');
  await page.locator('.cfg.aberta .cfg__fecha').tap();
  await ate(async () => (await page.locator('.cfg.aberta').count()) === 0, 'o painel não fechou');
  await page.locator('[data-car-prox="car-favoritos"]').tap();
  await page.waitForTimeout(400);
  await page.locator('.p2 li:not([inert]) [data-loja-produto="milkshake"]').first().tap();
  await ate(async () => (await page.locator('.cfg.aberta .cfg__nome').textContent().catch(() => '')) === 'Milkshake', 'a montagem do milkshake não abriu');
  await page.locator('.cfg.aberta .cfg__fecha').tap();
  await ate(async () => (await page.locator('.cfg.aberta').count()) === 0, 'o painel não fechou');
}, { ...movel, hasTouch: true, isMobile: true });
teste('cabeçalho: submenu do cardápio por teclado, com Esc', async ({ page }) => {
  await ir(page, 'index.html');
  const botao = page.locator('.nav__abre-sub');
  await botao.focus();
  await botao.press('Enter');
  assert.equal(await botao.getAttribute('aria-expanded'), 'true');
  await ate(async () => page.locator('.nav__sub a', { hasText: 'Milkshakes' }).isVisible(), 'submenu não abriu');
  await page.keyboard.press('Escape');
  assert.equal(await botao.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.evaluate(() => document.activeElement.classList.contains('nav__abre-sub')), true);
});

/* Busca global */
const abrirBusca = async page => { await page.click('[data-abre-busca]'); await page.locator('#busca-global[open]').waitFor(); };
const digitar = async (page, termo) => {
  await page.fill('#busca-global-campo', termo);
  await ate(async () => page.evaluate(t => document.getElementById('busca-global-campo').dataset.desenhado === t && !!document.querySelector('[data-busca-status]').textContent, termo.trim()), `sem resposta para “${termo}”`);
};
const resultados = page => page.evaluate(() => [...document.querySelectorAll('.busca-global__item')].map(a => ({ grupo: a.closest('[role="group"]').querySelector('.busca-global__grupo-titulo').textContent, titulo: a.querySelector('.busca-global__titulo').textContent, href: a.getAttribute('href') })));
const focoNoCampo = page => page.evaluate(() => document.activeElement.id === 'busca-global-campo');

teste('busca global: a lupa abre a busca na própria página, com foco no campo', async ({ page }) => {
  for (const pagina of ['index.html', 'pages/sobre.html', 'pages/cardapio.html', 'pages/sabores/pistache.html', 'pages/privacidade.html', '404.html']) {
    await ir(page, pagina);
    const antes = page.url();
    await abrirBusca(page);
    assert.equal(page.url(), antes, pagina + ': não pode navegar');
    assert.ok(await focoNoCampo(page), pagina + ': o foco não está no campo');
    assert.equal(await page.getAttribute('[data-abre-busca]', 'aria-expanded'), 'true');
    assert.ok(await page.locator('[data-busca-inicio]').isVisible(), pagina + ': sem atalhos iniciais');
    await page.keyboard.press('Escape');
    await page.locator('#busca-global').waitFor({ state: 'hidden' });
  }
});

teste('busca global: resultados ao digitar, sem diferença de maiúsculas e acentos, por grupo e relevância', async ({ page }) => {
  await ir(page, 'pages/sobre.html');
  await abrirBusca(page);
  await digitar(page, 'pistache');
  const base = await resultados(page);
  assert.deepEqual([base[0].grupo, base[0].titulo], ['Sabores', 'Pistache']);
  for (const variante of ['PISTACHE', 'pistáche', '  Pistache  ']) { await digitar(page, variante); assert.deepEqual(await resultados(page), base, variante); }
  await digitar(page, 'acai');
  const semAcento = await resultados(page);
  await digitar(page, 'AÇAÍ');
  assert.deepEqual(await resultados(page), semAcento);
  assert.deepEqual([semAcento[0].grupo, semAcento[0].titulo], ['Categorias e linhas', 'Açaí']);
  assert.ok(semAcento.some(r => r.titulo === 'Açaí Power'));
  // dinâmico: a lista muda enquanto se digita
  await page.fill('#busca-global-campo', '');
  await page.locator('#busca-global-campo').pressSequentially('baun', { delay: 40 });
  await ate(async () => (await resultados(page))[0]?.titulo === 'Baunilha Clássica', 'a lista não acompanhou a digitação');
  assert.ok(await page.locator('.busca-global__titulo mark').count() > 0, 'o trecho encontrado não está marcado');
});

teste('busca global: tolera pequenos erros de digitação', async ({ page }) => {
  await ir(page, 'index.html');
  await abrirBusca(page);
  for (const [termo, esperado] of [['pistaxe', 'Pistache'], ['mornago', 'Morango Fresco'], ['baunilia', 'Baunilha Clássica'], ['milkshak', 'Milkshake'], ['atacdo', 'Atacado e encomendas'], ['keeeta', 'Pedir pelo Keeta'], ['privacidde', 'Privacidade']]) {
    await digitar(page, termo);
    const r = await resultados(page);
    assert.ok(r.length && (esperado instanceof RegExp ? esperado.test(r[0].titulo) : r[0].titulo === esperado), `${termo}: veio “${r[0]?.titulo}”`);
    assert.ok(r.length <= 12, `${termo}: ${r.length} resultados aproximados`);
  }
  await digitar(page, 'pistaxe');
  assert.match(await page.textContent('[data-busca-aviso]'), /parecidos/);
});

teste('busca global: cobre sabores, linhas, páginas, empresas, canais, perguntas e atendimento', async ({ page }) => {
  await ir(page, 'index.html');
  await abrirBusca(page);
  const casos = [
    ['gelattos', 'Categorias e linhas', /linha=gelattos/], ['frutados', 'Categorias e linhas', /perfil=frutados/], ['bubble waffle', 'Produtos', /produto=waffle/], ['açaí no copo', 'Produtos', /produto=acai/],
    ['sobre a creamcherry', 'Páginas', /sobre\.html$/], ['lgpd', 'Páginas', /privacidade\.html$/],
    ['revenda', 'Atacado', /atacado\.html/],
    ['99food', 'Onde comprar', /99app/], ['keeta', 'Onde comprar', /keeta/], ['onde pedir', 'Onde comprar', /index\.html#onde-pedir$/],
    ['alergia', 'Perguntas frequentes', /suporte\.html#ingredientes$/], ['preço', 'Perguntas frequentes', /suporte\.html#precos$/],
    ['telefone', 'Atendimento', /^tel:/], ['e-mail', 'Atendimento', /^mailto:/], ['endereço', 'Atendimento', /maps|#endereco/], ['whatsapp', 'Atendimento', /wa\.me/],
  ];
  for (const [termo, grupo, destino] of casos) {
    await digitar(page, termo);
    const r = await resultados(page);
    assert.ok(r.some(x => x.grupo === grupo && destino.test(x.href)), `${termo}: falta ${grupo} → ${destino} (veio ${r.slice(0, 4).map(x => x.grupo + ':' + x.titulo).join(' | ')})`);
  }
  // links para fora do site abrem em nova aba, com aviso para leitores de tela
  await digitar(page, 'keeta');
  const externo = page.locator('.busca-global__item[target="_blank"]').first();
  assert.equal(await externo.getAttribute('rel'), 'noopener noreferrer');
  assert.match(await externo.textContent(), /abre em nova aba/);
});

teste('busca global: estado sem resultados', async ({ page }) => {
  await ir(page, 'index.html');
  await abrirBusca(page);
  await digitar(page, 'qwxzk');
  assert.ok(await page.locator('[data-busca-vazio]').isVisible());
  assert.match(await page.textContent('[data-busca-vazio-titulo]'), /Nada encontrado para “qwxzk”/);
  assert.equal(await page.textContent('[data-busca-status]'), 'Nenhum resultado');
  assert.equal(await page.getAttribute('#busca-global-campo', 'aria-expanded'), 'false');
  assert.equal(await page.locator('[data-busca-vazio] a').count(), 2);
  await page.fill('#busca-global-campo', '<img src=x onerror=alert(1)>');
  await ate(async () => (await page.textContent('[data-busca-vazio-titulo]')).includes('<img'), 'o texto digitado deve aparecer como texto');
  assert.equal(await page.locator('#busca-global img').count(), 0);
});

teste('busca global: teclado navega pelos resultados e Enter abre o escolhido', async ({ page }) => {
  await ir(page, 'pages/sobre.html');
  await abrirBusca(page);
  await digitar(page, 'gelatto');
  const r = await resultados(page);
  const ativo = () => page.evaluate(() => { const c = document.getElementById('busca-global-campo'); const el = document.getElementById(c.getAttribute('aria-activedescendant')); return el && el.getAttribute('aria-selected') === 'true' ? el.querySelector('.busca-global__titulo').textContent : null; });
  assert.equal(await ativo(), r[0].titulo);
  await page.keyboard.press('ArrowDown'); assert.equal(await ativo(), r[1].titulo);
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); assert.equal(await ativo(), r[r.length - 1].titulo, 'a seta para cima volta ao fim');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  assert.ok(await focoNoCampo(page), 'o foco continua no campo');
  assert.equal(await page.locator('[role="option"][aria-selected="true"]').count(), 1);
  await Promise.all([page.waitForURL(u => u.href.endsWith(r[1].href.replace(/^(\.\.\/)+/, ''))), page.keyboard.press('Enter')]);
});

teste('busca global: Enter imediato após digitar abre o primeiro resultado', async ({ page }) => {
  await ir(page, 'index.html');
  await abrirBusca(page);
  await digitar(page, 'ab');
  await page.fill('#busca-global-campo', 'baunilha');
  await Promise.all([page.waitForURL(/sabores\/baunilha\.html$/), page.keyboard.press('Enter')]);
});

teste('busca global: fecha pelo botão, por Esc e pelo clique no fundo, devolvendo o foco', async ({ page }) => {
  await ir(page, 'index.html');
  const fechada = async como => {
    await page.locator('#busca-global').waitFor({ state: 'hidden' });
    assert.equal(await page.getAttribute('[data-abre-busca]', 'aria-expanded'), 'false', como);
    assert.ok(await page.evaluate(() => document.activeElement.matches('[data-abre-busca]')), como + ': o foco não voltou à lupa');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('com-busca-aberta')), false, como);
  };
  await abrirBusca(page); await page.click('[data-fecha-busca]'); await fechada('botão');
  await abrirBusca(page); await digitar(page, 'sorvete'); await page.keyboard.press('Escape'); await fechada('Esc com texto');
  await abrirBusca(page); await page.mouse.click(12, 600); await fechada('clique no fundo');
  // clique dentro do painel não fecha
  await abrirBusca(page); await page.click('#busca-global-titulo'); assert.ok(await page.locator('#busca-global[open]').count());
  // por teclado: abrir com Enter na lupa
  await page.keyboard.press('Escape'); await fechada('Esc');
  await page.focus('[data-abre-busca]'); await page.keyboard.press('Enter');
  await ate(() => focoNoCampo(page), 'abrir pelo teclado não levou o foco ao campo');
});

teste('busca global: destino na própria página abre a pergunta e recebe o foco', async ({ page }) => {
  await ir(page, 'pages/suporte.html');
  for (let vez = 1; vez <= 2; vez++) { // na segunda vez o endereço já tem a mesma âncora
    await page.evaluate(() => { document.getElementById('ingredientes').open = false; scrollTo(0, 0); });
    await abrirBusca(page);
    await digitar(page, 'alergia');
    await page.keyboard.press('Enter');
    await page.locator('#busca-global').waitFor({ state: 'hidden' });
    await ate(async () => page.evaluate(() => document.getElementById('ingredientes').open && document.activeElement.closest('details')?.id === 'ingredientes'), `vez ${vez}: a pergunta não abriu com o foco`);
    assert.match(page.url(), /suporte\.html#ingredientes$/);
  }
  await abrirBusca(page);
  await digitar(page, 'novidades por e-mail');
  await page.keyboard.press('Enter');
  await ate(async () => page.evaluate(() => document.activeElement.id === 'novidades-titulo' && document.activeElement.getBoundingClientRect().top >= 0 && document.activeElement.getBoundingClientRect().top < innerHeight), 'a seção não recebeu o foco');
});

teste('busca global: celular e tablet, com toque', async ({ page }) => {
  for (const [largura, altura] of [[320, 568], [390, 760], [768, 1024], [834, 1112]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await ir(page, 'index.html');
    await abrirBusca(page);
    await digitar(page, 'sorvete');
    const m = await page.evaluate(() => {
      const c = document.querySelector('.busca-global__caixa').getBoundingClientRect(), corpo = document.querySelector('[data-busca-corpo]'), b = document.querySelector('[data-fecha-busca]').getBoundingClientRect();
      return { dentro: c.left >= 0 && c.right <= innerWidth && c.top >= 0 && c.bottom <= innerHeight, sobra: innerHeight - c.bottom, rola: corpo.scrollHeight > corpo.clientHeight, lateral: corpo.scrollWidth - corpo.clientWidth, botao: Math.min(b.width, b.height), fonte: parseFloat(getComputedStyle(document.getElementById('busca-global-campo')).fontSize), itens: Math.min(...[...document.querySelectorAll('.busca-global__item')].map(i => i.getBoundingClientRect().height)) };
    });
    const onde = `${largura}×${altura}`;
    assert.ok(m.dentro && m.lateral <= 0, onde + ': o painel sai da tela');
    assert.ok(m.sobra >= 30, onde + ': sem fundo livre para tocar fora');
    assert.ok(m.rola, onde + ': a lista não rola');
    assert.ok(m.botao >= 44 && m.itens >= 44, onde + ': alvo de toque pequeno');
    assert.ok(m.fonte >= 16, onde + ': campo com menos de 16 px amplia a tela no iOS');
    await page.mouse.click(Math.round(largura / 2), altura - 8);
    await page.locator('#busca-global').waitFor({ state: 'hidden' });
  }
});

teste('busca global em tela baixa: zoom de 400% e celular deitado', async ({ page }) => {
  for (const [largura, altura] of [[320, 256], [667, 375], [844, 390]]) {
    await page.setViewportSize({ width: largura, height: altura });
    await ir(page, 'index.html');
    await abrirBusca(page);
    await digitar(page, 'sorvete');
    const onde = `${largura}×${altura}`;
    const inicio = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { fechar: r('[data-fecha-busca]').bottom <= innerHeight && r('[data-fecha-busca]').top >= 0, campo: r('#busca-global-campo').bottom <= innerHeight, caixa: r('.busca-global__caixa').bottom <= innerHeight + 1 }; });
    assert.deepEqual(inicio, { fechar: true, campo: true, caixa: true }, onde);
    // até o último resultado pelo teclado: ele precisa ficar visível dentro do painel
    await page.keyboard.press('ArrowUp');
    const ultimo = await page.evaluate(() => { const a = document.querySelector('.busca-global__item[aria-selected="true"]').getBoundingClientRect(), c = document.querySelector('.busca-global__caixa').getBoundingClientRect(); return a.top >= c.top - 1 && a.bottom <= c.bottom + 1; });
    assert.ok(ultimo, onde + ': o resultado escolhido fica fora da área visível');
    await page.keyboard.press('Escape');
  }
});

teste('fonte do navegador ampliada não cria rolagem lateral no cabeçalho', async ({ page, ctx, navegador }) => {
  if (navegador !== 'chromium') return; // o ajuste de fonte padrão usa o protocolo do Chromium
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Page.enable');
  for (const [largura, fonte] of [[320, 20], [390, 24]]) {
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: fonte, fixed: fonte } });
    await page.setViewportSize({ width: largura, height: 760 });
    for (const pagina of ['index.html', 'pages/cardapio.html', 'pages/privacidade.html', 'pages/sabores/pistache.html']) {
      await ir(page, pagina);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `${largura}px, fonte ${fonte}px: ${pagina}`);
    }
  }
});

teste('busca global: índice só é baixado ao abrir; falha mostra aviso e permite tentar de novo', async ({ page }) => {
  const pedidos = [];
  page.on('request', r => { if (r.url().includes('busca-indice.json')) pedidos.push(r.url()); });
  let derrubar = true;
  await page.route('**/js/busca-indice.json*', rota => (derrubar ? rota.fulfill({ status: 503, body: '' }) : rota.fallback()));
  await ir(page, 'index.html');
  assert.equal(pedidos.length, 0, 'o índice não deve ser baixado com a página');
  await abrirBusca(page);
  await page.fill('#busca-global-campo', 'pistache');
  await ate(async () => /não carregou/.test(await page.textContent('[data-busca-vazio-titulo]')), 'sem aviso de falha');
  assert.equal(await page.locator('[data-busca-vazio] a').first().isVisible(), true);
  derrubar = false;
  await page.keyboard.press('Escape');
  await abrirBusca(page);
  await digitar(page, 'pistache');
  await ate(async () => (await resultados(page)).length > 0, 'não carregou na nova tentativa');
  const total = pedidos.length;
  await page.keyboard.press('Escape'); await abrirBusca(page); await digitar(page, 'limao');
  assert.equal(pedidos.length, total, 'o índice deve ser reaproveitado');
}, { erroEsperado: true });

teste('busca do cardápio continua independente da busca global', async ({ page }) => {
  await ir(page, 'pages/cardapio.html');
  await page.fill('#cbusca', 'pistache');
  await ate(async () => (await produtos(page)) === 5, 'busca do cardápio por sabor');
  assert.equal(await page.locator('#busca-global[open]').count(), 0, 'a busca do cardápio não abre a busca global');
});
teste('cabeçalho e rodapé ocupam toda a largura, com o conteúdo centralizado, em todas as páginas', async ({ page }) => {
  for (const [largura, altura] of [[320, 640], [390, 844], [834, 1112], [1440, 900], [1920, 1080], [2560, 1440], [1280, 2200]]) {
    await page.setViewportSize({ width: largura, height: altura });
    const paginas = largura === 1440 || largura === 390 ? PAGINAS : ['index.html', 'pages/sabores/pistache.html', 'pages/suporte.html', '404.html'];
    for (const pagina of paginas) {
      await ir(page, pagina);
      const m = await page.evaluate(() => {
        const r = s => document.querySelector(s).getBoundingClientRect(), util = document.documentElement.clientWidth;
        const rod = r('.rodape'), cs = getComputedStyle(document.querySelector('.rodape'));
        const blocos = ['.cabecalho__interno', '.rodape .wrap'].map(s => { const b = r(s); return { largura: b.width, desvio: Math.abs(b.left - (util - b.right)) }; });
        return { util, faixas: ['.aviso-topo', '.cabecalho', '.rodape'].map(s => [Math.round(r(s).left), Math.round(r(s).width)]), topo: Math.round(r('.aviso-topo').top + scrollY), fim: Math.round(document.documentElement.scrollHeight - (rod.bottom + scrollY)), janela: Math.round(innerHeight - (rod.bottom + scrollY)), cantos: cs.borderRadius, margens: [cs.marginLeft, cs.marginRight, cs.marginBottom, cs.marginTop], borda: cs.borderTopWidth, blocos };
      });
      const onde = `${largura} ${pagina}`;
      for (const [x, w] of m.faixas) assert.deepEqual([x, w], [0, m.util], onde + ': faixa fora da largura total');
      assert.equal(m.topo, 0, onde + ': sobra acima do cabeçalho');
      assert.ok(m.fim <= 1 && m.janela <= 1, `${onde}: sobra ${m.fim}/${m.janela} px abaixo do rodapé`);
      assert.deepEqual([m.cantos, m.borda, ...m.margens], ['0px', '0px', '0px', '0px', '0px', '0px'], onde);
      for (const b of m.blocos) assert.ok(b.largura <= 1536.5 && b.desvio <= 1, `${onde}: conteúdo ${Math.round(b.largura)} px, desvio ${b.desvio}`);
    }
  }
});

teste('contato: a mesma Idempotency-Key nas tentativas e uma nova depois do sucesso', async ({ page, rede }) => {
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  rede.api = { status: 502, corpo: { error: 'Não conseguimos registrar o seu envio agora.' }, atraso: 0, falhar: false };
  await enviar(page, 'contato');
  await ate(async () => /não foi confirmado/i.test(await aviso(page, 'contato').textContent()), 'sem aviso de falha');
  rede.api = { status: 201, corpo: { success: true, protocol: 'CC-0A1B2C3D4E' }, atraso: 0, falhar: false };
  const dialogoAberto = etapa => ate(async () => (await page.locator('dialog.dialogo[open]').count()) === 1, `${etapa}: sem confirmação (envios: ${rede.envios.length})`, 8000)
    .catch(async e => { throw new Error(`${e.message} | na tela: ${(await aviso(page, 'contato').textContent()).slice(0, 120)}`); });
  await enviar(page, 'contato');
  await dialogoAberto('segunda tentativa');
  assert.match(await page.textContent('dialog.dialogo[open]'), /CC-0A1B2C3D4E/);
  await page.locator('dialog.dialogo button').click();
  // O diálogo sai do documento no evento "close", que é assíncrono: espera antes de preencher de novo.
  await page.locator('dialog.dialogo').waitFor({ state: 'detached' });
  await preencherContato(page);
  await enviar(page, 'contato');
  await dialogoAberto('novo envio');
  const chaves = rede.envios.map(e => e.chave);
  assert.match(chaves[0], /^[A-Za-z0-9_-]{8,100}$/);
  assert.equal(chaves[0], chaves[1]);
  assert.notEqual(chaves[1], chaves[2]);
});

teste('contato: recusa de campo mostra a mensagem da API como texto', async ({ page, rede }) => {
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  rede.api = { status: 400, corpo: { error: 'Nome: não inclua links. <img src=x>', field: 'name' }, atraso: 0, falhar: false };
  await enviar(page, 'contato');
  await ate(async () => /não inclua links/.test(await aviso(page, 'contato').textContent()), 'mensagem da API não apareceu');
  assert.equal(await aviso(page, 'contato').locator('img').count(), 0);
  assert.equal(await page.inputValue('#formName'), 'Pessoa de Teste');
});

teste('contato: validação marca campos, descreve erros e foca o primeiro', async ({ page, rede }) => {
  await ir(page, 'pages/suporte.html');
  await enviar(page, 'contato');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'formName');
  assert.equal(await page.getAttribute('#formName', 'aria-invalid'), 'true');
  assert.match(await page.getAttribute('#formName', 'aria-describedby'), /formName-erro/);
  await page.fill('#formEmail', 'sem-arroba');
  await enviar(page, 'contato');
  assert.equal(await page.getAttribute('#formEmail', 'aria-invalid'), 'true');
  await page.fill('#formEmail', 'ok@exemplo.test');
  assert.equal(await page.getAttribute('#formEmail', 'aria-invalid'), null);
  assert.equal(rede.envios.length, 0);
});

teste('contato: sucesso confirmado pela API, payload preservado e foco devolvido', async ({ page, rede }) => {
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  await enviar(page, 'contato');
  await page.locator('dialog.dialogo[open]').waitFor();
  assert.equal(rede.envios.length, 1);
  assert.equal(rede.envios[0].caminho, '/api/contato');
  assert.deepEqual(Object.keys(rede.envios[0].dados), ['name', 'email', 'subject', 'message']);
  await page.keyboard.press('Escape');
  await ate(async () => (await page.locator('dialog.dialogo').count()) === 0, 'diálogo não fechou');
  assert.equal(await page.inputValue('#formName'), '');
});

for (const [rotulo, api, esperado] of [
  ['erro 500', { status: 500, corpo: { success: false } }, /não foi confirmado/i],
  ['HTTP 200 com success:false', { status: 200, corpo: { success: false } }, /não foi confirmado/i],
  ['HTTP 200 com HTML no lugar de JSON', { status: 200, corpo: '<html>ok</html>' }, /não foi confirmado/i],
  ['HTTP 200 com campo error', { status: 200, corpo: { error: 'falhou' } }, /não foi confirmado/i],
  ['limite 429', { status: 429, corpo: { success: false } }, /muitas tentativas/i],
  ['falha de conexão', { falhar: true }, /não foi possível conectar/i],
]) teste(`contato: ${rotulo} nunca vira sucesso, mantém dados e oferece alternativa`, async ({ page, rede }) => {
  Object.assign(rede.api, api);
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  await enviar(page, 'contato');
  await ate(async () => esperado.test(await aviso(page, 'contato').textContent()), 'mensagem esperada não apareceu');
  assert.equal(await page.locator('dialog.dialogo').count(), 0, 'falso sucesso');
  assert.equal(await page.inputValue('#formName'), 'Pessoa de Teste');
  assert.equal(await aviso(page, 'contato').locator('a[href^="https://wa.me/"]').count(), 1);
  assert.doesNotMatch(await aviso(page, 'contato').locator('a[href^="https://wa.me/"]').getAttribute('href'), /exemplo|Teste%20/i, 'dados pessoais na URL');
  assert.equal(await page.locator('form[data-form="contato"] button[type="submit"]').isDisabled(), false);
});

teste('contato: servidor lento mostra aviso, bloqueia duplo envio e expira com tempo limite', async ({ page, rede }) => {
  rede.api.atraso = 4000;
  await page.route('**/js/config.js*', async r => { const resp = await r.fetch(); r.fulfill({ response: resp, body: (await resp.text()).replace(/apiTimeoutMs:\s*\d+/, 'apiTimeoutMs: 1800').replace(/avisoLentoMs:\s*\d+/, 'avisoLentoMs: 400') }); });
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  await enviar(page, 'contato');
  assert.equal(await page.locator('form[data-form="contato"] button[type="submit"]').isDisabled(), true);
  await page.evaluate(() => { const f = document.querySelector('form[data-form="contato"]'); f.requestSubmit(); f.requestSubmit(); });
  await ate(async () => /ainda enviando/i.test(await aviso(page, 'contato').textContent()), 'sem aviso de lentidão', 1500);
  await ate(async () => /sem confirmação a tempo/i.test(await aviso(page, 'contato').textContent()), 'sem tempo limite', 5000);
  assert.equal(rede.envios.length, 1, 'envio duplicado');
});

teste('contato: honeypot preenchido não envia nada', async ({ page, rede }) => {
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  await page.evaluate(() => { document.querySelector('form[data-form="contato"] [data-isca]').value = 'robo'; });
  await enviar(page, 'contato');
  await page.waitForTimeout(500);
  assert.equal(rede.envios.length, 0);
  assert.equal(await page.locator('dialog.dialogo').count(), 0);
});

teste('contato: sem conexão avisa e não tenta enviar', async ({ page, rede, ctx }) => {
  await ir(page, 'pages/suporte.html');
  await preencherContato(page);
  await ctx.setOffline(true);
  await enviar(page, 'contato');
  await ate(async () => /sem conexão/i.test(await aviso(page, 'contato').textContent()), 'sem aviso offline');
  assert.equal(rede.envios.length, 0);
  await ctx.setOffline(false);
});

teste('novidades: exige consentimento e envia somente o e-mail', async ({ page, rede }) => {
  await ir(page, 'pages/suporte.html');
  await page.fill('#newsletterEmail', 'teste@exemplo.test');
  await enviar(page, 'newsletter');
  assert.equal(rede.envios.length, 0);
  await page.check('#newsletterAceite');
  await enviar(page, 'newsletter');
  await page.locator('dialog.dialogo[open]').waitFor();
  const { chave, ...envio } = rede.envios[0];
  assert.deepEqual(envio, { caminho: '/api/newsletter', dados: { email: 'teste@exemplo.test' } });
  assert.ok(chave, 'sem Idempotency-Key');
});

teste('franquias: a frente saiu do site (página, menus, busca e mapa do site)', async ({ page }) => {
  const r = await page.request.get(`${BASE}/pages/franquias.html`);
  assert.equal(r.status(), 404, 'o endereço antigo deve cair na página 404');
  for (const pagina of PAGINAS) {
    await ir(page, pagina);
    assert.equal(await page.locator('a[href*="franquias"]').count(), 0, pagina + ': link para franquias');
    assert.ok(!/franquia/i.test(await page.locator('header, footer, #menu').allTextContents().then(t => t.join(' '))), pagina + ': franquias no cabeçalho, menu ou rodapé');
  }
  assert.ok(!/franquias\.html/.test(await (await page.request.get(`${BASE}/sitemap.xml`)).text()), 'sitemap');
  assert.ok(!/franquias\.html/.test(await (await page.request.get(`${BASE}/js/busca-indice.json`)).text()), 'índice da busca');
});
teste('atacado: sabores, quantidades, total e remoção', async ({ page }) => {
  await ir(page, 'pages/atacado.html');
  const linhas = page.locator('[data-itens] > li');
  assert.equal(await linhas.count(), 1);
  assert.equal(await linhas.first().locator('[data-remover]').isDisabled(), true);
  await linhas.first().locator('select').selectOption('pistache');
  await linhas.first().getByRole('button', { name: 'Aumentar quantidade' }).click();
  await page.click('[data-adicionar-item]');
  await linhas.nth(1).locator('select').selectOption('baunilha');
  await linhas.nth(1).locator('input[type="number"]').fill('5');
  assert.equal(await page.textContent('[data-total] strong'), '7');
  await linhas.nth(1).locator('[data-remover]').click();
  assert.equal(await page.textContent('[data-total] strong'), '2');
}, movel);

teste('atacado: escolher um perfil preenche o formulário', async ({ page }) => {
  await ir(page, 'pages/atacado.html');
  await page.click('[data-seg="1"]'); // V2.3.0: o público é escolhido no seletor e o botão do palco preenche o perfil
  await page.click('[data-escolhe-perfil="restaurante"]');
  assert.equal(await page.inputValue('#perfil'), 'restaurante');
});

teste('atacado: CEP de SP preenche endereço; fora de SP avisa sem bloquear', async ({ page }) => {
  await ir(page, 'pages/atacado.html');
  await page.locator('#cep').pressSequentially('01001000');
  assert.equal(await page.inputValue('#cep'), '01001-000');
  await ate(async () => (await page.inputValue('#cidadeEstado')) === 'São Paulo / SP', 'endereço não preenchido');
  await page.fill('#cep', '20040020');
  await ate(async () => (await page.inputValue('#cidadeEstado')) === 'Rio de Janeiro / RJ', 'endereço RJ não preenchido');
  assert.match(await page.textContent('[data-cep-status]'), /fora do estado de São Paulo/);
});

teste('atacado: CEP inexistente invalida; ViaCEP fora do ar libera preenchimento manual', async ({ page, rede }) => {
  await ir(page, 'pages/atacado.html');
  await page.fill('#cep', '99999999');
  await ate(async () => /não encontrado/i.test(await page.textContent('[data-cep-status]')), 'CEP inválido sem aviso');
  assert.equal(await page.getAttribute('#cep', 'aria-invalid'), 'true');
  rede.cepFalha = true;
  await page.fill('#cep', '01311000');
  await ate(async () => /manualmente/i.test(await page.textContent('[data-cep-status]')), 'sem alternativa manual');
  await page.fill('#logradouro', 'Rua Manual');
  assert.equal(await page.inputValue('#logradouro'), 'Rua Manual');
});

teste('atacado: CEP sem rua e bairro exige preenchimento, como a API', async ({ page, rede }) => {
  await ir(page, 'pages/atacado.html');
  await page.fill('#firstName', 'Pessoa');
  await page.fill('#lastName', 'de Teste');
  await page.fill('#email', 'teste@exemplo.test');
  await page.fill('#phone', '11987654321');
  await page.selectOption('#perfil', 'mercado');
  await page.fill('#cep', '13990000');
  await ate(async () => (await page.inputValue('#cidadeEstado')) !== '', 'sem cidade');
  await page.fill('#numero', '10');
  await page.locator('[data-itens] select').first().selectOption('limao');
  await enviar(page, 'atacado');
  assert.equal(await page.getAttribute('#logradouro', 'aria-invalid'), 'true');
  assert.equal(await page.getAttribute('#bairro', 'aria-invalid'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'logradouro');
  assert.equal(rede.envios.length, 0);
  await page.fill('#logradouro', 'Rua de Teste');
  await page.fill('#bairro', 'Centro');
  await enviar(page, 'atacado');
  await page.locator('dialog.dialogo[open]').waitFor();
  // Campos que a API recusa quando vazios.
  for (const c of ['nome', 'email', 'telefone', 'perfil', 'cep', 'logradouro', 'bairro', 'cidade', 'numero']) assert.ok(rede.envios[0].dados[c], 'vazio: ' + c);
  assert.ok(rede.envios[0].dados.produtos.length > 0);
});

teste('atacado: restrição a SP pode ser ligada pela configuração', async ({ page }) => {
  await page.route('**/js/config.js*', async r => { const resp = await r.fetch(); r.fulfill({ response: resp, body: (await resp.text()).replace(/restringirSP:\s*false/, 'restringirSP: true') }); });
  await ir(page, 'pages/atacado.html');
  await page.fill('#cep', '20040020');
  await ate(async () => /apenas no estado de São Paulo/.test(await page.textContent('[data-cep-status]')), 'restrição não aplicada');
  assert.equal(await page.getAttribute('#cep', 'aria-invalid'), 'true');
});

teste('atacado: exige item e envia o mesmo formato do formulário anterior', async ({ page, rede }) => {
  await ir(page, 'pages/atacado.html');
  await page.fill('#firstName', 'Pessoa');
  await page.fill('#lastName', 'de Teste');
  await page.fill('#email', 'teste@exemplo.test');
  await page.fill('#phone', '11987654321');
  await page.selectOption('#perfil', 'mercado');
  await page.fill('#cep', '01001000');
  await ate(async () => (await page.inputValue('#cidadeEstado')) !== '', 'sem endereço');
  await page.fill('#numero', '10');
  await enviar(page, 'atacado');
  assert.equal(await page.locator('[data-itens-erro]').isVisible(), true);
  assert.equal(rede.envios.length, 0);
  await page.locator('[data-itens] select').first().selectOption('chocolate');
  await page.locator('[data-itens] input[type="number"]').first().fill('12');
  await enviar(page, 'atacado');
  await page.locator('dialog.dialogo[open]').waitFor();
  const { caminho, dados } = rede.envios[0];
  assert.equal(caminho, '/api/atacado');
  assert.deepEqual(Object.keys(dados), ['nome', 'email', 'telefone', 'perfil', 'cep', 'logradouro', 'bairro', 'cidade', 'numero', 'complemento', 'produtos', 'obs']);
  assert.deepEqual(dados.produtos, [{ produto: 'Chocolate', quantidade: 12 }]);
  assert.equal(await page.locator('[data-itens] > li').count(), 1);
});

teste('nada de externo é carregado sem ação da pessoa (privacidade)', async ({ page, rede }) => {
  for (const p of PAGINAS) await ir(page, p);
  assert.deepEqual(rede.bloqueadas, []);
  assert.equal(rede.despertar, 0);
  assert.equal(rede.envios.length, 0);
});

teste('Libras: carrega somente após o clique e informa indisponibilidade', async ({ page, rede }) => {
  await ir(page, 'index.html');
  await page.locator('[data-libras]').click();
  await ate(async () => /indisponível/i.test(await page.textContent('[data-libras-texto]')), 'sem mensagem de falha');
  assert.ok(rede.bloqueadas.includes('vlibras.gov.br'));
});

teste('404: endereço inexistente mostra a página própria com caminhos válidos', async ({ page }) => {
  const resp = await page.goto(`${BASE}/pages/sabores/inexistente/xyz`, { waitUntil: 'load' });
  assert.equal(resp.status(), 404);
  assert.equal(await page.locator('h1').count(), 1);
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)'), true, 'CSS não aplicado na 404');
  await page.locator('main a[href="/pages/cardapio.html"]').first().click();
  await page.waitForURL(/cardapio\.html/);
});

teste('rastreio: todo link interno leva a uma página que responde 200', async ({ page, ctx }) => {
  const vistos = new Set();
  for (const p of PAGINAS.filter(x => x !== '404.html')) {
    await ir(page, p);
    for (const u of await page.$$eval('a[href]', as => as.map(a => a.href))) if (u.startsWith(BASE)) vistos.add(u.split('#')[0]);
  }
  for (const u of vistos) { const r = await ctx.request.get(u); assert.equal(r.status(), 200, u); }
  assert.ok(vistos.size >= 24, 'poucos links internos: ' + vistos.size);
}, { somente: 'chromium' });

const focoAtual = () => {
  const e = document.activeElement;
  if (!e || e === document.body) return { fim: true };
  const alvo = e.closest('.produto__nome') ? e.closest('.produto') : e;
  const r = alvo.getBoundingClientRect();
  const nome = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' “' + (e.textContent || e.getAttribute('aria-label') || e.name || '').trim().slice(0, 30) + '”';
  const problemas = [];
  if (r.bottom <= 0 || r.top >= innerHeight) problemas.push('fora da tela');
  else {
    // Encoberto: nenhum ponto da área focada está livre.
    const pontos = [[.5, .5], [.1, .2], [.9, .8], [.5, .15], [.5, .85]].map(([x, y]) => [r.left + r.width * x, r.top + r.height * y]).filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
    if (pontos.length && !pontos.some(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (alvo.contains(t) || t.contains(alvo) || (e.labels && [...e.labels].some(l => l.contains(t)))); })) problemas.push('encoberto');
  }
  const temContorno = el => { const s = getComputedStyle(el); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; };
  const depois = e.closest('.produto__nome') && getComputedStyle(e, '::after');
  // V2.2.0: o anel de foco fica no componente (a pílula da busca do cardápio, a caixa da foto do card).
  const componente = e.closest('.cbusca') || (e.matches('.pcard__btn') && e.querySelector('.pcard__caixa'));
  if (!temContorno(e) && !(depois && depois.outlineStyle !== 'none') && !(componente && temContorno(componente))) problemas.push('sem contorno de foco');
  return { nome, problemas };
};

for (const [vista, opcoes] of [['desktop', {}], ['celular', { viewport: { width: 390, height: 760 } }]]) teste(`teclado (${vista}): foco visível e nunca encoberto, indo e voltando`, async ({ page }) => {
  const achados = [];
  for (const arquivo of ['index.html', 'pages/cardapio.html', 'pages/sabores/morango.html', 'pages/atacado.html', 'pages/suporte.html', 'pages/sobre.html']) {
    await ir(page, arquivo);
    for (const tecla of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 140; i++) {
        await page.keyboard.press(tecla);
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        const f = await page.evaluate(focoAtual);
        if (f.fim) break;
        if (f.problemas.length) achados.push(`${arquivo} ${tecla}: ${f.nome} → ${f.problemas.join(', ')}`);
      }
    }
  }
  assert.equal(achados.length, 0, [...new Set(achados)].slice(0, 12).join(' ‖ '));
}, { ...opcoes, somente: 'chromium' });

async function funcionais(navegador, nome, resultados) {
  let ok = 0, total = 0;
  for (const t of testes) {
    const { somente, viewport = { width: 1280, height: 900 }, ...resto } = t.opcoes;
    if (somente && somente !== nome) continue;
    if (args.filtro && !t.nome.includes(args.filtro)) continue;
    total++;
    const { ctx, rede } = await contexto(navegador, { viewport, ...resto });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const problemas = vigiar(page);
    let erro = null;
    try {
      await t.fn({ page, rede, ctx, navegador: nome });
      // Falhas simuladas de rede geram mensagens esperadas no console; só exceções de script contam aqui.
      const graves = problemas.filter(p => (p.startsWith('exceção') || p.startsWith('HTTP')) && !(t.opcoes.erroEsperado && p.includes('busca-indice')));
      if (graves.length) erro = graves.join('; ');
      ok += erro ? 0 : 1;
    } catch (e) { erro = e.message.split('\n').slice(0, 4).join(' '); }
    resultados.push({ grupo: 'funcional', navegador: nome, caso: t.nome, ok: !erro, detalhe: erro || '' });
    if (erro) console.log(`  ✗ [${nome}] ${t.nome}\n      ${erro}`);
    await ctx.close();
  }
  console.log(`  ${nome}: ${ok}/${total} testes funcionais aprovados`);
}

(async () => {
  const servidor = await subirServidor();
  const resultados = [];
  const versoes = {};
  for (const nome of navegadores) {
    const navegador = await NAVEGADORES[nome]();
    versoes[nome] = navegador.version();
    console.log(`${nome} ${versoes[nome]}`);
    if (args.so !== 'layout') await funcionais(navegador, nome, resultados);
    if (args.so !== 'funcional') await layout(navegador, nome, resultados);
    await navegador.close();
  }
  servidor.close();
  const falhas = resultados.filter(r => !r.ok);
  gravar(`e2e${args.so ? '-' + args.so : ''}.json`, { data: new Date().toISOString(), versoes, total: resultados.length, falhas: falhas.length, resultados });
  console.log(`\nTotal: ${resultados.length - falhas.length}/${resultados.length} aprovados.`);
  const doLayout = falhas.filter(f => f.grupo === 'layout');
  if (doLayout.length) console.log('Falhas de layout (primeiras 40):\n' + doLayout.slice(0, 40).map(f => `- [${f.navegador}] ${f.caso}\n    ${f.detalhe}`).join('\n'));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
