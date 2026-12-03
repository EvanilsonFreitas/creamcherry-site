'use strict';
const L = require('../lib.cjs');

module.exports = ctx => {
  const { r } = ctx;
  const p = L.CATALOGO.PRODUTOS.find(x => x.slug === 'limao');
  return {
    arquivo: '404.html', nav: '', classe: 'pg-404', semIndexar: true, semWhats: true,
    titulo: 'Página não encontrada | CreamCherry',
    descricao: 'A página que você procurou não existe ou mudou de endereço.',
    conteudo: `
<section class="wrap nao-encontrada" aria-labelledby="nf-titulo">
  <div class="nao-encontrada__arte" aria-hidden="true">${L.foto(ctx, L.imagemProduto(p), { alt: '', sizes: '18rem', prioridade: true })}</div>
  <div><span class="rotulo">Erro 404</span><h1 id="nf-titulo" class="t-h1">Essa página derreteu.</h1><p class="lead">O endereço pode ter mudado ou nunca ter existido. Os sabores continuam no lugar.</p>
  <div class="botoes"><a class="btn btn--cereja" href="${r}index.html">Voltar ao início</a><a class="btn btn--linha" href="${r}pages/cardapio.html">Ver o cardápio</a><a class="btn btn--linha" href="${r}pages/suporte.html">Central de ajuda</a></div></div>
</section>`,
  };
};
