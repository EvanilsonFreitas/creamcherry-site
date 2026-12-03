/* CreamCherry — motor de formulários.
   Contrato preservado com a API Flask (ver docs/integracoes.md). Regras:
   - sucesso só quando a API confirma (HTTP 200/201 com JSON sem sinal de erro);
   - um envio por vez; tempo limite; aviso durante o "despertar" do servidor;
   - cada envio leva uma Idempotency-Key, mantida nas novas tentativas: repetir não duplica;
   - em falha, os dados continuam no formulário e há alternativa por WhatsApp;
   - nenhum dado pessoal vai para URLs. */
(() => {
  'use strict';
  const CFG = window.CREAM_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const valor = (form, id) => (form.querySelector('#' + id)?.value || '').trim();

  const MODELOS = {
    contato: {
      endpoint: '/api/contato', assunto: 'mensagem de contato',
      montar: f => ({ name: valor(f, 'formName'), email: valor(f, 'formEmail'), subject: valor(f, 'formSubject'), message: valor(f, 'formMessage') }),
      sucesso: ['Mensagem enviada', 'O servidor confirmou o recebimento. A equipe responde pelos dados informados.'],
    },
    franquia: {
      endpoint: '/api/franquia', assunto: 'interesse em franquia ou parceria',
      // fCapital: campo exigido pelo contrato anterior; o site não pergunta mais faixas de investimento.
      montar: f => ({ fName: valor(f, 'fName'), fEmail: valor(f, 'fEmail'), fPhone: valor(f, 'fPhone'), fCity: valor(f, 'fCity'), fCapital: 'Não informado', fMessage: valor(f, 'fMessage') }),
      sucesso: ['Interesse registrado', 'O servidor confirmou o recebimento. A equipe entra em contato para conversar.'],
    },
    atacado: {
      endpoint: '/api/atacado', assunto: 'solicitação de atacado',
      montar: f => window.CREAM_ATACADO.montar(f),
      sucesso: ['Solicitação enviada', 'O servidor confirmou o recebimento. O pedido só vale depois da confirmação da equipe.'],
      depois: f => window.CREAM_ATACADO.reiniciar(f),
    },
    newsletter: {
      endpoint: '/api/newsletter', assunto: 'cadastro de novidades',
      montar: f => ({ email: valor(f, 'newsletterEmail') }),
      sucesso: ['Cadastro confirmado', 'O servidor confirmou o seu e-mail na lista de novidades.'],
    },
  };

  /* ── Validação ── */
  const VALIDADORES = {
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
    telefone: v => { const d = v.replace(/\D/g, ''); return d.length >= 10 && d.length <= 11; },
    cep: v => v.replace(/\D/g, '').length === 8,
  };
  const MASCARAS = {
    telefone: v => { const d = v.replace(/\D/g, '').slice(0, 11); if (d.length <= 2) return d; if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`; const m = d.length <= 10 ? 6 : 7; return `(${d.slice(0, 2)}) ${d.slice(2, m)}-${d.slice(m)}`; },
    cep: v => { const d = v.replace(/\D/g, '').slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; },
  };

  const campoValido = el => {
    if (el.type === 'checkbox') return !el.required || el.checked;
    const v = el.value.trim();
    if (el.dataset.externo === 'invalido') return false;
    if (!v) return !el.required;
    const regra = el.dataset.valida;
    return regra ? VALIDADORES[regra](v) : true;
  };

  const marcar = (el, ok) => {
    const caixa = el.closest('.campo');
    if (!caixa) return;
    const erro = caixa.querySelector('.campo__erro');
    const descritos = new Set((el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
    if (ok) { caixa.removeAttribute('data-invalido'); el.removeAttribute('aria-invalid'); if (erro) descritos.delete(erro.id); }
    else { caixa.setAttribute('data-invalido', ''); el.setAttribute('aria-invalid', 'true'); if (erro) descritos.add(erro.id); }
    if (descritos.size) el.setAttribute('aria-describedby', [...descritos].join(' ')); else el.removeAttribute('aria-describedby');
  };

  const controles = form => $$('input, select, textarea', form).filter(el => !el.hasAttribute('data-isca') && el.id && !el.closest('[data-itens]'));

  const validar = form => {
    let primeiro = null;
    for (const el of controles(form)) { const ok = campoValido(el); marcar(el, ok); if (!ok && !primeiro) primeiro = el; }
    if (form.dataset.form === 'atacado') { const alvo = window.CREAM_ATACADO.validarItens(form); if (alvo && !primeiro) primeiro = alvo; }
    return primeiro;
  };

  /* ── Estados de envio ── */
  const status = (form, tipo, titulo, texto, acoes) => {
    const area = $('[data-status]', form);
    area.replaceChildren();
    if (!tipo) return;
    const box = document.createElement('div');
    box.className = `aviso aviso--${tipo}`;
    const t = document.createElement('strong'); t.textContent = titulo;
    box.append(t, document.createTextNode(texto));
    if (acoes) box.append(acoes);
    area.append(box);
  };

  const alternativas = modelo => {
    const caixa = document.createElement('div');
    caixa.className = 'botoes';
    const w = document.createElement('a');
    w.className = 'btn btn--tinta btn--compacto';
    w.target = '_blank'; w.rel = 'noopener noreferrer';
    w.href = `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(`Olá, CreamCherry! Tentei enviar pelo site (${modelo.assunto}) e não consegui.`)}`;
    w.textContent = 'Falar pelo WhatsApp';
    const m = document.createElement('a');
    m.className = 'btn btn--linha btn--compacto';
    m.href = `mailto:${CFG.email}`;
    m.textContent = 'Enviar e-mail';
    caixa.append(w, m);
    return caixa;
  };

  const confirmar = ([titulo, texto], origem) => {
    const d = document.createElement('dialog');
    d.className = 'dialogo';
    d.setAttribute('aria-labelledby', 'dialogo-titulo');
    d.innerHTML = '<div class="dialogo__corpo"><span class="dialogo__selo" aria-hidden="true"><svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><h2 class="t-h3" id="dialogo-titulo"></h2><p></p><button type="button" class="btn btn--tinta">Fechar</button></div>';
    $('h2', d).textContent = titulo;
    $('p', d).textContent = texto;
    $('button', d).addEventListener('click', () => d.close());
    d.addEventListener('close', () => { d.remove(); origem?.focus({ preventScroll: true }); });
    document.body.append(d);
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  };

  // Identificador aleatório do envio. Não contém dado pessoal.
  const novaChave = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

  const enviarParaAPI = async (endpoint, dados, chave) => {
    const controle = new AbortController();
    const limite = setTimeout(() => controle.abort(), CFG.apiTimeoutMs);
    try {
      const resposta = await fetch(CFG.api + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'Idempotency-Key': chave }, body: JSON.stringify(dados), signal: controle.signal });
      let corpo = null;
      try { corpo = await resposta.json(); } catch { /* resposta sem JSON não confirma o envio */ }
      const confirmado = (resposta.status === 200 || resposta.status === 201) && corpo !== null && typeof corpo === 'object' && corpo.success !== false && !corpo.error && !corpo.erro;
      if (confirmado) return { ok: true, protocolo: typeof corpo.protocol === 'string' && /^CC-[0-9A-F]{6,20}$/.test(corpo.protocol) ? corpo.protocol : '' };
      // Recusa de um campo: a mensagem da API explica o que ajustar (exibida como texto, nunca como HTML).
      if (resposta.status === 400 && typeof corpo?.error === 'string' && corpo.error.length <= 200) return { ok: false, motivo: 'validacao', detalhe: corpo.error };
      const motivos = { 409: 'andamento', 429: 'limite' };
      return { ok: false, motivo: motivos[resposta.status] || 'servidor', codigo: resposta.status };
    } catch (erro) {
      return { ok: false, motivo: erro.name === 'AbortError' ? 'tempo' : 'rede' };
    } finally {
      clearTimeout(limite);
    }
  };

  const FALHAS = {
    tempo: ['Sem confirmação a tempo', 'O servidor não respondeu. O envio pode ou não ter chegado: antes de repetir, confirme com a equipe. Seus dados continuam no formulário.'],
    rede: ['Não foi possível conectar', 'Verifique a sua internet e tente de novo. Seus dados continuam no formulário.'],
    servidor: ['O envio não foi confirmado', 'O servidor não confirmou o recebimento. Seus dados continuam no formulário.'],
    limite: ['Muitas tentativas', 'Aguarde alguns minutos antes de tentar de novo. Seus dados continuam no formulário.'],
    andamento: ['Envio em processamento', 'Este envio ainda está sendo processado. Aguarde um instante antes de tentar de novo. Seus dados continuam no formulário.'],
    validacao: ['Revise os dados', 'Seus dados continuam no formulário.'],
    offline: ['Você está sem conexão', 'Reconecte-se à internet e tente de novo. Seus dados continuam no formulário.'],
  };

  /* Desperta o servidor quando a pessoa começa a preencher (plano gratuito "dorme"). */
  let desperto = false;
  const despertar = () => {
    if (desperto || !navigator.onLine) return;
    desperto = true;
    fetch(CFG.api + '/', { mode: 'no-cors', cache: 'no-store' }).catch(() => { desperto = false; });
  };

  $$('form[data-form]').forEach(form => {
    const modelo = MODELOS[form.dataset.form];
    const botao = $('button[type="submit"]', form);
    form.addEventListener('focusin', despertar, { once: true });

    form.addEventListener('input', e => {
      const el = e.target;
      if (el.dataset.mascara) {
        const noFim = el.selectionStart === el.value.length;
        const novo = MASCARAS[el.dataset.mascara](el.value);
        if (novo !== el.value) { el.value = novo; if (!noFim) el.setSelectionRange(novo.length, novo.length); }
      }
      if (el.closest('.campo')?.hasAttribute('data-invalido')) marcar(el, campoValido(el));
    });
    form.addEventListener('change', e => { if (e.target.closest('.campo')?.hasAttribute('data-invalido')) marcar(e.target, campoValido(e.target)); });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.dataset.enviando) return;
      status(form, null);
      const invalido = validar(form);
      if (invalido) {
        status(form, 'erro', 'Revise os campos destacados', 'Alguns dados precisam de atenção.');
        invalido.focus();
        return;
      }
      if ($('[data-isca]', form)?.value) { status(form, 'erro', ...FALHAS.servidor, alternativas(modelo)); return; }
      if (!navigator.onLine) { status(form, 'erro', ...FALHAS.offline, alternativas(modelo)); return; }

      form.dataset.enviando = '1';
      form.setAttribute('aria-busy', 'true');
      const rotuloOriginal = botao.innerHTML;
      botao.disabled = true;
      botao.innerHTML = '<span class="carregando" aria-hidden="true"></span> Enviando…';
      const lento = setTimeout(() => status(form, 'alerta', 'Ainda enviando', 'O servidor pode levar até um minuto para responder na primeira tentativa. Não feche a página.'), CFG.avisoLentoMs);

      const dados = modelo.montar(form);
      form.dataset.chave ||= novaChave();
      const resultado = await enviarParaAPI(modelo.endpoint, dados, form.dataset.chave);

      clearTimeout(lento);
      delete form.dataset.enviando;
      form.removeAttribute('aria-busy');
      botao.disabled = false;
      botao.innerHTML = rotuloOriginal;

      if (resultado.ok) {
        delete form.dataset.chave; // o próximo envio é uma nova solicitação
        form.reset();
        controles(form).forEach(el => { delete el.dataset.externo; marcar(el, true); });
        modelo.depois?.(form);
        const mensagem = [modelo.sucesso[0], resultado.protocolo ? `${modelo.sucesso[1]} Protocolo: ${resultado.protocolo}.` : modelo.sucesso[1]];
        status(form, 'ok', ...mensagem);
        confirmar(mensagem, botao);
      } else {
        const [titulo, texto] = FALHAS[resultado.motivo];
        status(form, 'erro', titulo, resultado.detalhe ? `${resultado.detalhe} ${texto}` : texto, alternativas(modelo));
        botao.focus({ preventScroll: true });
      }
    });
  });

  window.CREAM_FORMS = { marcar };
})();
