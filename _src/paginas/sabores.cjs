'use strict';
// Uma ficha estática por sabor (SEO e link direto). Substitui o antigo modal do cardápio.
const L = require('../lib.cjs');
const { cartao } = require('./cardapio.cjs');
const { PRODUTOS, LINHAS, PERFIS, APRESENTACOES } = L.CATALOGO;

module.exports = ctx => PRODUTOS.filter(p => p.disponibilidade !== 'oculto').map((p, i, lista) => {
  const { r } = ctx;
  const linha = LINHAS.find(l => l.id === p.linha);
  const categoria = p.categoria === 'acai' ? 'Açaí' : 'Sorvete';
  const anterior = lista[(i - 1 + lista.length) % lista.length];
  const proximo = lista[(i + 1) % lista.length];
  const combina = p.combina.map(s => PRODUTOS.find(x => x.slug === s)).filter(Boolean);
  const arquivo = `pages/sabores/${p.slug}.html`;
  const msg = `Olá, CreamCherry! Quero saber sobre o sabor ${p.nome}.`;
  const canais = L.canaisDePedido(msg);
  const principal = canais.find(c => c.id === 'whatsapp') || canais[0];
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Cardápio', arquivo: 'pages/cardapio.html' }, { nome: p.nome, arquivo }];

  const conteudo = `
${L.trilha(ctx, trilha)}
<section class="ficha wrap" aria-labelledby="ficha-titulo" style="--fundo:${p.fundo}">
  <figure class="ficha__bandeja">
    ${L.foto(ctx, L.imagemProduto(p), { alt: L.altProduto(p), sizes: '(min-width:62rem) 42vw, 92vw', prioridade: true })}
  </figure>
  <div class="ficha__info">
    <p class="ficha__classe"><a href="${r}pages/cardapio.html?cat=${p.categoria}">${categoria}</a><a href="${r}pages/cardapio.html?linha=${p.linha}">Linha ${linha.nome}</a></p>
    <h1 id="ficha-titulo" class="t-h1">${L.esc(p.nome)}</h1>
    <p class="lead">${p.resumo}</p>
    <p>${p.texto}</p>
    <div class="ficha__perfis"><span class="campo__rotulo">Combina com quem busca</span><ul role="list">${p.perfis.map(id => `<li><a class="chip" href="${r}pages/cardapio.html?perfil=${id}">${PERFIS.find(x => x.id === id).nome}</a></li>`).join('')}</ul></div>
    <div class="ficha__pedido">
      <h2 class="t-h4">Como pedir</h2>
      <div class="botoes"><a class="btn btn--cereja" href="${L.esc(principal.url)}" ${L.EXT} data-canal="${principal.id}">${principal.id === 'whatsapp' ? 'Perguntar no WhatsApp' : 'Pedir pelo ' + principal.nome}${L.aviso_nova_aba}</a>${canais.filter(c => c !== principal).map(c => `<a class="btn btn--linha btn--compacto" href="${L.esc(c.url)}" ${L.EXT} data-canal="${c.id}">${c.nome}${L.aviso_nova_aba}</a>`).join('')}</div>
      <p class="pequeno suave">A disponibilidade de cada sabor varia. Confirme no canal escolhido.</p>
    </div>
  </div>
</section>

<section class="secao s-papel" aria-label="Sugestão e cuidados">
  <div class="wrap duas-colunas">
    <div><span class="rotulo">Ideia para a taça</span><p class="citacao">${p.sugestao}</p><p class="pequeno suave">Sugestão de combinação. Acompanhamentos e coberturas dependem das opções do momento.</p></div>
    <div class="pilha">
      <div class="aviso aviso--alerta"><strong>Ingredientes e alergênicos</strong>Se você tem alergia, intolerância ou segue uma dieta específica, confirme a composição e a possibilidade de contato cruzado com a equipe antes de consumir.</div>
      ${L.seta(L.esc(L.wa(`Olá, CreamCherry! Pode me informar os ingredientes e alergênicos do sabor ${p.nome}?`)), 'Perguntar sobre ingredientes' + L.aviso_nova_aba, ' ' + L.EXT)}
    </div>
  </div>
</section>
${APRESENTACOES.length ? `<section class="secao secao--justa"><div class="wrap"><h2 class="t-h2-alt">Apresentações</h2><ul class="formatos" role="list">${APRESENTACOES.map(a => `<li>${L.foto(ctx, a.imagem, { alt: a.alt, sizes: '16rem' })}<h3 class="t-h4">${a.nome}</h3></li>`).join('')}</ul></div></section>` : ''}
<section class="secao" aria-labelledby="combina-titulo">
  <div class="wrap">
    <div class="cabeca cabeca--lado"><h2 id="combina-titulo" class="t-h2-alt">Na mesma taça</h2>${L.seta(r + 'pages/cardapio.html', 'Ver o cardápio')}</div>
    <ul class="grade-produtos grade-produtos--tres" role="list">${combina.map(x => cartao(ctx, x, { nivel: 3, sizes: '(min-width:48rem) 24rem, 46vw' })).join('')}</ul>
  </div>
</section>

<nav class="vizinhos" aria-label="Outros sabores">
  <a href="${anterior.slug}.html" rel="prev" style="--fundo:${anterior.fundo}">${L.icone('seta-esq')}<span><small>Sabor anterior</small><strong>${anterior.nome}</strong></span></a>
  <a href="${proximo.slug}.html" rel="next" style="--fundo:${proximo.fundo}"><span><small>Próximo sabor</small><strong>${proximo.nome}</strong></span>${L.icone('seta')}</a>
</nav>`;

  return {
    arquivo, nav: 'cardapio', classe: 'pg-ficha',
    titulo: `${p.nome}: ${categoria.toLowerCase()} da linha ${linha.nome} | CreamCherry`,
    descricao: `${p.nome} no cardápio da CreamCherry. ${p.resumo}`,
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo,
  };
});
