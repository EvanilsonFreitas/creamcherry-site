'use strict';
// Índice da busca global, gerado junto com as páginas a partir do que é público: catálogo,
// configuração e o próprio HTML de cada página. Não há serviço externo nem lista mantida à mão.
// Campos: g grupo · t título · d descrição · u destino · k palavras-chave · x texto · e abre fora do site

const GRUPOS = ['Produtos', 'Sabores', 'Categorias e linhas', 'Onde comprar', 'Atacado', 'Perguntas frequentes', 'Atendimento', 'Páginas'];

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const texto = html => String(html)
  .replace(/<(script|style|svg|form|select)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<span class="so-leitor">\s*\(abre em nova aba\)<\/span>/g, '')
  .replace(/<br\s*\/?>/gi, ' ')
  .replace(/<\/?(a|b|i|em|strong|span|small|mark)\b[^>]*>/gi, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTIDADES[e])
  .replace(/\s+/g, ' ')
  .replace(/ ([.,;:!?])/g, '$1')
  .trim();
const trechos = (html, tags) => [...String(html).matchAll(new RegExp(`<(${tags})\\b[^>]*>([\\s\\S]*?)</\\1>`, 'gi'))].map(m => texto(m[2])).filter(Boolean);
const encurtar = (t, n = 140) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n)).replace(/[.,;:]$/, '') + '…');

// Listas que repetem o catálogo (vitrine e grade) ficam fora do texto das páginas: cada sabor já
// tem a própria entrada, e uma busca por "pistache" não deve devolver todas as páginas.
const semCatalogo = html => String(html)
  .replace(/<form\b[\s\S]*?<\/form>/gi, ' ')
  .replace(/<ul\b[^>]*data-grade[^>]*>[\s\S]*?<\/ul>/gi, ' ')
  // V2.2.0: grades de produtos e de sabores do cardápio, carrossel de sabores populares e formas da Home
  .replace(/<ul\b[^>]*class="(?:pgrid|sgrid|car__faixa)"[\s\S]*?<\/ul>/gi, ' ')
  .replace(/<(section|div)\b[^>]*data-vitrine\b[\s\S]*?<\/\1>/gi, ' ');

// Sinônimos e termos que as pessoas usam, por página.
const PAGINAS = {
  'index.html': { nome: 'Início', grupo: 'Páginas', k: 'home página inicial creamcherry sobremesas sorveteria' },
  'pages/cardapio.html': { nome: 'Cardápio', grupo: 'Categorias e linhas', k: 'menu sabores sorvetes gelattos açaí produtos' },
  'pages/sobre.html': { nome: 'Sobre a CreamCherry', grupo: 'Páginas', k: 'quem somos marca empresa história identidade logotipo institucional' },
  'pages/atacado.html': { nome: 'Atacado e encomendas', grupo: 'Atacado', k: 'atacado revenda encomenda orçamento restaurante buffet evento festa empresa quantidade' },
  'pages/suporte.html': { nome: 'Central de ajuda', grupo: 'Atendimento', k: 'ajuda suporte dúvidas perguntas frequentes faq atendimento contato reclamação problema' },
  'pages/privacidade.html': { nome: 'Privacidade', grupo: 'Páginas', k: 'privacidade dados pessoais lgpd cookies política' },
};
// Seções (com título e âncora) das páginas abaixo viram entradas próprias, com link direto.
const COM_SECOES = new Set(['pages/sobre.html', 'pages/atacado.html', 'pages/suporte.html', 'pages/privacidade.html']);

