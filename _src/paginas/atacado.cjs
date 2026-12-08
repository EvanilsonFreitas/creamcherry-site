'use strict';
// Atacado e encomendas — V2.3.0 (protótipo homologado no Claude Design).
// O formulário é o mesmo da V2.2.0 (campos, ids, validação, máscaras, CEP, itens e contrato da API): js/forms.js e js/atacado.js.
const L = require('../lib.cjs');
const F = require('../formulario.cjs');
const V = require('./v23-pecas.cjs');
const { I, ICS } = V;
const esc = L.esc;
const SABORES = L.CATALOGO.PRODUTOS.filter(p => p.disponibilidade !== 'oculto').map(p => ({ slug: p.slug, nome: p.nome, fundo: p.fundo, linha: p.linha, atacadoId: p.atacadoId }));
const LINHAS = L.CATALOGO.LINHAS.map(l => [l.id, l.nome]);

// Valores do campo "perfil" preservados (contrato da API).
const PERFIS = [
  ['revendedor', 'Revendedor / Sorveteria'], ['restaurante', 'Restaurante / Lanchonete'], ['confeitaria', 'Confeitaria / Buffet de Eventos'],
  ['mercado', 'Pequeno Mercado / Mercearia'], ['eventos', 'Eventos e Festas'], ['pessoal', 'Uso Pessoal / Familiar'],
];

