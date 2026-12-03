'use strict';
const L = require('../lib.cjs');
const { PRODUTOS, LINHAS, APRESENTACOES } = L.CATALOGO;
const porSlug = s => PRODUTOS.find(p => p.slug === s);

// Ordem do trilho da vitrine: começa pelos mais reconhecíveis e alterna cores.
const ORDEM_VITRINE = ['morango', 'chocolate', 'baunilha', 'pistache', 'cherry-cheesecake', 'acai-power', 'limao', 'tiramisu',
  'gelatto-cioccolato-nero', 'coco-maracuja', 'gelatto-pistacchio', 'amendoim-crocante', 'gelatto-cereja', 'matcha-limao', 'nutella-trufado', 'gelatto-fiordilatte'];

// Fundo da hero: raios chapados e uma curva contornada (a única do site).
function fundoHeroi(classe, [w, h], [cx, cy], onda) {
  const n = 28, raio = (w + h) * 1.2;
  const ponto = t => `${Math.round(cx + Math.cos(t) * raio)} ${Math.round(cy + Math.sin(t) * raio)}`;
  let cunhas = '';
  for (let i = 0; i < n; i += 2) cunhas += `M${cx} ${cy}L${ponto((i / n) * Math.PI * 2 + 0.09)}L${ponto(((i + 1) / n) * Math.PI * 2 + 0.09)}Z`;
  const area = `${onda}V${h}H-4Z`;
  return `<svg class="heroi__fundo ${classe}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><clipPath id="${classe}-corte"><path d="${area}"/></clipPath></defs><path class="raio" d="${cunhas}"/><g clip-path="url(#${classe}-corte)"><rect class="calda" width="${w}" height="${h}"/><path class="calda-raio" d="${cunhas}"/></g><path class="contorno" d="${onda}"/></svg>`;
}
// O centro dos raios fica atrás da vitrine; a curva sobe até passar por trás dela.
const FUNDO_LARGO = fundoHeroi('heroi__fundo--largo', [1416, 672], [1080, 330], 'M-4 384C150 506 372 520 580 464C820 398 910 250 1130 214C1260 192 1350 150 1420 92');
const FUNDO_ALTO = fundoHeroi('heroi__fundo--alto', [400, 800], [200, 400], 'M-4 548C70 628 175 640 252 604C318 572 348 520 404 490');