function construirIndice({ paginas, catalogo, config, canais, mapa, whatsapp, loja }) {
  const itens = [];
  const add = item => itens.push(Object.fromEntries(Object.entries(item).filter(([, v]) => v)));
  const { PRODUTOS, CATEGORIAS, LINHAS, PERFIS } = catalogo;
  const nomeDe = (lista, id) => lista.find(x => x.id === id)?.nome || '';
  const visiveis = PRODUTOS.filter(p => p.disponibilidade !== 'oculto');

  for (const p of visiveis) {
    const linha = LINHAS.find(l => l.id === p.linha);
    add({ g: 'Sabores', t: p.nome, d: p.resumo, u: `pages/sabores/${p.slug}.html`,
      k: [nomeDe(CATEGORIAS, p.categoria), linha?.singular, linha?.nome, ...p.perfis.map(i => nomeDe(PERFIS, i)), p.categoria === 'sorvetes' ? 'sorvete sabor' : 'açaí sabor'].join(' '),
      x: [p.texto, p.sugestao].filter(Boolean).join(' ') });
  }

  const nomes = filtro => visiveis.filter(filtro).map(p => p.nome).join(', ');
  // V2.2.0: produtos do cardápio (cada um com endereço próprio) e as categorias de produto.
  for (const p of loja.prods) add({ g: 'Produtos', t: p.nome, d: p.desc, u: `pages/cardapio.html?produto=${p.id}`, k: [p.termos, nomeDe(loja.cats, p.cat), 'produto montar pedido cotação'].join(' ') });
  const CHAVES_CATEGORIA = { sorvetes: 'sorvete categoria produtos copo casquinha pote', milkshakes: 'milkshake shake categoria produtos novidade', acai: 'açai categoria produtos copo', sobremesas: 'sobremesa categoria produtos waffle' };
  for (const c of loja.cats) add({ g: 'Categorias e linhas', t: c.nome, d: `Produtos da categoria ${c.nome} no cardápio.`, u: `pages/cardapio.html?cat=${c.id}`, k: CHAVES_CATEGORIA[c.id] || 'categoria produtos', x: loja.prods.filter(p => p.cat === c.id).map(p => p.nome).join(', ') });
  for (const l of LINHAS) add({ g: 'Categorias e linhas', t: `Linha ${l.nome}`, d: l.resumo, u: `pages/cardapio.html?linha=${l.id}`, k: `${l.singular} linha de produtos${l.id === 'gelattos' ? ' gelato' : ''}`, x: nomes(p => p.linha === l.id) });
  for (const f of PERFIS) add({ g: 'Categorias e linhas', t: `Sabores: ${f.nome}`, d: f.frase, u: `pages/cardapio.html?perfil=${f.id}`, k: 'humor perfil vontade', x: nomes(p => p.perfis.includes(f.id)) });

  const CHAVES_CANAL = { keeta: 'keeta delivery entrega aplicativo pedir comprar pedido', '99food': '99food 99 food delivery entrega aplicativo pedir comprar pedido', whatsapp: 'whatsapp zap pedir comprar pedido conversa' };
  // V2.3.0: os canais ficam na Home (seção #onde-pedir); a página dedicada saiu.
  add({ g: 'Onde comprar', t: 'Canais de pedido', d: 'Keeta, 99Food e WhatsApp, reunidos na página inicial.', u: 'index.html#onde-pedir', k: 'onde pedir comprar pedido delivery entrega keeta 99food whatsapp aplicativo canais loja' });
  for (const c of canais) add({ g: 'Onde comprar', t: `Pedir pelo ${c.nome}`, d: c.desc, u: c.url, e: true, k: CHAVES_CANAL[c.id] || c.nome });

  const e = config.endereco;
  add({ g: 'Atendimento', t: 'Falar no WhatsApp', d: `${config.telefone} · conversa direta com a equipe.`, u: whatsapp, e: true, k: 'whatsapp zap contato telefone atendimento falar mensagem dúvida' });
  add({ g: 'Atendimento', t: `Telefone ${config.telefone}`, d: 'Ligar para a CreamCherry.', u: `tel:+${config.whatsapp}`, k: 'telefone ligar contato número celular atendimento' });
  add({ g: 'Atendimento', t: `E-mail ${config.email}`, d: 'Para assuntos com mais detalhes.', u: `mailto:${config.email}`, k: 'email e-mail contato correio atendimento comercial' });
  add({ g: 'Atendimento', t: 'Endereço e mapa', d: `${e.rua}, ${e.bairro}, ${e.cidade} · ${e.uf}, CEP ${e.cep}`, u: mapa, e: true, k: 'endereço onde fica localização mapa rua bairro cep são paulo como chegar' });

  for (const pg of paginas) {
    const info = PAGINAS[pg.arquivo];
    if (!info) continue;
    const html = pg.conteudo;
    const proprio = semCatalogo(html);
    add({ g: info.grupo, t: info.nome, d: encurtar(pg.descricao), u: pg.arquivo === 'index.html' ? 'index.html' : pg.arquivo, k: info.k, x: trechos(proprio, 'h1|h2|h3|p|li|dt|dd').join(' ') });

    if (pg.arquivo === 'pages/suporte.html') {
      for (const m of html.matchAll(/<details[^>]*\sid="([^"]+)"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<div class="faq__resposta[^"]*">([\s\S]*?)<\/div>\s*<\/details>/g)) {
        const resposta = texto(m[3]);
        add({ g: 'Perguntas frequentes', t: texto(m[2]), d: encurtar(resposta), u: `${pg.arquivo}#${m[1]}`, x: resposta });
      }
      if (/\sid="contato"/.test(html)) add({ g: 'Atendimento', t: 'Formulário de contato', d: 'Envie uma mensagem para a equipe pelo site.', u: `${pg.arquivo}#contato`, k: 'contato mensagem formulário fale conosco reembolso devolução elogio sugestão' });
    }

    if (!COM_SECOES.has(pg.arquivo)) continue;
    // Cada <section> com título identificado: o destino é o próprio título.
    for (const bloco of proprio.split(/(?=<section\b)/i)) {
      const cab = bloco.match(/^<section\b[^>]*aria-labelledby="([^"]+)"/i);
      if (!cab) continue;
      const corpo = bloco.slice(0, bloco.indexOf('</section>') + 10 || undefined);
      const titulo = corpo.match(new RegExp(`<(h[1-3])\\b[^>]*\\sid="${cab[1]}"[^>]*>([\\s\\S]*?)</\\1>`, 'i'));
      if (!titulo || titulo[1].toLowerCase() === 'h1') continue; // o h1 é a própria página
      const paragrafos = trechos(corpo, 'h3|p|li');
      add({ g: info.grupo, t: texto(titulo[2]), d: `${info.nome}${paragrafos.length ? ' · ' + encurtar(trechos(corpo, 'p')[0] || paragrafos[0], 110) : ''}`, u: `${pg.arquivo}#${cab[1]}`, x: paragrafos.join(' ') });
    }
  }
  return { grupos: GRUPOS, itens };
}

module.exports = { construirIndice, GRUPOS };
