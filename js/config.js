/* CreamCherry — configuração do site (fonte única de contatos, canais e integrações).
   Lido pelo navegador e pelo gerador de páginas (tools/site/build.cjs).
   Depois de editar contatos ou links, rode: npm run build */
(function (root) {
  'use strict';
  const CONFIG = {
    site: 'https://www.creamcherry.com.br',
    api: 'https://creamcherry-api.onrender.com',
    // Tempo máximo de espera de um envio. O servidor (plano gratuito) pode levar ~40 s para acordar.
    apiTimeoutMs: 75000,
    avisoLentoMs: 6000,

    whatsapp: '5511989582586',
    telefone: '(11) 98958-2586',
    email: 'comercial@creamcherry.com.br',
    // Identificação do controlador (CNPJ consultado nos dados abertos da Receita Federal em 03/12/2026).
    // retencao: prazo de guarda das solicitações recebidas pelos formulários (definido pelo responsável em 03/12/2026).
    empresa: { razaoSocial: '65.090.121 Evanilson Pereira Freitas', cnpj: '65.090.121/0001-17', tipo: 'empresário individual (MEI)', retencao: '12 meses' },
    endereco: { rua: 'Rua Abel Marciano de Oliveira, 85', bairro: 'Parque Novo Mundo', cidade: 'São Paulo', uf: 'SP', cep: '02175-030' },

    // Canais de pedido. Um link vazio remove o canal do site.
    delivery: {
      keeta: 'https://url-eu.mykeeta.com/fqWsA4Sz',
      food99: 'https://oia.99app.com/dlp9/VkoEdY',
    },

    // Redes sociais: preencher apenas com perfis reais. Vazio = não exibir.
    redes: { instagram: '', tiktok: '', facebook: '', youtube: '' },

    atacado: {
      // O site anterior bloqueava CEPs fora de São Paulo. Sem confirmação da regra, o padrão é
      // aceitar o pedido e avisar que a cobertura será confirmada. true restaura o bloqueio.
      restringirSP: false,
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
  else root.CREAM_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
