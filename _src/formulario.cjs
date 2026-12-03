'use strict';
// Marcação acessível compartilhada dos formulários (o comportamento está em js/forms.js).
const L = require('./lib.cjs');

function campo({ id, rotulo, tipo = 'text', obrigatorio = true, erro, dica, attrs = '', opcoes, linhas }) {
  const desc = [dica && `${id}-dica`].filter(Boolean).join(' ');
  const base = `id="${id}" name="${id}"${obrigatorio ? ' required' : ''}${desc ? ` aria-describedby="${desc}"` : ''}${attrs ? ' ' + attrs : ''}`;
  let controle;
  if (tipo === 'select') controle = `<select ${base}>${opcoes.map(([v, t]) => `<option value="${L.esc(v)}">${t}</option>`).join('')}</select>`;
  else if (tipo === 'textarea') controle = `<textarea ${base} rows="${linhas || 5}"></textarea>`;
  else controle = `<input type="${tipo}" ${base}>`;
  return `<div class="campo"><label for="${id}">${rotulo}${obrigatorio ? '' : ' <span class="opcional">(opcional)</span>'}</label>${controle}${dica ? `<p class="campo__dica" id="${id}-dica">${dica}</p>` : ''}${erro ? `<p class="campo__erro" id="${id}-erro">${erro}</p>` : ''}</div>`;
}

// Campo isca contra envio automatizado: invisível para pessoas e nunca enviado à API.
const armadilha = id => `<div class="armadilha" aria-hidden="true"><label for="${id}">Não preencha este campo</label><input type="text" id="${id}" data-isca tabindex="-1" autocomplete="off"></div>`;

const notaPrivacidade = (ctx, finalidade) => `<p class="pequeno suave">Usamos os dados deste formulário apenas para ${finalidade}. Veja a <a href="${ctx.r}pages/privacidade.html">página de privacidade</a>.</p>`;

const semScript = mensagem => `<noscript><p class="aviso aviso--alerta">O envio pelo site precisa de JavaScript. <a href="${L.esc(L.wa(mensagem))}">Fale com a equipe pelo WhatsApp</a>.</p></noscript>`;

module.exports = { campo, armadilha, notaPrivacidade, semScript };
