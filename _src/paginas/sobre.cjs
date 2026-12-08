'use strict';
// Sobre nós — V2.3.0 (protótipo homologado no Claude Design).
// Narrativa: abertura → propósito → história em quatro passos → sabores → momentos → manifesto → encerramento.
const L = require('../lib.cjs');
const V = require('./v23-pecas.cjs');
const { I, PINO } = V;
const SABORES = L.CATALOGO.PRODUTOS.filter(p => p.disponibilidade !== 'oculto').map(p => ({ slug: p.slug, nome: p.nome, fundo: p.fundo }));

module.exports = ctx => {
  const { r } = ctx;
  const IMG = V.img(ctx);
  const sab = slug => SABORES.find(s => s.slug === slug);
  const bento = [
    ['a', 'momento-acai', 'acai-power', 'Tigela de açaí com frutas e granola'],
    ['b', 'ing-cerejas', 'gelatto-cereja', 'Duas cerejas vermelhas presas pelo cabo'],
    ['c', 'ing-pistache', 'pistache', 'Pistaches abertos na casca'],
    ['d', 'ing-cacau', 'gelatto-cioccolato-nero', 'Pedaços de chocolate amargo quebrados'],
    ['e', 'ing-morango', 'morango', 'Dois morangos frescos'],
    ['f', 'ing-maracuja', 'coco-maracuja', 'Maracujá cortado ao meio sobre fundo vermelho'],
    ['g', 'ing-baunilha', 'baunilha', 'Favas de baunilha sobre tecido claro'],
    ['h', 'ing-amendoim', 'amendoim-crocante', 'Amendoins na casca, um deles aberto'],
  ];
  const cartela = [
    ['Gelatto Cereja', 'Gelattos', '#C8102E', '#FFF8F0'], ['Pistache', 'Especiais', '#A9C98A', '#2A1215'],
    ['Coco & Maracujá', 'Especiais', '#F6C445', '#2A1215'], ['Chocolate', 'Tradicionais', '#5A2E22', '#FFF8F0'],
  ];
  const produtos = ['Copo', 'Casquinha', 'Pote', 'Milkshake', 'Bubble Waffle', 'Açaí no copo'];
  const momentos = ['o fim de tarde.', 'o domingo em família.', 'o encontro com os amigos.', 'a recompensa depois de um dia longo.', 'a comemoração de qualquer tamanho.', 'nenhum motivo especial, também.'];
  const nomes = SABORES.map(s => s.nome);

  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Sobre a CreamCherry', arquivo: 'pages/sobre.html' }];
  const conteudo = `
<div class="v23 v23-sobre">

<section class="sb-hero" aria-labelledby="sb-titulo">
  <div class="sb-hero__painel">
    <div class="sb-hero__texto">
      <p class="v23-rotulo">Sobre a CreamCherry</p>
      <h1 id="sb-titulo" class="sb-hero__titulo"><span class="sb-l" style="--k: 0">Sorvete bom</span> <span class="sb-l" style="--k: 1">vira</span> <span class="sb-l sb-hero__destaque" style="--k: 2">lembrança.</span></h1>
      <p class="sb-hero__lead">A CreamCherry é uma marca de sorvetes, gelattos e açaí de São Paulo. Fazemos sorvete para os momentos que merecem ser lembrados: os pequenos, do dia a dia, e os que juntam gente querida em volta da mesa.</p>
      <div class="sb-hero__acoes"><a class="btn btn--cereja" href="#sb-historia">Conheça a nossa história${I.baixo}</a><a class="btn btn--branco" href="${r}pages/cardapio.html">Ver o cardápio${I.seta}</a></div>
    </div>
    <div class="sb-hero__vitrine">
      <span class="sb-hero__fundo-card" aria-hidden="true"></span>
      <figure class="sb-hero__foto">${IMG("cones-morango", "Três casquinhas com sorvete de morango, morangos frescos e folhas de hortelã sobre um prato, em fundo rosa", "(min-width: 62rem) 30vw, 80vw", { prioridade: true, avif: true })}</figure>
      <figure class="sb-hero__mini">${IMG("ing-morango", "", undefined, {"attrs": "aria-hidden=\"true\""})}</figure>
      <div class="sb-hero__selo" aria-hidden="true">
        <svg viewBox="0 0 200 200"><defs><path id="sbAnel" d="M100 100m-71 0a71 71 0 1 1 142 0a71 71 0 1 1-142 0"/></defs><circle cx="100" cy="100" r="97" fill="#FCD301" stroke="#2A1215" stroke-width="3"/><circle cx="100" cy="100" r="50" fill="#FFFDFB" stroke="#2A1215" stroke-width="2.5"/><text class="sb-hero__anel"><textPath href="#sbAnel">Sorvetes · Gelattos · Açaí · São Paulo ·</textPath></text></svg>
        <img src="${r}images/favicon-192.png" width="192" height="192" alt="" loading="lazy" decoding="async">
      </div>
      <p class="sb-hero__etiqueta" aria-hidden="true">Feito para<br>dividir</p>
    </div>
    <ul class="sb-hero__fatos" role="list"><li><strong>16</strong><span>sabores no<br>cardápio</span></li><li><strong>+1.000</strong><span>avaliações dos<br>nossos clientes</span></li></ul>
  </div>
</section>

<section class="sb-prop" id="sb-proposito" aria-labelledby="sb-prop-titulo">
  <div class="v23-ctn">
    <p class="v23-rotulo" data-v23>O que nos move</p>
    <h2 id="sb-prop-titulo" class="sb-prop__frase" data-v23>Fazemos <span class="sb-pilula sb-pilula--rosa" aria-hidden="true">${IMG("r-casquinha", "")}</span> sorvetes, <span class="sb-pilula sb-pilula--verde" aria-hidden="true">${IMG("r-copo-verde", "")}</span> gelattos e <span class="sb-pilula sb-pilula--roxo" aria-hidden="true">${IMG("r-copo-acai", "")}</span> açaí para deixar o dia um pouco mais doce.</h2>
    <div class="sb-prop__grade">
      <p class="sb-prop__marca" data-v23>Sorvete<br>é pausa.</p>
      <p data-v23 style="--k: 1">É o fim de tarde depois do trabalho, a sobremesa do almoço de domingo, a recompensa depois de um dia longo. A CreamCherry quer estar nesses momentos com sabores que se explicam pelo próprio nome e pela própria cor.</p>
      <p data-v23 style="--k: 2">Por isso o cardápio é organizado por produtos: copo, casquinha, pote, milkshake, bubble waffle e açaí, com os 16 sabores à sua escolha. Quem gosta do clássico encontra o seu caminho. Quem quer novidade, também.</p>
    </div>
  </div>
</section>

<section class="sb-hist" id="sb-historia" aria-labelledby="sb-hist-titulo">
  <div class="v23-ctn">
    <header class="sb-hist__cab" data-v23>
      <p class="v23-rotulo">A nossa história</p>
      <h2 id="sb-hist-titulo" class="v23-h2">Como um sorvete<br>vira lembrança.</h2>
      <p class="sb-hist__intro">A nossa história não se mede em datas. Ela acontece no caminho que cada sorvete faz até virar um momento. São quatro passos, e é bem provável que você já tenha vivido todos.</p>
    </header>
    <div class="sb-hist__trilha" data-v23 data-trilha>
      <svg class="sb-fio" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path class="sb-fio__base" d=""/><path class="sb-fio__traco" d=""/></svg>
      <p class="sb-trilha__ponta sb-trilha__ponta--ini" aria-hidden="true"><span></span>A vontade</p>
      <ol class="sb-caps" role="list">
        <li class="sb-cap" data-v23>
          <span class="sb-cap__marco" aria-hidden="true"><i></i></span>
          <div class="sb-cap__texto"><span class="sb-cap__num" aria-hidden="true">01</span><h3>Começa numa pausa.</h3><p>O fim de tarde, o intervalo, o domingo sem pressa. Todo sorvete começa com uma vontade simples: parar um pouco e aproveitar.</p></div>
          <figure class="sb-cap__foto sb-cap__foto--retrato">${IMG("casquinha-duo", "Mão segurando uma casquinha com duas bolas de sorvete de chocolate")}</figure>
        </li>
        <li class="sb-cap sb-cap--inv" data-v23>
          <span class="sb-cap__marco" aria-hidden="true"><i></i></span>
          <div class="sb-cap__texto"><span class="sb-cap__num" aria-hidden="true">02</span><h3>Cada sabor, uma descoberta.</h3><p>Entre a intensidade do chocolate, a delicadeza do pistache e o frescor das frutas, cada sabor desperta uma vontade diferente. Dos clássicos que nunca cansam às combinações que surpreendem, sempre existe algo novo para experimentar.</p></div>
          <div class="sb-cartela" aria-hidden="true">${cartela.map(([n, l, c, t], k) => `<div class="sb-chip-cor" style="--c: ${c}; --t: ${t}; --k: ${k}"><span class="sb-chip-cor__cor"></span><strong>${n}</strong><small>${l}</small></div>`).join('')}</div>
        </li>
        <li class="sb-cap" data-v23>
          <span class="sb-cap__marco" aria-hidden="true"><i></i></span>
          <div class="sb-cap__texto"><span class="sb-cap__num" aria-hidden="true">03</span><h3>Vira escolha.</h3><p>No cardápio, você escolhe o produto e monta com os sabores que quiser: no copo, na casquinha, no pote, no milkshake, no bubble waffle ou no açaí.</p></div>
          <figure class="sb-cap__foto sb-cap__foto--paisagem">${IMG("complementos", "Casquinha de waffle enrolada e pedaços de chocolate sobre fundo escuro")}<ul class="sb-cap__tags" role="list" aria-label="Produtos do cardápio">${produtos.map((p, k) => `<li style="--k: ${k}">${p}</li>`).join('')}</ul></figure>
        </li>
        <li class="sb-cap sb-cap--inv" data-v23>
          <span class="sb-cap__marco sb-cap__marco--fim" aria-hidden="true"><i></i></span>
          <div class="sb-cap__texto"><span class="sb-cap__num" aria-hidden="true">04</span><h3>E termina em lembrança.</h3><p>O sorvete acaba. O momento fica: a conversa, a risada, a colherada dividida. É para isso que a CreamCherry existe.</p></div>
          <figure class="sb-cap__foto sb-cap__foto--retrato">${IMG("momento-pausa", "Duas pessoas sentadas lado a lado, cada uma com uma casquinha de sorvete")}</figure>
        </li>
      </ol>
      <p class="sb-trilha__ponta sb-trilha__ponta--fim" aria-hidden="true"><span></span>A lembrança</p>
    </div>
  </div>
</section>

<section class="sb-letreiro" aria-labelledby="sb-let-titulo">
  <h2 id="sb-let-titulo" class="so-leitor">Os 16 sabores do cardápio</h2>
  <p class="so-leitor">${nomes.join(', ')}.</p>
  <div class="sb-letreiro__faixa" aria-hidden="true"><div class="sb-letreiro__trilho">${[0, 1].map(() => `<span class="sb-letreiro__grupo">${nomes.map(n => `<span>${n}</span><i></i>`).join('')}</span>`).join('')}</div></div>
</section>

<section class="sb-uni" aria-labelledby="sb-uni-titulo">
  <div class="v23-ctn">
    <div class="sb-uni__cab" data-v23>
      <div><p class="v23-rotulo v23-rotulo--claro">Universo dos sabores</p><h2 id="sb-uni-titulo" class="v23-h2">Cada sabor<br>tem a sua cor.</h2></div>
      <p class="sb-uni__intro">Frutas, favas, castanhas e cacau dão nome aos sabores do cardápio. As cores ajudam a escolher antes mesmo da primeira colherada.</p>
    </div>
    <ul class="sb-bento" role="list">${bento.map(([a, img, slug, alt], k) => `
      <li class="sb-bento__item sb-bento__item--${a}" data-v23 style="--k: ${k % 4}"><a href="${r}pages/sabores/${slug}.html">${IMG(img, alt, k ? '(min-width: 62rem) 22vw, 46vw' : '(min-width: 62rem) 45vw, 100vw')}<span class="sb-sabor" style="--c: ${sab(slug).fundo}">${sab(slug).nome}${I.seta}</span></a></li>`).join('')}
    </ul>
    <div class="sb-uni__acao"><a class="btn btn--branco" href="${r}pages/cardapio.html#sabores-titulo">Conhecer os 16 sabores${I.seta}</a></div>
  </div>
</section>

<section class="sb-mom" aria-labelledby="sb-mom-titulo">
  <div class="v23-ctn sb-mom__grade">
    <div class="sb-mom__texto">
      <p class="v23-rotulo" data-v23>Pequenos momentos</p>
      <h2 id="sb-mom-titulo" class="sb-mom__titulo" data-v23>Sorvete<br>combina com…</h2>
      <ul class="sb-mom__lista" role="list">${momentos.map((m, k) => `<li data-v23 style="--k: ${k}">${m}</li>`).join('')}</ul>
    </div>
    <div class="sb-mom__fotos" data-v23>
      <figure class="sb-mom__f1">${IMG("maos-casquinhas", "Duas mãos brindando com casquinhas de sorvete ao ar livre")}</figure>
      <figure class="sb-mom__f2">${IMG("acai-tigela", "Tigela de açaí com granola sobre mesa de madeira")}</figure>
      <p class="sb-mom__adesivo" aria-hidden="true">Tim-tim!</p>
    </div>
  </div>
</section>

<section class="sb-manif" aria-labelledby="sb-manif-titulo">
  <div class="v23-ctn">
    <h2 id="sb-manif-titulo" class="so-leitor">Manifesto CreamCherry</h2>
    <p class="sb-manif__linhas" data-v23><span class="sb-m1">Um sorvete</span><span class="sb-m2">não muda o mundo.</span><span class="sb-m3">Mas pode mudar</span><span class="sb-m4">o seu dia.</span></p>
    <div class="sb-manif__assina" data-v23>
      ${L.logo(r, "branco", "Logotipo CreamCherry: o nome em letra cursiva, com um círculo de duas cerejas entre as palavras Cream e Cherry", ' loading="lazy"')}
      <p>No logotipo, o nome em letra cursiva se abre para receber duas cerejas dentro de um círculo, entre “Cream” e “Cherry”. A perna do “y” volta por baixo e une o conjunto. É a nossa assinatura, e um convite para fazer de qualquer hora uma pequena celebração.</p>
    </div>
  </div>
</section>

<section class="sb-fim" aria-labelledby="sb-fim-titulo">
  <div class="v23-ctn sb-fim__grade">
    <div class="sb-fim__chamada" data-v23>
      <div class="sb-fim__texto">
      <h2 id="sb-fim-titulo" class="v23-h2">Agora é<br>com você.</h2>
      <p>Escolha o produto, monte com os seus sabores favoritos e envie a lista pelo WhatsApp. A equipe confirma os detalhes com você.</p>
      <div class="sb-fim__acoes"><a class="btn btn--cereja" href="${r}pages/cardapio.html">Explorar o cardápio${I.seta}</a><a class="btn btn--branco" href="${r}index.html#onde-pedir">Como pedir</a></div>
      </div>
      <div class="sb-fim__balcao" aria-hidden="true">
        <span class="sb-fim__faixa"></span>
        <div class="sb-fim__produtos">
          <span class="sb-fim__item sb-fim__item--acai">${IMG("r-copo-acai", "")}</span>
          <span class="sb-fim__item sb-fim__item--casquinha">${IMG("r-casquinha", "")}</span>
          <span class="sb-fim__item sb-fim__item--copo">${IMG("r-copo-verde", "")}</span>
          <span class="sb-fim__item sb-fim__item--pote">${IMG("r-pote", "")}</span>
        </div>
        <span class="sb-fim__prateleira"></span>
        <p class="sb-fim__tag">16 sabores<br>à sua escolha</p>
      </div>
    </div>
    <address class="sb-fim__local" data-v23>
      <span class="v23-rotulo">Onde estamos</span>
      <strong>${L.CONFIG.endereco.bairro}, ${L.CONFIG.endereco.cidade}</strong>
      <span>${L.CONFIG.endereco.rua}<br>CEP ${L.CONFIG.endereco.cep} · ${L.CONFIG.endereco.uf}</span>
      <small>Antes de ir, confirme o atendimento presencial e o horário com a equipe.</small>
      <a class="chegar sb-fim__chegar" href="${L.esc(L.mapaUrl())}" ${L.EXT}>${PINO}Como chegar?<span class="so-leitor"> (abre em nova aba)</span></a>
    </address>
  </div>
</section>
</div>
`;

  return {
    arquivo: 'pages/sobre.html', nav: 'sobre', classe: 'pg-sobre v23-pg', scripts: ['v23.js'],
    titulo: 'Sobre a CreamCherry | Sorvetes, gelattos e açaí em São Paulo',
    descricao: 'A CreamCherry faz sorvetes, gelattos e açaí para os momentos que merecem ser lembrados. Conheça a história, os sabores e onde estamos, no Parque Novo Mundo.',
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo,
  };
};
