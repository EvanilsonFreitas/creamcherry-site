/* CreamCherry — busca global do site (independente da busca de sabores do cardápio).
   Procura em um índice local gerado no build (js/busca-indice.json). Nada do que se digita sai do navegador. */
(() => {
  'use strict';
  const dialogo = document.getElementById('busca-global');
  const abre = document.querySelector('[data-abre-busca]');
  if (!dialogo || !abre) return;
  const raiz = dialogo.dataset.raiz;
  if (typeof dialogo.showModal !== 'function') { abre.addEventListener('click', () => { location.href = raiz + 'pages/suporte.html'; }); return; }

  const $ = s => dialogo.querySelector(s);
  const campo = $('#busca-global-campo');
  const lista = $('#busca-global-lista');
  const status = $('[data-busca-status]');
  const aviso = $('[data-busca-aviso]');
  const inicio = $('[data-busca-inicio]');
  const vazio = $('[data-busca-vazio]');
  const corpo = $('[data-busca-corpo]');

  const POR_GRUPO = 6, NO_TOTAL = 24;
  const VAZIAS = new Set('a o as os um uma de da do das dos e em no na nos nas para pra por com que como qual quais onde se ou ao meu minha'.split(' '));
  // Termos equivalentes: o que a pessoa digita e o que está escrito no site.
  const SINONIMOS = { delivery: ['entrega'], entrega: ['delivery'], comprar: ['pedir', 'pedido'], zap: ['whatsapp'], whats: ['whatsapp'], preco: ['precos', 'valores'], valor: ['precos', 'valores'], gelato: ['gelatto'], local: ['endereco'], localizacao: ['endereco'], fone: ['telefone'], revenda: ['atacado'], franqueado: ['franquia'], alergia: ['alergenicos'] };

  // Um caractere normalizado para cada caractere original: permite marcar o trecho encontrado.
  const letra = c => c.normalize('NFD')[0].toLowerCase();
  const normalizar = v => Array.from(String(v || '').normalize('NFC'), letra).join('');
  const palavras = v => normalizar(v).match(/[a-z0-9]+/g) || [];

  // Distância de edição com troca de letras vizinhas, interrompida quando passa do limite.
  const distancia = (a, b, limite) => {
    if (Math.abs(a.length - b.length) > limite) return limite + 1;
    let antes = null, linha = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const nova = [i];
      let menor = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (antes && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2] + 1);
        nova.push(v);
        if (v < menor) menor = v;
      }
      if (menor > limite) return limite + 1;
      antes = linha; linha = nova;
    }
    return linha[b.length];
  };
  const tolerancia = t => (t.length < 4 || /^\d+$/.test(t) ? 0 : t.length < 7 ? 1 : 2);

  let indice = null, carregando = null;
  const carregar = () => carregando || (carregando = fetch(dialogo.dataset.indice)
    .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(({ grupos, itens }) => {
      indice = {
        grupos,
        itens: itens.map((it, ordem) => ({ ...it, ordem, titulo: palavras(it.t), chaves: palavras(it.k), texto: [...new Set(palavras(`${it.d || ''} ${it.x || ''}`))], frase: palavras(it.t).join(' ') })),
      };
    })
    .catch(erro => { carregando = null; throw erro; }));

  // Quanto um termo digitado combina com uma lista de palavras: palavra inteira, começo ou meio.
  const exata = (t, lista, [inteira, comeco, meio]) => {
    let melhor = 0;
    for (const p of lista) {
      if (p === t) return inteira;
      if (t.length >= 2 && p.startsWith(t)) melhor = Math.max(melhor, comeco);
      else if (meio && t.length >= 4 && p.includes(t)) melhor = Math.max(melhor, meio);
    }
    return melhor;
  };
  const aproximada = (t, lista, base) => {
    const limite = tolerancia(t);
    let melhor = 0;
    if (!limite) return 0;
    for (const p of lista) {
      if (p.length < 3) continue;
      // compara com a palavra inteira e, para quem ainda está digitando, com o começo dela (um erro no máximo)
      let d = distancia(t, p, limite);
      if (d > limite && p.length > t.length && distancia(t, p.slice(0, t.length), 1) <= 1) d = 1;
      if (d <= limite) melhor = Math.max(melhor, base - 10 * d);
    }
    return melhor;
  };

  const pontuar = (item, t) => {
    let pontos = Math.max(exata(t, item.titulo, [100, 70, 40]), exata(t, item.chaves, [55, 38, 0]), exata(t, item.texto, [16, 10, 0]));
    for (const s of SINONIMOS[t] || []) pontos = Math.max(pontos, 0.7 * Math.max(exata(s, item.titulo, [100, 70, 40]), exata(s, item.chaves, [55, 38, 0]), exata(s, item.texto, [16, 10, 0])));
    if (pontos) return { pontos, aproximado: false };
    pontos = Math.max(aproximada(t, item.titulo, 48), aproximada(t, item.chaves, 32), t.length >= 5 ? aproximada(t, item.texto, 17) : 0);
    return { pontos, aproximado: true };
  };

  const procurar = consulta => {
    let termos = palavras(consulta);
    if (!termos.length) return null;
    const uteis = termos.filter(t => !VAZIAS.has(t));
    if (uteis.length) termos = uteis;
    const frase = palavras(consulta).join(' ');
    let achados = [];
    for (const item of indice.itens) {
      let soma = 0, aproximado = false, todos = true;
      for (const t of termos) {
        const r = pontuar(item, t);
        if (!r.pontos) { todos = false; break; }
        soma += r.pontos; aproximado = aproximado || r.aproximado;
      }
      if (!todos) continue;
      let pontos = soma / termos.length;
      if (frase.length >= 3 && item.frase.includes(frase)) pontos += item.frase.startsWith(frase) ? 60 : 40;
      if (item.frase === frase) pontos += 40;
      achados.push({ item, pontos, aproximado });
    }
    // Resultados aproximados só aparecem quando não há nenhum que contenha o que foi digitado.
    const certos = achados.filter(a => !a.aproximado);
    const soAproximados = !certos.length && achados.length > 0;
    if (certos.length) achados = certos;
    achados.sort((a, b) => b.pontos - a.pontos || a.item.ordem - b.item.ordem);
    // Menções soltas no meio de um texto (menos de 20 pontos) não podem afogar o que combina de fato:
    // com um resultado forte, ficam no máximo quatro, só de palavra inteira e em busca de uma palavra;
    // numa busca aproximada com resultado razoável, saem todas.
    if (achados.some(a => a.pontos >= 55)) {
      const umaPalavra = !frase.includes(' ');
      let vagas = 4;
      achados = achados.filter(a => a.pontos >= 20 || (umaPalavra && a.pontos >= 14 && vagas-- > 0));
    } else if (soAproximados && achados.some(a => a.pontos >= 25)) achados = achados.filter(a => a.pontos >= 20);
    const grupos = new Map();
    let total = 0;
    for (const a of achados) {
      if (!grupos.has(a.item.g)) grupos.set(a.item.g, []);
      const g = grupos.get(a.item.g);
      if (g.length < POR_GRUPO && total < NO_TOTAL) { g.push(a.item); total++; }
    }
    // A ordem dos grupos segue o melhor resultado de cada um (o Map preserva a primeira aparição).
    return { grupos: [...grupos].filter(([, g]) => g.length), total, soAproximados, termos };
  };

  /* Interface */
  const criar = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e; };
  const marcar = (texto, termos) => {
    const base = normalizar(texto), original = Array.from(texto.normalize('NFC'));
    const ligado = new Array(original.length).fill(false);
    for (const t of termos) {
      if (t.length < 2) continue;
      for (let i = base.indexOf(t); i >= 0; i = base.indexOf(t, i + t.length)) if (i === 0 || !/[a-z0-9]/.test(base[i - 1])) ligado.fill(true, i, i + t.length);
    }
    const frag = document.createDocumentFragment();
    for (let i = 0; i < original.length;) {
      let j = i;
      while (j < original.length && ligado[j] === ligado[i]) j++;
      const pedaco = original.slice(i, j).join('');
      frag.append(ligado[i] ? criar('mark', '', pedaco) : pedaco);
      i = j;
    }
    return frag;
  };
  const SVG = 'http://www.w3.org/2000/svg';
  const icone = caminho => {
    const s = document.createElementNS(SVG, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', class: 'icone' })) s.setAttribute(k, v);
    const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', caminho); s.append(p);
    return s;
  };

  let opcoes = [], ativa = -1;
  const rolarAoTopo = () => { corpo.scrollTop = 0; corpo.parentElement.scrollTop = 0; };
  const ativar = (i, rolar = true) => {
    if (opcoes[ativa]) { opcoes[ativa].setAttribute('aria-selected', 'false'); }
    ativa = opcoes.length ? (i + opcoes.length) % opcoes.length : -1;
    if (ativa < 0) { campo.removeAttribute('aria-activedescendant'); return; }
    const el = opcoes[ativa];
    el.setAttribute('aria-selected', 'true');
    campo.setAttribute('aria-activedescendant', el.id);
    if (rolar) { if (ativa === 0) rolarAoTopo(); else el.scrollIntoView({ block: 'nearest' }); }
  };

  const mostrar = ({ listagem = false, abertura = false, nada = false } = {}) => {
    lista.hidden = !listagem; inicio.hidden = !abertura; vazio.hidden = !nada;
    campo.setAttribute('aria-expanded', String(listagem));
  };

  const desenhar = () => {
    const consulta = campo.value.trim();
    campo.dataset.desenhado = consulta;
    lista.replaceChildren();
    opcoes = []; ativa = -1; campo.removeAttribute('aria-activedescendant');
    aviso.hidden = true;
    rolarAoTopo();
    if (consulta.length < 2) { mostrar({ abertura: true }); status.textContent = ''; return; }
    if (!indice) { mostrar(); aviso.hidden = false; aviso.textContent = 'Preparando a busca…'; return; }
    const r = procurar(consulta);
    if (!r || !r.total) {
      $('[data-busca-vazio-titulo]').textContent = `Nada encontrado para “${consulta}”`;
      $('[data-busca-vazio-texto]').textContent = 'Confira a grafia ou tente uma palavra mais geral.';
      mostrar({ nada: true });
      status.textContent = 'Nenhum resultado';
      return;
    }
    r.grupos.forEach(([nome, itens], g) => {
      const bloco = criar('div', 'busca-global__grupo');
      bloco.setAttribute('role', 'group');
      const titulo = criar('div', 'busca-global__grupo-titulo', nome);
      titulo.id = `busca-grupo-${g}`;
      titulo.setAttribute('role', 'presentation');
      bloco.setAttribute('aria-labelledby', titulo.id);
      bloco.append(titulo);
      for (const item of itens) {
        const a = criar('a', 'busca-global__item');
        a.id = `busca-opcao-${opcoes.length}`;
        a.setAttribute('role', 'option');
        a.setAttribute('aria-selected', 'false');
        a.tabIndex = -1;
        a.href = /^[a-z]+:/i.test(item.u) ? item.u : raiz + item.u;
        if (item.e) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        const textos = criar('span', 'busca-global__textos');
        const t = criar('span', 'busca-global__titulo'); t.append(marcar(item.t, r.termos));
        textos.append(t);
        if (item.d) textos.append(criar('span', 'busca-global__desc', item.d));
        a.append(textos, icone(item.e ? 'M8 16 18 6M10 6h8v8' : 'M4 12h15M13 6l6 6-6 6'));
        if (item.e) a.append(criar('span', 'so-leitor', ' (abre em nova aba)'));
        opcoes.push(a);
        bloco.append(a);
      }
      lista.append(bloco);
    });
    if (r.soAproximados) { aviso.hidden = false; aviso.textContent = `Não há resultado exato para “${consulta}”. Veja os mais parecidos.`; }
    mostrar({ listagem: true });
    ativar(0, false);
    status.textContent = `${r.total} ${r.total === 1 ? 'resultado' : 'resultados'}${r.soAproximados ? ' aproximados' : ''}`;
  };

  const falhou = () => {
    mostrar({ nada: true });
    aviso.hidden = true;
    $('[data-busca-vazio-titulo]').textContent = 'A busca não carregou';
    $('[data-busca-vazio-texto]').textContent = 'Verifique a conexão e tente de novo, ou use os links abaixo.';
    status.textContent = 'A busca não carregou';
  };

  const abrir = () => {
    if (dialogo.open) return;
    dialogo.showModal();
    abre.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('com-busca-aberta');
    campo.focus();
    campo.select();
    desenhar();
    if (!indice) carregar().then(desenhar, falhou);
  };
  // O estado é restaurado na hora, e não só no evento "close", que chega depois em alguns navegadores.
  const restaurar = foco => {
    abre.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('com-busca-aberta');
    if (foco) abre.focus({ preventScroll: true });
  };
  let porCodigo = false;
  const fechar = ({ foco = true } = {}) => {
    if (!dialogo.open) return;
    porCodigo = true;
    dialogo.close();
    restaurar(foco);
  };
  // Fechamento feito pelo próprio navegador (por exemplo, o gesto de voltar no Android).
  dialogo.addEventListener('close', () => { if (porCodigo) porCodigo = false; else restaurar(true); });

  abre.addEventListener('click', abrir);
  $('[data-fecha-busca]').addEventListener('click', () => fechar());
  dialogo.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); fechar(); } });
  // Clique fora: só vale quando começa e termina no fundo (arrastar uma seleção não fecha).
  let comecouFora = false;
  dialogo.addEventListener('pointerdown', e => { comecouFora = e.target === dialogo; });
  dialogo.addEventListener('click', e => { if (e.target === dialogo && comecouFora) fechar(); });

  let espera;
  campo.addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(() => { if (indice) desenhar(); else carregar().then(desenhar, falhou); }, 60);
  });
  campo.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (opcoes.length) ativar(ativa + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      // digitação e Enter em sequência: atualiza antes de abrir o resultado
      clearTimeout(espera);
      if (indice && campo.value.trim() !== campo.dataset.desenhado) desenhar();
      const alvo = opcoes[Math.max(ativa, 0)];
      if (alvo) alvo.click();
    }
  });
  lista.addEventListener('pointermove', e => {
    const i = opcoes.indexOf(e.target.closest('.busca-global__item'));
    if (i >= 0 && i !== ativa) ativar(i, false);
  });

  // Destino na própria página: fecha, rola até lá e leva o foco ao destino.
  const irParaAncora = id => {
    const alvo = document.getElementById(id);
    if (!alvo) return;
    if (alvo.tagName === 'DETAILS') { alvo.open = true; alvo.querySelector('summary').focus({ preventScroll: true }); alvo.scrollIntoView({ block: 'center' }); return; }
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
    alvo.scrollIntoView({ block: 'start' });
  };
  dialogo.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const destino = new URL(link.href, location.href);
    const mesmaPagina = !link.target && destino.origin === location.origin && destino.pathname === location.pathname && destino.search === location.search && destino.hash;
    fechar({ foco: link.target === '_blank' });
    if (!mesmaPagina) return;
    // A âncora é aplicada aqui mesmo: a navegação do link poderia acontecer depois do foco.
    e.preventDefault();
    if (location.hash !== destino.hash) location.hash = destino.hash;
    irParaAncora(decodeURIComponent(destino.hash.slice(1)));
  });
  // Voltar pelo histórico não deve reabrir a página com a busca aberta.
  addEventListener('pagehide', () => fechar({ foco: false }));
})();
