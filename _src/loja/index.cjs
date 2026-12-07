'use strict';
// Loja V2.2.0 (cardápio por produtos, montagem, carrinho para cotação): dados, modelos e lógica.
// No build: gera js/loja-dados.js (lido pelo navegador) e o HTML inicial das telas (para quem está sem JavaScript).
// Os caminhos usam __RAIZ__, trocado pelo prefixo relativo de cada página (no navegador, por data-raiz do <body>).
const CONFIG = require('../../js/config.js');

const ic = (d, extra = '') => `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${d}</svg>`;
const I = {
  sacola: ic('<path d="M2.5 4h2.8l1.6 3.2h14.6l-1.8 7.6H8.6L6.9 7.2M8.6 14.8l-1 2.2h11.6"/><circle cx="9.6" cy="19.6" r="1.4"/><circle cx="17" cy="19.6" r="1.4"/>'),
  mais: ic('<path d="M12 5v14M5 12h14"/>'), menos: ic('<path d="M5 12h14"/>'), check: ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  lixo: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
  fechar: ic('<path d="M6 6l12 12M18 6 6 18"/>'), seta: ic('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  esq: ic('<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>'), dir: ic('<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>'),
  baixo: ic('<path d="m6 9 6 6 6-6"/>'), cima: ic('<path d="m6 15 6-6 6 6"/>'),
  busca: ic('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'), menu: ic('<path d="M4 8h16M4 16h16"/>'),
  externo: ic('<path d="M8 16 18 6M10 6h8v8"/>'),
  conversa: ic('<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9 9.2c0 3 2.8 5.8 5.8 5.8l1-1.6-2.1-1-1 1c-1.1-.4-2.1-1.4-2.5-2.5l1-1-1-2.1L9 9.2z" fill="currentColor" stroke="none"/>'),
};
const INFO = ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/>');
// Ícone do carrinho vazio: o mesmo traçado do ícone do header, ampliado, só contorno.
const VETOR_VAZIO = `<svg class="gav__vetor" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 4h2.8l1.6 3.2h14.6l-1.8 7.6H8.6L6.9 7.2M8.6 14.8l-1 2.2h11.6"/><circle cx="9.6" cy="19.6" r="1.4"/><circle cx="17" cy="19.6" r="1.4"/></svg>`;

// Fotos publicadas (geradas por tools/imagens/processar.cjs a partir dos originais).
const FOTOS = {
  'copo-sorvete-verde': 'images/v22/produtos/copo-sorvete-verde-800.webp',
  'casquinha-baunilha': 'images/v22/produtos/casquinha-baunilha-800.webp',
  'milkshake-biscoito': 'images/milkshakes/milkshake-biscoito-171.webp',
  'bubble-waffle': 'images/v22/produtos/bubble-waffle-198.webp',
  'copo-acai': 'images/v22/produtos/copo-acai-170.webp',
  'pote': 'images/v22/produtos/pote-258.webp',
};
const img = nome => {
  if (nome.startsWith('bola:')) return `__RAIZ__images/produtos/bolas/bola-${nome.slice(5)}-400.webp`;
  if (FOTOS[nome]) return '__RAIZ__' + FOTOS[nome];
  return '__RAIZ__images/' + nome;
};

const N = require('./nucleo.cjs')({ img, WA: CONFIG.whatsapp });
const T = require('./modelos.cjs')({ I, img, VETOR_VAZIO, INFO });
const MODELOS = { gaveta: T.gaveta(''), aviso: T.aviso('{{avisoCls}}'), painel: T.painel(), cardapio: T.cardapio() };
// O fundo da gaveta fica junto da gaveta (mesmo estado).
MODELOS.gaveta = '<div class="gav-fundo{{gavCls}}" onClick="{{fechar}}"></div>' + T.gaveta('{{gavCls}}');

const ESTADO0 = { cart: [], cfg: null, escolha: null, q: '', cat: 'todos', linhaS: 'todos', perfilS: null, p1i: 0, p2i: 0, aberto: false, confirmar: false, verMsg: false, toast: null, removido: null, destaque: null, detalhe: null };

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (scope, p) => p.trim().split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
// Renderizador do formato dos modelos ({{valor}}, <sc-if>, <sc-for>). No build, sem eventos (HTML inicial).
function render(tpl, scope) {
  tpl = tpl.replace(/<sc-for list="\{\{\s*([\w.$]+)\s*\}\}" as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for>/g, (_, l, as, body) => (get(scope, l) || []).map((it, i) => render(body, { ...scope, [as]: it, $index: i })).join(''));
  let antes;
  do { antes = tpl; tpl = tpl.replace(/<sc-if value="\{\{\s*([\w.$]+)\s*\}\}"[^>]*>((?:(?!<sc-if )[\s\S])*?)<\/sc-if>/, (_, c, body) => (get(scope, c) ? body : '')); } while (tpl !== antes);
  tpl = tpl.replace(/ on[A-Z]\w*="\{\{[^}]*\}\}"/g, '');
  return tpl.replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (_, p) => { const v = get(scope, p); return typeof v === 'string' ? esc(v) : (v ?? ''); });
}
const valores = (estado, raiz) => N.tudo({ ...ESTADO0, ...estado }, { set: () => {}, depois: () => {} }, { ...N.D, raiz });
const comRaiz = (html, raiz) => html.split('__RAIZ__').join(raiz);

module.exports = {
  D: N.D, I, ESTADO0, MODELOS,
  // HTML inicial das camadas da loja (aviso, gaveta e painel fechados), presente em todas as páginas.
  camadas: raiz => comRaiz(`<div class="loja" data-loja>
<div data-loja-montagem="aviso">${render(MODELOS.aviso, valores({}, raiz))}</div>
<div data-loja-montagem="gaveta">${render(MODELOS.gaveta, valores({}, raiz))}</div>
<div data-loja-montagem="painel">${render(MODELOS.painel, valores({}, raiz))}</div>
</div>`, raiz),
  // HTML inicial do cardápio (catálogo completo).
  cardapio: raiz => comRaiz(render(MODELOS.cardapio, valores({}, raiz)), raiz),
  // js/loja-dados.js: dados, modelos e a mesma função de lógica usada no build.
  dadosJs: () => `/* Gerado por tools/site/build.cjs a partir de _src/loja. Não edite. */\nwindow.CREAM_LOJA = {\n  D: ${JSON.stringify(N.D)},\n  modelos: ${JSON.stringify(MODELOS)},\n  estado: ${JSON.stringify(ESTADO0)},\n  tudo: ${N.tudo.toString()}\n};\n`,
};
