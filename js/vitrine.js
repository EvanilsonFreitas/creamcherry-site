/* Vitrine da página inicial: o palco mostra o sabor escolhido no trilho.
   Cada item continua sendo um link para a ficha. Com mouse ou teclado, passar ou focar escolhe;
   em telas de toque, o primeiro toque escolhe e o segundo abre a ficha. Sem JavaScript, são links. */
(() => {
  'use strict';
  const vitrine = document.querySelector('[data-vitrine]');
  if (!vitrine) return;
  const palco = vitrine.querySelector('[data-palco]');
  const itens = [...vitrine.querySelectorAll('[data-sabor]')];
  const pecas = [...vitrine.querySelectorAll('[data-peca]')];
  const faixa = vitrine.querySelector('.trilho__faixa');

  const mostrar = slug => {
    itens.forEach(i => {
      const ativo = i.dataset.sabor === slug;
      i.classList.toggle('ativo', ativo);
      if (ativo) i.setAttribute('aria-current', 'true'); else i.removeAttribute('aria-current');
    });
    pecas.forEach(p => {
      const ativa = p.dataset.peca === slug;
      if (ativa && p.hidden) p.querySelector('img')?.setAttribute('loading', 'eager');
      p.hidden = !ativa;
      if (ativa) palco.style.setProperty('--cor', p.dataset.cor);
    });
  };

  itens.forEach(item => {
    let toque = false;
    let jaEscolhido = false;
    item.addEventListener('pointerdown', e => { toque = e.pointerType === 'touch'; jaEscolhido = item.classList.contains('ativo'); });
    item.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') mostrar(item.dataset.sabor); });
    item.addEventListener('focus', () => { if (!toque) mostrar(item.dataset.sabor); });
    item.addEventListener('click', e => {
      if (toque && !jaEscolhido) { e.preventDefault(); mostrar(item.dataset.sabor); }
      toque = false;
    });
  });

  const setas = [...vitrine.querySelectorAll('[data-rola]')];
  const atualizarSetas = () => {
    setas[0].disabled = faixa.scrollLeft < 4;
    setas[1].disabled = faixa.scrollLeft + faixa.clientWidth > faixa.scrollWidth - 4;
  };
  setas.forEach(s => s.addEventListener('click', () => faixa.scrollBy({ left: Number(s.dataset.rola) * faixa.clientWidth * 0.8 })));
  faixa.addEventListener('scroll', atualizarSetas, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(atualizarSetas).observe(faixa);
  atualizarSetas();
})();
