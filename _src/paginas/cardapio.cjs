'use strict';
const L = require('../lib.cjs');
const { PRODUTOS, LINHAS, CATEGORIAS, PERFIS } = L.CATALOGO;
const NOME_CAT = Object.fromEntries(CATEGORIAS.map(c => [c.id, c.nome]));

const cartao = (ctx, p, { nivel = 2, sizes = '(min-width:48rem) 18rem, 46vw', prioridade = false } = {}) => {
  const linha = LINHAS.find(l => l.id === p.linha);
  return `<li class="produto" data-slug="${p.slug}" data-categoria="${p.categoria}" data-linha="${p.linha}" data-perfis="${p.perfis.join(' ')}" style="--fundo:${p.fundo}">
    <div class="produto__bandeja">${L.foto(ctx, L.imagemProduto(p), { alt: '', sizes, prioridade })}</div>
    <p class="produto__linha">${p.categoria === 'acai' ? 'Açaí' : 'Sorvete'} · ${linha.singular}</p>
    <div><h${nivel} class="produto__nome"><a href="${ctx.r}pages/sabores/${p.slug}.html">${L.esc(p.nome)}</a></h${nivel}><p class="produto__resumo">${p.resumo}</p>${p.disponibilidade === 'indisponivel' ? '<span class="produto__status">Indisponível no momento</span>' : ''}</div>
  </li>`;
};

