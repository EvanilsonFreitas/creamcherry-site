'use strict';
const L = require('../lib.cjs');
const { PRODUTOS, LINHAS, CATEGORIAS } = L.CATALOGO;
const NOME_CAT = Object.fromEntries(CATEGORIAS.map(c => [c.id, c.nome]));

// Cartão de sabor (usado nas fichas dos sabores, em "Combina com").
const cartao = (ctx, p, { nivel = 2, sizes = '(min-width:48rem) 18rem, 46vw', prioridade = false } = {}) => {
  const linha = LINHAS.find(l => l.id === p.linha);
  return `<li class="produto" data-slug="${p.slug}" data-categoria="${p.categoria}" data-linha="${p.linha}" data-perfis="${p.perfis.join(' ')}" style="--fundo:${p.fundo}">
    <div class="produto__bandeja">${L.foto(ctx, L.imagemProduto(p), { alt: '', sizes, prioridade })}</div>
    <p class="produto__linha">${p.categoria === 'acai' ? 'Açaí' : 'Sorvete'} · ${linha.singular}</p>
    <div><h${nivel} class="produto__nome"><a href="${ctx.r}pages/sabores/${p.slug}.html">${L.esc(p.nome)}</a></h${nivel}><p class="produto__resumo">${p.resumo}</p>${p.disponibilidade === 'indisponivel' ? '<span class="produto__status">Indisponível no momento</span>' : ''}</div>
  </li>`;
};

// Cardápio V2.2.0: produtos completos; os 16 sabores são opções de montagem. O HTML inicial mostra o catálogo
// (funciona sem JavaScript); js/loja.js assume a página: busca, filtros, detalhe do produto (?produto=) e montagem.
module.exports = ctx => {
  const { r } = ctx;
  const prods = L.LOJA.D.prods;
  const sabores = PRODUTOS.filter(p => p.disponibilidade !== 'oculto');
  const conteudo = `<div data-cardapio-app>${L.LOJA.cardapio(r)}</div>`;
  return {
    arquivo: 'pages/cardapio.html', nav: 'cardapio', classe: 'pg-cardapio pg-cardapio-v22',
    titulo: 'Cardápio de sorvetes, milkshakes e açaí | CreamCherry',
    descricao: `Sorvete no copo, na casquinha e no pote, milkshake, Bubble Waffle e açaí, com ${sabores.length} sabores para escolher. Monte o seu pedido e envie a lista para cotação pelo WhatsApp.`,
    jsonld: [L.trilhaJsonLd([{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Cardápio', arquivo: 'pages/cardapio.html' }]),
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Cardápio CreamCherry', itemListElement: prods.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nome, url: L.urlCanonica('pages/cardapio.html') + '?produto=' + p.id })) }],
    conteudo,
  };
};
module.exports.cartao = cartao;
module.exports.NOME_CAT = NOME_CAT;