module.exports = ctx => {
  const { r } = ctx;
  const IMG = V.img(ctx);
  const SEG = [
    { nome: 'Revenda', perfil: 'revendedor', botao: 'Sou revendedor', cor: '#FCD301', img: 'hero-potes', alt: 'Dois potes de sorvete CreamCherry, de açaí e de chocolate, sobre fundo rosa e vermelho', icone: ICS.loja, legenda: 'Sorveterias, mercados e mercearias',
      texto: 'Para sorveterias, mercados, mercearias e quem quer compor ou ampliar a própria vitrine.', ideias: ['Vitrine da sorveteria', 'Freezer do mercado', 'Comércio de bairro'] },
    { nome: 'Restaurantes', perfil: 'restaurante', botao: 'Tenho um restaurante', cor: '#FFC4CC', img: 'acai-copo-foto', alt: 'Tigela vermelha com açaí e uma colher, vista de cima', icone: ICS.talheres, legenda: 'Sobremesa no cardápio da casa',
      texto: 'Para colocar sobremesa gelada no cardápio da casa, do almoço ao delivery.', ideias: ['Sobremesa da casa', 'Fim de refeição', 'Doce do delivery'] },
    { nome: 'Buffets', perfil: 'confeitaria', botao: 'Tenho um buffet', cor: '#C3DBB4', img: 'taca-tres-sabores', alt: 'Taça de vidro com três bolas de sorvete coloridas sobre mesa vermelha', icone: ICS.cloche, legenda: 'Festas, recepções e mesas de doces',
      texto: 'Para servir sorvete em festas, recepções e mesas de doces.', ideias: ['Mesa de doces', 'Recepção', 'Ilha de sobremesas'] },
    { nome: 'Festas e eventos', perfil: 'eventos', botao: 'Vou fazer um evento', cor: '#C9A2FF', img: 'dois-copos', alt: 'Dois copinhos de sorvete coloridos com colheres, sobre fundo rosa e amarelo', icone: ICS.balao, legenda: 'Aniversários e confraternizações',
      texto: 'Para aniversários, confraternizações e celebrações de todos os tamanhos.', ideias: ['Aniversário', 'Confraternização', 'Celebração em família'] },
  ];
  const PROD = [
    ['Sorvete no copo', 'r-copo-verde', '#E4EFCB', 'Sobremesa servida na hora'], ['Sorvete na casquinha', 'r-casquinha', '#F6EBC9', 'Balcão e eventos ao ar livre'],
    ['Sorvete no pote', 'r-pote', '#FAD0D4', 'Vitrine e consumo em casa'], ['Milkshake', 'r-milkshake', '#EFD9B8', 'Cardápio de lanchonetes e cafés'],
    ['Bubble Waffle', 'r-bubble-waffle', '#FBE7A8', 'Sobremesa de destaque'], ['Açaí no copo', 'r-copo-acai', '#E5CDE0', 'A pausa do dia a dia'],
  ];
  const PASSOS = [
    [I.enviar, '#FFC4CC', 'Você envia a solicitação', 'Dados de contato, endereço, sabores, quantidades e o que mais for importante.'],
    [I.lista, '#FCD301', 'A equipe analisa', 'Verifica a disponibilidade dos sabores e a possibilidade de entrega no endereço.'],
    [I.conversa, '#C3DBB4', 'Você recebe o retorno', 'Com as condições comerciais para o seu caso: valores, quantidades, prazos e pagamento.'],
    [I.confere, '#C9A2FF', 'Confirmação combinada', 'O pedido só vale depois de confirmado entre você e a equipe.'],
  ];
  const DUVIDAS = [
    { id: 'a1', p: 'Como funciona a solicitação?', r: '<p>Você envia o formulário com os seus dados, o endereço e os sabores de interesse. A equipe analisa e retorna pelo e-mail ou telefone informados com as condições. O envio do formulário não é um pedido confirmado.</p>' },
    { id: 'a2', p: 'Quais são o pedido mínimo, o prazo e as formas de pagamento?', r: '<p>Essas condições são informadas pela equipe no retorno, de acordo com o pedido. Nada é cobrado pelo site.</p>' },
    { id: 'a3', p: 'Vocês entregam no meu endereço?', r: '<p>Informe o CEP no formulário. A equipe confirma a cobertura de entrega para o seu endereço no retorno.</p>' },
    { id: 'a4', p: 'Posso pedir sabores diferentes no mesmo pedido?', r: '<p>Você pode indicar vários sabores, cada um com a quantidade desejada. A equipe confirma a disponibilidade de cada um.</p>' },
    { id: 'a5', p: 'Preciso de uma data específica. Como informar?', r: '<p>Escreva a data e o horário desejados no campo de observações. Quanto antes você enviar, melhor para a análise.</p>' },
  ];
  // (o seletor de sabores do formulário é montado por js/atacado.js a partir do catálogo)
  const _optSabores = '<option value="">Selecione o sabor</option>' + LINHAS.map(([l, nome]) => `<optgroup label="${nome}">${SABORES.filter(s => s.linha === l).map(s => `<option value="${s.atacadoId}">${esc(s.nome)}</option>`).join('')}</optgroup>`).join('');

  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Atacado e encomendas', arquivo: 'pages/atacado.html' }];
  const conteudo = `
<div class="v23 v23-atacado">

<section class="at-hero" aria-labelledby="at-titulo">
  <div class="at-hero__painel">
    <div class="at-hero__texto">
      <p class="v23-rotulo v23-rotulo--claro">Atacado e encomendas</p>
      <h1 id="at-titulo" class="at-hero__titulo">Sorvete para <span class="at-junto"><span class="at-v at-v--a">vender</span>,</span> <span class="at-v at-v--b">servir</span> e <span class="at-junto"><span class="at-v at-v--c">celebrar</span>.</span></h1>
      <p class="at-hero__lead">Para revenda, restaurantes, buffets, festas e eventos. Conte o que você precisa e a equipe da CreamCherry retorna com as condições para o seu caso.</p>
      <div class="at-hero__acoes"><a class="btn btn--branco btn--grande" href="#solicitacao">Solicitar orçamento${I.seta}</a><a class="at-link-claro" href="${L.esc(L.wa('Olá, CreamCherry! Gostaria de saber sobre atacado e encomendas.'))}" ${L.EXT}>${I.conversa}Prefere conversar? Fale no WhatsApp${L.aviso_nova_aba}</a></div>
    </div>
    <div class="at-hero__vitrine">
      <figure class="at-hero__foto">${IMG("taca-chocolate", "Taça de vidro com sorvete de chocolate, calda, castanhas picadas e hortelã", "(min-width: 62rem) 40vw, 92vw", { prioridade: true, avif: true })}</figure>
      ${IMG("r-pote", "", "13rem", { classe: "at-hero__pote", attrs: 'aria-hidden="true"' })}
      ${IMG("r-milkshake", "", "7rem", { classe: "at-hero__shake", attrs: 'aria-hidden="true"' })}
      <p class="at-hero__etiqueta" aria-hidden="true">16 sabores<br>para compor</p>
    </div>
    <nav class="at-hero__indice" aria-label="Públicos atendidos">${SEG.map((s, k) => `<a href="#at-publicos" style="--c: ${s.cor}" data-ir-seg="${k}"><span class="at-indice__ic">${s.icone}</span><span class="at-indice__txt"><strong>${s.nome}</strong><small>${s.legenda}</small></span><span class="at-indice__seta">${I.seta}</span></a>`).join('')}</nav>
  </div>
</section>

<section class="at-seg" id="at-publicos" aria-labelledby="at-seg-titulo">
  <div class="v23-ctn">
    <div class="at-cab" data-v23>
      <div><p class="v23-rotulo">Para quem é</p><h2 id="at-seg-titulo" class="v23-h2">Do balcão<br>à festa.</h2></div>
      <p class="at-cab__texto">Cada operação tem a sua rotina. Escolha o perfil que mais combina com a sua: o formulário de orçamento já fica preenchido com ele.</p>
    </div>
    <div class="at-segs" data-v23>
      <div class="at-segs__lista" role="group" aria-label="Escolha um público">${SEG.map((s, k) => `<button type="button" class="at-segs__bt" style="--c: ${s.cor}" aria-pressed="${k === 0}" aria-controls="at-slide-${k}" data-seg="${k}"><span class="at-segs__n">0${k + 1}</span><span class="at-segs__nome">${s.nome}</span><span class="at-segs__ic">${s.icone}</span></button>`).join('')}</div>
      <div class="at-segs__palco">${SEG.map((s, k) => `
        <article class="at-slide${k === 0 ? ' at-slide--ativo' : ''}" id="at-slide-${k}" data-slide="${k}" style="--c: ${s.cor}" aria-labelledby="at-slide-${k}-t">
          <figure class="at-slide__foto">${IMG(s.img, s.alt, "(min-width: 62rem) 40vw, 92vw")}</figure>
          <div class="at-slide__corpo">
            <span class="at-slide__ic">${s.icone}</span>
            <h3 id="at-slide-${k}-t">${s.nome}</h3>
            <p>${s.texto}</p>
            <ul class="at-slide__ideias" role="list" aria-label="Ideias de uso">${s.ideias.map(i => `<li>${i}</li>`).join('')}</ul>
            <a class="btn btn--branco" href="#solicitacao" data-escolhe-perfil="${s.perfil}">${s.botao}${I.seta}</a>
          </div>
        </article>`).join('')}
      </div>
    </div>
    <p class="at-seg__mais" data-v23>O formulário também recebe pedidos de <a href="#solicitacao" data-escolhe-perfil="mercado">pequenos mercados e mercearias</a> e para <a href="#solicitacao" data-escolhe-perfil="pessoal">uso pessoal ou familiar</a>.</p>
  </div>
</section>

<section class="at-port" aria-labelledby="at-port-titulo">
  <div class="v23-ctn">
    <div class="at-cab" data-v23>
      <div><p class="v23-rotulo">Possibilidades</p><h2 id="at-port-titulo" class="v23-h2">O cardápio<br>vai junto.</h2></div>
      <p class="at-cab__texto">Os produtos do cardápio são o ponto de partida da conversa. Formatos, tamanhos, sabores e quantidades para o seu negócio são definidos na cotação, de acordo com o seu pedido.</p>
    </div>
    <ul class="at-palcos" role="list">${PROD.map(([n, img, cor, uso], k) => `
      <li class="at-palco" style="--c: ${cor}; --k: ${k % 3}" data-v23><div class="at-palco__cena">${IMG(img, "", "16rem")}</div><h3>${n}</h3><p><span>Combina com</span>${uso}</p></li>`).join('')}
    </ul>
    <div class="at-sabores" data-v23>
      <h3>16 sabores para combinar</h3>
      <ul role="list">${SABORES.map(s => `<li style="--c: ${s.fundo}">${esc(s.nome)}</li>`).join('')}</ul>
      <a class="at-sabores__link" href="${r}pages/cardapio.html">Ver o cardápio completo${I.externo}${L.aviso_nova_aba}</a>
    </div>
  </div>
</section>

<section class="at-valor" aria-labelledby="at-valor-titulo">
  <div class="v23-ctn at-valor__grade">
    <div class="at-valor__topo" data-v23>
      <p class="v23-rotulo v23-rotulo--claro">Por que conversar com a gente</p>
      <h2 id="at-valor-titulo" class="v23-h2">Sabor que<br>já tem fã.</h2>
      <dl class="at-numeros">
        <div><dt>16</dt><dd>sabores para compor o pedido, dos tradicionais aos gelattos</dd></div>
        <div><dt>+1.000</dt><dd>avaliações dos nossos clientes</dd></div>
      </dl>
    </div>
    <ul class="at-motivos" role="list">
      <li data-v23><span class="at-motivos__ic">${I.conversa}</span><div><h3>Conversa direta</h3><p>Você fala com a equipe da CreamCherry pelo WhatsApp ou por e-mail.</p></div></li>
      <li data-v23 style="--k: 1"><span class="at-motivos__ic">${I.lista}</span><div><h3>Resposta para o seu caso</h3><p>Valores, quantidades, prazos e pagamento são combinados de acordo com o pedido, o endereço e a data.</p></div></li>
      <li data-v23 style="--k: 2"><span class="at-motivos__ic">${I.escudo}</span><div><h3>Sem compromisso no envio</h3><p>Enviar a solicitação não confirma pedido. Nada é cobrado pelo site.</p></div></li>
    </ul>
  </div>
</section>

<section class="at-jorn" aria-labelledby="at-jorn-titulo">
  <div class="v23-ctn">
    <div class="at-cab" data-v23><div><p class="v23-rotulo">Como funciona</p><h2 id="at-jorn-titulo" class="v23-h2">Do pedido<br>à confirmação.</h2></div></div>
    <ol class="at-passos" role="list" data-v23>${PASSOS.map(([ic, cor, t, d], k) => `<li style="--c: ${cor}; --k: ${k}"><span class="at-passos__ic">${ic}</span><span class="at-passos__n">Passo ${k + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
    <aside class="at-lembrete" data-v23 aria-labelledby="at-lem-titulo">
      <h3 id="at-lem-titulo">Para agilizar, tenha em mãos</h3>
      <ul role="list">${['CEP e número do endereço de entrega', 'Sabores de interesse e quantidade aproximada', 'Data em que precisa dos produtos', 'Se é para revenda, consumo ou evento'].map(t => `<li>${I.confere}${t}</li>`).join('')}</ul>
    </aside>
  </div>
</section>

<section class="at-form" id="solicitacao" aria-labelledby="form-titulo">
  <div class="v23-ctn at-form__grade">
    <div class="at-form__intro">
      <p class="v23-rotulo">Solicitação</p>
      <h2 id="form-titulo" class="v23-h2">Peça seu<br>orçamento.</h2>
      <p class="at-form__lead">Campos sem indicação de “opcional” são obrigatórios.</p>
      <div class="at-form__alt">
        <p>Prefere conversar?</p>
        <a href="${L.esc(L.wa('Olá, CreamCherry! Gostaria de fazer uma encomenda no atacado.'))}" ${L.EXT}>${I.conversa}<span>WhatsApp <strong>${L.CONFIG.telefone}</strong></span>${L.aviso_nova_aba}</a>
        <a href="mailto:${L.CONFIG.email}">${I.email}<span>E-mail <strong>${L.CONFIG.email}</strong></span></a>
      </div>
    </div>
    <div class="cartao-form at-cartao">
      ${F.semScript('Olá, CreamCherry! Quero solicitar um orçamento de atacado.')}
      <form class="form" data-form="atacado" novalidate>
        <fieldset><legend><span class="at-legenda-n" aria-hidden="true">1</span><span class="so-leitor">1. </span>Seus dados</legend>
          <div class="form__linha">${F.campo({ id: 'firstName', rotulo: 'Nome', erro: 'Informe seu nome.', attrs: 'autocomplete="given-name" maxlength="60"' })}${F.campo({ id: 'lastName', rotulo: 'Sobrenome', erro: 'Informe seu sobrenome.', attrs: 'autocomplete="family-name" maxlength="60"' })}</div>
          <div class="form__linha">${F.campo({ id: 'email', rotulo: 'E-mail', tipo: 'email', erro: 'Informe um e-mail válido, como nome@exemplo.com.', attrs: 'autocomplete="email" maxlength="120" data-valida="email"' })}${F.campo({ id: 'phone', rotulo: 'Telefone / WhatsApp', tipo: 'tel', erro: 'Informe o telefone com DDD.', dica: 'Com DDD, ex.: (11) 90000-0000', attrs: 'autocomplete="tel-national" inputmode="tel" maxlength="16" data-valida="telefone" data-mascara="telefone"' })}</div>
          ${F.campo({ id: 'perfil', rotulo: 'Como você atua?', tipo: 'select', erro: 'Selecione seu perfil.', opcoes: [['', 'Selecione seu perfil'], ...PERFIS.map(p => [p[0], p[1]])] })}
        </fieldset>
        <fieldset><legend><span class="at-legenda-n" aria-hidden="true">2</span><span class="so-leitor">2. </span>Endereço de entrega</legend>
          <div class="form__linha">${F.campo({ id: 'cep', rotulo: 'CEP', erro: 'Informe um CEP válido com 8 dígitos.', attrs: 'autocomplete="postal-code" inputmode="numeric" maxlength="9" data-valida="cep" data-mascara="cep"' })}${F.campo({ id: 'numero', rotulo: 'Número', erro: 'Informe o número (ou S/N).', attrs: 'maxlength="10" autocomplete="off"' })}</div>
          <p class="aviso" data-cep-status role="status" hidden></p>
          <div class="form__linha">${F.campo({ id: 'logradouro', rotulo: 'Rua', erro: 'Informe a rua.', attrs: 'autocomplete="address-line1" maxlength="120"' })}${F.campo({ id: 'bairro', rotulo: 'Bairro', erro: 'Informe o bairro.', attrs: 'maxlength="80"' })}</div>
          <div class="form__linha">${F.campo({ id: 'cidadeEstado', rotulo: 'Cidade / Estado', erro: 'Informe a cidade e o estado.', attrs: 'maxlength="80"' })}${F.campo({ id: 'complemento', rotulo: 'Complemento', obrigatorio: false, attrs: 'autocomplete="address-line2" maxlength="60"' })}</div>
        </fieldset>
        <fieldset aria-describedby="produtos-ajuda"><legend><span class="at-legenda-n" aria-hidden="true">3</span><span class="so-leitor">3. </span>Sabores e quantidades</legend>
          <p class="campo__dica" id="produtos-ajuda">Escolha pelo menos um sabor e informe a quantidade que pretende pedir.</p>
          <ul class="itens-pedido" role="list" data-itens></ul>
          <p class="campo__erro" data-itens-erro>Adicione ao menos um sabor com quantidade maior que zero.</p>
          <div class="itens-pedido__rodape"><button type="button" class="btn btn--branco btn--compacto" data-adicionar-item>${I.mais}Adicionar sabor</button><p data-total aria-live="polite">Total: <strong>0</strong></p></div>
        </fieldset>
        <fieldset><legend><span class="at-legenda-n" aria-hidden="true">4</span><span class="so-leitor">4. </span>Observações</legend>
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

<section class="at-duv" aria-labelledby="at-duv-titulo">
  <div class="v23-ctn at-duv__grade">
    <div data-v23><p class="v23-rotulo">Dúvidas comerciais</p><h2 id="at-duv-titulo" class="v23-h2">Antes<br>de enviar.</h2><a class="at-duv__link" href="${r}pages/suporte.html">Ver todas as perguntas${I.seta}</a></div>
    <div class="v23-faq">${V.faq(DUVIDAS)}</div>
  </div>
</section>

<section class="at-fim" aria-labelledby="at-fim-titulo">
  <div class="v23-ctn at-fim__grade" data-v23>
    <span class="at-fim__balao" aria-hidden="true">${I.conversa}</span>
    <div><h2 id="at-fim-titulo">Prefere conversar antes de enviar?</h2><p>Tire as suas dúvidas sobre o pedido com a equipe, pelo WhatsApp ou por e-mail.</p></div>
    <div class="at-fim__acoes"><a class="btn btn--cereja" href="${L.esc(L.wa('Olá, CreamCherry! Tenho uma dúvida sobre atacado e encomendas.'))}" ${L.EXT}>Falar no WhatsApp${L.aviso_nova_aba}</a><a class="btn btn--branco" href="mailto:${L.CONFIG.email}">Enviar e-mail</a></div>
  </div>
</section>
</div>
`;
  return {
    arquivo: 'pages/atacado.html', nav: 'atacado', classe: 'pg-atacado v23-pg', scripts: ['catalog-data.js', 'forms.js', 'atacado.js', 'v23.js'], semWhats: false,
    titulo: 'Atacado e encomendas de sorvete em São Paulo | CreamCherry',
    descricao: 'Sorvete para vender, servir e celebrar: solicite orçamento da CreamCherry para revenda, restaurantes, buffets, festas e eventos.',
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo,
  };
};
