'use strict';
const L = require('../lib.cjs');
const F = require('../formulario.cjs');

// Valores do campo "perfil" preservados do formulário anterior (contrato da API).
const PERFIS = [
  ['revendedor', 'Revendedor / Sorveteria', 'Para quem vende sorvete e quer compor ou ampliar a própria vitrine.'],
  ['restaurante', 'Restaurante / Lanchonete', 'Para colocar sobremesa gelada no cardápio da casa.'],
  ['confeitaria', 'Confeitaria / Buffet de Eventos', 'Para servir sorvete em festas, recepções e mesas de doces.'],
  ['mercado', 'Pequeno Mercado / Mercearia', 'Para quem quer oferecer sorvete no comércio de bairro.'],
  ['eventos', 'Eventos e Festas', 'Para aniversários, confraternizações e celebrações.'],
  ['pessoal', 'Uso Pessoal / Familiar', 'Para estocar em casa ou reunir a família.'],
];

module.exports = ctx => {
  const { r } = ctx;
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Atacado e encomendas', arquivo: 'pages/atacado.html' }];
  const duvidas = [
    { p: 'Como funciona a solicitação?', r: '<p>Você envia o formulário com os seus dados, o endereço e os sabores de interesse. A equipe analisa e retorna pelo e-mail ou telefone informados com as condições. O envio do formulário não é um pedido confirmado.</p>' },
    { p: 'Quais são o pedido mínimo, o prazo e as formas de pagamento?', r: '<p>Essas condições são informadas pela equipe no retorno, de acordo com o pedido. Nada é cobrado pelo site.</p>' },
    { p: 'Vocês entregam no meu endereço?', r: '<p>Informe o CEP no formulário. A equipe confirma a cobertura de entrega para o seu endereço no retorno.</p>' },
    { p: 'Posso pedir sabores diferentes no mesmo pedido?', r: '<p>Você pode indicar vários sabores, cada um com a quantidade desejada. A equipe confirma a disponibilidade de cada um.</p>' },
    { p: 'Preciso de uma data específica. Como informar?', r: '<p>Escreva a data e o horário desejados no campo de observações. Quanto antes você enviar, melhor para a análise.</p>' },
  ];
  const conteudo = `
<section class="topo-comercial s-cereja" aria-labelledby="atacado-titulo">
  <div class="wrap topo-comercial__grade">
    <div class="topo-comercial__texto"><span class="rotulo">Atacado e encomendas</span><h1 id="atacado-titulo" class="t-h1">Pedidos maiores, conversa direta.</h1><p class="lead">Para revenda, restaurantes, buffets, eventos ou para abastecer a casa. Conte o que precisa e a equipe retorna com as condições.</p>
      <div class="botoes"><a class="btn btn--creme" href="#solicitacao">Solicitar orçamento</a><a class="btn btn--linha" href="${L.esc(L.wa('Olá, CreamCherry! Gostaria de saber sobre atacado e encomendas.'))}" ${L.EXT}>Falar no WhatsApp${L.aviso_nova_aba}</a></div></div>
    <figure class="topo-comercial__foto foto"><div class="quadro" style="--proporcao:4/3">${L.foto(ctx, 'images/editorial-2026/taca-chocolate', { alt: 'Taça de vidro com sorvete de chocolate, calda, castanhas picadas e hortelã', sizes: '(min-width:62rem) 46vw, 100vw', prioridade: true })}</div></figure>
  </div>
</section>

<section class="secao" aria-labelledby="perfis-titulo">
  <div class="wrap comercial-grade">
    <div class="comercial-grade__titulo"><span class="rotulo">Para quem é</span><h2 id="perfis-titulo" class="t-h2-alt">Qual é o seu perfil?</h2><p class="suave">Escolher o perfil ajuda a equipe a preparar uma resposta que faça sentido para você. Toque para já preencher o formulário.</p></div>
    <ul class="perfis" role="list">${PERFIS.map(([v, nome, texto]) => `<li><a href="#solicitacao" data-escolhe-perfil="${v}"><strong>${nome}</strong><span>${texto}</span>${L.icone('seta')}</a></li>`).join('')}</ul>
  </div>
</section>

<section class="secao s-papel" aria-labelledby="processo-titulo">
  <div class="wrap">
    <div class="cabeca"><span class="rotulo">Processo</span><h2 id="processo-titulo" class="t-h2">Do pedido à confirmação.</h2></div>
    <ol class="passos" role="list">
      <li><h3>Você envia a solicitação</h3><p>Dados de contato, endereço, sabores, quantidades e o que mais for importante.</p></li>
      <li><h3>A equipe analisa</h3><p>Verifica a disponibilidade dos sabores e a possibilidade de entrega no endereço.</p></li>
      <li><h3>Você recebe o retorno</h3><p>Com as condições comerciais para o seu caso: valores, quantidades, prazos e pagamento.</p></li>
      <li><h3>Confirmação combinada</h3><p>O pedido só vale depois de confirmado entre você e a equipe.</p></li>
    </ol>
    <div class="checklist"><h3 class="t-h4">Para agilizar, tenha em mãos</h3><ul role="list"><li>${L.icone('confere')}CEP e número do endereço de entrega</li><li>${L.icone('confere')}Sabores de interesse e quantidade aproximada</li><li>${L.icone('confere')}Data em que precisa dos produtos</li><li>${L.icone('confere')}Se é para revenda, consumo ou evento</li></ul></div>
  </div>
</section>

<section class="secao s-cereja" id="solicitacao" aria-labelledby="form-titulo">
  <div class="wrap formulario-comercial">
    <div class="formulario-comercial__intro"><span class="rotulo">Solicitação</span><h2 id="form-titulo" class="t-h2">Peça seu orçamento.</h2><p class="lead">Campos sem indicação de “opcional” são obrigatórios.</p>
      <p class="pequeno">Prefere conversar? WhatsApp <a href="${L.esc(L.wa('Olá, CreamCherry! Gostaria de fazer uma encomenda no atacado.'))}" ${L.EXT}>${L.CONFIG.telefone}${L.aviso_nova_aba}</a> ou e-mail <a href="mailto:${L.CONFIG.email}">${L.CONFIG.email}</a>.</p></div>
    <div class="cartao-form">
      ${F.semScript('Olá, CreamCherry! Quero solicitar um orçamento de atacado.')}
      <form class="form" data-form="atacado" novalidate>
        <fieldset><legend>1. Seus dados</legend>
          <div class="form__linha">${F.campo({ id: 'firstName', rotulo: 'Nome', erro: 'Informe seu nome.', attrs: 'autocomplete="given-name" maxlength="60"' })}${F.campo({ id: 'lastName', rotulo: 'Sobrenome', erro: 'Informe seu sobrenome.', attrs: 'autocomplete="family-name" maxlength="60"' })}</div>
          <div class="form__linha">${F.campo({ id: 'email', rotulo: 'E-mail', tipo: 'email', erro: 'Informe um e-mail válido, como nome@exemplo.com.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}${F.campo({ id: 'phone', rotulo: 'Telefone / WhatsApp', tipo: 'tel', erro: 'Informe o telefone com DDD.', dica: 'Com DDD, ex.: (11) 90000-0000', attrs: 'autocomplete="tel-national" inputmode="tel" maxlength="16" data-valida="telefone" data-mascara="telefone"' })}</div>
          ${F.campo({ id: 'perfil', rotulo: 'Como você atua?', tipo: 'select', erro: 'Selecione seu perfil.', opcoes: [['', 'Selecione seu perfil'], ...PERFIS.map(p => [p[0], p[1]])] })}
        </fieldset>
        <fieldset><legend>2. Endereço de entrega</legend>
          <div class="form__linha">${F.campo({ id: 'cep', rotulo: 'CEP', erro: 'Informe um CEP válido com 8 dígitos.', attrs: 'autocomplete="postal-code" inputmode="numeric" maxlength="9" data-valida="cep" data-mascara="cep"' })}${F.campo({ id: 'numero', rotulo: 'Número', erro: 'Informe o número (ou S/N).', attrs: 'maxlength="10" autocomplete="off"' })}</div>
          <p class="aviso" data-cep-status role="status" hidden></p>
          <div class="form__linha">${F.campo({ id: 'logradouro', rotulo: 'Rua', erro: 'Informe a rua.', attrs: 'autocomplete="address-line1" maxlength="120"' })}${F.campo({ id: 'bairro', rotulo: 'Bairro', erro: 'Informe o bairro.', attrs: 'maxlength="80"' })}</div>
          <div class="form__linha">${F.campo({ id: 'cidadeEstado', rotulo: 'Cidade / Estado', erro: 'Informe a cidade e o estado.', attrs: 'maxlength="80"' })}${F.campo({ id: 'complemento', rotulo: 'Complemento', obrigatorio: false, attrs: 'autocomplete="address-line2" maxlength="60"' })}</div>
        </fieldset>
        <fieldset aria-describedby="produtos-ajuda"><legend>3. Sabores e quantidades</legend>
          <p class="campo__dica" id="produtos-ajuda">Escolha pelo menos um sabor e informe a quantidade que pretende pedir.</p>
          <ul class="itens-pedido" role="list" data-itens></ul>
          <p class="campo__erro" data-itens-erro>Adicione ao menos um sabor com quantidade maior que zero.</p>
          <div class="itens-pedido__rodape"><button type="button" class="btn btn--linha btn--compacto" data-adicionar-item>Adicionar sabor</button><p data-total aria-live="polite">Total: <strong>0</strong></p></div>
        </fieldset>
        <fieldset><legend>4. Observações</legend>
          ${F.campo({ id: 'obs', rotulo: 'Data desejada e outras informações', tipo: 'textarea', obrigatorio: false, linhas: 4, attrs: 'maxlength="1000"' })}
        </fieldset>
        ${F.armadilha('atacado-site')}
        <div class="form-status" data-status role="status" aria-live="polite"></div>
        <button type="submit" class="btn btn--cereja btn--bloco">Enviar solicitação</button>
        ${F.notaPrivacidade(ctx, 'responder à sua solicitação')}
      </form>
    </div>
  </div>
</section>

<section class="secao" aria-labelledby="faq-comercial">
  <div class="wrap comercial-grade">
    <div class="comercial-grade__titulo"><span class="rotulo">Dúvidas comerciais</span><h2 id="faq-comercial" class="t-h2-alt">Antes de enviar</h2>${L.seta(r + 'pages/suporte.html', 'Ver todas as perguntas')}</div>
    ${L.faq(duvidas)}
  </div>
</section>`;
  return {
    arquivo: 'pages/atacado.html', nav: 'atacado', classe: 'pg-atacado', scripts: ['catalog-data.js', 'forms.js', 'atacado.js'], semWhats: false,
    titulo: 'Atacado e encomendas de sorvete em São Paulo | CreamCherry',
    descricao: 'Solicite orçamento de sorvetes, gelattos e açaí da CreamCherry para revenda, restaurantes, buffets, eventos ou para a sua casa.',
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo: L.trilha(ctx, trilha) + conteudo,
  };
};
