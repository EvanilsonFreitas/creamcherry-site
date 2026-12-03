'use strict';
// Descreve apenas o que o site e o serviço de formulários realmente fazem.
// Prazos de retenção e bases legais dependem de aprovação jurídica: ver a lista de pendências (fora do repositório público).
const L = require('../lib.cjs');

module.exports = ctx => {
  const trilha = [{ nome: 'Início', arquivo: 'index.html' }, { nome: 'Privacidade', arquivo: 'pages/privacidade.html' }];
  const { email: contato, empresa, endereco: e } = L.CONFIG;
  const email = `<a href="mailto:${contato}">${contato}</a>`;
  const conteudo = `
<article class="wrap prosa secao secao--justa">
  <span class="rotulo">Privacidade</span>
  <h1 class="t-h1">Como o site trata os seus dados</h1>
  <p class="lead">Esta página explica quem cuida dos seus dados, o que o site coleta, para quê, com quem os dados são compartilhados e como você pode exercer os seus direitos.</p>
  <p class="suave pequeno">Atualizada em <time datetime="2026-12-03">3 de dezembro de 2026</time>.</p>

  <h2>Quem é o responsável pelos dados</h2>
  <p>CreamCherry é a marca comercial de ${empresa.razaoSocial}, ${empresa.tipo}, inscrito no CNPJ ${empresa.cnpj}, com sede na ${e.rua}, ${e.bairro}, ${e.cidade} · ${e.uf}, CEP ${e.cep}. É o controlador dos dados tratados por este site, nos termos da Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).</p>
  <p>Canal para assuntos de privacidade: ${email}.</p>

  <h2>O que o site não faz</h2>
  <ul><li>Não usa cookies de publicidade nem ferramentas de análise de audiência.</li><li>Não vende nem aluga dados.</li><li>Não pede dados de pagamento: nenhuma compra é feita dentro do site.</li><li>Não guarda os formulários em banco de dados.</li></ul>

  <h2>Dados coletados, finalidades e bases legais</h2>
  <p>Dados pessoais só são coletados quando você preenche e envia um formulário:</p>
  <div class="tabela" tabindex="0" role="region" aria-label="Tabela de dados tratados"><table><thead><tr><th scope="col">Formulário</th><th scope="col">Dados</th><th scope="col">Finalidade</th><th scope="col">Base legal</th></tr></thead><tbody>
    <tr><th scope="row">Central de ajuda</th><td>Nome, e-mail, assunto e mensagem</td><td>Responder à sua mensagem</td><td>Legítimo interesse em atender quem nos procura (art. 7º, IX)</td></tr>
    <tr><th scope="row">Atacado e encomendas</th><td>Nome, e-mail, telefone, perfil, endereço de entrega, sabores, quantidades e observações</td><td>Analisar a solicitação e responder com as condições</td><td>Procedimentos preliminares a um contrato, a seu pedido (art. 7º, V)</td></tr>
    <tr><th scope="row">Franquias e parcerias</th><td>Nome, e-mail, telefone, cidade de interesse e mensagem</td><td>Conversar sobre a proposta</td><td>Procedimentos preliminares a um contrato, a seu pedido (art. 7º, V)</td></tr>
    <tr><th scope="row">Novidades por e-mail</th><td>E-mail</td><td>Enviar avisos e novidades da CreamCherry</td><td>Consentimento (art. 7º, I), dado ao marcar a caixa de aceite</td></tr>
  </tbody></table></div>
  <p>Nos formulários de contato, atacado e franquias, você também recebe uma confirmação de recebimento no endereço informado. Essa confirmação não repete o que você escreveu.</p>

  <h2>Com quem os dados são compartilhados</h2>
  <p>Os dados não são vendidos nem cedidos a terceiros para fins próprios. Para funcionar, o site usa os serviços abaixo, que tratam os dados apenas para executar a sua função:</p>
  <ul>
    <li><strong>Render:</strong> hospeda o serviço de formulários da CreamCherry, que recebe o envio, confere os dados e os encaminha. Os servidores ficam nos Estados Unidos.</li>
    <li><strong>Resend:</strong> envia os e-mails com o conteúdo dos formulários para a equipe e as confirmações para você, e mantém um registro técnico desses envios pelo prazo da sua própria política.</li>
    <li><strong>Microsoft 365:</strong> hospeda a caixa de e-mail da equipe, que recebe essas mensagens.</li>
    <li><strong>GitHub Pages:</strong> hospeda as páginas do site e pode registrar dados técnicos de acesso, como o endereço IP.</li>
    <li><strong>ViaCEP:</strong> ao digitar um CEP no formulário de atacado, só o número do CEP é enviado ao serviço ViaCEP, para preencher o endereço.</li>
    <li><strong>VLibras:</strong> a tradução para Libras, do governo federal, só é carregada se você ativar o botão no rodapé. Ao ativar, o seu navegador acessa vlibras.gov.br e a rede de distribuição jsDelivr, usada pelo próprio serviço, que pode guardar no navegador a preferência de painel aberto.</li>
  </ul>
  <p>Render, Resend, Microsoft 365 e GitHub são empresas estrangeiras e podem tratar dados fora do Brasil, o que caracteriza transferência internacional de dados, feita apenas para que o serviço solicitado por você funcione. Links para Keeta, 99Food, WhatsApp e Google Maps levam a serviços com políticas próprias: ao abrir um deles, as regras do serviço passam a valer.</p>

  <h2>Armazenamento e prazo de guarda</h2>
  <ul>
    <li>O conteúdo dos formulários fica na caixa de e-mail da equipe. As solicitações de contato, atacado e franquias que não se tornarem um pedido são apagadas pela equipe em até ${empresa.retencao} depois do último contato. As que resultarem em pedido, contrato ou obrigação legal são mantidas pelos prazos aplicáveis a cada caso.</li>
    <li>O e-mail cadastrado para novidades é guardado enquanto você quiser recebê-las.</li>
    <li>O serviço de formulários não guarda o conteúdo enviado. Para evitar abuso e envios repetidos, usa por um período curto o endereço IP e um identificador aleatório do envio. Os registros técnicos do serviço não contêm o conteúdo dos formulários.</li>
    <li>O site não guarda os campos dos formulários no seu navegador.</li>
  </ul>

  <h2>Segurança</h2>
  <p>As páginas e o serviço de formulários só funcionam com conexão criptografada (HTTPS). O serviço aceita envios apenas a partir deste site, confere o formato de cada campo, limita a quantidade de envios para conter abusos e não registra dados pessoais nos seus registros técnicos. Nenhum sistema é totalmente imune a falhas; se ocorrer um incidente que possa trazer risco relevante a você, você será informado, conforme a lei.</p>

  <h2>Novidades por e-mail: consentimento e cancelamento</h2>
  <p>O cadastro de novidades só acontece se você marcar a caixa de aceite. Você pode retirar o consentimento a qualquer momento escrevendo para ${email} com o pedido de saída. O cancelamento não afeta o que foi feito antes dele.</p>

  <h2>Seus direitos</h2>
  <p>Pela LGPD, você pode pedir a confirmação de que tratamos os seus dados, o acesso a eles, a correção de dados incompletos ou desatualizados, a anonimização, o bloqueio ou a eliminação de dados desnecessários, a portabilidade, a informação sobre com quem os dados são compartilhados, a eliminação dos dados tratados com o seu consentimento e a revogação do consentimento. Você também pode se opor a um tratamento baseado em legítimo interesse.</p>
  <p>Escreva para ${email} informando o que deseja. Podemos pedir informações para confirmar a sua identidade. Se não ficar satisfeito com a resposta, você pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).</p>

  <h2>Mudanças nesta página</h2>
  <p>Esta página pode ser atualizada quando o site ou os serviços usados mudarem. A data no início indica a versão em vigor.</p>
</article>`;
  return {
    arquivo: 'pages/privacidade.html', nav: '', classe: 'pg-prosa', semWhats: true,
    titulo: 'Privacidade e proteção de dados | CreamCherry',
    descricao: 'Quem cuida dos seus dados na CreamCherry, o que o site coleta pelos formulários, com quem compartilha e como exercer os seus direitos.',
    jsonld: [L.trilhaJsonLd(trilha)],
    conteudo: L.trilha(ctx, trilha) + conteudo,
  };
};
