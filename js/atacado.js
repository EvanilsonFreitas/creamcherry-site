/* Atacado: seletor de sabores com quantidades, perfil pré-selecionado e endereço via ViaCEP. */
(() => {
  'use strict';
  const form = document.querySelector('form[data-form="atacado"]');
  if (!form) return;
  const { PRODUTOS, LINHAS } = window.CREAM_CATALOGO;
  const CFG = window.CREAM_CONFIG;
  const lista = form.querySelector('[data-itens]');
  const erroItens = form.querySelector('[data-itens-erro]');
  const totalEl = form.querySelector('[data-total] strong');
  const campo = id => form.querySelector('#' + id);
  const disponiveis = PRODUTOS.filter(p => p.disponibilidade !== 'oculto' && p.disponibilidade !== 'indisponivel');
  let seq = 0;
  const MAX_ITENS = 40; // mesmo limite da API

  const el = (tag, attrs = {}, ...filhos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (k === 'class') e.className = v; else e.setAttribute(k, v);
    e.append(...filhos);
    return e;
  };

  const opcoes = select => {
    select.append(el('option', { value: '' }, 'Selecione o sabor'));
    for (const l of LINHAS) {
      const grupo = el('optgroup', { label: l.nome });
      disponiveis.filter(p => p.linha === l.id).forEach(p => grupo.append(el('option', { value: p.atacadoId }, p.nome)));
      if (grupo.children.length) select.append(grupo);
    }
  };

  const atualizarTotal = () => {
    const total = [...lista.querySelectorAll('input[type="number"]')].reduce((t, i) => {
      const sel = i.closest('li').querySelector('select').value;
      return t + (sel ? Math.max(0, parseInt(i.value, 10) || 0) : 0);
    }, 0);
    totalEl.textContent = String(total);
    lista.querySelectorAll('[data-remover]').forEach(b => { b.disabled = lista.children.length === 1; });
    form.querySelector('[data-adicionar-item]').disabled = lista.children.length >= MAX_ITENS;
    if (total > 0) { erroItens.style.display = ''; lista.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); }
  };

  const adicionar = ({ focar = false } = {}) => {
    const n = ++seq;
    const img = el('img', { alt: '', width: '400', height: '400', class: 'item-pedido__img', hidden: '' });
    const select = el('select', { id: `item-sabor-${n}` });
    opcoes(select);
    const qtd = el('input', { type: 'number', id: `item-qtd-${n}`, min: '1', max: '9999', step: '1', value: '1', inputmode: 'numeric' });
    const menos = el('button', { type: 'button', class: 'qtd__btn', 'aria-label': 'Diminuir quantidade' }, '−');
    const mais = el('button', { type: 'button', class: 'qtd__btn', 'aria-label': 'Aumentar quantidade' }, '+');
    const remover = el('button', { type: 'button', class: 'item-pedido__remover', 'data-remover': '' }, 'Remover');
    const li = el('li', { class: 'item-pedido' },
      el('span', { class: 'item-pedido__arte' }, img),
      el('div', { class: 'campo item-pedido__sabor' }, el('label', { for: select.id }, 'Sabor'), select),
      el('div', { class: 'campo item-pedido__qtd' }, el('label', { for: qtd.id }, 'Quantidade'), el('div', { class: 'qtd' }, menos, qtd, mais)),
      remover);

    select.addEventListener('change', () => {
      const p = disponiveis.find(x => x.atacadoId === select.value);
      img.hidden = !p;
      if (p) { img.src = `../${p.fotoOficial || 'images/produtos/bolas/' + p.bola}-400.webp`; li.style.setProperty('--fundo', p.fundo); }
      else li.style.removeProperty('--fundo');
      remover.setAttribute('aria-label', p ? `Remover ${p.nome}` : 'Remover item');
      atualizarTotal();
    });
    const ajustar = d => { qtd.value = String(Math.min(9999, Math.max(1, (parseInt(qtd.value, 10) || 0) + d))); atualizarTotal(); };
    menos.addEventListener('click', () => ajustar(-1));
    mais.addEventListener('click', () => ajustar(1));
    qtd.addEventListener('input', atualizarTotal);
    qtd.addEventListener('blur', () => ajustar(0));
    remover.addEventListener('click', () => {
      const vizinho = li.previousElementSibling || li.nextElementSibling;
      li.remove();
      atualizarTotal();
      vizinho?.querySelector('select')?.focus();
    });
    lista.append(li);
    atualizarTotal();
    if (focar) select.focus();
  };

  const itens = () => [...lista.children].map(li => {
    const p = disponiveis.find(x => x.atacadoId === li.querySelector('select').value);
    const q = parseInt(li.querySelector('input[type="number"]').value, 10) || 0;
    return p && q > 0 ? { produto: p.nome, quantidade: q } : null;
  }).filter(Boolean);

  form.querySelector('[data-adicionar-item]').addEventListener('click', () => adicionar({ focar: true }));
  adicionar();

  document.querySelectorAll('[data-escolhe-perfil]').forEach(a => a.addEventListener('click', () => {
    campo('perfil').value = a.dataset.escolhePerfil;
    campo('perfil').dispatchEvent(new Event('change', { bubbles: true }));
  }));

  /* ── CEP (ViaCEP) ── */
  const cep = campo('cep');
  const aviso = form.querySelector('[data-cep-status]');
  const preenchidos = ['logradouro', 'bairro', 'cidadeEstado'];
  let ultimo = '', pedido = null, espera;

  const informar = (tipo, texto) => {
    aviso.hidden = !texto;
    aviso.className = 'aviso' + (tipo ? ` aviso--${tipo}` : '');
    aviso.textContent = texto || '';
  };

  const consultar = async digitos => {
    pedido?.abort();
    const atual = pedido = new AbortController();
    const limite = setTimeout(() => atual.abort(), 8000);
    informar('', 'Buscando o endereço…');
    try {
      const r = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { signal: atual.signal });
      if (!r.ok) throw new Error('status');
      const d = await r.json();
      if (digitos !== cep.value.replace(/\D/g, '')) return;
      if (d.erro) {
        cep.dataset.externo = 'invalido';
        window.CREAM_FORMS.marcar(cep, false);
        informar('erro', 'CEP não encontrado. Confira os números.');
        return;
      }
      delete cep.dataset.externo;
      window.CREAM_FORMS.marcar(cep, true);
      campo('logradouro').value = d.logradouro || '';
      campo('bairro').value = d.bairro || '';
      campo('cidadeEstado').value = `${d.localidade} / ${d.uf}`;
      preenchidos.forEach(id => { if (campo(id).value) window.CREAM_FORMS.marcar(campo(id), true); });
      if (d.uf !== 'SP') {
        if (CFG.atacado.restringirSP) {
          cep.dataset.externo = 'invalido';
          window.CREAM_FORMS.marcar(cep, false);
          informar('erro', 'No momento, as encomendas são atendidas apenas no estado de São Paulo.');
        } else informar('alerta', 'Endereço fora do estado de São Paulo. A equipe vai confirmar se é possível entregar.');
      } else informar('ok', 'Endereço encontrado. Confira, complete o que faltar e informe o número.');
    } catch {
      if (atual !== pedido) return;
      delete cep.dataset.externo;
      informar('alerta', 'Não conseguimos consultar o CEP agora. Preencha o endereço manualmente.');
    } finally {
      clearTimeout(limite);
    }
  };

  cep.addEventListener('input', () => {
    const d = cep.value.replace(/\D/g, '');
    if (d === ultimo) return;
    ultimo = d;
    delete cep.dataset.externo;
    preenchidos.forEach(id => { campo(id).value = ''; });
    informar();
    clearTimeout(espera);
    if (d.length === 8) espera = setTimeout(() => consultar(d), 300);
  });

  window.CREAM_ATACADO = {
    // Mesmas chaves do formulário anterior (contrato com a API).
    montar: () => ({
      nome: `${campo('firstName').value.trim()} ${campo('lastName').value.trim()}`,
      email: campo('email').value.trim(), telefone: campo('phone').value, perfil: campo('perfil').value,
      cep: cep.value, logradouro: campo('logradouro').value.trim(), bairro: campo('bairro').value.trim(), cidade: campo('cidadeEstado').value.trim(),
      numero: campo('numero').value.trim(), complemento: campo('complemento').value.trim(),
      produtos: itens(), obs: campo('obs').value.trim(),
    }),
    validarItens: () => {
      if (itens().length) { erroItens.style.display = ''; return null; }
      erroItens.style.display = 'block';
      const primeiro = lista.querySelector('select');
      primeiro.setAttribute('aria-invalid', 'true');
      return primeiro;
    },
    reiniciar: () => { lista.replaceChildren(); adicionar(); informar(); ultimo = ''; },
  };
})();
