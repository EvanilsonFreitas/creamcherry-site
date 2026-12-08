'use strict';
const L = require('../lib.cjs');
const { PRODUTOS } = L.CATALOGO;
const porSlug = s => PRODUTOS.find(p => p.slug === s);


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
  const esc = L.esc, I = L.LOJA.I;
  // Imagens da V2.2.0 (WebP com srcset; o <img> recebe as classes do layout).
  const img = (base, opts = {}) => L.imagem(ctx, base, opts);
  const P = require('./inicio-pecas.cjs')({ I, esc, IMG: (base, alt) => img(base, { alt, sizes: '(min-width: 62rem) 18vw, 40vw' }) });
  const bolaImg = (slug, alt = '') => img(`images/produtos/bolas/bola-${slug}`, { alt, sizes: '(min-width: 62rem) 16vw, 44vw' });
  const canais = L.canaisDePedido();
  const mapa = L.mapaUrl();
  const GOTAS = `<span class="momento__gotas gotas" aria-hidden="true">${[1, 2, 3, 4].map(n => img('images/v22/gotas-chocolate', { classe: `gotas__camada gotas__camada--${n}` })).join('')}</span>`;

  // Sabores populares: ordem do protótipo; o "+" abre a escolha de um produto com o sabor já marcado.
  const ordem = L.LOJA.D.carrossel.map(porSlug).filter(Boolean);
  const sabores = ordem.map((p, k) => `<li class="sabor${k === 0 || k === 5 ? ' sabor--borda' : ''}" data-borda style="--k: ${k}; --cor: ${p.fundo}" data-revela><div class="sabor__card">${bolaImg(p.slug, 'Bola de sorvete ' + p.nome)}<button type="button" class="mais" data-loja-sabor="${p.slug}" aria-label="Escolher um produto com ${esc(p.nome)}">${I.mais}</button></div><p class="sabor__nome"><a href="${r}pages/sabores/${p.slug}.html">${esc(p.nome)}</a></p></li>`).join('');

  // Produtos favoritos: cinco formas, repetidas para o carrossel
  P.reiniciar();
  const seq = ['roxo', 'estrela', 'grade', 'circulo', 'selo'];
  const prodDe = { estrela: 'acai-power', grade: 'milkshake' };
  let kf = 0;
  // V2.3.0: quatro voltas da sequência; o carrossel avança sozinho em loop (js/loja.js) e volta ao ponto equivalente sem salto.
  const formas = [...seq, ...seq, ...seq, ...seq].map(t => P.forma(t, prodDe[t]).replace('<li class="forma ', `<li style="--k: ${kf++}" data-revela class="forma `)).join('');

  const SEGMENTOS = [
    ['Revenda', '<path d="M4 10.5V20h16v-9.5M3 10.5 5 4h14l2 6.5"/><path d="M3 10.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 20v-5h4v5"/>'],
    ['Restaurantes', '<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10M16.5 21V3c2.5 1.4 3.5 4.2 3.5 8h-3.5"/>'],
    ['Buffets', '<path d="M3 18.5h18M5 18.5a7 7 0 0 1 14 0M12 11.5V9.5M10.5 9h3"/>'],
    ['Festas e eventos', '<path d="M12 3a5 5 0 0 1 5 5c0 3.6-3 6.3-5 6.3S7 11.6 7 8a5 5 0 0 1 5-5zM11 14.3h2l-1 1.7zM12 16c0 2.2-2.4 2.6-2.4 5"/>'],
  ];
  const ic = d => `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;

  // Controle discreto de pausar e retomar (aparece só quando há reprodução automática).
  const PAUSA = `<button type="button" class="seta-red car-pausa" data-car-pausa="car-favoritos" aria-controls="car-favoritos" aria-pressed="false" aria-label="Pausar a passagem automática dos produtos" hidden><svg class="icone car-pausa__pausa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M9 6v12M15 6v12"/></svg><svg class="icone car-pausa__play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>`;

  const conteudo = `
<section class="heroi" aria-labelledby="heroi-titulo">
  <div class="heroi__painel painel">
    ${FUNDO_LARGO}${FUNDO_ALTO}
    <h1 id="heroi-titulo" class="heroi__titulo heroi__titulo--v22"><span>A felicidade</span> <span>tem muitos</span> <span class="heroi__destaque">sabores.</span></h1>
    <div class="heroi__vitrine">
      <div class="heroi__tela">
        ${img('images/v22/hero-potes', { classe: 'heroi__foto', avif: true, sizes: '(min-width: 62rem) 34vw, 82vw', alt: 'Dois potes de sorvete CreamCherry sobre fundo rosa e vermelho: um de açaí, com tampa roxa, e outro deitado, com tampa marrom', prioridade: true })}
      </div>
      <div class="heroi__placa">
        <p><b>${PRODUTOS.length}</b> <span>Sabores no<br> cardápio</span></p>
        <a class="btn btn--branco btn--compacto" href="${r}pages/cardapio.html">Saiba mais<span class="so-leitor"> sobre o cardápio</span>${L.icone('seta')}</a>
      </div>
    </div>
    <div class="heroi__pe">
      <a class="btn btn--branco btn--grande" href="${r}pages/cardapio.html">Cardápio${L.icone('seta')}</a>
      <p class="heroi__lead">Sabores irresistíveis, texturas cremosas e pequenas indulgências que transformam qualquer momento.</p>
    </div>
  </div>
</section>

<section class="v22 p1" aria-labelledby="p1-titulo">
  <div class="ctn1 p1-topo">
    <div class="cab cab--p1" data-revela>${P.CORACAO}<h2 id="p1-titulo" class="cab__titulo">sabores populares</h2><span class="cab__fio" aria-hidden="true"></span><a class="pilula" href="${r}pages/cardapio.html">Cardápio</a></div>
    <div class="car car--p1" id="car-sabores" data-car data-car-max="${ordem.length - 6}" style="--i: 0">
      <div class="car__janela"><ul class="car__faixa" role="list" aria-label="Sabores populares">${sabores}</ul></div>
      <button type="button" class="seta-red seta-red--esq" data-car-ant="car-sabores" aria-label="Sabores anteriores">${I.esq}</button>
      <button type="button" class="seta-red seta-red--dir" data-car-prox="car-sabores" aria-label="Mais sabores">${I.dir}</button>
    </div>
    <div class="momento">
      <h2 class="momento__titulo" data-revela><span>Sorvete para</span><span>cada momento</span></h2>
      ${img('images/v22/produtos/casquinha-baunilha', { classe: 'momento__cone', sizes: '(min-width: 62rem) 16vw, 40vw' })}
      ${P.CORACOES}
      ${GOTAS}
      ${img('images/v22/sobremesa-calda', { classe: 'momento__doce', alt: 'Três bolas de sorvete em cestinha de waffle com calda de chocolate escorrendo', sizes: '(min-width: 62rem) 32vw, 70vw' })}
    </div>
  </div>
  <div class="prova">
    <div class="ctn1"><div class="prova__grade">
      <div class="prova__col prova__col--1" style="--k: 0" data-revela><p class="prova__titulo">Sabores<br>da casa</p></div>
      <div class="prova__col prova__col--2" style="--k: 1" data-revela>${img('images/v22/selo-qualidade', { classe: 'prova__selo', alt: 'Selo de qualidade CreamCherry' })}<p class="prova__texto">Na CreamCherry, queremos que cada colherada faça valer a pausa. Nosso propósito é oferecer sorvetes de qualidade, com sabores marcantes e cremosidade única.</p></div>
      <div class="prova__col prova__col--3" style="--k: 2" data-revela><span class="prova__bolas" aria-hidden="true"><span>${bolaImg('morango')}</span><span>${bolaImg('pistache')}</span><span>${bolaImg('chocolate')}</span></span><p class="prova__numero"><span class="prova__elipse">${P.ELIPSE}+1.000</span><span class="prova__legenda">Avaliações dos<br>nossos clientes</span></p></div>
    </div></div>
  </div>
  <div class="amarelo" id="onde-pedir">
    <div class="ctn1">
      ${img('images/v22/picole-amarelo', { classe: 'amarelo__foto', sizes: '(min-width: 62rem) 52vw, 100vw' })}
      <div class="amarelo__texto" data-revela><p class="amarelo__rotulo">Onde pedir</p><h2 class="amarelo__titulo">Bateu a vontade? <span>Peça agora.</span></h2><p class="amarelo__lead">Escolha o canal. Prazos, taxas e disponibilidade são informados em cada um deles.</p></div>
      <div class="amarelo__canais">${canais.map((c, k) => `
        <a style="--k: ${k}" class="canal${c.id === 'keeta' ? ' canal--keeta' : ''}${c.id === 'whatsapp' ? ' canal--largo' : ''}" href="${esc(c.url)}" ${L.EXT} data-canal="${c.id}"><span><strong>${c.nome}</strong><small>${c.desc}</small></span>${I.seta}<span class="so-leitor"> (abre em nova aba)</span></a>`).join('')}
      </div>
    </div>
  </div>
</section>

<section class="v22 p2 v23-fav" aria-labelledby="p2-titulo">
  <div class="ctn2 p2-topo">
    <div class="cab cab--p2" data-revela>${P.ESTRELA}<h2 id="p2-titulo" class="cab__titulo">Produtos favoritos</h2><span class="cab__fio" aria-hidden="true"></span><button type="button" class="seta-red" data-car-ant="car-favoritos" aria-label="Produtos anteriores">${I.esq}</button><button type="button" class="seta-red" data-car-prox="car-favoritos" aria-label="Mais produtos">${I.dir}</button>${PAUSA}</div>
    <div class="car car--p2" id="car-favoritos" role="region" aria-roledescription="carrossel" aria-label="Formas dos produtos favoritos" data-car data-car-loop data-car-n="5" style="--i: 5"><div class="car__janela"><ul class="car__faixa" role="list" aria-label="Produtos favoritos" aria-live="off">${formas}</ul></div></div>
    <div class="v23-fav__cel">${PAUSA}</div>
    <div class="fazemos">
      ${img('images/v22/menina-picole', { classe: 'fazemos__foto', alt: 'Menina sorridente segurando um picolé, em preto e branco, sobre moldura vermelha', sizes: '(min-width: 62rem) 28vw, 80vw' })}
      <div class="fazemos__texto" data-revela>
        <h2 class="fazemos__titulo">Fazemos sorvetes <br>para momentos que <br>merecem ser lembrados.</h2>
        ${img('images/v22/bola-chocolate', { classe: 'fazemos__bola' })}
        <p class="fazemos__lead">Das pequenas alegrias do dia a dia aos encontros mais especiais, criamos sabores que aproximam pessoas, despertam sentimentos e tornam a vida um pouco mais doce.</p>
        <div class="fazemos__acoes"><a class="pilula" href="${r}pages/cardapio.html">Cardápio</a><a class="chegar" href="${esc(mapa)}" ${L.EXT}>${P.PINO}Como chegar?<span class="so-leitor"> (abre em nova aba)</span></a></div>
      </div>
      <span class="fazemos__gotas gotas" aria-hidden="true">${[1, 2, 3, 4].map(n => img('images/v22/gotas-chocolate', { classe: `gotas__camada gotas__camada--${n}` })).join('')}</span>
    </div>
  </div>
  <figure class="faixa-foto" style="margin: 0">${img('images/v22/menino-banner', { classe: 'faixa-foto__foto', alt: 'Menino rindo enquanto segura uma casquinha de sorvete, diante de uma parede vermelha', sizes: '100vw' })}<img class="faixa-foto__simbolo" src="${r}images/favicon-192.png" width="192" height="192" alt="" loading="lazy" decoding="async"></figure>
  <div class="letreiro"><div class="ctn2">
    <p class="letreiro__texto" aria-label="CreamCherry" data-revela><b>${'CREAM'.split('').map((l, k) => `<span style="--k: ${k}">${l}</span>`).join('')}</b><b>${'CHERRY'.split('').map((l, k) => `<span style="--k: ${k + 5}">${l}</span>`).join('')}</b></p>
    <div class="letreiro__potes" aria-hidden="true">${Array.from({ length: 7 }, (_, k) => img('images/v22/produtos/pote', { attrs: `style="--k: ${k}"` })).join('')}</div>
  </div></div>
</section>

<div class="v22 depois"><div class="ctn2"><div>
  <section class="ocasioes atacado-v22" aria-label="Atacado e encomendas" style="width: auto; grid-template-columns: 1fr">
    <a class="ocasiao ocasiao--atacado painel" href="${r}pages/atacado.html">
      <span class="ocasiao__texto"><span class="rotulo">Para a sua operação e o seu evento</span><strong class="t-titulo">Atacado e encomendas</strong><span class="ocasiao__resumo">Revenda, restaurantes, buffets e festas. Conte o que precisa e a equipe responde com as condições.</span><span class="btn btn--branco">Solicitar orçamento${I.seta}</span></span>
      <ul class="segmentos" role="list" aria-label="Para quem atendemos">${SEGMENTOS.map(([n, d], k) => `<li style="--k: ${k}" data-revela>${ic(d)}<b>${n}</b></li>`).join('')}</ul>
    </a>
  </section>
  <section class="faq-caixa" aria-labelledby="duvidas-titulo">
    <div class="duvidas">
      <div><span class="rotulo">Antes de pedir</span><h2 id="duvidas-titulo" class="t-titulo">Perguntas rápidas</h2>${L.seta(r + 'pages/suporte.html', 'Ir à central de ajuda')}</div>
      ${L.faq([
        { p: 'Como faço um pedido?', r: `<p>Pela Keeta, pelo 99Food ou pelo WhatsApp. Os links estão na seção <a href="#onde-pedir">Bateu a vontade? Peça agora.</a>, aqui na página inicial.</p>` },
        { p: 'Tenho alergia ou restrição alimentar. O que faço?', r: '<p>Antes de pedir, confirme ingredientes e alergênicos com a equipe pelo WhatsApp. Não consuma sem essa confirmação.</p>' },
        { p: 'Vocês atendem pedidos grandes?', r: `<p>Sim, envie a sua solicitação na página de <a href="${r}pages/atacado.html">Atacado e encomendas</a>. A equipe confirma disponibilidade e condições.</p>` },
      ])}
    </div>
  </section>
</div></div></div>`;

  return {
    arquivo: 'index.html', nav: 'inicio', classe: 'pg-inicio',
    titulo: 'CreamCherry | Sorvetes e açaí em São Paulo',
    descricao: 'Sorvetes, gelattos, milkshakes e açaí da CreamCherry em São Paulo. Conheça o cardápio, monte o seu pedido e peça pela Keeta, pelo 99Food ou pelo WhatsApp.',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', url: L.CONFIG.site + '/', name: 'CreamCherry Sobremesas', inLanguage: 'pt-BR' }],
    conteudo,
  };
};
