/* CreamCherry V2.3.0 — Sobre nós, Atacado e Ajuda: revelações por rolagem, percurso da história e seletor de públicos.
   Sem JavaScript, tudo aparece no estado final (o CSS só esconde quando <html> tem .v23-io). */
(() => {
  'use strict';
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');

  /* ── Revelações por rolagem ── */
  const blocos = document.querySelectorAll('[data-v23]');
  if (blocos.length && 'IntersectionObserver' in window && !reduz.matches) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    blocos.forEach(b => io.observe(b));
    document.documentElement.classList.add('v23-io');
  }

  /* ── Sobre nós: percurso único entre "A vontade", os quatro marcos e "A lembrança" ──
     As posições são medidas na própria página (sem alturas fixas); a curva passa pelo centro de cada marco
     (Catmull-Rom). A faixa rosa e o tracejado usam o mesmo path; o desenho acompanha a rolagem. */
  const trilha = document.querySelector('[data-trilha]');
  if (trilha) {
    const svg = trilha.querySelector('.sb-fio');
    const caminhos = svg.querySelectorAll('path');
    const celular = matchMedia('(max-width: 899px)');
    const desenhar = () => {
      if (reduz.matches) { svg.style.clipPath = ''; return; }
      const r = trilha.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * .72 - r.top) / r.height));
      svg.style.clipPath = `inset(0 0 ${((1 - p) * 100).toFixed(2)}% 0)`;
    };
    const medir = () => {
      const r = trilha.getBoundingClientRect();
      if (!r.width) return;
      const cel = celular.matches;
      const ponto = (el, borda) => {
        const b = el.getBoundingClientRect();
        const ponta = cel && el.querySelector('span');
        const a = ponta ? ponta.getBoundingClientRect() : b;
        return { x: a.left + a.width / 2 - r.left, y: (borda === 'base' ? b.bottom : borda === 'topo' ? b.top : b.top + b.height / 2) - r.top };
      };
      const pts = [ponto(trilha.querySelector('.sb-trilha__ponta--ini'), 'base')];
      const marcos = [...trilha.querySelectorAll('.sb-cap__marco')].map(m => ponto(m));
      marcos.forEach((m, k) => {
        if (k && !cel) { const a = marcos[k - 1]; pts.push({ x: a.x + (k % 2 ? 58 : -58), y: (a.y + m.y) / 2 }); }
        pts.push(m);
      });
      pts.push(ponto(trilha.querySelector('.sb-trilha__ponta--fim'), 'topo'));
      const f = n => Math.round(n * 10) / 10;
      let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
      }
      svg.setAttribute('viewBox', `0 0 ${f(r.width)} ${f(r.height)}`);
      caminhos.forEach(c => c.setAttribute('d', d));
      desenhar();
    };
    let quadro;
    const agendar = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(medir); };
    addEventListener('resize', agendar);
    addEventListener('load', agendar);
    addEventListener('scroll', desenhar, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(agendar).observe(trilha);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(agendar);
    medir();
  }

  /* ── Atacado: seletor de públicos (o perfil do formulário é preenchido por js/atacado.js via data-escolhe-perfil) ── */
  const botoes = [...document.querySelectorAll('[data-seg]')];
  if (botoes.length) {
    const slides = [...document.querySelectorAll('[data-slide]')];
    // No desktop os palcos ficam sobrepostos: só o ativo recebe foco e cliques. No celular, todos aparecem.
    const desktop = matchMedia('(min-width: 900px)');
    let atual = '0';
    const ativar = k => {
      atual = k;
      botoes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.seg === k)));
      slides.forEach(s => { const ativo = s.dataset.slide === k; s.classList.toggle('at-slide--ativo', ativo); s.inert = desktop.matches && !ativo; });
    };
    ativar(atual);
    if (desktop.addEventListener) desktop.addEventListener('change', () => ativar(atual));
    botoes.forEach(b => {
      b.addEventListener('click', () => ativar(b.dataset.seg));
      b.addEventListener('focus', () => ativar(b.dataset.seg));
      b.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) ativar(b.dataset.seg); });
    });
    document.querySelectorAll('[data-ir-seg]').forEach(a => a.addEventListener('click', () => ativar(a.dataset.irSeg)));
  }
})();
