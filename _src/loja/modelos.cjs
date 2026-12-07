// Modelos V2.2.0 (jornada por produto). __RAIZ__ é trocado pelo caminho até a raiz do site.
// Modelos V2.2.0 (jornada por produto): carrinho de itens configurados, aviso, configurador,
// escolha de produto por sabor, cardápio de produtos e card de produto.
'use strict';
module.exports = ({ I, img, VETOR_VAZIO, INFO }) => {
  const FOTO_PENDENTE = `<span class="foto-pendente">Foto do produto<br>pendente</span>`;
  const fotoOu = (cond, src, cls = '') => `<sc-if value="{{${cond}.comFoto}}" hint-placeholder-val="{{ true }}"><img${cls} src="{{${cond}.foto}}" width="{{${cond}.fw}}" height="{{${cond}.fh}}" loading="lazy" decoding="async" alt=""></sc-if><sc-if value="{{${cond}.semFoto}}" hint-placeholder-val="{{ false }}">${FOTO_PENDENTE}</sc-if>`;

  const gaveta = (extraCls = '') => `
<div class="gav${extraCls}" role="dialog" aria-modal="true" aria-labelledby="gav-titulo" aria-hidden="{{gavOculto}}">
  <div class="gav__topo"><h2 id="gav-titulo">Seu carrinho<sc-if value="{{temItens}}" hint-placeholder-val="{{ true }}"><span class="gav__qtd">{{totalTexto}}</span></sc-if></h2><button type="button" class="gav__fecha" onClick="{{fechar}}" aria-label="Fechar carrinho">${I.fechar}</button></div>
  <p class="gav__nota">${INFO}<span>Lista para cotação pelo WhatsApp. A equipe confirma valores e disponibilidade.</span></p>
  <div class="gav__corpo">
    <sc-if value="{{removido}}" hint-placeholder-val="{{ false }}"><p class="gav__desfazer" role="status">${I.check}<span>{{removidoNome}} saiu do carrinho.</span><button type="button" onClick="{{desfazer}}">Desfazer</button></p></sc-if>
    <sc-if value="{{temItens}}" hint-placeholder-val="{{ true }}">
      <ul class="gav__lista" role="list"><sc-for list="{{itens}}" as="it" hint-placeholder-count="3"><li class="gav__item gav__item--prod{{it.destaque}}"><span class="gav__foto" style="background: {{it.fundo}}"><sc-if value="{{jaAberto}}" hint-placeholder-val="{{ true }}">${fotoOu('it')}</sc-if></span><span class="gav__info"><strong>{{it.nome}}</strong><span class="gav__det">{{it.detTexto}}</span></span><span class="gav__acoes-item"><span class="passo"><sc-if value="{{it.um}}" hint-placeholder-val="{{ false }}"><button type="button" disabled aria-label="Quantidade mínima">${I.menos}</button></sc-if><sc-if value="{{it.varios}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{it.dec}}" aria-label="{{it.rotuloMenos}}">${I.menos}</button></sc-if><output class="{{it.numCls}}" aria-live="polite">{{it.qtd}}</output><button type="button" onClick="{{it.inc}}" aria-label="{{it.rotuloMais}}">${I.mais}</button></span><button type="button" class="gav__editar" onClick="{{it.editar}}" aria-label="{{it.rotuloEditar}}">Editar</button></span><button type="button" class="gav__rem" onClick="{{it.rem}}" aria-label="{{it.rotuloRem}}">${I.lixo}</button></li></sc-for></ul>
    </sc-if>
    <sc-if value="{{vazio}}" hint-placeholder-val="{{ false }}">
      <div class="gav__vazio">
        ${VETOR_VAZIO}
        <h3>Seu carrinho está vazio</h3>
        <p>Escolha um produto, monte do seu jeito e envie a lista para cotação pelo WhatsApp.</p>
        <a class="btn btn--branco gav__vazio-acao" href="__RAIZ__pages/cardapio.html">Ver o cardápio${I.seta}</a>
        <div class="gav__sugestoes"><p>Ou comece por um destes</p><sc-for list="{{sugestoes}}" as="sg" hint-placeholder-count="3"><div class="gav__sug"><span class="gav__sug-foto" style="background: {{sg.fundo}}"><sc-if value="{{jaAberto}}" hint-placeholder-val="{{ true }}"><img src="{{sg.foto}}" width="{{sg.fw}}" height="{{sg.fh}}" loading="lazy" decoding="async" alt=""></sc-if></span><strong>{{sg.nome}}</strong><button type="button" onClick="{{sg.add}}" aria-label="{{sg.rotulo}}">${I.mais}</button></div></sc-for></div>
      </div>
    </sc-if>
  </div>
  <sc-if value="{{temItens}}" hint-placeholder-val="{{ true }}">
    <div class="gav__pe">
      <sc-if value="{{confirmar}}" hint-placeholder-val="{{ false }}">
        <div class="gav__confirma" role="alertdialog" aria-labelledby="gav-conf"><div class="gav__confirma-cab"><span class="gav__confirma-ico">${I.lixo}</span><p id="gav-conf">Limpar o carrinho?<small>Os {{totalTexto}} serão removidos. Isso não pode ser desfeito.</small></p></div><div class="botoes-conf"><button type="button" class="nao" onClick="{{cancelarLimpar}}">Cancelar</button><button type="button" class="sim" onClick="{{limparTudo}}">Sim, limpar</button></div></div>
      </sc-if>
      <sc-if value="{{semConfirmar}}" hint-placeholder-val="{{ true }}">
        <div class="gav__total"><p><span>Total</span><b>{{totalTexto}}</b></p><button type="button" class="gav__limpar" onClick="{{pedirLimpar}}">Limpar carrinho</button></div>
        <sc-if value="{{verMsg}}" hint-placeholder-val="{{ false }}"><figure class="comanda" tabindex="0" aria-label="Prévia da mensagem do WhatsApp"><div class="comanda__topo"><img src="${img('favicon-192.png')}" width="192" height="192" loading="lazy" decoding="async" alt=""><p><b>CreamCherry</b>WhatsApp (11) 98958-2586</p></div><div class="comanda__corpo"><p>Olá, CreamCherry! Gostaria de uma cotação para os seguintes produtos:</p><ol class="comanda__lista comanda__lista--prod"><sc-for list="{{msgItens}}" as="m" hint-placeholder-count="2"><li><b>{{m.n}}. {{m.nome}}</b><span>{{m.detTexto}}</span></li></sc-for></ol><p class="comanda__total"><span>Total</span><span>{{totalTexto}}</span></p><p>Poderiam me informar os tamanhos, os valores e a disponibilidade?</p><p class="comanda__nota">Sem preços: a equipe responde com valores e disponibilidade. Você ainda pode revisar o texto no WhatsApp.</p></div></figure></sc-if>
        <a class="gav__enviar" href="{{waHref}}" target="_blank" rel="noopener noreferrer">${I.conversa}Enviar lista pelo WhatsApp<span class="so-leitor"> (abre em nova aba)</span></a>
        <button type="button" class="gav__vermsg" onClick="{{alternarMsg}}" aria-expanded="{{verMsgTxt}}">{{rotuloMsg}}<sc-if value="{{verMsg}}" hint-placeholder-val="{{ false }}">${I.cima}</sc-if><sc-if value="{{naoVerMsg}}" hint-placeholder-val="{{ true }}">${I.baixo}</sc-if></button>
      </sc-if>
    </div>
  </sc-if>
</div>`;

  const aviso = (extraCls = '') => `<div class="aviso-carrinho${extraCls}" role="status"><span class="aviso-carrinho__foto" style="background: {{toastFundo}}"><sc-if value="{{toastFoto}}" hint-placeholder-val="{{ true }}"><img src="{{toastFoto}}" width="{{toastFw}}" height="{{toastFh}}" loading="lazy" decoding="async" alt=""></sc-if><span class="aviso-carrinho__ok">${I.check}</span></span><p><small>Adicionado ao carrinho</small><b>{{toastNome}}</b><span class="aviso-carrinho__resumo">{{toastResumo}}</span></p><button type="button" class="aviso-carrinho__ver" onClick="{{abrir}}">Ver carrinho</button></div>`;

  const CHIP = (lista, extra = '') => `<sc-for list="{{${lista}}}" as="c" hint-placeholder-count="4"><button type="button" class="cchip{{c.cls}}${extra}" aria-pressed="{{c.ativo}}" onClick="{{c.pick}}">{{c.nome}}<sc-if value="{{c.temN}}" hint-placeholder-val="{{ false }}"><small>{{c.n}}</small></sc-if></button></sc-for>`;

  // Configurador (mesma gaveta para escolher o produto a partir de um sabor)
  const painel = (extraCls = '{{painelCls}}') => `
<div class="cfg-fundo{{fundoPainelCls}}" onClick="{{cfgFechar}}"></div>
<div class="cfg${extraCls}" role="dialog" aria-modal="true" aria-label="Montar produto" aria-hidden="{{painelOculto}}">
  <sc-if value="{{cfgAberto}}" hint-placeholder-val="{{ true }}">
    <div class="cfg__topo" style="background: {{cfgFundo}}">
      <button type="button" class="cfg__fecha" onClick="{{cfgFechar}}" aria-label="Fechar">${I.fechar}</button>
      <div class="cfg__foto"><sc-if value="{{cfgComFoto}}" hint-placeholder-val="{{ true }}"><img src="{{cfgFoto}}" width="{{cfgFw}}" height="{{cfgFh}}" loading="lazy" decoding="async" alt=""></sc-if><sc-if value="{{cfgSemFoto}}" hint-placeholder-val="{{ false }}">${FOTO_PENDENTE}</sc-if></div>
      <div class="cfg__cab"><p class="cfg__demo">Monte do seu jeito</p><h2 class="cfg__nome">{{cfgNome}}</h2><sc-if value="{{cfgEditando}}" hint-placeholder-val="{{ false }}"><p class="cfg__editando">Editando um item do seu carrinho</p></sc-if></div>
    </div>
    <div class="cfg__corpo">
      <sc-if value="{{temTam}}" hint-placeholder-val="{{ true }}"><section class="cfg__grupo"><div class="cfg__gcab"><h3>Tamanho</h3><span class="cfg__regra">Obrigatório · escolha 1</span><sc-if value="{{tamOk}}" hint-placeholder-val="{{ false }}"><span class="cfg__ok">${I.check}</span></sc-if></div><div class="opcoes" role="radiogroup" aria-label="Tamanho"><sc-for list="{{tamOpcoes}}" as="o" hint-placeholder-count="3"><button type="button" role="radio" class="opcao{{o.cls}}" aria-checked="{{o.ativo}}" onClick="{{o.pick}}"><strong>{{o.nome}}</strong><sc-if value="{{o.temDet}}" hint-placeholder-val="{{ true }}"><small>{{o.det}}</small></sc-if></button></sc-for></div></section></sc-if>
      <sc-if value="{{sabFixo}}" hint-placeholder-val="{{ false }}"><section class="cfg__grupo"><div class="cfg__gcab"><h3>{{sabTitulo}}</h3><span class="cfg__regra">Já definido para este produto</span><span class="cfg__ok">${I.check}</span></div><div class="sabor-fixo"><img src="{{sabFixoFoto}}" width="400" height="400" loading="lazy" decoding="async" alt=""><strong>{{sabFixoNome}}</strong></div></section></sc-if>
      <sc-if value="{{temSab}}" hint-placeholder-val="{{ true }}"><section class="cfg__grupo"><div class="cfg__gcab"><h3>{{sabTitulo}}</h3><span class="cfg__regra">{{sabRegra}}</span><span class="cfg__conta">{{sabConta}}</span><sc-if value="{{sabOk}}" hint-placeholder-val="{{ false }}"><span class="cfg__ok">${I.check}</span></sc-if></div><div class="cfg__linhas" role="group" aria-label="Filtrar sabores por linha"><sc-for list="{{linhasSab}}" as="c" hint-placeholder-count="4"><button type="button" class="cchip cchip--p{{c.cls}}" aria-pressed="{{c.ativo}}" onClick="{{c.pick}}">{{c.nome}}</button></sc-for></div><ul class="sabores-op{{sabBloqCls}}" role="list"><sc-for list="{{sabOpcoes}}" as="s" hint-placeholder-count="8"><li><button type="button" class="sabor-op{{s.cls}}" aria-pressed="{{s.marcado}}" onClick="{{s.pick}}"><span class="sabor-op__foto" style="background: {{s.fundo}}"><img src="{{s.foto}}" width="400" height="400" loading="lazy" decoding="async" alt=""><sc-if value="{{s.sel}}" hint-placeholder-val="{{ false }}"><span class="sabor-op__ordem">{{s.ordem}}</span></sc-if></span><span class="sabor-op__nome">{{s.nome}}</span></button></li></sc-for></ul></section></sc-if>
      <sc-if value="{{temComp}}" hint-placeholder-val="{{ true }}"><section class="cfg__grupo"><div class="cfg__gcab"><h3>{{compTitulo}}</h3><span class="cfg__regra">{{compRegra}}</span><span class="cfg__conta">{{compConta}}</span></div><div class="opcoes opcoes--comp"><sc-for list="{{compOpcoes}}" as="o" hint-placeholder-count="4"><button type="button" class="opcao opcao--check{{o.cls}}" aria-pressed="{{o.ativo}}" onClick="{{o.pick}}"><span class="opcao__caixa">${I.check}</span><strong>{{o.nome}}</strong></button></sc-for></div></section></sc-if>
    </div>
    <div class="cfg__pe">
      <sc-if value="{{cfgIncompleto}}" hint-placeholder-val="{{ true }}"><p class="cfg__falta">${INFO}{{cfgFalta}}</p></sc-if>
      <sc-if value="{{cfgPronto}}" hint-placeholder-val="{{ false }}"><p class="cfg__resumo">${I.check}{{cfgResumo}}</p></sc-if>
      <div class="cfg__acoes"><span class="passo"><button type="button" onClick="{{cfgMenos}}" aria-label="Menos uma unidade">${I.menos}</button><output class="{{cfgNumCls}}" aria-live="polite">{{cfgQtd}}</output><button type="button" onClick="{{cfgMais}}" aria-label="Mais uma unidade">${I.mais}</button></span><button type="button" class="cfg__add{{cfgBotaoCls}}" onClick="{{cfgAdd}}" aria-disabled="{{cfgIncompletoTxt}}">{{cfgBotao}}</button></div>
    </div>
  </sc-if>
  <sc-if value="{{escAberto}}" hint-placeholder-val="{{ false }}">
    <div class="cfg__topo cfg__topo--esc" style="background: {{escFundo}}"><button type="button" class="cfg__fecha" onClick="{{cfgFechar}}" aria-label="Fechar">${I.fechar}</button><div class="cfg__foto cfg__foto--sabor"><img src="{{escFoto}}" width="400" height="400" loading="lazy" decoding="async" alt=""></div><div class="cfg__cab"><p class="cfg__demo">Escolha o produto</p><h2 class="cfg__nome">{{escNome}}</h2><p class="cfg__editando">Em qual produto você quer este sabor? Ele já vem marcado.</p></div></div>
    <div class="cfg__corpo"><ul class="esc-lista" role="list"><sc-for list="{{escProdutos}}" as="e" hint-placeholder-count="4"><li><button type="button" class="esc-prod" style="--cor: {{e.fundo}}" onClick="{{e.pick}}"><span class="esc-prod__foto">${fotoOu('e')}</span><span class="esc-prod__txt"><strong>{{e.nome}}</strong><small>{{e.regra}}</small></span>${I.seta}</button></li></sc-for></ul></div>
  </sc-if>
</div>`;

  const PCARD = `<li class="pcard{{p.estado}}{{p.cobre}}" style="--cor: {{p.fundo}}; --k: {{p.k}}; {{p.geo}}"><a class="pcard__btn" href="{{p.href}}" onClick="{{p.abrir}}" aria-label="{{p.rotulo}}"><span class="pcard__caixa"><span class="pcard__area">${fotoOu('p')}</span></span><span class="pcard__nome">{{p.nome}}</span></a><button type="button" class="pcard__mais" onClick="{{p.rapido}}" aria-label="{{p.rotuloRapido}}">${I.mais}</button></li>`;
  const STILE = `<li class="stile" style="--cor: {{s.fundo}}; --k: {{s.k}}"><button type="button" class="stile__btn" onClick="{{s.pick}}"><span class="stile__foto"><img src="{{s.foto}}" width="400" height="400" loading="lazy" decoding="async" alt=""></span><span class="stile__nome">{{s.nome}}</span><small>{{s.linha}}</small><span class="so-leitor">: escolher um produto com este sabor</span></button><a class="stile__ficha" href="{{s.ficha}}">Ver ficha<span class="so-leitor"> de {{s.nome}}</span></a></li>`;

  const cardapio = () => `
<div class="v22 cardapio" style="--r: 1px" id="cardapio-inicio">
  <sc-if value="{{emDetalhe}}" hint-placeholder-val="{{ false }}">__DETALHE__</sc-if>
  <sc-if value="{{emCatalogo}}" hint-placeholder-val="{{ true }}">
  <section class="ctopo" aria-labelledby="cardapio-titulo"><div class="cwrap ctopo__grade">
    <div class="ctopo__texto"><p class="ctopo__rotulo">Cardápio</p><h1 id="cardapio-titulo" class="ctopo__titulo">Qual vai ser hoje?</h1><p class="ctopo__lead">Escolha o produto, monte com os seus sabores favoritos e envie a lista para cotação pelo WhatsApp.</p></div>
    <div class="cbusca" role="search"><label for="cbusca" class="so-leitor">Buscar produto ou sabor</label>${I.busca}<input id="cbusca" type="search" value="{{q}}" onChange="{{buscar}}" placeholder="Produto ou sabor, ex.: pistache" autocomplete="off" enterkeyhint="search"><sc-if value="{{temQ}}" hint-placeholder-val="{{ false }}"><button type="button" class="cbusca__limpa" onClick="{{limparBusca}}" aria-label="Limpar busca">${I.fechar}</button></sc-if></div>
  </div></section>
  <section class="cfiltros" aria-label="Categorias"><div class="cwrap cfiltros__grade">
    <div class="cfiltros__grupo" role="group" aria-labelledby="f-cat"><span id="f-cat" class="cfiltros__rotulo">Categoria</span><div class="cfiltros__chips">${CHIP('chipsCat')}</div></div>
  </div></section>
  <section class="cresult" id="produtos" aria-labelledby="produtos-titulo"><div class="cwrap">
    <h2 id="produtos-titulo" class="so-leitor">Produtos</h2>
    <div class="cresult__barra"><p role="status" aria-live="polite"><strong>{{pConta}}</strong> <sc-if value="{{temSabBusca}}" hint-placeholder-val="{{ false }}"><span class="cresult__sabor">{{sabBuscaTexto}}</span></sc-if></p><div class="cresult__ativos"><sc-if value="{{temFiltro}}" hint-placeholder-val="{{ false }}"><button type="button" class="cresult__limpar" onClick="{{limparFiltros}}">Limpar filtros</button></sc-if></div></div>
    <sc-if value="{{pTem}}" hint-placeholder-val="{{ true }}"><div class="cgrid-wrap"><ul class="pgrid" role="list"><sc-for list="{{pItens}}" as="p" hint-placeholder-count="6">${PCARD}</sc-for></ul></div></sc-if>
    <sc-if value="{{pVazio}}" hint-placeholder-val="{{ false }}"><div class="cvazio" role="status"><span class="cvazio__icone">${I.busca}</span><h3>Nada encontrado</h3><p>Tente o nome de um produto ou de um sabor, ou limpe os filtros.</p><div class="cvazio__acoes"><button type="button" class="btn btn--branco cvazio__btn" onClick="{{limparFiltros}}">Ver todos os produtos</button><a class="cvazio__link" href="https://wa.me/5511989582586" target="_blank" rel="noopener noreferrer">Perguntar no WhatsApp</a></div></div></sc-if>
  </div></section>
  <section class="csabores" aria-labelledby="sabores-titulo"><div class="cwrap">
    <div class="csabores__cab"><div><p class="ctopo__rotulo">Os sabores</p><h2 id="sabores-titulo" class="chumor__titulo">16 sabores para montar.</h2><p>Toque em um sabor para ver em quais produtos ele pode entrar.</p></div></div>
    <div class="csabores__filtros"><div class="cfiltros__grupo" role="group" aria-label="Linha"><span class="cfiltros__rotulo">Linha</span><div class="cfiltros__chips">${CHIP('chipsLinhaS')}</div></div><div class="cfiltros__grupo" role="group" aria-label="Humor"><span class="cfiltros__rotulo">Humor</span><div class="cfiltros__chips">${CHIP('chipsHumor')}</div></div></div>
    <ul class="sgrid" role="list"><sc-for list="{{sItens}}" as="s" hint-placeholder-count="8">${STILE}</sc-for></ul>
  </div></section>
  </sc-if>
  <section class="cantes" aria-labelledby="antes-titulo"><div class="cwrap cantes__grade">
    <div><h2 id="antes-titulo" class="chumor__titulo">Antes de pedir</h2><p>O cardápio do site é informativo. Disponibilidade, valores e prazos são confirmados pela equipe.</p></div>
    <div class="cantes__lado"><p class="cantes__alerta"><strong>Alergia ou restrição alimentar?</strong> Confirme ingredientes, alergênicos e possibilidade de contato cruzado com a equipe antes de consumir.</p><div class="cantes__acoes"><a class="btn btn--cereja" href="__RAIZ__pages/onde-pedir.html">Ver canais de pedido${I.seta}</a><a class="btn btn--linha" href="__RAIZ__pages/atacado.html">Pedido em quantidade</a></div></div>
  </div></section>
</div>`;

  const P0 = painel();
  const iniG = P0.indexOf('<sc-if value="{{temTam}}"'), iniPe = P0.indexOf('<div class="cfg__pe">');
  const GRUPOS = P0.slice(iniG, P0.lastIndexOf('</div>', iniPe)).trim();
  const PE = P0.slice(iniPe, P0.indexOf('<sc-if value="{{escAberto}}"')).trim().replace(/<\/sc-if>$/, '').trim();
  // Tela de detalhes: foto em destaque, informações parametrizadas, configuração embutida e CTA principal
  const detalhe = () => `
<article class="det" aria-labelledby="det-nome">
  <div class="cwrap det__grade">
    <div class="det__visual">
      <button type="button" class="det__voltar" onClick="{{voltar}}">${I.esq}Cardápio</button>
      <div class="det__foto{{detCobre}}" style="background: {{detFundo}}"><sc-if value="{{detComFoto}}" hint-placeholder-val="{{ true }}"><img src="{{detFoto}}" width="{{detFw}}" height="{{detFh}}" alt="{{detNome}}"></sc-if><sc-if value="{{detSemFoto}}" hint-placeholder-val="{{ false }}">${FOTO_PENDENTE}</sc-if></div>
      <div class="det__cab"><p class="det__cat">{{detCat}}</p><h1 id="det-nome" class="det__nome">{{detNome}}</h1><p class="det__apres">{{detApres}}</p></div>
      <ul class="det__inds" role="list"><sc-for list="{{detInds}}" as="x" hint-placeholder-count="3"><li><b>{{x.val}}</b><span>{{x.rot}}</span></li></sc-for></ul>
    </div>
    <div class="det__info">
      <section class="det__bloco"><h2>Sobre</h2><p class="det__desc">{{detDesc}}</p><ul class="det__tags" role="list"><sc-for list="{{detTags}}" as="g" hint-placeholder-count="3"><li>{{g.nome}}</li></sc-for></ul></section>
      <section class="det__bloco det__bloco--aviso"><h2>Ingredientes e alergênicos</h2><p>Ainda não publicados. Em caso de alergia ou restrição alimentar, confirme ingredientes e possibilidade de contato cruzado com a equipe antes de pedir.</p></section>
      <section class="det__bloco"><h2>Como montar</h2><ul class="det__regras" role="list"><sc-for list="{{detRegras}}" as="r" hint-placeholder-count="3"><li>{{r.txt}}</li></sc-for></ul></section>
      <sc-if value="{{cfgEmLinha}}" hint-placeholder-val="{{ true }}"><div class="det__cfg" id="montar">${GRUPOS}</div>
      <div class="det__cta">${PE}</div></sc-if>
      <sc-if value="{{cfgEditandoFora}}" hint-placeholder-val="{{ false }}"><p class="det__bloco">Você está editando um item do carrinho no painel ao lado.</p></sc-if>
      <div class="det__sec"><button type="button" class="det__compartilhar" onClick="{{compartilhar}}" aria-pressed="{{compartilhado}}">${I.externo}<sc-if value="{{compartilhado}}" hint-placeholder-val="{{ false }}">Link copiado</sc-if><sc-if value="{{naoCompartilhado}}" hint-placeholder-val="{{ true }}">Compartilhar</sc-if></button><span class="det__canais">Também na <a href="https://url-eu.mykeeta.com/fqWsA4Sz" target="_blank" rel="noopener noreferrer">Keeta<span class="so-leitor"> (abre em nova aba)</span></a> e no <a href="https://oia.99app.com/dlp9/VkoEdY" target="_blank" rel="noopener noreferrer">99Food<span class="so-leitor"> (abre em nova aba)</span></a></span></div>
    </div>
  </div>
</article>`;
  return { gaveta, aviso, painel, cardapio: () => cardapio().replace('__DETALHE__', detalhe()), PCARD, STILE, detalhe };
};
