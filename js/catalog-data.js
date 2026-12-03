/* CreamCherry — catálogo (fonte única).
   Usado pelo navegador (cardápio e formulário de atacado) e pelo gerador de páginas (tools/site/build.cjs).
   Regras: só entram produtos cuja comercialização consta no cardápio; nada de preços, ingredientes,
   alergênicos, nutrição ou origem sem confirmação da marca. Depois de editar, rode: npm run build */
(function (root) {
  'use strict';

  const CATEGORIAS = [
    { id: 'sorvetes', nome: 'Sorvetes' },
    { id: 'acai', nome: 'Açaí' },
    { id: 'complementos', nome: 'Complementos' },
  ];

  const LINHAS = [
    { id: 'tradicionais', nome: 'Tradicionais', singular: 'Tradicional', resumo: 'Os sabores que todo mundo reconhece de olhos fechados.' },
    { id: 'especiais', nome: 'Especiais', singular: 'Especial', resumo: 'Combinações com mais camadas, para quando a vontade pede algo além.' },
    { id: 'gelattos', nome: 'Gelattos', singular: 'Gelatto', resumo: 'Os sabores da linha Gelatto, do cereja ao chocolate escuro.' },
  ];

  const PERFIS = [
    { id: 'classicos', nome: 'Clássicos', frase: 'Para começar pelo simples.' },
    { id: 'intensos', nome: 'Intensos', frase: 'Chocolate, café e companhia.' },
    { id: 'frutados', nome: 'Frutados', frase: 'Cor viva e gosto de fruta.' },
    { id: 'refrescantes', nome: 'Refrescantes', frase: 'Leveza para dias quentes.' },
    { id: 'tostados', nome: 'Amendoim e pistache', frase: 'Sabores tostados e marcantes.' },
  ];

  /* Campos por produto:
     slug (URL e imagem), nome, categoria, linha, perfis, fundo (cor de apoio),
     resumo (cartões e SEO), texto (ficha), sugestao (ideia de acompanhamento, não é oferta),
     combina (slugs), disponibilidade: consultar | disponivel | indisponivel | oculto,
     atacadoId (identificador preservado do formulário de atacado),
     fotoOficial: caminho base em images/ quando houver foto real (substitui a ilustrativa). */
  const PRODUTOS = [
    { slug: 'baunilha', atacadoId: 'baunilha', nome: 'Baunilha Clássica', categoria: 'sorvetes', linha: 'tradicionais', perfis: ['classicos'], fundo: '#F6EBC9', bola: 'bola-baunilha',
      resumo: 'O ponto de partida de qualquer taça: suave, cremosa e boa companhia para quase tudo.',
      texto: 'A baunilha é o sabor que deixa os outros brilharem. Sozinha, é calma e redonda. Ao lado de uma calda ou de frutas, vira a base de uma sobremesa inteira.',
      sugestao: 'Com calda de chocolate ou frutas frescas picadas.', combina: ['chocolate', 'morango', 'cherry-cheesecake'] },
    { slug: 'chocolate', atacadoId: 'chocolate', nome: 'Chocolate', categoria: 'sorvetes', linha: 'tradicionais', perfis: ['intensos', 'classicos'], fundo: '#E8D3CB', bola: 'bola-chocolate',
      resumo: 'Chocolate de presença, para quem gosta de sabor que fica na memória.',
      texto: 'Escuro, direto e sem pressa. É a escolha de quem quer sentir o chocolate em primeiro plano, da primeira à última colherada.',
      sugestao: 'Com morangos ou uma bola de baunilha para equilibrar.', combina: ['baunilha', 'morango', 'amendoim-crocante'] },
    { slug: 'morango', atacadoId: 'morango', nome: 'Morango Fresco', categoria: 'sorvetes', linha: 'tradicionais', perfis: ['frutados', 'classicos'], fundo: '#FAD0D4', bola: 'bola-morango',
      resumo: 'Rosa, perfumado e com aquela lembrança de infância que nunca sai de moda.',
      texto: 'Um sabor alegre desde a cor. O morango conversa bem com o creme e com o chocolate, e costuma ser a primeira escolha de quem divide a taça.',
      sugestao: 'Com chocolate ou em uma taça com baunilha.', combina: ['baunilha', 'chocolate', 'cherry-cheesecake'] },
    { slug: 'amendoim-crocante', atacadoId: 'amendoim', nome: 'Crocante de Amendoim', categoria: 'sorvetes', linha: 'tradicionais', perfis: ['tostados'], fundo: '#EFD9B8', bola: 'bola-amendoim-crocante',
      resumo: 'O gosto tostado do amendoim, com a graça de uma textura que chama atenção.',
      texto: 'Para quem gosta de contraste: o cremoso de um lado, o tostado do outro. É um sabor que enche a boca e pede mais uma colherada.',
      sugestao: 'Ao lado de uma bola de chocolate.', combina: ['chocolate', 'baunilha', 'nutella-trufado'] },
    { slug: 'limao', atacadoId: 'limao', nome: 'Limão', categoria: 'sorvetes', linha: 'tradicionais', perfis: ['refrescantes', 'frutados'], fundo: '#FBF2B8', bola: 'bola-limao',
      resumo: 'Cítrico e vivo, é o respiro entre um sabor doce e outro.',
      texto: 'Quando o dia está quente ou a refeição foi caprichada, o limão resolve. Ácido na medida e luminoso, refresca sem pesar.',
      sugestao: 'Com morango, em uma combinação de verão.', combina: ['morango', 'coco-maracuja', 'matcha-limao'] },
    { slug: 'cherry-cheesecake', atacadoId: 'cherry_cc', nome: 'Cherry Cheesecake', categoria: 'sorvetes', linha: 'especiais', perfis: ['frutados'], fundo: '#FFD9DE', bola: 'bola-cherry-cheesecake',
      resumo: 'A cereja da casa em um encontro inspirado no cheesecake.',
      texto: 'Creme claro, fitas vermelhas e o charme da sobremesa de confeitaria. É o sabor que mais parece com o nome da casa.',
      sugestao: 'Sozinho, para aproveitar cada fita de cereja.', combina: ['baunilha', 'gelatto-cereja', 'morango'] },
    { slug: 'pistache', atacadoId: 'pistache', nome: 'Pistache', categoria: 'sorvetes', linha: 'especiais', perfis: ['tostados'], fundo: '#E0EBCB', bola: 'bola-pistache',
      resumo: 'Verde discreto e sabor marcante, para quem escolhe com calma.',
      texto: 'O pistache tem um jeito elegante de ser intenso. Aparece aos poucos, fica na boca e combina com quem prefere sabores menos óbvios.',
      sugestao: 'Com chocolate ou fiordilatte.', combina: ['gelatto-pistacchio', 'gelatto-fiordilatte', 'chocolate'] },
    { slug: 'nutella-trufado', atacadoId: 'nutella', nome: 'Nutella Trufado', categoria: 'sorvetes', linha: 'especiais', perfis: ['intensos'], fundo: '#E4D0C6', bola: 'bola-nutella-trufado',
      resumo: 'Para os dias em que a vontade é de algo bem indulgente.',
      texto: 'Um sabor generoso, daqueles que viram assunto na mesa. Pede um momento sem pressa e, de preferência, uma colher só para você.',
      sugestao: 'Com uma bola de baunilha ao lado.', combina: ['baunilha', 'amendoim-crocante', 'chocolate'] },
    { slug: 'tiramisu', atacadoId: 'tiramisu', nome: 'Tiramisù', categoria: 'sorvetes', linha: 'especiais', perfis: ['intensos', 'classicos'], fundo: '#EFE0CD', bola: 'bola-tiramisu',
      resumo: 'Inspirado na sobremesa italiana, com café e cacau na lembrança.',
      texto: 'Para quem gosta de terminar o dia com gosto de café. Suave na textura e adulto no sabor, é a sobremesa depois da sobremesa.',
      sugestao: 'Depois do jantar, em porção pequena.', combina: ['chocolate', 'gelatto-fiordilatte', 'baunilha'] },
    { slug: 'coco-maracuja', atacadoId: 'coco_mara', nome: 'Coco & Maracujá', categoria: 'sorvetes', linha: 'especiais', perfis: ['frutados', 'refrescantes'], fundo: '#FBF1D0', bola: 'bola-coco-maracuja',
      resumo: 'Tropical, com a doçura do coco e o azedinho do maracujá.',
      texto: 'Dois sabores brasileiros que se equilibram sozinhos. O coco arredonda, o maracujá desperta. Bom para quem não abre mão de fruta.',
      sugestao: 'Com limão para uma taça bem cítrica.', combina: ['limao', 'matcha-limao', 'acai-power'] },
    { slug: 'acai-power', atacadoId: 'acai', nome: 'Açaí Power', categoria: 'acai', linha: 'especiais', perfis: ['frutados'], fundo: '#E5CDE0', bola: 'bola-acai-power',
      resumo: 'O roxo profundo do açaí, gelado e cheio de personalidade.',
      texto: 'Açaí é quase um ritual. Vale para o meio da tarde, para o depois do treino ou para a hora em que o calor aperta.',
      sugestao: 'Com frutas frescas, conforme as opções do momento.', combina: ['coco-maracuja', 'morango', 'amendoim-crocante'] },
    { slug: 'matcha-limao', atacadoId: 'matcha', nome: 'Matcha & Limão', categoria: 'sorvetes', linha: 'especiais', perfis: ['refrescantes'], fundo: '#E3EBC8', bola: 'bola-matcha-limao',
      resumo: 'O toque herbal do matcha com o frescor do limão.',
      texto: 'Um sabor para curiosos. Começa verde e levemente amargo, termina cítrico. Surpreende quem acha que já provou de tudo.',
      sugestao: 'Com coco e maracujá.', combina: ['limao', 'coco-maracuja', 'pistache'] },
    { slug: 'gelatto-cereja', atacadoId: 'gel_cereja', nome: 'Gelatto Cereja', categoria: 'sorvetes', linha: 'gelattos', perfis: ['frutados'], fundo: '#F6CDD3', bola: 'bola-gelatto-cereja',
      resumo: 'A cereja em primeiro plano, na linha Gelatto.',
      texto: 'Cor de vitrine e sabor de fruta madura. É o gelatto para quem quer a cereja no centro, sem disfarce.',
      sugestao: 'Com chocolate escuro: uma dupla antiga e certeira.', combina: ['gelatto-cioccolato-nero', 'gelatto-fiordilatte', 'cherry-cheesecake'] },
    { slug: 'gelatto-pistacchio', atacadoId: 'gel_pist', nome: 'Gelatto Pistacchio', categoria: 'sorvetes', linha: 'gelattos', perfis: ['tostados'], fundo: '#DFE8C6', bola: 'bola-gelatto-pistacchio',
      resumo: 'Pistache na linha Gelatto, para provar com atenção.',
      texto: 'Um sabor que não precisa de enfeite. Prove devagar e repare como o gosto vai se abrindo.',
      sugestao: 'Ao lado do fiordilatte.', combina: ['gelatto-fiordilatte', 'pistache', 'gelatto-cereja'] },
    { slug: 'gelatto-cioccolato-nero', atacadoId: 'gel_ciocco', nome: 'Gelatto Cioccolato Nero', categoria: 'sorvetes', linha: 'gelattos', perfis: ['intensos'], fundo: '#DCC5BC', bola: 'bola-gelatto-cioccolato-nero',
      resumo: 'Chocolate escuro para quem prefere o amargo ao doce.',
      texto: 'É o chocolate sem rodeios da linha Gelatto: cor fechada, sabor que se impõe e final longo.',
      sugestao: 'Com gelatto de cereja.', combina: ['gelatto-cereja', 'gelatto-fiordilatte', 'tiramisu'] },
    { slug: 'gelatto-fiordilatte', atacadoId: 'fiordi', nome: 'Gelatto Fiordilatte', categoria: 'sorvetes', linha: 'gelattos', perfis: ['classicos'], fundo: '#F3EBDD', bola: 'bola-gelatto-fiordilatte',
      resumo: 'Branco e delicado: o sabor do creme em sua forma mais simples.',
      texto: 'Nada se esconde em um fiordilatte. É a escolha de quem gosta de sabores limpos e também a melhor tela para combinar com qualquer outro.',
      sugestao: 'Com qualquer outro gelatto da linha.', combina: ['gelatto-cioccolato-nero', 'gelatto-cereja', 'gelatto-pistacchio'] },
  ].map((p, i) => Object.assign({ disponibilidade: 'consultar', fotoOficial: null, ordem: i + 1 }, p));

  /* Apresentações e embalagens: preencher somente com itens confirmados e fotos reais.
     Quando houver itens aqui, a página inicial e as fichas passam a exibi-los.
     Exemplo: { id: 'pote-500', nome: 'Pote 500 ml', imagem: 'images/embalagens/pote-500', alt: '…' } */
  const APRESENTACOES = [];

  const dados = { CATEGORIAS, LINHAS, PERFIS, PRODUTOS, APRESENTACOES };
  if (typeof module !== 'undefined' && module.exports) module.exports = dados;
  else root.CREAM_CATALOGO = dados;
})(typeof window !== 'undefined' ? window : globalThis);