module.exports = ctx => {
  const { r } = ctx;
  const visiveis = PRODUTOS.filter(p => p.disponibilidade !== 'oculto').sort((a, b) => a.ordem - b.ordem);
  const conta = fn => visiveis.filter(fn).length;
  const bola = slug => { const p = PRODUTOS.find(x => x.slug === slug); return L.foto(ctx, L.imagemProduto(p), { alt: '', sizes: '(min-width:62rem) 18rem, 30vw', prioridade: true }); };
  const chip = (grupo, valor, texto, n, ativo) => `<button type="button" class="chip" data-grupo="${grupo}" data-valor="${valor}" aria-pressed="${ativo}">${texto}${n ? ` <small>${n}</small>` : ''}</button>`;
  const exemploPerfil = { classicos: 'baunilha', intensos: 'gelatto-cioccolato-nero', frutados: 'gelatto-cereja', refrescantes: 'limao', tostados: 'pistache' };

  const conteudo = `
<section class="cardapio-topo s-cereja" aria-labelledby="cardapio-titulo">
  <div class="wrap cardapio-topo__grade">
    <div><span class="rotulo">Cardápio</span><h1 id="cardapio-titulo" class="t-display">Qual vai<br>ser hoje?</h1><p class="lead">${visiveis.length} sabores entre sorvetes, gelattos e açaí. Filtre por linha, procure pelo nome ou escolha pelo humor.</p></div>
    <div class="cardapio-topo__bolas" aria-hidden="true">${bola('chocolate')}${bola('morango')}${bola('pistache')}</div>
  </div>
</section>

<section class="filtros" aria-label="Busca e filtros" data-filtros>
  <div class="wrap">
    <form class="busca" id="buscar" role="search" action="cardapio.html" method="get">
      <label for="busca" class="so-leitor">Buscar sabor</label>
      ${L.icone('busca')}
      <input type="search" id="busca" name="q" class="controle" placeholder="Buscar sabor, ex.: pistache" autocomplete="off" enterkeyhint="search">
    </form>
    <div class="filtros__grupos">
      <div class="trilho" data-trilho><div class="trilho__faixa" role="group" aria-label="Categoria">${chip('categoria', 'todos', 'Todos', visiveis.length, true)}${CATEGORIAS.map(c => chip('categoria', c.id, c.nome, conta(p => p.categoria === c.id), false)).join('')}</div></div>
      <div class="trilho" data-trilho><div class="trilho__faixa" role="group" aria-label="Linha">${chip('linha', 'todos', 'Todas as linhas', null, true)}${LINHAS.map(l => chip('linha', l.id, l.nome, conta(p => p.linha === l.id), false)).join('')}</div></div>
    </div>
    <p class="filtros__dica" aria-hidden="true">Deslize para ver mais filtros</p>
  </div>
</section>

<section class="secao secao--justa" aria-labelledby="resultados-titulo">
  <div class="wrap">
    <h2 id="resultados-titulo" class="so-leitor">Sabores</h2>
    <div class="resultado-barra">
      <p role="status" aria-live="polite" data-contagem><strong>${visiveis.length}</strong> sabores. Consulte a disponibilidade antes de pedir.</p>
      <div class="resultado-barra__ativos"><span data-perfil-ativo hidden></span><button type="button" class="chip" data-limpar hidden>Limpar filtros</button></div>
    </div>
    <noscript><p class="aviso">Os filtros precisam de JavaScript. Todos os sabores aparecem abaixo.</p></noscript>
    <ul class="grade-produtos" role="list" data-grade>${visiveis.map((p, i) => cartao(ctx, p, { nivel: 3, prioridade: i < 2 })).join('')}</ul>
    <div class="vazio" data-vazio hidden>
      <h3 class="t-h3" data-vazio-titulo>Nenhum sabor com esses filtros</h3>
      <p data-vazio-texto>Tente outro nome ou limpe os filtros para ver tudo.</p>
      <div class="botoes"><button type="button" class="btn btn--tinta" data-limpar-vazio>Ver todos os sabores</button><a class="btn btn--linha" data-vazio-whats href="${L.esc(L.wa('Olá, CreamCherry! Queria saber sobre outras opções do cardápio.'))}" ${L.EXT}>Perguntar no WhatsApp${L.aviso_nova_aba}</a></div>
    </div>
  </div>
</section>

<section class="secao s-papel" aria-labelledby="humor-titulo">
  <div class="wrap humor">
    <div class="humor__intro"><span class="rotulo">Guia de escolha</span><h2 id="humor-titulo" class="t-h2">Escolha pelo <span class="realce">humor</span>.</h2><p class="suave">Não sabe o nome do sabor? Comece pelo que você quer sentir.</p></div>
    <ul class="humor__lista" role="list">${PERFIS.map(pf => { const p = PRODUTOS.find(x => x.slug === exemploPerfil[pf.id]); return `
      <li><a href="cardapio.html?perfil=${pf.id}" data-perfil="${pf.id}">
        <span class="humor__bola">${L.foto(ctx, L.imagemProduto(p), { alt: '', sizes: '7rem' })}</span>
        <span><strong>${pf.nome}</strong><span>${pf.frase}</span></span>
        <small>${conta(x => x.perfis.includes(pf.id))} sabores</small>${L.icone('seta')}
      </a></li>`; }).join('')}
    </ul>
  </div>
</section>

<section class="secao" aria-labelledby="antes-titulo">
  <div class="wrap duas-colunas">
    <div><h2 id="antes-titulo" class="t-h2-alt">Antes de pedir</h2><p class="lead">O cardápio do site é informativo. Disponibilidade, valores e prazos aparecem no canal de pedido.</p></div>
    <div class="pilha">
      <p class="aviso aviso--alerta"><strong>Alergia ou restrição alimentar?</strong>Confirme ingredientes, alergênicos e possibilidade de contato cruzado com a equipe antes de consumir.</p>
      <div class="botoes"><a class="btn btn--cereja" href="${r}pages/onde-pedir.html">Ver canais de pedido</a><a class="btn btn--linha" href="${r}pages/atacado.html">Pedido em quantidade</a></div>
    </div>
  </div>
</section>`;

  return {
    arquivo: 'pages/cardapio.html', nav: 'cardapio', classe: 'pg-cardapio', scripts: ['catalog-data.js', 'cardapio.js'],
    titulo: 'Cardápio de sorvetes, gelattos e açaí | CreamCherry',
    descricao: `Veja os ${visiveis.length} sabores da CreamCherry: sorvetes tradicionais e especiais, gelattos e açaí. Busque por nome, linha ou humor.`,
    jsonld: [L.trilhaJsonLd([{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Cardápio', arquivo: 'pages/cardapio.html' }]),
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Cardápio CreamCherry', itemListElement: visiveis.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nome, url: L.urlCanonica(`pages/sabores/${p.slug}.html`) })) }],
    conteudo,
  };
};
module.exports.cartao = cartao;
module.exports.NOME_CAT = NOME_CAT;