module.exports = ctx => {
  const { r } = ctx;
  const bola = (slug, opts = {}) => { const p = porSlug(slug); return L.foto(ctx, L.imagemProduto(p), { alt: opts.alt ?? L.altProduto(p), sizes: opts.sizes || '12rem', classe: opts.classe, prioridade: opts.prioridade, imediata: opts.imediata }); };
  const linhaDe = p => LINHAS.find(l => l.id === p.linha);

  // A vitrine mostra o catálogo inteiro, mesmo que ele mude.
  const vitrine = [...ORDEM_VITRINE.map(porSlug).filter(Boolean), ...PRODUTOS.filter(p => !ORDEM_VITRINE.includes(p.slug))];
  const amostraLinha = { tradicionais: 'baunilha', especiais: 'nutella-trufado', gelattos: 'gelatto-fiordilatte' };
  const bandeja = ['baunilha', 'chocolate', 'morango', 'pistache', 'tiramisu', 'coco-maracuja', 'limao', 'gelatto-cereja'];
  // Nomes com palavras longas usam um corpo menor para não quebrar no meio.
  const tamanho = nome => (Math.max(...nome.split(' ').map(x => x.length)) >= 9 || nome.length > 18 ? ' vitrine__nome--longo' : '');

  const conteudo = `
<section class="heroi" aria-labelledby="heroi-titulo">
  <div class="heroi__painel painel">
    ${FUNDO_LARGO}${FUNDO_ALTO}
    <h1 id="heroi-titulo" class="t-display heroi__titulo"><span>O lado mais</span> <span class="heroi__destaque">gostoso</span> <span>da vida.</span></h1>
    <div class="heroi__vitrine">
      <div class="heroi__tela">
        <div class="heroi__palco">
          ${L.foto(ctx, 'images/milkshakes/milkshake-farofa', { sizes: '(min-width: 62rem) 15vw, 36vw', classe: 'heroi__copo heroi__copo--esquerda', imediata: true })}
          ${L.foto(ctx, 'images/milkshakes/milkshake-caramelo', { sizes: '(min-width: 62rem) 15vw, 36vw', classe: 'heroi__copo heroi__copo--direita', imediata: true })}
          ${L.foto(ctx, 'images/milkshakes/milkshake-biscoito', { alt: 'Três milkshakes em copo transparente com chantilly: um com caramelo e farofa, um com biscoitos e calda de chocolate e um com calda de caramelo', sizes: '(min-width: 62rem) 19vw, 44vw', classe: 'heroi__copo heroi__copo--centro', prioridade: true })}
        </div>
        <p class="heroi__novidade">#novidade <span>Milkshakes</span></p>
      </div>
      <div class="heroi__placa">
        <p><b>${PRODUTOS.length}</b> <span>Sabores de<br> Sorvete e Açaí</span></p>
        <a class="btn btn--tinta btn--compacto" href="${r}pages/cardapio.html">Ver cardápio<span class="so-leitor"> de sorvetes e açaí</span>${L.icone('seta')}</a>
      </div>
    </div>
    <div class="heroi__pe">
      <a class="btn btn--branco btn--grande" href="${r}pages/cardapio.html">Explore nossos sabores${L.icone('seta')}</a>
      <p class="heroi__lead">Sabores irresistíveis, texturas cremosas e pequenas indulgências que transformam qualquer momento.</p>
    </div>
  </div>
  <div class="faixa-pedido painel">
    <p><a href="${r}pages/onde-pedir.html">Peça pelo canal que preferir</a></p>
    <ul role="list">${L.canaisDePedido().map(c => `<li><a class="btn btn--branco" href="${L.esc(c.url)}" ${L.EXT} data-canal="${c.id}">${c.nome}${L.aviso_nova_aba}${L.icone('externo')}</a></li>`).join('')}</ul>
  </div>
</section>

<section class="vitrine" aria-labelledby="vitrine-titulo" data-vitrine>
  <div class="vitrine__painel painel" data-palco style="--cor:${vitrine[0].fundo}">
    <div class="vitrine__cabeca">
      <h2 id="vitrine-titulo" class="t-h2">Uma cor para cada vontade.</h2>
      <a class="btn btn--tinta btn--compacto" href="${r}pages/cardapio.html">Ver os ${PRODUTOS.length} sabores</a>
    </div>
    <div class="vitrine__pecas" aria-live="polite">${vitrine.map((p, i) => `
      <article class="vitrine__peca" data-peca="${p.slug}" data-cor="${p.fundo}"${i ? ' hidden' : ''}>
        <div class="vitrine__info">
          <p class="vitrine__linha">Linha ${linhaDe(p).nome}${p.categoria === 'acai' ? ' · Açaí' : ''}</p>
          <h3 class="vitrine__nome${tamanho(p.nome)}">${p.nome}</h3>
          <p class="vitrine__resumo">${p.resumo}</p>
          <a class="btn btn--branco" href="${r}pages/sabores/${p.slug}.html" aria-label="Conhecer o sabor ${L.esc(p.nome)}">Conhecer o sabor${L.icone('seta')}</a>
        </div>
        <div class="vitrine__bola">${bola(p.slug, { sizes: '(min-width:62rem) 40vw, 86vw' })}</div>
      </article>`).join('')}
    </div>
    <div class="vitrine__rodape">
      <button type="button" class="vitrine__seta" data-rola="-1"><span class="so-leitor">Ver sabores anteriores</span>${L.icone('seta-esq')}</button>
      <div class="trilho vitrine__trilho" data-trilho>
        <ul class="trilho__faixa" role="list" aria-label="Escolha um sabor">${vitrine.map((p, i) => `
          <li><a href="${r}pages/sabores/${p.slug}.html" class="vitrine__item${i ? '' : ' ativo'}" data-sabor="${p.slug}"${i ? '' : ' aria-current="true"'}>${bola(p.slug, { alt: '', sizes: '4.75rem' })}<span>${p.nome}</span></a></li>`).join('')}
        </ul>
      </div>
      <button type="button" class="vitrine__seta" data-rola="1"><span class="so-leitor">Ver mais sabores</span>${L.icone('seta')}</button>
    </div>
  </div>
</section>

<section class="secao" aria-labelledby="categorias-titulo">
  <div class="largo">
    <div class="cabeca cabeca--lado">
      <h2 id="categorias-titulo" class="t-titulo">Para cada vontade,<br><span class="realce">uma colher.</span></h2>
      ${L.seta(r + 'pages/cardapio.html', 'Ver o cardápio completo')}
    </div>
    <div class="categorias">
      <a class="categoria categoria--sorvetes painel" href="${r}pages/cardapio.html?cat=sorvetes">
        <span class="categoria__texto"><strong>Sorvetes</strong><span>Do clássico ao gelatto, em muitos sabores.</span></span>
        <span class="categoria__trio">${bola('pistache', { alt: '', sizes: '(min-width:62rem) 24vw, 52vw' })}${bola('chocolate', { alt: '', sizes: '(min-width:62rem) 24vw, 52vw' })}${bola('morango', { alt: '', sizes: '(min-width:62rem) 32vw, 68vw' })}</span>
      </a>
      <a class="categoria categoria--acai painel" href="${r}pages/cardapio.html?cat=acai">
        <span class="categoria__foto">${L.foto(ctx, 'images/sobremesas/sobremesa-acai-tigela', { alt: '', sizes: '(min-width:62rem) 28vw, 100vw' })}</span>
        <span class="categoria__texto"><strong>Açaí</strong><span>Gelado, intenso, do seu jeito.</span></span>
      </a>
      <a class="categoria categoria--complementos painel" href="${r}pages/cardapio.html?cat=complementos">
        <span class="categoria__foto">${L.foto(ctx, 'images/categorias/categoria-complementos', { alt: '', sizes: '(min-width:62rem) 28vw, 100vw' })}</span>
        <span class="categoria__texto"><strong>Complementos</strong><span>Para completar a sobremesa.</span></span>
      </a>
    </div>
  </div>
</section>

<section class="secao secao--sem-topo" aria-labelledby="linhas-titulo">
  <div class="largo">
    <div class="cabeca cabeca--lado">
      <div><span class="rotulo">Linhas do cardápio</span><h2 id="linhas-titulo" class="t-titulo">Três caminhos para escolher</h2></div>
      <p class="cabeca__nota suave">Cada linha reúne sabores com um jeito parecido. Comece pela que combina com o seu momento.</p>
    </div>
    <ul class="linhas" role="list">${LINHAS.map(l => { const itens = PRODUTOS.filter(p => p.linha === l.id); return `
      <li class="linha painel linha--${l.id}">
        <span class="linha__bola">${bola(amostraLinha[l.id] || itens[0].slug, { alt: '', sizes: '(min-width:62rem) 22vw, 70vw' })}</span>
        <h3 class="linha__nome">${l.nome}</h3>
        <p>${l.resumo}</p>
        <p class="linha__sabores">${itens.map(p => p.nome).join(', ')}</p>
        <a class="btn btn--branco btn--compacto" href="${r}pages/cardapio.html?linha=${l.id}">Ver a linha<span class="so-leitor"> ${l.nome}</span>${L.icone('seta')}</a>
      </li>`; }).join('')}
    </ul>
  </div>
</section>

<section class="casa" aria-labelledby="marca-titulo">
  <div class="casa__painel painel">
    <figure class="casa__foto quadro-solido">
      ${L.foto(ctx, 'images/momentos/momento-pausa', { alt: 'Duas pessoas segurando casquinhas de sorvete, sem mostrar os rostos', sizes: '(min-width:62rem) 44vw, 100vw' })}
    </figure>
    <div class="casa__texto">
      <span class="rotulo">A CreamCherry</span>
      <h2 id="marca-titulo" class="casa__titulo">Feita para dar <span>vontade.</span></h2>
      <p class="lead">A CreamCherry quer transformar uma pausa comum em um pequeno acontecimento: cor que chama, textura que agrada e um sabor que dá para escolher sem pressa.</p>
      <a class="btn btn--rosa" href="${r}pages/sobre.html">Conhecer a CreamCherry${L.icone('seta')}</a>
    </div>
    <dl class="casa__principios">
      <div><dt>Escolher com os olhos</dt><dd>Cada sabor aparece com a sua cor, para você reconhecer de longe.</dd></div>
      <div><dt>Pedir sem complicação</dt><dd>Aplicativos de entrega ou conversa direta: use o canal que já é seu.</dd></div>
      <div><dt>Perguntar sem receio</dt><dd>Dúvida sobre ingredientes ou alergia? A equipe responde antes do pedido.</dd></div>
    </dl>
  </div>
</section>

<section class="secao" aria-labelledby="pedir-titulo" id="delivery">
  <div class="largo pedir">
    <div class="pedir__abre">
      <span class="rotulo">Onde pedir</span>
      <h2 id="pedir-titulo" class="pedir__titulo">Bateu a vontade? <span class="realce">Peça agora.</span></h2>
      <p class="lead">Escolha o canal. Prazos, taxas e disponibilidade são informados em cada um deles.</p>
    </div>
    <div class="pedir__canais">${L.listaCanais()}</div>
    <ol class="pedir__passos" role="list">
      <li><h3>Escolha o sabor</h3><p>Navegue pelo cardápio e guarde o nome do que deu vontade.</p></li>
      <li><h3>Abra o canal</h3><p>Keeta, 99Food ou uma conversa no WhatsApp.</p></li>
      <li><h3>Confirme antes de pagar</h3><p>Confira disponibilidade, prazo e valores no próprio canal.</p></li>
    </ol>
  </div>
</section>
${APRESENTACOES.length ? `
<section class="secao s-papel" aria-labelledby="formatos-titulo"><div class="largo"><h2 id="formatos-titulo" class="t-h2">Do copo à caixa.</h2><ul class="formatos" role="list">${APRESENTACOES.map(a => `<li>${L.foto(ctx, a.imagem, { alt: a.alt, sizes: '16rem' })}<h3 class="t-h4">${a.nome}</h3></li>`).join('')}</ul></div></section>` : ''}
<section class="ocasioes" aria-label="Para empresas e parceiros">
  <a class="ocasiao ocasiao--atacado painel" href="${r}pages/atacado.html">
    <span class="ocasiao__texto">
      <span class="rotulo">Para a sua operação e o seu evento</span>
      <strong class="t-titulo">Atacado e encomendas</strong>
      <span class="ocasiao__resumo">Revenda, restaurantes, buffets e festas. Conte o que precisa e a equipe responde com as condições.</span>
      <span class="btn btn--branco">Solicitar orçamento${L.icone('seta')}</span>
    </span>
    <span class="ocasiao__bandeja" aria-hidden="true">${bandeja.map(s => bola(s, { alt: '', sizes: '(min-width:62rem) 11vw, 24vw' })).join('')}</span>
  </a>
  <a class="ocasiao ocasiao--parcerias painel" href="${r}pages/franquias.html">
    <span class="ocasiao__texto">
      <span class="rotulo">Franquias e parcerias</span>
      <strong class="t-h2">Vamos levar a CreamCherry mais longe?</strong>
      <span class="ocasiao__resumo">Registre o seu interesse e conte onde pretende atuar.</span>
      <span class="btn btn--rosa">Quero conversar${L.icone('seta')}</span>
    </span>
  </a>
</section>

<section class="secao" aria-labelledby="duvidas-titulo">
  <div class="largo duvidas">
    <div><span class="rotulo">Antes de pedir</span><h2 id="duvidas-titulo" class="t-titulo">Perguntas rápidas</h2>${L.seta(r + 'pages/suporte.html', 'Ir à central de ajuda')}</div>
    ${L.faq([
      { p: 'Como faço um pedido?', r: `<p>Pela Keeta, pelo 99Food ou pelo WhatsApp. Os links estão em <a href="${r}pages/onde-pedir.html">Onde pedir</a>.</p>` },
      { p: 'Tenho alergia ou restrição alimentar. O que faço?', r: '<p>Antes de pedir, confirme ingredientes e alergênicos com a equipe pelo WhatsApp. Não consuma sem essa confirmação.</p>' },
      { p: 'Vocês atendem pedidos grandes?', r: `<p>Sim, envie a sua solicitação na página de <a href="${r}pages/atacado.html">Atacado e encomendas</a>. A equipe confirma disponibilidade e condições.</p>` },
    ])}
  </div>
</section>`;

  return {
    arquivo: 'index.html', nav: 'inicio', classe: 'pg-inicio', scripts: ['vitrine.js'],
    titulo: 'CreamCherry | Sorvetes e açaí em São Paulo',
    descricao: 'Sorvetes, gelattos e açaí da CreamCherry em São Paulo. Conheça os sabores e peça pela Keeta, pelo 99Food ou pelo WhatsApp.',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', url: L.CONFIG.site + '/', name: 'CreamCherry Sobremesas', inLanguage: 'pt-BR' }],
    conteudo,
  };
};
