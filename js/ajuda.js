/* Central de ajuda: busca e filtro por assunto nas perguntas frequentes. */
(() => {
  'use strict';
  const busca = document.getElementById('busca-faq');
  if (!busca) return;
  const grupos = [...document.querySelectorAll('[data-grupo-faq]')];
  const chips = [...document.querySelectorAll('[data-assunto]')];
  const vazio = document.querySelector('[data-faq-vazio]');
  const contagem = document.querySelector('[data-faq-contagem]');
  const normalizar = v => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const textos = new Map(grupos.flatMap(g => [...g.querySelectorAll('details')]).map(d => [d, normalizar(d.textContent)]));
  let assunto = 'todos';

  const aplicar = () => {
    const termos = normalizar(busca.value.trim()).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const g of grupos) {
      let n = 0;
      for (const d of g.querySelectorAll('details')) {
        const ok = (assunto === 'todos' || g.dataset.grupoFaq === assunto) && termos.every(t => textos.get(d).includes(t));
        d.hidden = !ok;
        if (ok) n++;
      }
      g.hidden = n === 0;
      total += n;
    }
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.assunto === assunto)));
    vazio.hidden = total > 0;
    contagem.textContent = termos.length || assunto !== 'todos' ? `${total} ${total === 1 ? 'pergunta encontrada' : 'perguntas encontradas'}` : '';
  };

  let espera;
  busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(aplicar, 150); });
  chips.forEach(c => c.addEventListener('click', () => { assunto = c.dataset.assunto; aplicar(); }));
  document.querySelector('[data-faq-limpar]').addEventListener('click', () => { busca.value = ''; assunto = 'todos'; aplicar(); busca.focus(); });

  const abrirDoEndereco = () => {
    const alvo = location.hash && document.getElementById(location.hash.slice(1));
    if (alvo?.tagName === 'DETAILS') { alvo.open = true; alvo.querySelector('summary').focus({ preventScroll: true }); alvo.scrollIntoView({ block: 'center' }); }
  };
  addEventListener('hashchange', abrirDoEndereco);
  abrirDoEndereco();
})();
