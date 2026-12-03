'use strict';
const L = require('../lib.cjs');
const F = require('../formulario.cjs');

module.exports = ctx => {
  const { r } = ctx;
  const e = L.CONFIG.endereco;
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Central de ajuda', arquivo: 'pages/suporte.html' }];
  const a = (href, t) => `<a href="${r}${href}">${t}</a>`;
  const zap = (msg, t) => `<a href="${L.esc(L.wa(msg))}" ${L.EXT}>${t}${L.aviso_nova_aba}</a>`;
  const GRUPOS = [
    { id: 'pedidos', nome: 'Pedidos e entrega', itens: [
      { id: 'como-pedir', p: 'Como faço um pedido?', r: `<p>Pela Keeta, pelo 99Food ou pelo WhatsApp. Todos os links estão na página ${a('pages/onde-pedir.html', 'Onde pedir')}.</p>` },
      { id: 'prazo-taxa', p: 'Qual é o prazo e a taxa de entrega?', r: '<p>Variam conforme o canal, o endereço e o momento do pedido. Confira no aplicativo antes de pagar ou pergunte pelo WhatsApp.</p>' },
      { id: 'precos', p: 'Onde vejo os preços?', r: '<p>O site apresenta os sabores. Os valores aparecem nos canais de pedido ou podem ser informados pela equipe.</p>' },
      { id: 'disponibilidade', p: 'Como sei se um sabor está disponível?', r: '<p>O cardápio do site é informativo. Confirme no canal de pedido ou com a equipe.</p>' },
      { id: 'problema', p: 'Tive um problema com o meu pedido. O que faço?', r: `<p>Envie uma mensagem pelo ${zap('Olá, CreamCherry! Tive um problema com um pedido.', 'WhatsApp')} ou pelo ${a('pages/suporte.html#contato', 'formulário')}, com o assunto “Reembolso / Devolução”. Informe o canal usado, a data e o que aconteceu; uma foto ajuda.</p><p>Se o pedido foi feito por aplicativo, o próprio aplicativo também oferece atendimento.</p>` },
    ] },
    { id: 'produtos', nome: 'Sabores e produtos', itens: [
      { id: 'ingredientes', p: 'Onde encontro ingredientes e alergênicos?', r: `<p>Peça à equipe antes de consumir, informando o sabor. Se você tem alergia ou intolerância, não consuma sem essa confirmação. ${zap('Olá, CreamCherry! Preciso saber ingredientes e alergênicos de um sabor.', 'Perguntar no WhatsApp')}.</p>` },
      { id: 'gelatto', p: 'O que é a linha Gelatto?', r: `<p>É uma das linhas do cardápio, com Cereja, Pistacchio, Cioccolato Nero e Fiordilatte. ${a('pages/cardapio.html?linha=gelattos', 'Ver os gelattos')}.</p>` },
      { id: 'fotos', p: 'As fotos mostram os produtos reais?', r: '<p>As imagens atuais são meramente ilustrativas, como informa o rodapé do site. A aparência do produto pode variar.</p>' },
      { id: 'complementos', p: 'Quais complementos e acompanhamentos existem?', r: '<p>As opções mudam conforme o momento. Pergunte à equipe ou veja no canal de pedido.</p>' },
    ] },
    { id: 'empresas', nome: 'Empresas e eventos', itens: [
      { id: 'atacado', p: 'Como funciona o atacado?', r: `<p>Preencha a solicitação em ${a('pages/atacado.html', 'Atacado e encomendas')}. A equipe retorna com as condições para o seu caso. O envio não confirma o pedido.</p>` },
      { id: 'eventos', p: 'Posso encomendar para uma festa ou evento?', r: `<p>Envie a solicitação escolhendo o perfil “Eventos e Festas”, com data, endereço e sabores. A equipe confirma se é possível atender.</p>` },
      { id: 'parcerias', p: 'Como falo sobre franquia ou parceria?', r: `<p>Registre o interesse em ${a('pages/franquias.html', 'Franquias e parcerias')}.</p>` },
    ] },
    { id: 'marca', nome: 'A CreamCherry', itens: [
      { id: 'endereco', p: 'Onde fica a CreamCherry?', r: `<p>${e.rua}, ${e.bairro}, ${e.cidade} · ${e.uf}, CEP ${e.cep}. Confirme o atendimento presencial antes de se deslocar.</p>` },
      { id: 'contato-direto', p: 'Quais são os canais de contato?', r: `<p>WhatsApp ${zap('Olá, CreamCherry!', L.CONFIG.telefone)} e e-mail <a href="mailto:${L.CONFIG.email}">${L.CONFIG.email}</a>.</p>` },
      { id: 'dados', p: 'O que é feito com os meus dados?', r: `<p>A página de ${a('pages/privacidade.html', 'privacidade')} explica quais dados o site coleta e para quê.</p>` },
    ] },
  ];
  const total = GRUPOS.reduce((t, g) => t + g.itens.length, 0);
  const conteudo = `
<section class="ajuda-topo s-papel" aria-labelledby="ajuda-titulo">
  <div class="wrap ajuda-topo__grade">
    <div><span class="rotulo">Central de ajuda</span><h1 id="ajuda-titulo" class="t-h1">Como podemos ajudar?</h1><p class="lead">Procure a sua dúvida ou fale direto com a equipe.</p></div>
    <div class="busca-ajuda" data-busca-ajuda><label for="busca-faq" class="campo__rotulo">Buscar nas perguntas</label><div class="busca">${L.icone('busca')}<input type="search" id="busca-faq" class="controle" placeholder="Ex.: entrega, alergia, evento" autocomplete="off"></div>
      <div class="trilho" data-trilho style="--trilho-fundo:var(--papel)"><div class="trilho__faixa" role="group" aria-label="Assunto das perguntas"><button type="button" class="chip" data-assunto="todos" aria-pressed="true">Todas <small>${total}</small></button>${GRUPOS.map(g => `<button type="button" class="chip" data-assunto="${g.id}" aria-pressed="false">${g.nome} <small>${g.itens.length}</small></button>`).join('')}</div></div></div>
  </div>
</section>

<section class="secao secao--justa" aria-label="Perguntas frequentes">
  <div class="wrap ajuda-faq">
    <p class="so-leitor" role="status" aria-live="polite" data-faq-contagem></p>
    ${GRUPOS.map(g => `<div class="faq-grupo" data-grupo-faq="${g.id}"><h2 class="t-h3">${g.nome}</h2>${L.faq(g.itens)}</div>`).join('')}
    <div class="vazio" data-faq-vazio hidden><h2 class="t-h3">Nenhuma pergunta encontrada</h2><p>Tente outra palavra ou envie a sua dúvida para a equipe.</p><div class="botoes"><button type="button" class="btn btn--tinta" data-faq-limpar>Limpar busca</button><a class="btn btn--linha" href="#contato">Enviar mensagem</a></div></div>
  </div>
</section>

<section class="secao s-tinta" aria-labelledby="canais-ajuda">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Atendimento</span><h2 id="canais-ajuda" class="t-h2">Fale com a gente.</h2></div>
    <ul class="atendimento" role="list">
      <li><a href="${L.esc(L.wa('Olá, CreamCherry! Preciso de ajuda.'))}" ${L.EXT}><span class="t-h3">WhatsApp</span><span>${L.CONFIG.telefone}</span><small>Para dúvidas rápidas e pedidos${L.aviso_nova_aba}</small>${L.icone('externo')}</a></li>
      <li><a href="mailto:${L.CONFIG.email}"><span class="t-h3">E-mail</span><span>${L.CONFIG.email}</span><small>Para assuntos com mais detalhes</small>${L.icone('seta')}</a></li>
      <li><a href="#contato"><span class="t-h3">Formulário</span><span>Mensagem pelo site</span><small>Escolha o assunto e escreva</small>${L.icone('seta')}</a></li>
    </ul>
  </div>
</section>

<section class="secao" id="contato" aria-labelledby="contato-titulo">
  <div class="wrap formulario-comercial">
    <div class="formulario-comercial__intro"><span class="rotulo">Mensagem</span><h2 id="contato-titulo" class="t-h2-alt">Escreva para a equipe</h2><p class="suave">Todos os campos são obrigatórios. Para pedidos em andamento, o WhatsApp costuma ser o caminho mais direto.</p></div>
    <div class="cartao-form cartao-form--borda">
      ${F.semScript('Olá, CreamCherry! Preciso de ajuda.')}
      <form class="form" data-form="contato" novalidate>
        <div class="form__linha">${F.campo({ id: 'formName', rotulo: 'Nome', erro: 'Informe seu nome.', attrs: 'autocomplete="name" maxlength="100"' })}${F.campo({ id: 'formEmail', rotulo: 'E-mail', tipo: 'email', erro: 'Informe um e-mail válido.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}</div>
        ${F.campo({ id: 'formSubject', rotulo: 'Assunto', tipo: 'select', erro: 'Selecione um assunto.', opcoes: [['', 'Selecione um assunto'], ...['Pedido / Delivery', 'Reembolso / Devolução', 'Evento / Encomenda', 'Franquias', 'Outro'].map(x => [x, x])] })}
        ${F.campo({ id: 'formMessage', rotulo: 'Mensagem', tipo: 'textarea', erro: 'Escreva a sua mensagem.', attrs: 'maxlength="1500"' })}
        ${F.armadilha('contato-site')}
        <div class="form-status" data-status role="status" aria-live="polite"></div>
        <button type="submit" class="btn btn--cereja btn--bloco">Enviar mensagem</button>
        ${F.notaPrivacidade(ctx, 'responder à sua mensagem')}
      </form>
    </div>
  </div>
</section>

<section class="secao secao--justa s-calda" id="novidades" aria-labelledby="novidades-titulo">
  <div class="wrap duas-colunas">
    <div><h2 id="novidades-titulo" class="t-h2-alt">Novidades por e-mail</h2><p>Cadastre-se para receber avisos da CreamCherry. Você pode pedir a saída quando quiser pelo e-mail de contato.</p></div>
    <form class="form novidades" data-form="newsletter" novalidate>
      <div class="novidades__linha">${F.campo({ id: 'newsletterEmail', rotulo: 'Seu e-mail', tipo: 'email', erro: 'Informe um e-mail válido.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}<button type="submit" class="btn btn--tinta">Cadastrar</button></div>
      <div class="campo"><div class="consentimento"><input type="checkbox" id="newsletterAceite" name="newsletterAceite" required><label for="newsletterAceite">Quero receber e-mails da CreamCherry e li a <a href="${r}pages/privacidade.html">página de privacidade</a>.</label></div><p class="campo__erro" id="newsletterAceite-erro">Marque a caixa para se cadastrar.</p></div>
      ${F.armadilha('newsletter-site')}
      <div class="form-status" data-status role="status" aria-live="polite"></div>
    </form>
  </div>
</section>`;
  return {
    arquivo: 'pages/suporte.html', nav: 'suporte', classe: 'pg-ajuda', scripts: ['forms.js', 'ajuda.js'],
    titulo: 'Central de ajuda e atendimento | CreamCherry',
    descricao: 'Perguntas frequentes sobre pedidos, sabores, ingredientes, atacado e parcerias, e os canais de atendimento da CreamCherry.',
    jsonld: [L.trilhaJsonLd(trilha), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: GRUPOS.flatMap(g => g.itens).map(q => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r.replace(/<span class="so-leitor">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+([.,])/g, '$1').replace(/\s+/g, ' ').trim() } })) }],
    conteudo: L.trilha(ctx, trilha) + conteudo,
  };
};
