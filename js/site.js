/* CreamCherry — comportamento compartilhado: cabeçalho, menu, revelação, trilhos, WhatsApp e Libras. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* Cabeçalho compacto ao rolar */
  const cabecalho = $('[data-cabecalho]');
  if (cabecalho) {
    let marcado = false;
    const aoRolar = () => { const r = scrollY > 24; if (r !== marcado) { marcado = r; cabecalho.classList.toggle('rolou', r); } };
    addEventListener('scroll', aoRolar, { passive: true });
    aoRolar();
  }

  /* Submenu do cardápio */
  $$('[data-sub]').forEach(item => {
    const botao = $('button', item);
    let fecharDepois;
    const definir = aberto => { clearTimeout(fecharDepois); item.classList.toggle('aberto', aberto); botao.setAttribute('aria-expanded', String(aberto)); };
    botao.addEventListener('click', () => definir(!item.classList.contains('aberto')));
    item.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') definir(true); });
    item.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fecharDepois = setTimeout(() => definir(false), 180); });
    item.addEventListener('keydown', e => { if (e.key === 'Escape' && item.classList.contains('aberto')) { definir(false); botao.focus(); } });
    item.addEventListener('focusout', e => { if (e.relatedTarget && !item.contains(e.relatedTarget)) definir(false); });
    document.addEventListener('pointerdown', e => { if (!item.contains(e.target)) definir(false); });
  });

  /* Menu móvel */
  const menu = $('#menu');
  const abre = $('[data-abre-menu]');
  if (menu && abre && typeof menu.showModal === 'function') {
    const fechar = () => { if (menu.open) menu.close(); };
    abre.addEventListener('click', () => {
      menu.showModal();
      abre.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('com-menu-aberto');
    });
    menu.addEventListener('close', () => {
      abre.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('com-menu-aberto');
      if (abre.offsetParent !== null) abre.focus({ preventScroll: true });
    });
    $('[data-fecha-menu]', menu).addEventListener('click', fechar);
    menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a')) fechar(); });
    matchMedia('(min-width: 70rem)').addEventListener('change', e => { if (e.matches) fechar(); });
  } else if (abre) {
    abre.addEventListener('click', () => { location.href = $('.rodape a').href; });
  }

  /* Revelação suave */
  const alvos = $$('.revelar');
  if (alvos.length) {
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
      alvos.forEach(a => obs.observe(a));
    } else alvos.forEach(a => a.classList.add('visivel'));
  }

  /* Trilhos roláveis: indicam que há mais conteúdo ao lado */
  $$('[data-trilho]').forEach(trilho => {
    const faixa = $('.trilho__faixa', trilho);
    const atualizar = () => {
      const resto = faixa.scrollWidth - faixa.clientWidth - faixa.scrollLeft;
      trilho.classList.toggle('tem-antes', faixa.scrollLeft > 4);
      trilho.classList.toggle('tem-depois', resto > 4);
      const barra = trilho.closest('[data-filtros]');
      if (barra) barra.classList.toggle('rolavel', $$('.trilho', barra).some(t => t.classList.contains('tem-antes') || t.classList.contains('tem-depois')));
    };
    faixa.addEventListener('scroll', atualizar, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(atualizar).observe(faixa);
    faixa.addEventListener('focusin', e => e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    atualizar();
  });

  /* Atalho do WhatsApp: some quando o rodapé ou um formulário está na tela */
  const whats = $('[data-whats]');
  if (whats) {
    const ocupando = new Set();
    const atualizar = () => whats.classList.toggle('visivel', scrollY > innerHeight * 0.6 && ocupando.size === 0);
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? ocupando.add(e.target) : ocupando.delete(e.target)); atualizar(); }, { threshold: 0.05 });
      $$('[data-rodape], form[data-form], .vitrine__rodape, .faixa-pedido, [data-filtros] ~ .secao .vazio').forEach(el => obs.observe(el));
    }
    addEventListener('scroll', atualizar, { passive: true });
    atualizar();
  }

  /* VLibras: carregado somente quando a pessoa pede (desempenho e privacidade) */
  const botaoLibras = $('[data-libras]');
  if (botaoLibras) {
    let estado = 'parado';
    const texto = $('[data-libras-texto]', botaoLibras);
    // A versão atual do widget expõe window.VLibrasWidget.open(); a anterior usava o botão [vw-access-button].
    const abrirLibras = () => { if (typeof window.VLibrasWidget?.open === 'function') window.VLibrasWidget.open(); else $('[vw-access-button]')?.click(); };
    botaoLibras.addEventListener('click', () => {
      if (estado === 'pronto') { abrirLibras(); return; }
      if (estado === 'carregando') return;
      estado = 'carregando';
      texto.textContent = 'Carregando Libras…';
      const raiz = document.createElement('div');
      raiz.setAttribute('vw', '');
      raiz.className = 'enabled';
      raiz.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
      document.body.appendChild(raiz);
      const script = document.createElement('script');
      script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
      script.onload = () => {
        try {
          new window.VLibras.Widget('https://vlibras.gov.br/app');
          // O plugin se monta no evento load; como a página já carregou, o disparamos manualmente.
          if (document.readyState === 'complete' && typeof window.onload === 'function') window.onload(new Event('load'));
          estado = 'pronto';
          texto.textContent = 'Libras ativado: use o ícone azul';
          setTimeout(abrirLibras, 900);
        } catch { falhar(); }
      };
      const falhar = () => { estado = 'parado'; raiz.remove(); script.remove(); texto.textContent = 'Libras indisponível. Tentar de novo'; };
      script.onerror = falhar;
      document.body.appendChild(script);
    });
  }
})();
