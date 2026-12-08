/* Central de ajuda (V2.3.0): busca local nas perguntas e respostas, filtro por assunto, sugestões e atalhos.
   Só atua no conteúdo da própria página; sem serviço externo. */
(() => {
  'use strict';
  const busca = document.getElementById('busca-faq');
  if (!busca) return;
  const grupos = [...document.querySelectorAll('[data-grupo-faq]')];
  const filtros = [...document.querySelectorAll('[data-assunto]')];
  const vazio = document.querySelector('[data-faq-vazio]');
  const contagem = document.querySelector('[data-faq-contagem]');
  const limpaCampo = document.querySelector('.aj-busca__limpa');
  const nomes = Object.fromEntries(grupos.map(g => [g.dataset.grupoFaq, g.querySelector('.aj-grupo__titulo').textContent.trim()]));
  const normalizar = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // Pergunta, resposta e nome do assunto entram na busca.
  const textos = new Map(grupos.flatMap(g => [...g.querySelectorAll('details')].map(d => [d, normalizar(d.textContent + ' ' + nomes[g.dataset.grupoFaq])])));
  const total = textos.size;
  let assunto = 'todos';

  const aplicar = () => {
    const q = busca.value.trim();
    const termos = normalizar(q).split(/\s+/).filter(Boolean);
    let n = 0;
    for (const g of grupos) {
      let k = 0;
      for (const d of g.querySelectorAll('details')) {
        const ok = (assunto === 'todos' || g.dataset.grupoFaq === assunto) && termos.every(t => textos.get(d).includes(t));
        d.hidden = !ok;
        if (ok) k++;
      }
      g.hidden = k === 0;
      n += k;
    }
    filtros.forEach(f => f.setAttribute('aria-pressed', String(f.dataset.assunto === assunto)));
    vazio.hidden = n > 0;
    limpaCampo.hidden = !q;
    const emAssunto = assunto === 'todos' ? '' : ' em ' + nomes[assunto];
    contagem.textContent = termos.length
      ? (n === 0 ? `Nenhum resultado para “${q}”` : `${n} ${n === 1 ? 'resultado' : 'resultados'} para “${q}”${emAssunto}`)
      : (assunto === 'todos' ? `${total} perguntas` : `${n} perguntas${emAssunto}`);
  };
  const irPerguntas = () => document.getElementById('aj-perguntas').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

  let espera;
  busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(aplicar, 120); });
  filtros.forEach(f => f.addEventListener('click', () => { assunto = f.dataset.assunto === assunto && assunto !== 'todos' ? 'todos' : f.dataset.assunto; aplicar(); }));
  document.querySelectorAll('[data-faq-limpar]').forEach(b => b.addEventListener('click', () => { busca.value = ''; assunto = 'todos'; aplicar(); busca.focus(); }));
  document.querySelectorAll('[data-sugestao]').forEach(b => b.addEventListener('click', () => { busca.value = b.dataset.sugestao; aplicar(); irPerguntas(); }));
  document.querySelectorAll('[data-atalho]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); assunto = a.dataset.atalho; aplicar(); irPerguntas(); }));

  // Link direto para uma pergunta (#id): abre e mostra.
  const abrirDoEndereco = () => {
    const alvo = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (alvo?.tagName === 'DETAILS') { alvo.hidden = false; alvo.closest('[data-grupo-faq]').hidden = false; alvo.open = true; alvo.querySelector('summary').focus({ preventScroll: true }); alvo.scrollIntoView({ block: 'center' }); }
  };
  addEventListener('hashchange', abrirDoEndereco);
  abrirDoEndereco();
})();
