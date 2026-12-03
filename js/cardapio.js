/* Cardápio: busca sem acentos, filtros por categoria, linha e perfil, estado na URL.
   Os cartões já vêm no HTML; o script apenas filtra. */
(() => {
  'use strict';
  const { PRODUTOS, LINHAS, PERFIS, CATEGORIAS } = window.CREAM_CATALOGO;
  const grade = document.querySelector('[data-grade]');
  if (!grade) return;
  const cartoes = [...grade.querySelectorAll('[data-slug]')];
  const busca = document.getElementById('busca');
  const contagem = document.querySelector('[data-contagem]');
  const vazio = document.querySelector('[data-vazio]');
  const btnLimpar = document.querySelector('[data-limpar]');
  const rotuloPerfil = document.querySelector('[data-perfil-ativo]');
  const chips = [...document.querySelectorAll('[data-grupo]')];

  const normalizar = v => String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const nomeDe = (lista, id) => lista.find(x => x.id === id)?.nome || '';
  const indice = new Map(PRODUTOS.map(p => [p.slug, normalizar([p.nome, p.resumo, nomeDe(LINHAS, p.linha), nomeDe(CATEGORIAS, p.categoria), ...p.perfis.map(i => nomeDe(PERFIS, i))].join(' '))]));
  const existe = (lista, id) => lista.some(x => x.id === id);

  const inicial = () => {
    const q = new URLSearchParams(location.search);
    const cat = q.get('cat');
    return {
      // Links antigos (?cat=tradicionais, especiais, gelattos) continuam funcionando.
      categoria: existe(CATEGORIAS, cat) ? cat : 'todos',
      linha: existe(LINHAS, q.get('linha')) ? q.get('linha') : existe(LINHAS, cat) ? cat : 'todos',
      perfil: existe(PERFIS, q.get('perfil')) ? q.get('perfil') : null,
      termo: (q.get('q') || '').slice(0, 60),
    };
  };
  const estado = inicial();
  busca.value = estado.termo;
  // Endereços com #buscar abrem o cardápio já na busca de sabores.
  const focarBusca = () => { if (location.hash === '#buscar') { busca.scrollIntoView({ block: 'center' }); busca.focus({ preventScroll: true }); } };
  addEventListener('hashchange', focarBusca);
  requestAnimationFrame(focarBusca);

  const salvarURL = () => {
    const q = new URLSearchParams();
    if (estado.categoria !== 'todos') q.set('cat', estado.categoria);
    if (estado.linha !== 'todos') q.set('linha', estado.linha);
    if (estado.perfil) q.set('perfil', estado.perfil);
    if (estado.termo) q.set('q', estado.termo);
    history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  };

  const aplicar = ({ gravar = true } = {}) => {
    const termo = normalizar(estado.termo);
    let n = 0;
    for (const c of cartoes) {
      const ok = (estado.categoria === 'todos' || c.dataset.categoria === estado.categoria)
        && (estado.linha === 'todos' || c.dataset.linha === estado.linha)
        && (!estado.perfil || c.dataset.perfis.split(' ').includes(estado.perfil))
        && (!termo || termo.split(/\s+/).every(t => indice.get(c.dataset.slug).includes(t)));
      c.hidden = !ok;
      if (ok) n++;
    }
    chips.forEach(ch => ch.setAttribute('aria-pressed', String(estado[ch.dataset.grupo] === ch.dataset.valor)));
    const forte = document.createElement('strong');
    forte.textContent = String(n);
    contagem.replaceChildren(forte, ` ${n === 1 ? 'sabor' : 'sabores'}. Consulte a disponibilidade antes de pedir.`);
    const filtrado = estado.categoria !== 'todos' || estado.linha !== 'todos' || estado.perfil || estado.termo;
    btnLimpar.hidden = !filtrado || n === 0;
    rotuloPerfil.hidden = !estado.perfil;
    rotuloPerfil.textContent = estado.perfil ? `Humor: ${nomeDe(PERFIS, estado.perfil)}` : '';
    vazio.hidden = n > 0;
    grade.hidden = n === 0;
    if (n === 0) {
      const complementos = estado.categoria === 'complementos';
      vazio.querySelector('[data-vazio-titulo]').textContent = complementos ? 'Complementos: consulte a equipe' : 'Nenhum sabor com esses filtros';
      vazio.querySelector('[data-vazio-texto]').textContent = complementos
        ? 'As opções de casquinhas, coberturas e acompanhamentos mudam conforme o momento. Pergunte o que está disponível.'
        : 'Tente outro nome ou limpe os filtros para ver tudo.';
    }
    if (gravar) salvarURL();
  };

  const limpar = () => { Object.assign(estado, { categoria: 'todos', linha: 'todos', perfil: null, termo: '' }); busca.value = ''; aplicar(); };

  chips.forEach(ch => ch.addEventListener('click', () => {
    estado[ch.dataset.grupo] = ch.dataset.valor;
    // Trocar de categoria zera a linha, para não esconder tudo por combinação impossível.
    if (ch.dataset.grupo === 'categoria') estado.linha = 'todos';
    aplicar();
  }));
  let espera;
  busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { estado.termo = busca.value.trim(); aplicar(); }, 140); });
  busca.form.addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); estado.termo = busca.value.trim(); aplicar(); busca.blur(); });
  btnLimpar.addEventListener('click', () => { limpar(); busca.focus(); });
  document.querySelector('[data-limpar-vazio]').addEventListener('click', () => { limpar(); busca.focus(); });
  document.querySelectorAll('a[data-perfil]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    Object.assign(estado, { categoria: 'todos', linha: 'todos', perfil: a.dataset.perfil, termo: '' });
    busca.value = '';
    aplicar();
    const topo = document.getElementById('resultados-titulo').closest('section');
    topo.scrollIntoView({ block: 'start' });
    topo.setAttribute('tabindex', '-1');
    topo.focus({ preventScroll: true });
  }));

  // Com os filtros fixos no topo, a rolagem causada pelo foco do teclado precisa descontar a altura deles
  // (WCAG 2.4.11: o elemento focado não pode ficar encoberto).
  const filtros = document.querySelector('[data-filtros]');
  const reservarTopo = () => {
    const fixos = getComputedStyle(filtros).position === 'sticky';
    document.documentElement.style.scrollPaddingTop = fixos ? `${Math.ceil(filtros.offsetHeight + parseFloat(getComputedStyle(filtros).top) + 12)}px` : '';
  };
  if ('ResizeObserver' in window) new ResizeObserver(reservarTopo).observe(filtros);
  addEventListener('resize', reservarTopo);
  reservarTopo();

  aplicar({ gravar: false });
})();
