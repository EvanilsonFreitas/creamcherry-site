'use strict';
const L = require('../lib.cjs');

module.exports = ctx => {
  const { r } = ctx;
  const e = L.CONFIG.endereco;
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Onde pedir', arquivo: 'pages/onde-pedir.html' }];
  const quando = [
    ['Quero receber em casa pelo aplicativo', 'Use a Keeta ou o 99Food, o que você já tiver instalado. Cardápio, valores, taxa e prazo aparecem no próprio aplicativo.', '#canais'],
    ['Tenho uma dúvida antes de pedir', 'Converse pelo WhatsApp: disponibilidade, ingredientes, alergênicos e outras perguntas.', L.wa('Olá, CreamCherry! Tenho uma dúvida antes de pedir.')],
    ['É um pedido grande ou um evento', 'Envie uma solicitação de orçamento com data, endereço e sabores.', r + 'pages/atacado.html'],
  ];
  const conteudo = `
<section class="secao secao--justa" aria-labelledby="pedir-titulo">
  <div class="wrap onde-abre">
    <div><span class="rotulo">Onde pedir</span><h1 id="pedir-titulo" class="t-h1">Pelo app ou pela <span class="realce">conversa</span>.</h1><p class="lead">Todos os canais da CreamCherry em um só lugar. Escolha o que for mais prático para você.</p></div>
    <div class="onde-abre__canais s-tinta" id="canais"><h2 class="so-leitor">Canais de pedido</h2>${L.listaCanais()}</div>
  </div>
</section>

<section class="secao s-papel" aria-labelledby="qual-titulo">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Qual canal usar</span><h2 id="qual-titulo" class="t-h2-alt">Depende do que você precisa</h2></div>
    <ul class="decisao" role="list">${quando.map(([t, d, href]) => `<li><a href="${L.esc(href)}"${href.startsWith('https') ? ' ' + L.EXT : ''}><strong>${t}</strong><span>${d}</span>${L.icone('seta')}${href.startsWith('https') ? L.aviso_nova_aba : ''}</a></li>`).join('')}</ul>
  </div>
</section>

<section class="onde-meio" aria-labelledby="antes-titulo">
  <figure class="onde-meio__foto">${L.foto(ctx, 'images/momentos/momento-acai', { alt: 'Tigela de açaí com banana e granola sobre mesa de madeira', sizes: '(min-width:62rem) 40vw, 100vw' })}</figure>
  <div class="onde-meio__texto">
    <span class="rotulo">Antes de finalizar</span><h2 id="antes-titulo" class="t-h2">Três conferidas rápidas.</h2>
    <ol class="passos passos--coluna" role="list">
      <li><h3>Disponibilidade</h3><p>Os sabores podem variar entre os canais e ao longo do dia.</p></li>
      <li><h3>Endereço, taxa e prazo</h3><p>São calculados por cada canal. Confira antes de pagar.</p></li>
      <li><h3>Restrições alimentares</h3><p>Com alergia ou restrição, confirme a composição com a equipe antes de pedir.</p></li>
    </ol>
    ${L.seta(r + 'pages/cardapio.html', 'Escolher o sabor no cardápio')}
  </div>
</section>

<section class="secao s-calda" id="endereco" aria-labelledby="endereco-titulo">
  <div class="wrap endereco-bloco">
    <div><span class="rotulo">Onde encontrar</span><h2 id="endereco-titulo" class="t-h2">${e.rua}</h2><address class="endereco">${e.bairro}, ${e.cidade} · ${e.uf}<br>CEP ${e.cep}</address>
      <div class="botoes"><a class="btn btn--tinta" href="${L.esc(L.mapaUrl())}" ${L.EXT}>Traçar rota no mapa${L.aviso_nova_aba}</a></div></div>
    <dl class="contatos">
      <div><dt>WhatsApp</dt><dd><a href="${L.esc(L.wa('Olá, CreamCherry!'))}" ${L.EXT}>${L.CONFIG.telefone}${L.aviso_nova_aba}</a></dd></div>
      <div><dt>E-mail</dt><dd><a href="mailto:${L.CONFIG.email}">${L.CONFIG.email}</a></dd></div>
      <div><dt>Atendimento presencial e horários</dt><dd>Confirme com a equipe antes de se deslocar.</dd></div>
    </dl>
  </div>
</section>

<section class="secao" aria-label="Pedidos em quantidade">
  <div class="wrap chamada__interna"><p class="t-h2-alt">Vai receber gente? Peça um orçamento para o seu evento.</p><div class="botoes"><a class="btn btn--cereja" href="${r}pages/atacado.html">Atacado e encomendas</a><a class="btn btn--linha" href="${r}pages/suporte.html">Central de ajuda</a></div></div>
</section>`;
  return {
    arquivo: 'pages/onde-pedir.html', nav: 'onde-pedir', classe: 'pg-onde',
    titulo: 'Onde pedir CreamCherry: Keeta, 99Food e WhatsApp',
    descricao: `Peça CreamCherry pela Keeta, pelo 99Food ou pelo WhatsApp. Endereço: ${e.rua}, ${e.bairro}, ${e.cidade}.`,
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo: L.trilha(ctx, trilha) + conteudo,
  };
};
