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
  // Arrastar e deslizar (toque, caneta ou mouse) para os carrosséis: só vira arraste depois de 8 px na horizontal,
  // a rolagem vertical continua com o navegador (touch-action: pan-y) e o clique que encerra um arraste é descartado.
  function arrastavel(janela, { inicio, mover, fim }) {
    let toque = null, arrastou = false;
    janela.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      arrastou = false;
      toque = { x: e.clientX, y: e.clientY, id: e.pointerId, tipo: e.pointerType };
      inicio(toque);
    });
    janela.addEventListener('pointermove', e => {
      if (!toque || toque.id !== e.pointerId) return;
      const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
      if (!arrastou && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { arrastou = true; try { janela.setPointerCapture(e.pointerId); } catch (_) { /* sem captura */ } }
      if (arrastou) mover(dx);
    });
    const soltar = e => {
      if (!toque || toque.id !== e.pointerId) return;
      const t = toque; toque = null;
      fim(arrastou ? e.clientX - t.x : 0, t.tipo, e.type === 'pointercancel');
      if (arrastou) setTimeout(() => { arrastou = false; }, 0);
    };
    janela.addEventListener('pointerup', soltar);
    janela.addEventListener('pointercancel', soltar);
    janela.addEventListener('click', e => { if (arrastou) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  // Sabores populares: carrossel por posições. O arraste acompanha o dedo e, ao soltar, vai à posição mais próxima.
  document.querySelectorAll('[data-car]').forEach(car => {
    if (car.hasAttribute('data-car-loop')) return carrosselLoop(car);
    // Limite das setas pela geometria real (V2.3.4): o último sabor precisa caber inteiro, com a mesma folga do início.
    // O valor do HTML (data-car-max) fica como reserva até a primeira medida.
    let max = +car.getAttribute('data-car-max') || 0;
    const botoes = { ant: document.querySelectorAll(`[data-car-ant="${car.id}"]`), prox: document.querySelectorAll(`[data-car-prox="${car.id}"]`) };
    const faixa = car.querySelector('.car__faixa'), janela = car.querySelector('.car__janela');
    let i = 0;
    const mostrar = () => {
      car.style.setProperty('--i', i);
      botoes.ant.forEach(b => { b.disabled = i <= 0; });
      botoes.prox.forEach(b => { b.disabled = i >= max; });
      car.querySelectorAll('[data-borda]').forEach((li, k) => li.classList.toggle('sabor--borda', k === i || k === i + 5));
    };
    botoes.ant.forEach(b => b.addEventListener('click', () => { i = Math.max(0, i - 1); mostrar(); }));
    botoes.prox.forEach(b => b.addEventListener('click', () => { i = Math.min(max, i + 1); mostrar(); }));
    const medirLimite = () => {
      const itens = faixa.children, ult = itens[itens.length - 1];
      if (!janela || !ult || itens.length < 2) return;
      const passo = itens[1].offsetLeft - itens[0].offsetLeft;
      car.classList.add('car--arrastando'); // sem transição durante a leitura
      car.style.setProperty('--i', 0);
      const t = getComputedStyle(faixa).transform, inicio = t && t !== 'none' ? new DOMMatrixReadOnly(t).m41 : 0;
      const fim = ult.offsetLeft + ult.offsetWidth + 2 * inicio - janela.clientWidth;
      car.style.setProperty('--p1-limite', Math.min(inicio, janela.clientWidth - inicio - ult.offsetLeft - ult.offsetWidth).toFixed(1) + 'px');
      max = passo > 0 ? Math.max(0, Math.ceil(fim / passo - .02)) : 0;
      i = Math.min(i, max);
      mostrar();
      requestAnimationFrame(() => requestAnimationFrame(() => car.classList.remove('car--arrastando')));
    };
    let quadroLimite;
    addEventListener('resize', () => { cancelAnimationFrame(quadroLimite); quadroLimite = requestAnimationFrame(medirLimite); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirLimite);
    if (janela && faixa) {
      const passo = () => { const a = faixa.children[0], b = faixa.children[1]; return a && b ? b.offsetLeft - a.offsetLeft : 200; };
      arrastavel(janela, {
        inicio: () => {},
        mover: dx => {
          // Nas pontas, o conteúdo resiste (um terço do movimento), sinalizando o fim da lista.
          const borda = (dx > 0 && i <= 0) || (dx < 0 && i >= max);
          car.classList.add('car--arrastando');
          car.style.setProperty('--arrasto', (borda ? dx / 3 : dx).toFixed(1) + 'px');
        },
        fim: dx => {
          car.classList.remove('car--arrastando');
          car.style.setProperty('--arrasto', '0px');
          if (Math.abs(dx) < 40) return;
          const n = Math.max(1, Math.round(Math.abs(dx) / passo()));
          i = Math.max(0, Math.min(max, i + (dx < 0 ? n : -n)));
          mostrar();
        },
      });
    }
    mostrar();
    medirLimite();
  });

  /* ───── Produtos favoritos (V2.3.2): faixa em movimento linear contínuo ─────
     A faixa anda a uma velocidade constante, em px/s, medida pelo tempo real entre quadros (igual em 60 Hz e 120 Hz).
     Quatro voltas das cinco formas: a posição fica sempre dentro da segunda volta, e a troca por uma volta equivalente
     (mesma imagem) é invisível. Pausa no hover sobre as formas, no foco por teclado, no toque/arraste, fora da tela, com
     a aba oculta e quando a pessoa pede; ao retomar, sai da mesma posição, ganhando velocidade em 0,7 s. As setas levam
     suavemente à forma seguinte ou anterior. Com "reduzir movimento", não há movimento automático. Formas fora da janela
     ficam inert e aria-hidden (fora do Tab e da leitura), para as cópias do loop não se repetirem. */
  function carrosselLoop(car) {
    const N = +car.dataset.carN || 5, RAMPA = 700, SETA = 650;
    const faixa = car.querySelector('.car__faixa'), janela = car.querySelector('.car__janela');
    const itens = [...faixa.children];
    const cab = car.parentElement.querySelector('.cab--p2');
    const reduz = matchMedia('(prefers-reduced-motion: reduce)');
    const estreita = matchMedia('(max-width: 899px)');
    const VEL = () => (estreita.matches ? 26 : 32); // px/s
    const pausas = [...document.querySelectorAll(`[data-car-pausa="${car.id}"]`)];
    const est = { pedida: false, hover: false, foco: false, toque: false, visivel: true };
    let pos = 0, volta = 0, base = 0, offs = [], larg = [], janW = 0, ativo = [];
    let quadro = 0, ultimo = 0, fator = 0, anim = null, retoma = 0, arrastoDe = 0;
    const pausado = () => est.pedida || est.hover || est.foco || est.toque || !est.visivel || reduz.matches || document.hidden;
    const normal = p => { if (!volta) return p; let q = (p - volta) % volta; if (q < 0) q += volta; return q + volta; };
    // Formas que tocam a janela ficam ativas, mais uma de cada lado (para o Tab poder seguir; o foco traz a forma à vista).
    const marcar = x => {
      const vis = itens.map((li, k) => offs[k] + x + larg[k] > 0 && offs[k] + x < janW);
      const idx = vis.map((v, k) => (v ? k : -1)).filter(k => k >= 0);
      if (idx.length) { if (idx[0] > 0) vis[idx[0] - 1] = true; if (idx[idx.length - 1] < itens.length - 1) vis[idx[idx.length - 1] + 1] = true; }
      itens.forEach((li, k) => {
        if (ativo[k] === vis[k]) return;
        ativo[k] = vis[k]; li.inert = !vis[k];
        if (vis[k]) li.removeAttribute('aria-hidden'); else li.setAttribute('aria-hidden', 'true');
      });
    };
    const pintar = () => {
      if (!volta) return;
      const x = base - normal(pos);
      faixa.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      marcar(x);
    };
    const quadroDe = t => {
      quadro = 0;
      const dt = ultimo ? Math.min(t - ultimo, 64) : 0;
      ultimo = t;
      if (anim) {
        const k = Math.min(1, (t - anim.t0) / anim.dur);
        pos = anim.de + (anim.para - anim.de) * (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
        if (k >= 1) { anim = null; pos = normal(pos); fator = 0; }
      } else if (!pausado()) {
        fator = Math.min(1, fator + dt / RAMPA);
        pos = normal(pos + VEL() * fator * dt / 1000);
      }
      pintar();
      if (anim || !pausado()) quadro = requestAnimationFrame(quadroDe);
      else { ultimo = 0; fator = 0; }
    };
    // Um único ciclo de animação por vez: só agenda se não houver um quadro pendente.
    const agendar = () => { if (!quadro && volta && (anim || !pausado())) { ultimo = 0; quadro = requestAnimationFrame(quadroDe); } };
    const animar = (para, dur) => {
      if (reduz.matches) { anim = null; pos = normal(para); pintar(); return; }
      anim = { de: pos, para, t0: performance.now(), dur };
      agendar();
    };
    // Setas: até a próxima (ou anterior) posição real de forma, a partir de onde a faixa está (ou vai parar).
    const ir = d => {
      if (!volta) return;
      const ref = anim ? anim.para : pos, n = normal(ref), desvio = ref - n;
      // Se a faixa já está quase numa forma (menos de 30% de uma forma), a seta segue para a outra, para o passo ser visível.
      const alvos = offs.map(o => o - offs[0]), m = 0.3 * volta / N;
      const para = d > 0 ? alvos.find(a => a > n + m) : alvos.filter(a => a < n - m).pop();
      if (para !== undefined) animar(para + desvio, SETA);
    };
    const medir = () => {
      const fr = volta ? (normal(pos) - volta) / volta : 0;
      faixa.style.transform = '';
      car.style.setProperty('--i', 0);
      const t = getComputedStyle(faixa).transform;
      base = t && t !== 'none' ? new DOMMatrixReadOnly(t).m41 : 0;
      offs = itens.map(li => li.offsetLeft);
      larg = itens.map(li => li.offsetWidth);
      janW = janela.clientWidth;
      volta = offs[N] - offs[0];
      pos = volta * (1 + fr);
      if (anim) anim = null;
      car.classList.add('car--continuo');
      ativo = [];
      pintar();
      agendar();
    };
    document.querySelectorAll(`[data-car-ant="${car.id}"]`).forEach(b => b.addEventListener('click', () => ir(-1)));
    document.querySelectorAll(`[data-car-prox="${car.id}"]`).forEach(b => b.addEventListener('click', () => ir(1)));
    const atualizarPausa = () => pausas.forEach(b => {
      b.hidden = reduz.matches;
      b.setAttribute('aria-pressed', String(est.pedida));
      b.setAttribute('aria-label', est.pedida ? 'Retomar a passagem automática dos produtos' : 'Pausar a passagem automática dos produtos');
    });
    // Pausa pedida: para na hora e só termina por outro toque no botão (hover, foco, visibilidade e setas não a desfazem).
    pausas.forEach(b => b.addEventListener('click', () => { est.pedida = !est.pedida; atualizarPausa(); agendar(); }));
    if (reduz.addEventListener) reduz.addEventListener('change', () => { atualizarPausa(); agendar(); });
    // Hover: só sobre as formas (não sobre a faixa inteira nem sobre as setas e o botão de pausa), e só pelo movimento
    // real do mouse. Com o cursor parado, o vão entre duas formas passando por baixo dele não liga nem desliga a pausa
    // (sem isso, a faixa parava e retomava em sequência, num efeito de travamento).
    let cursor = null;
    janela.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || (cursor && cursor.x === e.clientX && cursor.y === e.clientY)) return;
      cursor = { x: e.clientX, y: e.clientY };
      const h = !!e.target.closest('.forma');
      if (h !== est.hover) { est.hover = h; agendar(); }
    });
    janela.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { cursor = null; est.hover = false; agendar(); } });
    // Foco: só o foco por teclado (:focus-visible) pausa; o foco que fica no botão depois de um clique não pausa.
    // Uma forma focada pelo teclado que esteja cortada desliza até ficar inteira na janela.
    for (const alvo of [car, cab].filter(Boolean)) {
      alvo.addEventListener('focusin', e => {
        est.foco = e.target.matches(':focus-visible');
        const li = est.foco && e.target.closest('.car__faixa > li');
        if (li && volta) {
          const k = itens.indexOf(li), x = base - normal(pos), esq = offs[k] + x, dir = esq + larg[k], m = 16;
          if (esq < m) animar(pos + esq - m, 400); else if (dir > janW - m) animar(pos + dir - janW + m, 400);
        }
        agendar();
      });
      alvo.addEventListener('focusout', e => { if (!e.relatedTarget || !(car.contains(e.relatedTarget) || (cab && cab.contains(e.relatedTarget)))) { est.foco = false; agendar(); } });
    }
    document.addEventListener('visibilitychange', agendar);
    let quadroMedida;
    addEventListener('resize', () => { cancelAnimationFrame(quadroMedida); quadroMedida = requestAnimationFrame(medir); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { est.visivel = es[0].isIntersecting; agendar(); }, { threshold: .25 }).observe(car);
    // Toque e arraste: a faixa segue o dedo livremente (o loop continua durante o arraste) e, ao soltar, a passagem
    // retoma suavemente do ponto em que ficou, depois de 1,2 s no toque.
    arrastavel(janela, {
      inicio: () => {
        clearTimeout(retoma);
        if (anim) { pos = normal(pos); anim = null; }
        arrastoDe = pos; est.toque = true;
      },
      mover: dx => { car.classList.add('car--arrastando'); pos = arrastoDe - dx; pintar(); },
      fim: (dx, tipo) => {
        car.classList.remove('car--arrastando');
        pos = normal(pos);
        retoma = setTimeout(() => { est.toque = false; agendar(); }, tipo === 'mouse' ? 0 : 1200);
      },
    });
    medir();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    addEventListener('load', medir);
    atualizarPausa();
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
