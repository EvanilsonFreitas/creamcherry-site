'use strict';
// Peças da V2.3.0 (Sobre nós, Atacado, Ajuda), portadas do protótipo homologado no Claude Design.
const path = require('node:path');
const L = require('../lib.cjs');

const svg = (d, extra = '') => `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${d}</svg>`;
const I = {
  seta: svg('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  baixo: svg('<path d="M12 4v15M6 13l6 6 6-6"/>'),
  externo: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  chevron: svg('<path d="m6 9 6 6 6-6"/>'),
  busca: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  carrinho: svg('<path d="M2.5 4h2.8l1.6 3.2h14.6l-1.8 7.6H8.6L6.9 7.2M8.6 14.8l-1 2.2h11.6"/><circle cx="9.6" cy="19.6" r="1.4"/><circle cx="17" cy="19.6" r="1.4"/>'),
  menu: svg('<path d="M4 8h16M4 16h16"/>'),
  fechar: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  mais: svg('<path d="M12 5v14M5 12h14"/>'),
  menos: svg('<path d="M5 12h14"/>'),
  confere: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  conversa: svg('<path d="M4 20l1.4-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9 9.2c0 3 2.8 5.8 5.8 5.8l1-1.6-2.1-1-1 1c-1.1-.4-2.1-1.4-2.5-2.5l1-1-1-2.1L9 9.2z" fill="currentColor" stroke="none"/>'),
  email: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/>'),
  carta: svg('<path d="M4 19V8l8-4 8 4v11z"/><path d="M4 8l8 6 8-6"/>'),
  pino: svg('<path d="M12 21s-7-6.4-7-11.5A7 7 0 0 1 19 9.5C19 14.6 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  maos: svg('<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4-2l-2.6-3.6a1.6 1.6 0 0 1 2.5-2L8 15"/>'),
  pausa: svg('<path d="M9 6v12M15 6v12"/>', ' stroke-width="2.6"'),
  play: svg('<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke-linejoin="round"/>'),
  esq: svg('<path d="m15 6-6 6 6 6"/>'),
  dir: svg('<path d="m9 6 6 6-6 6"/>'),
  loja: svg('<path d="M4 10.5V20h16v-9.5M3 10.5 5 4h14l2 6.5"/><path d="M3 10.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 20v-5h4v5"/>'),
  talheres: svg('<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10M16.5 21V3c2.5 1.4 3.5 4.2 3.5 8h-3.5"/>'),
  cloche: svg('<path d="M3 18.5h18M5 18.5a7 7 0 0 1 14 0M12 11.5V9.5M10.5 9h3"/>'),
  balao: svg('<path d="M12 3a5 5 0 0 1 5 5c0 3.6-3 6.3-5 6.3S7 11.6 7 8a5 5 0 0 1 5-5zM11 14.3h2l-1 1.7zM12 16c0 2.2-2.4 2.6-2.4 5"/>'),
  casa: svg('<path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/>'),
  pergunta: svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17h.01"/>'),
  caixa: svg('<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8M12 12v8"/>'),
  sorvete: svg('<path d="M7 10.5a5 5 0 0 1 10 0"/><path d="M6.2 10.5h11.6M7.5 10.5 12 21l4.5-10.5M9.3 14.6h5.4"/>'),
  escudo: svg('<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),
  relogio: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  lista: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="3"/>'),
  enviar: svg('<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>'),
};

// Ícones duotônicos dos quatro públicos do Atacado.
const ICS = {"loja": "<svg class=\"at-ic\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"5\" y=\"13\" width=\"22\" height=\"14\" rx=\"1.5\" fill=\"#FFFDFB\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"8.5\" y=\"17\" width=\"8.5\" height=\"10\" fill=\"#FFC4CC\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"20\" y=\"17\" width=\"4.5\" height=\"10\" fill=\"#FCD301\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M3 9 5.5 4h21L29 9v1.6a3.2 3.2 0 0 1-6.5 0 3.2 3.2 0 0 1-6.5 0 3.2 3.2 0 0 1-6.5 0 3.2 3.2 0 0 1-6.5 0z\" fill=\"#C8102E\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M12.5 4v6.6M19.5 4v6.6\" stroke=\"#2A1215\" stroke-width=\"1.6\"/></svg>", "talheres": "<svg class=\"at-ic\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"16\" cy=\"17\" r=\"8.6\" fill=\"#FFFDFB\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"16\" cy=\"17\" r=\"4.8\" fill=\"#FFC4CC\" stroke=\"#2A1215\" stroke-width=\"1.6\"/><path d=\"M3.5 4.5v6a2.2 2.2 0 0 0 4.4 0v-6M5.7 4.5v23\" fill=\"none\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M28.5 27.5v-23c-2.4 1.4-3.3 4.2-3.3 8.4h3.3\" fill=\"#FCD301\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></svg>", "cloche": "<svg class=\"at-ic\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4.5 23a11.5 11.5 0 0 1 23 0z\" fill=\"#FCD301\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M9.5 19.2a7.4 7.4 0 0 1 4.4-4.6\" fill=\"none\" stroke=\"#FFFDFB\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><rect x=\"2.5\" y=\"23\" width=\"27\" height=\"3.6\" rx=\"1.2\" fill=\"#FFFDFB\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"16\" cy=\"9.4\" r=\"1.9\" fill=\"#C8102E\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></svg>", "balao": "<svg class=\"at-ic\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12.5 18.8c0 3.2-2.4 4.2-1.4 8.7M20.5 20.4c0 3 2.2 4 1.2 7.1\" fill=\"none\" stroke=\"#2A1215\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><ellipse cx=\"12.5\" cy=\"11.3\" rx=\"6.3\" ry=\"7.3\" fill=\"#C8102E\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><ellipse cx=\"21\" cy=\"13.6\" rx=\"5.6\" ry=\"6.6\" fill=\"#C9A2FF\" stroke=\"#2A1215\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M11.4 18.6h2.2l-1.1 1.6zM19.9 20.2h2.2l-1.1 1.5z\" fill=\"#2A1215\"/><path d=\"M9.6 8.2a3.4 3.4 0 0 1 2.3-2\" fill=\"none\" stroke=\"#FFFDFB\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg>"};

// Pino de localização da Home V2.2.0 (componente .chegar), reaproveitado no Sobre nós.
const { PINO } = require(path.join(__dirname, 'inicio-pecas.cjs'))({ I: {}, IMG: () => '', esc: L.esc });

// Imagens do protótipo → variantes do site (tools/imagens/manifesto.json).
const BASES = {
  'cones-morango': 'images/v23/cones-morango', 'taca-tres-sabores': 'images/v23/taca-tres-sabores',
  'r-casquinha': 'images/v22/produtos/casquinha-baunilha', 'r-copo-verde': 'images/v22/produtos/copo-sorvete-verde',
  'r-copo-acai': 'images/v22/produtos/copo-acai', 'r-pote': 'images/v22/produtos/pote',
  'r-milkshake': 'images/milkshakes/milkshake-caramelo', 'r-bubble-waffle': 'images/v22/produtos/bubble-waffle',
  'casquinha-duo': 'images/hero/hero-casquinha-duo', complementos: 'images/categorias/categoria-complementos',
  'momento-pausa': 'images/momentos/momento-pausa', 'momento-acai': 'images/momentos/momento-acai',
  'maos-casquinhas': 'images/momentos/momento-maos-casquinhas', 'acai-tigela': 'images/sobremesas/sobremesa-acai-tigela',
  'taca-chocolate': 'images/editorial-2026/taca-chocolate', 'hero-potes': 'images/v22/hero-potes',
  'acai-copo-foto': 'images/categorias/categoria-acai-copo', 'dois-copos': 'images/v22/hero-dois-copos',
};
const base = nome => BASES[nome] || (nome.startsWith('ing-') ? 'images/ingredientes/ingrediente-' + nome.slice(4) : null);
// img(ctx)(nome, alt, sizes, opções): <img> com srcset WebP (e AVIF na foto principal).
const img = ctx => (nome, alt = '', sizes = '50vw', o = {}) => {
  const b = base(nome);
  if (!b) throw new Error('Imagem sem base: ' + nome);
  return L.imagem(ctx, b, Object.assign({ alt, sizes }, o));
};

// Perguntas e respostas em <details> nativo (teclado e leitores de tela sem script). A resposta usa .faq__resposta,
// que o índice da busca global reconhece.
const faq = itens => itens.map(q => `<details class="v23-faq__item"${q.id ? ` id="${q.id}"` : ''}><summary class="v23-faq__q"><span>${q.p}</span><span class="v23-faq__sinal" aria-hidden="true"></span></summary><div class="faq__resposta v23-faq__r">${q.r}</div></details>`).join('');

module.exports = { I, ICS, PINO, img, base, faq };
