'use strict';
// Central de ajuda — V2.3.0 (protótipo homologado no Claude Design).
// Busca local e filtros: js/ajuda.js. Formulários (contato e novidades): os mesmos da V2.2.0, em js/forms.js.
const L = require('../lib.cjs');
const F = require('../formulario.cjs');
const V = require('./v23-pecas.cjs');
const { I } = V;

module.exports = ctx => {
  const { r } = ctx;
  const e = L.CONFIG.endereco;
  const a = (href, t, ext) => `<a href="${href}"${ext ? ' ' + L.EXT : ''}>${t}${ext ? L.aviso_nova_aba : ''}</a>`;
  const zap = (msg, t) => a(L.esc(L.wa(msg)), t, true);
  const GRUPOS = [
    { id: 'pedidos', nome: 'Pedidos e entrega', cor: '#FCD301', icone: I.carrinho, itens: [
      { id: 'como-pedir', p: 'Como faço um pedido?', r: `<p>Pela Keeta, pelo 99Food ou pelo WhatsApp. Os links dos três canais estão na ${a(r + 'index.html#onde-pedir', 'página inicial')}, na seção “Bateu a vontade? Peça agora.”.</p>` },
      { id: 'lista', p: 'Como funciona a lista do cardápio?', r: `<p>No ${a(r + 'pages/cardapio.html', 'cardápio')}, monte cada produto com os sabores que quiser e adicione ao carrinho. Depois, envie a lista pelo WhatsApp como uma solicitação de cotação: a equipe confirma tamanhos, valores e disponibilidade.</p><p>Enviar a lista não é um pedido confirmado.</p>` },
      { id: 'prazo-taxa', p: 'Qual é o prazo e a taxa de entrega?', r: '<p>Variam conforme o canal, o endereço e o momento do pedido. Confira no aplicativo antes de pagar ou pergunte pelo WhatsApp.</p>' },
      { id: 'precos', p: 'Onde vejo os preços?', r: '<p>O site apresenta os produtos e os sabores. Os valores aparecem nos canais de pedido ou podem ser informados pela equipe.</p>' },
      { id: 'disponibilidade', p: 'Como sei se um sabor está disponível?', r: '<p>O cardápio do site é informativo. Confirme no canal de pedido ou com a equipe.</p>' },
      { id: 'problema', p: 'Tive um problema com o meu pedido. O que faço?', r: `<p>Envie uma mensagem pelo ${zap('Olá, CreamCherry! Tive um problema com um pedido.', 'WhatsApp')} ou pelo ${a('#contato', 'formulário')}, com o assunto “Reembolso / Devolução”. Informe o canal usado, a data e o que aconteceu; uma foto ajuda.</p><p>Se o pedido foi feito por aplicativo, o próprio aplicativo também oferece atendimento.</p>` },
    ] },
    { id: 'produtos', nome: 'Sabores e produtos', cor: '#FFC4CC', icone: I.sorvete, itens: [
      { id: 'ingredientes', p: 'Onde encontro ingredientes e alergênicos?', r: `<p>Peça à equipe antes de consumir, informando o sabor. Se você tem alergia ou intolerância, não consuma sem essa confirmação. ${zap('Olá, CreamCherry! Preciso saber ingredientes e alergênicos de um sabor.', 'Perguntar no WhatsApp')}.</p>` },
      { id: 'gelatto', p: 'O que é a linha Gelatto?', r: `<p>É uma das linhas do cardápio, com Cereja, Pistacchio, Cioccolato Nero e Fiordilatte. ${a(r + 'pages/cardapio.html#sabores-titulo', 'Ver os sabores')}.</p>` },
      { id: 'fotos', p: 'As fotos mostram os produtos reais?', r: '<p>As imagens atuais são meramente ilustrativas, como informa o rodapé do site. A aparência do produto pode variar.</p>' },
      { id: 'complementos', p: 'Quais complementos e acompanhamentos existem?', r: '<p>As opções mudam conforme o momento. Pergunte à equipe ou veja no canal de pedido.</p>' },
    ] },
    { id: 'atacado', nome: 'Atacado e eventos', cor: '#C9A2FF', icone: I.caixa, itens: [
      { id: 'atacado', p: 'Como funciona o atacado?', r: `<p>Preencha a solicitação em ${a(r + 'pages/atacado.html#solicitacao', 'Atacado e encomendas')}. A equipe retorna com as condições para o seu caso. O envio não confirma o pedido.</p>` },
      { id: 'eventos', p: 'Posso encomendar para uma festa ou evento?', r: '<p>Envie a solicitação escolhendo o perfil “Eventos e Festas”, com data, endereço e sabores. A equipe confirma se é possível atender.</p>' },
      { id: 'minimo', p: 'Quais são o pedido mínimo, o prazo e as formas de pagamento?', r: '<p>Essas condições são informadas pela equipe no retorno, de acordo com o pedido. Nada é cobrado pelo site.</p>' },
      { id: 'cobertura', p: 'Vocês entregam no meu endereço?', r: '<p>Informe o CEP no formulário de atacado. A equipe confirma a cobertura de entrega para o seu endereço no retorno.</p>' },
    ] },
    { id: 'atendimento', nome: 'Atendimento e dados', cor: '#C3DBB4', icone: I.conversa, itens: [
      { id: 'endereco', p: 'Onde fica a CreamCherry?', r: `<p>${e.rua}, ${e.bairro}, ${e.cidade} · ${e.uf}, CEP ${e.cep}. Confirme o atendimento presencial antes de se deslocar.</p>` },
      { id: 'contato-direto', p: 'Quais são os canais de contato?', r: `<p>WhatsApp ${zap('Olá, CreamCherry!', L.CONFIG.telefone)} e e-mail <a href="mailto:${L.CONFIG.email}">${L.CONFIG.email}</a>.</p>` },
      { id: 'dados', p: 'O que é feito com os meus dados?', r: `<p>A página de ${a(r + 'pages/privacidade.html', 'privacidade')} explica quais dados o site coleta e para quê.</p>` },
    ] },
  ];
  const total = GRUPOS.reduce((t, g) => t + g.itens.length, 0);
  const SUGESTOES = ['entrega', 'alergia', 'evento', 'preços'];
  const GUIAS = [
    { cor: '#FFC4CC', titulo: 'Montar a sua lista no cardápio', passos: [[I.sorvete, 'Escolha o produto'], [I.lista, 'Monte com os sabores'], [I.conversa, 'Envie a lista pelo WhatsApp']], nota: 'A equipe confirma tamanhos, valores e disponibilidade.', acao: `<a class="btn btn--branco" href="${r}pages/cardapio.html">Abrir o cardápio${I.seta}</a>` },
    { cor: '#FCD301', titulo: 'Pedir um orçamento de atacado', passos: [[I.enviar, 'Preencha a solicitação'], [I.lista, 'A equipe analisa'], [I.email, 'Você recebe o retorno']], nota: 'O pedido só vale depois de confirmado com a equipe.', acao: `<a class="btn btn--branco" href="${r}pages/atacado.html#solicitacao">Ir para o atacado${I.seta}</a>` },
  ];
  const PEDIR = r + 'index.html#onde-pedir';
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Central de ajuda', arquivo: 'pages/suporte.html' }];
  const conteudo = `
<div class="v23 v23-ajuda">

<section class="aj-hero" aria-labelledby="aj-titulo">
  <div class="aj-hero__painel">
    <div class="aj-hero__texto">
      <p class="v23-rotulo">Central de ajuda</p>
      <h1 id="aj-titulo" class="aj-hero__titulo">Oi! Como<br>podemos ajudar?</h1>
      <p class="aj-hero__lead">Encontre respostas rápidas sobre pedidos, sabores e atacado, ou fale direto com a equipe.</p>
      <div class="aj-busca" role="search">
        <label for="busca-faq" class="so-leitor">Buscar nas perguntas</label>
        <span class="aj-busca__ic">${I.busca}</span>
        <input type="search" id="busca-faq" placeholder="Ex.: entrega, alergia, evento" autocomplete="off" aria-describedby="aj-busca-status">
        <button type="button" class="aj-busca__limpa" data-faq-limpar hidden><span class="so-leitor">Limpar busca</span>${I.fechar}</button>
      </div>
      <p class="aj-sugestoes"><span>Buscas comuns:</span>${SUGESTOES.map((s, k) => `<button type="button" data-sugestao="${s}">${s}</button>`).join('')}</p>
    </div>
    <div class="aj-hero__arte" aria-hidden="true">
      <div class="aj-balao aj-balao--grande"><span class="aj-balao__q">?</span></div>
      <div class="aj-balao aj-balao--a"><span>${I.sorvete}</span>Sabores</div>
      <div class="aj-balao aj-balao--b"><span>${I.carrinho}</span>Pedidos</div>
      <div class="aj-balao aj-balao--c"><span>${I.caixa}</span>Atacado</div>
      <div class="aj-digitando"><i></i><i></i><i></i></div>
    </div>
  </div>
  <div class="v23-ctn">
    <nav class="aj-atalhos" aria-label="Assuntos">${GRUPOS.map((g, k) => `<a href="#aj-perguntas" class="aj-atalho" style="--c: ${g.cor}; --k: ${k}" data-atalho="${g.id}"><span class="aj-atalho__ic">${g.icone}</span><span class="aj-atalho__nome">${g.nome}</span><span class="aj-atalho__n">${g.itens.length} perguntas</span>${I.seta}</a>`).join('')}</nav>
  </div>
</section>

<section class="aj-faq" id="aj-perguntas" aria-labelledby="aj-faq-titulo">
  <div class="v23-ctn aj-faq__grade">
    <aside class="aj-faq__lado">
      <h2 id="aj-faq-titulo" class="aj-faq__titulo">Perguntas<br>frequentes</h2>
      <p id="aj-busca-status" class="aj-faq__conta" role="status" aria-live="polite" data-faq-contagem>${total} perguntas</p>
      <div class="aj-filtros" role="group" aria-label="Filtrar por assunto">
        <button type="button" class="aj-filtro" aria-pressed="true" data-assunto="todos"><span>Todas</span><small>${total}</small></button>
        ${GRUPOS.map(g => `<button type="button" class="aj-filtro" style="--c: ${g.cor}" aria-pressed="false" data-assunto="${g.id}"><i aria-hidden="true"></i><span>${g.nome}</span><small>${g.itens.length}</small></button>`).join('')}
      </div>
      <a class="aj-faq__fale" href="#fale">${I.conversa}<span>Não achou? <strong>Fale com a equipe</strong></span></a>
    </aside>
    <div class="aj-faq__lista">
      ${GRUPOS.map(g => `<div class="aj-grupo" style="--c: ${g.cor}" data-grupo-faq="${g.id}"><h3 class="aj-grupo__titulo"><span>${g.icone}</span>${g.nome}</h3><div class="v23-faq">${V.faq(g.itens)}</div></div>`).join('')}
      <div class="aj-vazio" data-faq-vazio hidden>
        <span class="aj-vazio__ic">${I.busca}</span>
        <h3>Nenhuma pergunta encontrada</h3>
        <p>Tente outra palavra ou envie a sua dúvida para a equipe.</p>
        <div class="aj-vazio__acoes"><button type="button" class="btn btn--branco" data-faq-limpar>Limpar busca</button><a class="btn btn--cereja" href="#fale">Enviar mensagem</a></div>
      </div>
    </div>
  </div>
</section>

<section class="aj-guias" aria-labelledby="aj-guias-titulo">
  <div class="v23-ctn">
    <div class="aj-guias__cab" data-v23><p class="v23-rotulo">Caminhos rápidos</p><h2 id="aj-guias-titulo" class="v23-h2">Em três passos.</h2></div>
    <div class="aj-guias__grade">${GUIAS.map((g, k) => `
      <article class="aj-guia" style="--c: ${g.cor}; --k: ${k}" data-v23 aria-labelledby="aj-guia-${k}">
        <h3 id="aj-guia-${k}">${g.titulo}</h3>
        <ol class="aj-guia__passos" role="list">${g.passos.map(([ic, t], n) => `<li><span class="aj-guia__ic">${ic}</span><span class="aj-guia__n">${n + 1}</span><span class="aj-guia__t">${t}</span></li>`).join('')}</ol>
        <div class="aj-guia__pe"><p>${g.nota}</p>${g.acao}</div>
      </article>`).join('')}
    </div>
  </div>
</section>

<section class="aj-fale" id="fale" aria-labelledby="aj-fale-titulo">
  <div class="v23-ctn">
    <div class="aj-fale__cab" data-v23>
      <p class="v23-rotulo v23-rotulo--claro">Atendimento</p>
      <h2 id="aj-fale-titulo" class="v23-h2">Não achou a sua<br>resposta? Fale com a gente.</h2>
    </div>
    <ul class="aj-canais" role="list">
      <li data-v23><a href="${L.esc(L.wa('Olá, CreamCherry! Preciso de ajuda.'))}" ${L.EXT} class="aj-canal aj-canal--zap"><span class="aj-canal__topo"><span class="aj-canal__ic">${I.conversa}</span><span class="aj-canal__seta">${I.externo}</span></span><span class="aj-canal__nome">WhatsApp</span><span class="aj-canal__dado">${L.CONFIG.telefone}</span><small>Para dúvidas rápidas e pedidos.${L.aviso_nova_aba}</small></a></li>
      <li data-v23 style="--k: 1"><a href="mailto:${L.CONFIG.email}" class="aj-canal aj-canal--email"><span class="aj-canal__topo"><span class="aj-canal__ic">${I.email}</span><span class="aj-canal__seta">${I.seta}</span></span><span class="aj-canal__nome">E-mail</span><span class="aj-canal__dado">comercial@<wbr>creamcherry.com.br</span><small>Para assuntos com mais detalhes.</small></a></li>
      <li data-v23 style="--k: 2"><a href="${r}index.html#onde-pedir" class="aj-canal aj-canal--apps"><span class="aj-canal__topo"><span class="aj-canal__ic">${I.carrinho}</span><span class="aj-canal__seta">${I.seta}</span></span><span class="aj-canal__nome">Aplicativos</span><span class="aj-canal__dado">Keeta e 99Food</span><small>Pedidos feitos por aplicativo também têm atendimento no próprio aplicativo.</small></a></li>
    </ul>
    <div class="aj-msg" id="contato">
      <div class="aj-msg__intro">
        <h3>Escreva para a equipe</h3>
        <p>Todos os campos são obrigatórios. Para pedidos em andamento, o WhatsApp costuma ser o caminho mais direto.</p>
        <p class="aj-msg__end">${I.pino}<span>${L.CONFIG.endereco.rua}, ${L.CONFIG.endereco.bairro}, ${L.CONFIG.endereco.cidade}. Confirme o atendimento presencial antes de ir.</span></p>
      </div>
      <div class="aj-msg__form-caixa">
      ${F.semScript('Olá, CreamCherry! Preciso de ajuda.')}
      <form class="form aj-msg__form" data-form="contato" novalidate>
        <div class="form__linha">${F.campo({ id: 'formName', rotulo: 'Nome', erro: 'Informe seu nome.', attrs: 'autocomplete="name" maxlength="100"' })}${F.campo({ id: 'formEmail', rotulo: 'E-mail', tipo: 'email', erro: 'Informe um e-mail válido.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}</div>
        ${F.campo({ id: 'formSubject', rotulo: 'Assunto', tipo: 'select', erro: 'Selecione um assunto.', opcoes: [['', 'Selecione um assunto'], ...['Pedido / Delivery', 'Reembolso / Devolução', 'Evento / Encomenda', 'Outro'].map(x => [x, x])] })}
        ${F.campo({ id: 'formMessage', rotulo: 'Mensagem', tipo: 'textarea', erro: 'Escreva a sua mensagem.', attrs: 'maxlength="1500"' })}
        ${F.armadilha('contato-site')}
        <div class="form-status" data-status role="status" aria-live="polite"></div>
        <button type="submit" class="btn btn--cereja btn--bloco">Enviar mensagem</button>
        ${F.notaPrivacidade(ctx, 'responder à sua mensagem')}
      </form>
      </div>
    </div>
  </div>
</section>

<section class="aj-news" aria-labelledby="novidades-titulo">
  <div class="v23-ctn aj-news__grade">
    <div><h2 id="novidades-titulo">Novidades por e-mail</h2><p>Cadastre-se para receber avisos da CreamCherry. Você pode pedir a saída quando quiser pelo e-mail de contato.</p></div>
    <form class="form aj-news__form" data-form="newsletter" novalidate>
      <div class="aj-news__linha">${F.campo({ id: 'newsletterEmail', rotulo: 'Seu e-mail', tipo: 'email', erro: 'Informe um e-mail válido.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}<button type="submit" class="btn btn--cereja">Cadastrar</button></div>
      <div class="campo"><div class="consentimento"><input type="checkbox" id="newsletterAceite" name="newsletterAceite" required><label for="newsletterAceite">Quero receber e-mails da CreamCherry e li a <a href="${r}pages/privacidade.html">página de privacidade</a>.</label></div><p class="campo__erro" id="newsletterAceite-erro">Marque a caixa para se cadastrar.</p></div>
      ${F.armadilha('newsletter-site')}
      <div class="form-status" data-status role="status" aria-live="polite"></div>
    </form>
  </div>
</section>
</div>
`;
  return {
    arquivo: 'pages/suporte.html', nav: 'suporte', classe: 'pg-ajuda v23-pg', scripts: ['forms.js', 'ajuda.js', 'v23.js'],
    titulo: 'Central de ajuda e atendimento | CreamCherry',
    descricao: 'Perguntas frequentes sobre pedidos, sabores, ingredientes e atacado, com busca, e os canais de atendimento da CreamCherry.',
    jsonld: [L.trilhaJsonLd(trilha), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: GRUPOS.flatMap(g => g.itens).map(q => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r.replace(/<span class="so-leitor">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+([.,])/g, '$1').replace(/\s+/g, ' ').trim() } })) }],
    conteudo,
  };
};
