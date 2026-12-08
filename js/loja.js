/* CreamCherry — loja V2.2.0: cardápio por produtos, montagem, carrinho para cotação pelo WhatsApp.
   Sem checkout, pagamento, cadastro ou servidor: o carrinho fica só neste navegador (localStorage) e vira uma
   mensagem de WhatsApp que a pessoa revisa e envia. Dados, modelos e lógica vêm de js/loja-dados.js (gerado). */
(function () {
  'use strict';
  const L = window.CREAM_LOJA;
  if (!L || !document.body) return;

  const raiz = document.body.getAttribute('data-raiz') || '';
  const comRaiz = s => String(s).split('__RAIZ__').join(raiz);
  const D = JSON.parse(comRaiz(JSON.stringify(L.D)));
  D.raiz = raiz;
  const M = {};
  for (const k of Object.keys(L.modelos)) M[k] = comRaiz(L.modelos[k]);

  /* ───── Carrinho persistente (formato v2) ───── */
  const CHAVE = 'creamcherry.carrinho';
  const PROD = new Set(D.prods.map(p => p.id));
  const SAB = new Set(D.sabores.map(s => s.slug));
  function lerCarrinho() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE));
      if (!d || d.v !== 2 || !Array.isArray(d.itens)) return []; // formato antigo ou desconhecido: descartado
      return d.itens.filter(i => i && typeof i.id === 'string' && PROD.has(i.prod) && Array.isArray(i.sab) && i.sab.every(s => SAB.has(s)) && Number(i.qtd) > 0)
        .slice(0, 50).map(i => ({ id: i.id, prod: i.prod, tam: null, sab: i.sab.slice(0, 16), comp: [], qtd: Math.min(99, Math.floor(i.qtd)) }));
    } catch (e) { return []; }
  }
  function gravarCarrinho(cart) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ v: 2, itens: cart.map(i => ({ id: i.id, prod: i.prod, sab: i.sab, qtd: i.qtd })) })); } catch (e) { /* modo privado: segue só na memória */ }
  }

  /* ───── Estado ───── */
  const st = Object.assign({}, L.estado, { cart: lerCarrinho() });
  let agendado = false, timer = null, fns = [];
  const H = {
    // jaAberto: as fotos do carrinho só são carregadas depois da primeira abertura (não pesam no carregamento das páginas).
    set(o) { const antes = st.cart; Object.assign(st, o); if (o.aberto) st.jaAberto = true; if (st.cart !== antes) gravarCarrinho(st.cart); agendar(); },
    depois(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); },
    compartilhar(p) {
      const url = location.href;
      if (navigator.share) navigator.share({ title: p.nome + ' | CreamCherry', url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    },
  };
  const valores = () => L.tudo(st, H, D);
  function agendar() { if (!agendado) { agendado = true; requestAnimationFrame(desenhar); } }

  /* ───── Renderização dos modelos ───── */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = (sc, p) => p.trim().split('.').reduce((o, k) => (o == null ? undefined : o[k]), sc);
  function render(tpl, sc) {
    tpl = tpl.replace(/<sc-for list="\{\{\s*([\w.$]+)\s*\}\}" as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for>/g, (_, l, as, body) =>
      (get(sc, l) || []).map((it, i) => render(body, Object.assign({}, sc, { [as]: it, $index: i }))).join(''));
    let antes;
    do { antes = tpl; tpl = tpl.replace(/<sc-if value="\{\{\s*([\w.$]+)\s*\}\}"[^>]*>((?:(?!<sc-if )[\s\S])*?)<\/sc-if>/, (_, c, body) => (get(sc, c) ? body : '')); } while (tpl !== antes);
    tpl = tpl.replace(/ on([A-Z]\w*)="\{\{\s*([\w.$]+)\s*\}\}"/g, (_, ev, p) => {
      const fn = get(sc, p);
      if (typeof fn !== 'function') return '';
      fns.push(fn);
      return ` data-on-${ev.toLowerCase()}="${fns.length - 1}"`;
    });
    return tpl.replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (_, p) => { const v = get(sc, p); return typeof v === 'string' ? esc(v) : (v == null ? '' : v); });
  }

  // Atualiza o DOM por diferença: mantém os elementos (foco, animações em curso, posição de rolagem).
  const MANTER = new Set(['inert']);
  function sincronizarAtributos(a, b) {
    for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name) && !MANTER.has(at.name)) a.removeAttribute(at.name);
    for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
  function morph(a, b) {
    const an = Array.from(a.childNodes), bn = Array.from(b.childNodes);
    bn.forEach((y, i) => {
      const x = an[i];
      if (!x) { a.appendChild(document.importNode(y, true)); return; }
      if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(document.importNode(y, true), x); return; }
      if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
      sincronizarAtributos(x, y);
      if (x.tagName === 'INPUT') { const v = y.getAttribute('value') || ''; if (document.activeElement !== x && x.value !== v) x.value = v; return; }
      morph(x, y);
    });
    for (let j = an.length - 1; j >= bn.length; j--) a.removeChild(an[j]);
  }
  const molde = document.createElement('template');
  function aplicar(el, html) { molde.innerHTML = html; morph(el, molde.content); }

  /* ───── Montagens ───── */
  const montagens = [];
  document.querySelectorAll('[data-loja-montagem]').forEach(el => { const t = M[el.getAttribute('data-loja-montagem')]; if (t) montagens.push({ el, t }); });
  const app = document.querySelector('[data-cardapio-app]');
  if (app) montagens.push({ el: app, t: M.cardapio });

  let antes = { gav: false, painel: false, detalhe: null };
  let voltarFoco = null;
  function desenhar() {
    agendado = false;
    fns = [];
    const v = Object.assign(valores(), { jaAberto: !!st.jaAberto });
    for (const m of montagens) aplicar(m.el, render(m.t, v));
    efeitos(v);
  }

  /* ───── Efeitos depois de desenhar: cabeçalho, foco, rolagem, URL ───── */
  const raizDoc = document.documentElement;
  function efeitos(v) {
    // Contador do carrinho no cabeçalho
    document.querySelectorAll('[data-abre-carrinho]').forEach(b => {
      b.setAttribute('aria-label', v.rotuloCarrinho);
      const c = b.querySelector('.cabecalho__contador');
      if (c) { c.hidden = !v.temItens; c.textContent = v.total; c.className = 'cabecalho__contador' + v.contadorCls; }
    });
    const gavAberta = !!v.aberto, painelAberto = v.painelCls.indexOf('aberta') >= 0;
    const gav = document.querySelector('.loja .gav'), cfg = document.querySelector('.loja .cfg');
    if (gav) gav.inert = !gavAberta;
    if (cfg) cfg.inert = !painelAberto;
    raizDoc.classList.toggle('loja-travada', gavAberta || painelAberto);
    // Foco: ao abrir, vai para o botão de fechar; ao fechar, volta para quem abriu.
    if ((gavAberta && !antes.gav) || (painelAberto && !antes.painel)) {
      if (!voltarFoco) voltarFoco = document.activeElement;
      const alvo = (painelAberto ? cfg : gav) && (painelAberto ? cfg : gav).querySelector('.cfg__fecha, .gav__fecha');
      if (alvo) setTimeout(() => alvo.focus({ preventScroll: true }), 60);
    }
    if (!gavAberta && !painelAberto && (antes.gav || antes.painel) && voltarFoco) {
      if (document.contains(voltarFoco)) voltarFoco.focus({ preventScroll: true });
      voltarFoco = null;
    }
    // Cardápio: detalhe do produto com endereço próprio (?produto=)
    if (app && st.detalhe !== antes.detalhe) {
      const p = st.detalhe ? D.prods.find(x => x.id === st.detalhe) : null;
      document.title = p ? `${p.nome} | Cardápio CreamCherry` : tituloOriginal;
      const alvo = document.getElementById('conteudo');
      if (alvo && antes.detalhe !== undefined) window.scrollTo({ top: Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - 8), behavior: 'auto' });
    }
    if (app) sincronizarUrl();
    antes = { gav: gavAberta, painel: painelAberto, detalhe: st.detalhe };
  }
  const tituloOriginal = document.title;

  function urlDoEstado() {
    const u = new URL(location.href);
    ['produto', 'q', 'cat', 'linha', 'sabor'].forEach(k => u.searchParams.delete(k));
    if (st.detalhe) u.searchParams.set('produto', st.detalhe);
    else { if (st.q) u.searchParams.set('q', st.q); if (st.cat && st.cat !== 'todos') u.searchParams.set('cat', st.cat); }
    return u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '') + u.hash;
  }
  let ultimoDetalheUrl = null;
  function sincronizarUrl() {
    const alvo = urlDoEstado(), atual = location.pathname + location.search + location.hash;
    if (alvo === atual) { ultimoDetalheUrl = st.detalhe; return; }
    // Abrir ou fechar um produto cria uma entrada no histórico (o "voltar" do navegador funciona); busca e filtro não.
    if (st.detalhe !== ultimoDetalheUrl) history.pushState({ loja: 1 }, '', alvo); else history.replaceState({ loja: 1 }, '', alvo);
    ultimoDetalheUrl = st.detalhe;
  }
  function estadoDaUrl() {
    const q = new URLSearchParams(location.search);
    const produto = q.get('produto'), cat = q.get('cat'), linha = q.get('linha'), sabor = q.get('sabor');
    const o = { detalhe: null, cfg: null };
    if (produto && PROD.has(produto)) {
      const v = L.tudo(Object.assign({}, st, { detalhe: null, q: '', cat: 'todos' }), { set: x => Object.assign(o, x), depois() {} }, D);
      const card = v.pItens.find(x => x.href === '?produto=' + produto);
      if (card) card.abrir();
      else o.detalhe = produto;
    }
    o.q = (q.get('q') || '').slice(0, 60);
    o.cat = D.cats.some(c => c.id === cat) ? cat : 'todos';
    if (linha && D.linhas.some(l => l.id === linha)) o.linhaS = linha;
    if (cat && D.linhas.some(l => l.id === cat)) o.linhaS = cat; // link antigo: ?cat=gelattos
    const perfil = q.get('perfil');
    if (perfil && D.perfis.some(p => p.id === perfil)) o.perfilS = perfil;
    if (sabor && SAB.has(sabor) && !o.detalhe) o.escolha = { sabor };
    return o;
  }

  /* ───── Eventos (delegados) ───── */
  const dentroDaLoja = el => montagens.some(m => m.el.contains(el));
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-on-click]');
    if (t && dentroDaLoja(t)) {
      const fn = fns[+t.getAttribute('data-on-click')];
      if (!fn) return;
      // Links com endereço próprio continuam abrindo em nova aba com Ctrl/Cmd.
      if (t.tagName === 'A') { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); }
      fn(e);
      return;
    }
    const abre = e.target.closest('[data-abre-carrinho]');
    if (abre) { e.preventDefault(); voltarFoco = abre; H.set({ aberto: true, toast: null, cfg: null, escolha: null }); return; }
    const sabor = e.target.closest('[data-loja-sabor]');
    if (sabor) { e.preventDefault(); voltarFoco = sabor; H.set({ escolha: { sabor: sabor.getAttribute('data-loja-sabor') }, cfg: null, aberto: false }); return; }
    const prod = e.target.closest('[data-loja-produto]');
    if (prod) { e.preventDefault(); voltarFoco = prod; const m = valores()['m_' + prod.getAttribute('data-loja-produto')]; if (m) m.add(); }
  });
  document.addEventListener('input', e => {
    const t = e.target.closest('[data-on-change]');
    if (t && dentroDaLoja(t)) { const fn = fns[+t.getAttribute('data-on-change')]; if (fn) fn(e); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const v = valores();
    if (v.painelCls.indexOf('aberta') >= 0) { e.preventDefault(); v.cfgFechar(); }
    else if (v.aberto) { e.preventDefault(); v.fechar(); }
  });
  // Outra aba mudou o carrinho
  window.addEventListener('storage', e => { if (e.key === CHAVE || e.key === null) { st.cart = lerCarrinho(); agendar(); } });
  if (app) window.addEventListener('popstate', () => { Object.assign(st, estadoDaUrl()); ultimoDetalheUrl = st.detalhe; agendar(); });

  /* ───── Carrosséis da Home ───── */
  document.querySelectorAll('[data-car]').forEach(car => {
    if (car.hasAttribute('data-car-loop')) return carrosselLoop(car);
    const max = +car.getAttribute('data-car-max') || 0;
    const botoes = { ant: document.querySelectorAll(`[data-car-ant="${car.id}"]`), prox: document.querySelectorAll(`[data-car-prox="${car.id}"]`) };
    let i = 0;
    const mostrar = () => {
      car.style.setProperty('--i', i);
      botoes.ant.forEach(b => { b.disabled = i <= 0; });
      botoes.prox.forEach(b => { b.disabled = i >= max; });
      car.querySelectorAll('[data-borda]').forEach((li, k) => li.classList.toggle('sabor--borda', k === i || k === i + 5));
    };
    botoes.ant.forEach(b => b.addEventListener('click', () => { i = Math.max(0, i - 1); mostrar(); }));
    botoes.prox.forEach(b => b.addEventListener('click', () => { i = Math.min(max, i + 1); mostrar(); }));
    mostrar();
  });

  /* ───── Produtos favoritos (V2.3.0): reprodução automática em loop contínuo ─────
     Quatro voltas das cinco formas: o índice anda e, ao fim da transição, volta sem animação ao ponto equivalente
     (mesma imagem), sem salto. Pausa no hover, no foco, no toque/arraste, fora da tela, com a aba oculta e quando a
     pessoa pede; com "reduzir movimento" não há reprodução automática. Formas fora da janela ficam inert. */
  function carrosselLoop(car) {
    const N = +car.dataset.carN || 5, INI = N, PASSO = 4500, LIMIAR = 48;
    const faixa = car.querySelector('.car__faixa'), janela = car.querySelector('.car__janela');
    const itens = [...faixa.children];
    const cab = car.parentElement.querySelector('.cab--p2');
    const reduz = matchMedia('(prefers-reduced-motion: reduce)');
    const pausas = [...document.querySelectorAll(`[data-car-pausa="${car.id}"]`)];
    const est = { pedida: false, hover: false, foco: false, toque: false, visivel: true };
    let i = INI, relogioId = 0, toque = null, arrastou = false, retoma = 0;
    const norm = k => { while (k >= INI + N) k -= N; while (k < INI) k += N; return k; };
    const pausado = () => est.pedida || est.hover || est.foco || est.toque || !est.visivel || reduz.matches || document.hidden;
    // Formas fora da janela ficam inert (fora do Tab e da leitura), pela geometria real, em qualquer largura.
    // d: passos que a faixa ainda vai andar; as formas que vão entrar na janela já ficam ativas.
    const marcar = (d = 0) => {
      const jan = janela.getBoundingClientRect();
      const vis = itens.map(li => { const r = li.getBoundingClientRect(); return r.right > jan.left && r.left < jan.right; });
      const idx = vis.map((v, k) => (v ? k : -1)).filter(k => k >= 0);
      if (idx.length && d > 0) for (let k = 1; k <= d; k++) vis[Math.min(itens.length - 1, idx[idx.length - 1] + k)] = true;
      if (idx.length && d < 0) for (let k = 1; k <= -d; k++) vis[Math.max(0, idx[0] - k)] = true;
      itens.forEach((li, k) => { li.inert = !vis[k]; if (vis[k]) li.removeAttribute('aria-hidden'); else li.setAttribute('aria-hidden', 'true'); });
    };
    // Deslocamento pela posição real de cada forma (elas têm larguras diferentes): cada passo leva a forma seguinte
    // exatamente ao lugar da anterior, e cinco passos somam o comprimento real de uma volta, sem salto no loop.
    // A base é a posição que o CSS da V2.2.0 dá à primeira forma; recalculada quando a largura muda.
    let base = 0, offs = [];
    const aplicar = () => { if (offs.length) car.style.setProperty('--desloc', (base - (offs[i] - offs[0])).toFixed(2) + 'px'); };
    const medir = () => {
      car.classList.add('car--sem-transicao');
      car.classList.remove('car--medido');
      car.style.setProperty('--i', 0);
      const t = getComputedStyle(faixa).transform;
      base = t && t !== 'none' ? new DOMMatrixReadOnly(t).m41 : 0;
      offs = itens.map(li => li.offsetLeft);
      car.style.setProperty('--i', i);
      aplicar();
      car.classList.add('car--medido');
      marcar();
      requestAnimationFrame(() => requestAnimationFrame(() => car.classList.remove('car--sem-transicao')));
    };
    const pintar = (anim, d = 0) => {
      car.classList.toggle('car--sem-transicao', !anim);
      if (anim) marcar(d);
      car.style.setProperty('--i', i);
      aplicar();
      if (!anim) marcar();
    };
    const relogio = () => { clearInterval(relogioId); relogioId = setInterval(() => { if (!pausado()) ir(1, false); }, PASSO); };
    const ir = (d, manual) => {
      faixa.setAttribute('aria-live', manual ? 'polite' : 'off');
      if (reduz.matches) { i = norm(i + d); pintar(false); } else { i += d; pintar(true, d); }
      if (manual) relogio();
    };
    faixa.addEventListener('transitionend', e => {
      if (e.target !== faixa) return;
      const n = norm(i);
      if (n === i) { marcar(); return; }
      i = n; pintar(false);
      requestAnimationFrame(() => requestAnimationFrame(() => car.classList.remove('car--sem-transicao')));
    });
    document.querySelectorAll(`[data-car-ant="${car.id}"]`).forEach(b => b.addEventListener('click', () => ir(-1, true)));
    document.querySelectorAll(`[data-car-prox="${car.id}"]`).forEach(b => b.addEventListener('click', () => ir(1, true)));
    const atualizarPausa = () => pausas.forEach(b => {
      b.hidden = reduz.matches;
      b.setAttribute('aria-pressed', String(est.pedida));
      b.setAttribute('aria-label', est.pedida ? 'Retomar a passagem automática dos produtos' : 'Pausar a passagem automática dos produtos');
    });
    // Retomar dá um retorno imediato: a próxima forma entra logo, e o ciclo de 4,5 s recomeça a partir dela.
    pausas.forEach(b => b.addEventListener('click', () => {
      est.pedida = !est.pedida; atualizarPausa(); relogio();
      if (!est.pedida) setTimeout(() => { if (!pausado()) { ir(1, false); relogio(); } }, 450);
    }));
    if (reduz.addEventListener) reduz.addEventListener('change', atualizarPausa);
    // Hover: só sobre as formas (não sobre a faixa inteira nem sobre as setas e o botão de pausa).
    faixa.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') est.hover = !!e.target.closest('.forma'); });
    faixa.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') est.hover = false; });
    // Foco: só o foco por teclado (:focus-visible) pausa; o foco que fica no botão depois de um clique não pausa.
    for (const alvo of [car, cab].filter(Boolean)) {
      alvo.addEventListener('focusin', e => { est.foco = e.target.matches(':focus-visible'); });
      alvo.addEventListener('focusout', e => { if (!e.relatedTarget || !(car.contains(e.relatedTarget) || (cab && cab.contains(e.relatedTarget)))) est.foco = false; });
    }
    let quadroMedida;
    addEventListener('resize', () => { cancelAnimationFrame(quadroMedida); quadroMedida = requestAnimationFrame(medir); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { est.visivel = es[0].isIntersecting; }, { threshold: .25 }).observe(car);
    // Arrastar e deslizar: só depois de 8 px na horizontal; o clique que encerra um arraste é descartado.
    janela.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      clearTimeout(retoma); arrastou = false;
      toque = { x: e.clientX, y: e.clientY, id: e.pointerId };
      est.toque = true;
    });
    janela.addEventListener('pointermove', e => {
      if (!toque || toque.id !== e.pointerId) return;
      const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
      if (!arrastou && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { arrastou = true; try { janela.setPointerCapture(e.pointerId); } catch (_) { /* sem captura */ } car.classList.add('car--arrastando', 'car--sem-transicao'); }
      if (arrastou) car.style.setProperty('--arrasto', Math.max(-200, Math.min(200, dx)) + 'px');
    });
    const soltar = e => {
      if (!toque) return;
      const dx = arrastou ? e.clientX - toque.x : 0;
      toque = null;
      car.classList.remove('car--arrastando', 'car--sem-transicao');
      car.style.setProperty('--arrasto', '0px');
      if (dx <= -LIMIAR) ir(1, true); else if (dx >= LIMIAR) ir(-1, true);
      relogio();
      retoma = setTimeout(() => { est.toque = false; }, e.pointerType === 'mouse' ? 0 : 2500);
      if (arrastou) setTimeout(() => { arrastou = false; }, 0);
    };
    janela.addEventListener('pointerup', soltar);
    janela.addEventListener('pointercancel', soltar);
    janela.addEventListener('click', e => { if (arrastou) { e.preventDefault(); e.stopPropagation(); } }, true);
    medir();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    addEventListener('load', medir);
    atualizarPausa();
    relogio();
  }

  /* ───── Revelações por rolagem sem animation-timeline (Safari, Firefox) ───── */
  // Com suporte nativo, o CSS cuida de tudo. Sem ele, um IntersectionObserver mostra cada bloco ao entrar na tela.
  // Respeita "reduzir movimento"; se este código não rodar, nada fica escondido (o CSS depende de .io-pronto).
  if (!(window.CSS && CSS.supports('animation-timeline: view()')) && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const blocos = document.querySelectorAll('[data-revela]');
    if (blocos.length) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
      blocos.forEach(b => io.observe(b));
      document.documentElement.classList.add('io-pronto');
    }
  }

  // Primeiro desenho
  if (app) { Object.assign(st, estadoDaUrl()); ultimoDetalheUrl = st.detalhe; antes.detalhe = undefined; }
  document.documentElement.classList.add('loja-pronta');
  desenhar();
})();
