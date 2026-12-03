'use strict';
const L = require('../lib.cjs');
const { PRODUTOS, LINHAS } = L.CATALOGO;

module.exports = ctx => {
  const { r } = ctx;
  const porSlug = s => PRODUTOS.find(p => p.slug === s);
  const bola = (slug, sizes) => L.foto(ctx, L.imagemProduto(porSlug(slug)), { alt: '', sizes });
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Sobre a CreamCherry', arquivo: 'pages/sobre.html' }];
  const inspiracoes = [
    ['cerejas', 'Cerejas', 'gelatto-cereja'], ['morango', 'Morango', 'morango'], ['cacau', 'Chocolate', 'chocolate'], ['baunilha', 'Baunilha', 'baunilha'],
    ['pistache', 'Pistache', 'pistache'], ['limao', 'Limão', 'limao'], ['maracuja', 'Maracujá', 'coco-maracuja'], ['amendoim', 'Amendoim', 'amendoim-crocante'], ['acai', 'Açaí', 'acai-power'],
  ];

  const conteudo = `
<section class="sobre-abre" aria-labelledby="sobre-titulo">
  <div class="sobre-abre__texto">
    <span class="rotulo">Sobre a CreamCherry</span>
    <h1 id="sobre-titulo" class="t-h1">Pequenas indulgências, <span class="realce">bem servidas</span>.</h1>
    <p class="lead">A CreamCherry é uma marca de sorvetes e sobremesas geladas de São Paulo. O que a move é simples: fazer da hora do sorvete um momento que vale a pena.</p>
  </div>
  <figure class="sobre-abre__foto">${L.foto(ctx, 'images/momentos/momento-maos-casquinhas', { alt: 'Duas mãos segurando casquinhas com sorvete ao ar livre', sizes: '(min-width:62rem) 46vw, 100vw', prioridade: true })}</figure>
</section>

<section class="secao" aria-labelledby="proposito-titulo">
  <div class="wrap manifesto">
    <h2 id="proposito-titulo" class="rotulo">O que queremos</h2>
    <p class="manifesto__frase">Que escolher um sorvete seja uma das melhores decisões do seu dia: com cor para reconhecer, variedade para descobrir e informação clara para pedir com tranquilidade.</p>
    <div class="manifesto__colunas">
      <p>Sorvete é pausa. É o fim de tarde depois do trabalho, a sobremesa do almoço de domingo, a recompensa depois de um dia longo. A CreamCherry quer estar nesses momentos com sabores que se explicam pelo próprio nome e pela própria cor.</p>
      <p>Por isso o cardápio é organizado para ajudar a decidir: por linha, por categoria e pelo humor de quem escolhe. Quem gosta do clássico encontra o seu caminho; quem quer novidade também.</p>
    </div>
  </div>
</section>

<section class="secao s-papel" aria-labelledby="encontra-titulo">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Produtos</span><h2 id="encontra-titulo" class="t-h2">O que você encontra aqui.</h2></div>
    <article class="vertente">
      <div class="vertente__arte vertente__arte--leque" aria-hidden="true">${bola('baunilha', '14rem')}${bola('gelatto-cereja', '14rem')}${bola('nutella-trufado', '14rem')}</div>
      <div class="vertente__texto"><h3 class="t-h2-alt">Sorvetes e gelattos</h3><p>É a maior parte do cardápio. Reúne os sabores tradicionais, os especiais e os gelattos, cada um com sua ficha.</p>
        <ul class="indice" role="list">${LINHAS.map(l => `<li><a href="${r}pages/cardapio.html?linha=${l.id}"><span>${l.nome}</span><small>${PRODUTOS.filter(p => p.linha === l.id).length} sabores</small>${L.icone('seta')}</a></li>`).join('')}</ul></div>
    </article>
    <article class="vertente vertente--invertida">
      <figure class="vertente__arte foto"><div class="quadro" style="--proporcao:3/2">${L.foto(ctx, 'images/categorias/categoria-acai-copo', { alt: 'Tigela vermelha com açaí e uma colher, vista de cima', sizes: '(min-width:62rem) 44vw, 100vw' })}</div></figure>
      <div class="vertente__texto"><h3 class="t-h2-alt">Açaí</h3><p>Para quem gosta do gelado intenso, servido na tigela ou no copo. As opções de acompanhamento mudam conforme o momento, então vale confirmar no canal de pedido.</p>${L.seta(r + 'pages/sabores/acai-power.html', 'Ver o Açaí Power')}</div>
    </article>
    <div class="vertente-faixa"><h3 class="t-h3">Complementos</h3><p>Casquinhas, coberturas e acompanhamentos fazem parte da experiência. Como a disponibilidade muda, a equipe informa as opções do dia.</p>${L.seta(L.esc(L.wa('Olá, CreamCherry! Quais complementos estão disponíveis?')), 'Perguntar no WhatsApp' + L.aviso_nova_aba, ' ' + L.EXT)}</div>
  </div>
</section>

<section class="secao" aria-labelledby="inspiracoes-titulo">
  <div class="wrap">
    <div class="cabeca cabeca--lado"><div><span class="rotulo">Universo dos sabores</span><h2 id="inspiracoes-titulo" class="t-h2-alt">De onde vem a vontade</h2></div><p class="suave cabeca__nota">Frutas, favas e castanhas que dão nome a sabores do cardápio. Toque para conhecer cada um.</p></div>
    <ul class="mosaico" role="list">${inspiracoes.map(([img, nome, slug]) => `
      <li class="revelar"><a href="${r}pages/sabores/${slug}.html">${L.foto(ctx, 'images/ingredientes/ingrediente-' + img, { alt: '', sizes: '(min-width:62rem) 24vw, 46vw' })}<span><strong>${nome}</strong><small>${porSlug(slug).nome}</small></span></a></li>`).join('')}
    </ul>
  </div>
</section>

<section class="secao s-tinta" aria-labelledby="atender-titulo">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Como queremos atender</span><h2 id="atender-titulo" class="t-h2">Três compromissos com quem pede.</h2></div>
    <ol class="passos" role="list">
      <li><h3>Informação antes do pedido</h3><p>Dúvidas sobre composição, alergia ou disponibilidade podem ser tiradas com a equipe antes de você decidir.</p></li>
      <li><h3>O canal é seu</h3><p>Você escolhe entre aplicativos de entrega e conversa direta. O site reúne todos os caminhos em um só lugar.</p></li>
      <li><h3>Honestidade nas imagens</h3><p>Imagens que servem de inspiração, e não retratam o produto exato, são informadas como meramente ilustrativas no rodapé de todas as páginas.</p></li>
    </ol>
  </div>
</section>

<section class="secao" aria-labelledby="identidade-titulo">
  <div class="wrap identidade">
    <div class="identidade__marca">${L.logo(r, 'vermelho', 'Logotipo CreamCherry: o nome em letra cursiva, com um círculo de duas cerejas entre as palavras Cream e Cherry', ' loading="lazy"')}</div>
    <div><span class="rotulo">Identidade</span><h2 id="identidade-titulo" class="t-h2-alt">A cereja que dá nome à casa</h2>
      <p>No logotipo, o nome em letra cursiva se abre para receber duas cerejas dentro de um círculo, entre “Cream” e “Cherry”. A perna do “y” volta por baixo e une o conjunto. O vermelho cereja dá o tom do site, junto do creme e do marrom escuro dos textos.</p>
      <ul class="paleta" role="list" aria-label="Cores da marca"><li style="--c:#C8102E">Cereja</li><li style="--c:#FFF8F0">Creme</li><li style="--c:#2A1215">Tinta</li></ul></div>
  </div>
</section>

<section class="secao s-calda" aria-labelledby="local-titulo">
  <div class="wrap duas-colunas">
    <div><span class="rotulo">Onde estamos</span><h2 id="local-titulo" class="t-h2">${L.CONFIG.endereco.bairro}, São Paulo</h2></div>
    <div class="pilha"><address class="endereco">${L.CONFIG.endereco.rua}<br>${L.CONFIG.endereco.bairro}, ${L.CONFIG.endereco.cidade} · ${L.CONFIG.endereco.uf}<br>CEP ${L.CONFIG.endereco.cep}</address><p class="pequeno">Antes de ir, confirme o atendimento presencial e o horário com a equipe.</p>
      <div class="botoes"><a class="btn btn--tinta" href="${L.esc(L.mapaUrl())}" ${L.EXT}>Abrir no mapa${L.aviso_nova_aba}</a><a class="btn btn--linha" href="${L.esc(L.wa('Olá, CreamCherry! Quero confirmar o atendimento no endereço.'))}" ${L.EXT}>Confirmar pelo WhatsApp${L.aviso_nova_aba}</a></div></div>
  </div>
</section>

<section class="secao secao--justa chamada" aria-label="Próximo passo">
  <div class="wrap chamada__interna"><p class="t-h2-alt">Agora que você já nos conhece, que tal escolher um sabor?</p><div class="botoes"><a class="btn btn--cereja" href="${r}pages/cardapio.html">Explorar o cardápio</a><a class="btn btn--linha" href="${r}pages/onde-pedir.html">Onde pedir</a></div></div>
</section>`;

  return {
    arquivo: 'pages/sobre.html', nav: 'sobre', classe: 'pg-sobre',
    titulo: 'Sobre a CreamCherry | Sorvetes e sobremesas em São Paulo',
    descricao: 'Conheça a CreamCherry: o que a marca oferece, como quer atender, a identidade inspirada na cereja e onde estamos, no Parque Novo Mundo.',
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo: L.trilha(ctx, trilha) + conteudo,
  };
};
