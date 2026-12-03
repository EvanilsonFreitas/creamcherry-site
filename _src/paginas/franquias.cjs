'use strict';
const L = require('../lib.cjs');
const F = require('../formulario.cjs');

module.exports = ctx => {
  const { r } = ctx;
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Franquias e parcerias', arquivo: 'pages/franquias.html' }];
  const duvidas = [
    { p: 'O que acontece quando envio o formulário?', r: '<p>O seu interesse fica registrado e a equipe entra em contato para conversar. O envio não gera compromisso para nenhum dos lados.</p>' },
    { p: 'Há valores de investimento ou taxas publicados?', r: '<p>Não. Condições de qualquer parceria não são publicadas no site; elas são tratadas diretamente com a equipe, quando for o caso.</p>' },
    { p: 'Que tipos de parceria posso propor?', r: '<p>Conte a sua ideia: unidade em um bairro ou cidade, ponto de venda em um negócio que você já tem, ações em eventos ou outra proposta. A equipe avalia o que é possível.</p>' },
    { p: 'Preciso ter experiência com alimentação?', r: '<p>Conte a sua experiência, qualquer que seja. Essa informação ajuda a equipe a entender o seu momento.</p>' },
    { p: 'Quero apenas comprar em quantidade. Uso esta página?', r: `<p>Para compras, use a página de <a href="${r}pages/atacado.html">Atacado e encomendas</a>.</p>` },
  ];
  const reflexoes = [
    ['Onde', 'Em que cidade ou bairro você imagina a CreamCherry? O que faz esse lugar fazer sentido?'],
    ['Como', 'Você pensa em um ponto próprio, em um espaço dentro de um negócio que já existe ou em outra ideia?'],
    ['Quem', 'Quem estará à frente no dia a dia? Qual é a experiência dessa pessoa com atendimento e alimentos?'],
    ['Quando', 'Em que momento você gostaria de começar essa conversa a sério?'],
  ];
  const conteudo = `
<section class="parcerias-abre s-tinta" aria-labelledby="parcerias-titulo">
  <div class="parcerias-abre__texto">
    <span class="rotulo">Franquias e parcerias</span>
    <h1 id="parcerias-titulo" class="t-h1">Quer levar a CreamCherry para perto de você?</h1>
    <p class="lead">Este é o canal para quem tem interesse em franquia ou em outra forma de parceria com a marca. Conte quem você é, onde pretende atuar e qual é a sua ideia.</p>
    <div class="botoes"><a class="btn btn--creme" href="#interesse">Registrar interesse</a><a class="btn btn--linha" href="${r}pages/sobre.html">Conhecer a marca</a></div>
  </div>
  <figure class="parcerias-abre__foto">${L.foto(ctx, 'images/hero/hero-casquinha-duo', { alt: 'Mão segurando uma casquinha com duas bolas de sorvete', sizes: '(min-width:62rem) 42vw, 100vw', prioridade: true })}</figure>
</section>

<section class="secao" aria-labelledby="marca-parceria">
  <div class="wrap duas-colunas">
    <div><span class="rotulo">A marca</span><h2 id="marca-parceria" class="t-h2">O que você levaria junto.</h2></div>
    <dl class="atributos">
      <div><dt>Uma identidade reconhecível</dt><dd>O selo das cerejas, o vermelho da casa e uma linguagem visual consistente em todos os pontos de contato.</dd></div>
      <div><dt>Um cardápio variado</dt><dd>Sorvetes tradicionais e especiais, gelattos e açaí, organizados para facilitar a escolha. <a href="${r}pages/cardapio.html">Ver o cardápio</a>.</dd></div>
      <div><dt>Canais de venda já conhecidos pelo público</dt><dd>O pedido pode ser feito por aplicativos de entrega ou por conversa direta. <a href="${r}pages/onde-pedir.html">Ver canais</a>.</dd></div>
    </dl>
  </div>
</section>

<section class="secao s-papel" aria-labelledby="reflexoes-titulo">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Perfil de parceiro</span><h2 id="reflexoes-titulo" class="t-h2-alt">Quatro perguntas para pensar antes da conversa</h2><p class="suave">Não são requisitos. São pontos que costumam deixar a primeira conversa mais produtiva.</p></div>
    <ul class="reflexoes" role="list">${reflexoes.map(([t, d]) => `<li class="revelar"><strong>${t}</strong><p>${d}</p></li>`).join('')}</ul>
  </div>
</section>

<section class="secao" aria-labelledby="caminho-titulo">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Como a conversa avança</span><h2 id="caminho-titulo" class="t-h2">Sem pressa e sem atalho.</h2></div>
    <ol class="passos" role="list">
      <li><h3>Você registra o interesse</h3><p>Pelo formulário abaixo, com cidade e a sua ideia.</p></li>
      <li><h3>A equipe faz contato</h3><p>Para entender o seu contexto e tirar as primeiras dúvidas.</p></li>
      <li><h3>Conversa sobre o formato</h3><p>Possibilidades e condições são apresentadas diretamente, caso haja alinhamento.</p></li>
      <li><h3>Decisão dos dois lados</h3><p>Nada é definido sem acordo formal entre as partes.</p></li>
    </ol>
  </div>
</section>

<section class="secao s-tinta" id="interesse" aria-labelledby="interesse-titulo">
  <div class="wrap formulario-comercial">
    <div class="formulario-comercial__intro"><span class="rotulo">Formulário de interesse</span><h2 id="interesse-titulo" class="t-h2">Vamos conversar.</h2><p class="lead">Quanto mais contexto, melhor a primeira resposta.</p><p class="pequeno">Todos os campos são obrigatórios.</p></div>
    <div class="cartao-form">
      ${F.semScript('Olá, CreamCherry! Tenho interesse em parceria.')}
      <form class="form" data-form="franquia" novalidate>
        <div class="form__linha">${F.campo({ id: 'fName', rotulo: 'Nome completo', erro: 'Informe seu nome.', attrs: 'autocomplete="name" maxlength="100"' })}${F.campo({ id: 'fEmail', rotulo: 'E-mail', tipo: 'email', erro: 'Informe um e-mail válido.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}</div>
        <div class="form__linha">${F.campo({ id: 'fPhone', rotulo: 'Telefone / WhatsApp', tipo: 'tel', erro: 'Informe o telefone com DDD.', attrs: 'autocomplete="tel-national" inputmode="tel" maxlength="16" data-valida="telefone" data-mascara="telefone"' })}${F.campo({ id: 'fCity', rotulo: 'Cidade e estado de interesse', erro: 'Informe a cidade e o estado.', attrs: 'maxlength="100"' })}</div>
        ${F.campo({ id: 'fMessage', rotulo: 'Sua ideia e um pouco sobre você', tipo: 'textarea', erro: 'Escreva uma mensagem.', attrs: 'maxlength="1500"' })}
        ${F.armadilha('franquia-site')}
        <div class="form-status" data-status role="status" aria-live="polite"></div>
        <button type="submit" class="btn btn--cereja btn--bloco">Enviar interesse</button>
        ${F.notaPrivacidade(ctx, 'conversar sobre a sua proposta')}
      </form>
    </div>
  </div>
</section>

<section class="secao" aria-labelledby="faq-parcerias">
  <div class="wrap comercial-grade">
    <div class="comercial-grade__titulo"><span class="rotulo">Perguntas frequentes</span><h2 id="faq-parcerias" class="t-h2-alt">Sobre parcerias</h2></div>
    ${L.faq(duvidas)}
  </div>
</section>`;
  return {
    arquivo: 'pages/franquias.html', nav: 'franquias', classe: 'pg-franquias', scripts: ['forms.js'],
    titulo: 'Franquias e parcerias | CreamCherry Sobremesas',
    descricao: 'Tem interesse em franquia ou parceria com a CreamCherry? Conheça o canal, veja como a conversa avança e registre o seu interesse.',
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo: L.trilha(ctx, trilha) + conteudo,
  };
};
