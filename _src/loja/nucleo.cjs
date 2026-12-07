// Núcleo V2.2.0: catálogo de PRODUTOS, sabores como opções, regras de montagem,
// carrinho de itens configurados, configurador, escolha de produto por sabor e estados da Home.
// A função "tudo" roda igual no gerador (HTML inicial) e no navegador (js/loja-dados.js, gerado no build).
'use strict';
const CATALOGO = require('../../js/catalog-data.js');
const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

module.exports = ({ img, WA }) => {
  const { PRODUTOS, LINHAS, CATEGORIAS, PERFIS } = CATALOGO;
  const nomeDe = (l, id) => (l.find(x => x.id === id) || {}).nome || '';
  const sabores = PRODUTOS.filter(p => p.disponibilidade !== 'oculto').map(p => ({
    slug: p.slug, nome: p.nome, cat: p.categoria, linha: p.linha, linhaNome: nomeDe(LINHAS, p.linha), perfis: p.perfis, fundo: p.fundo, foto: img('bola:' + p.slug),
    idx: norm([p.nome, nomeDe(LINHAS, p.linha), ...p.perfis.map(i => nomeDe(PERFIS, i))].join(' ')) }));
  const doSorvete = sabores.filter(s => s.cat === 'sorvetes').map(s => s.slug);
  // Produtos do cardápio (V2.2.0). Só entram dados confirmados: o produto, a foto e os sabores do catálogo.
  // Tamanhos, quantidade de bolas, complementos, preços e regras comerciais NÃO foram confirmados: a equipe
  // informa na cotação pelo WhatsApp. Por isso a montagem pede só os sabores (um ou mais), sem limite inventado.
  // caixa = [largura e altura do arquivo, x0, y0, x1, y1 da área real do produto, preenchimento da silhueta].
  const SAB = titulo => ({ tipo: 'sabores', titulo, min: 1, livre: true, compat: doSorvete });
  const prods = [
    { id: 'copo', nome: 'Sorvete no copo', cat: 'sorvetes', fundo: '#E4EFCB', foto: img('copo-sorvete-verde'), caixa: [1254, 1254, 203, 49, 1061, 1205, 0.753], termos: 'copo copinho taca', grupos: [SAB('Sabores')],
      desc: 'Sorvete servido no copo, nos sabores do cardápio que você escolher.' },
    { id: 'casquinha', nome: 'Sorvete na casquinha', cat: 'sorvetes', fundo: '#F6EBC9', foto: img('casquinha-baunilha'), caixa: [1254, 1254, 353, 57, 888, 1205, 0.489], termos: 'casquinha cone', grupos: [SAB('Sabores')],
      desc: 'Sorvete na casquinha, nos sabores do cardápio que você escolher.' },
    { id: 'milkshake', nome: 'Milkshake', cat: 'milkshakes', fundo: '#EFD9B8', foto: img('milkshake-biscoito'), caixa: [171, 371, 0, 1, 170, 371, 0.616], termos: 'milkshake shake batido novidade', grupos: [SAB('Sabores')],
      desc: 'A novidade da casa. Conte os sabores de sua preferência e a equipe confirma as opções.' },
    { id: 'waffle', nome: 'Bubble Waffle', cat: 'sobremesas', fundo: '#FBE7A8', foto: img('bubble-waffle'), caixa: [198, 386, 3, 5, 192, 383, 0.607], termos: 'bubble waffle sobremesa', grupos: [SAB('Sabores')],
      desc: 'Bubble Waffle com sorvete, nos sabores do cardápio que você escolher.' },
    { id: 'acai', nome: 'Açaí no copo', cat: 'acai', fundo: '#E5CDE0', foto: img('copo-acai'), caixa: [170, 282, 1, 1, 169, 276, 0.714], termos: 'acai copo tigela',
      grupos: [{ tipo: 'sabores', titulo: 'Sabor', fixo: ['acai-power'], compat: ['acai-power'] }],
      desc: 'Açaí Power servido no copo.' },
    { id: 'pote', nome: 'Sorvete no pote', cat: 'sorvetes', fundo: '#FAD0D4', foto: img('pote'), caixa: [258, 258, 25, 1, 232, 253, 0.865], termos: 'pote para levar casa', grupos: [SAB('Sabores')],
      desc: 'Sorvete no pote, nos sabores do cardápio que você escolher.' },
  ];
  const EXTRA = {};
  prods.forEach(p => Object.assign(p, EXTRA[p.id] || {}));
  // Equilíbrio óptico: a escala vem da área real do produto (caixa = [largura, altura do arquivo, x0, y0, x1, y1]).
  // Altura visual H = T · r^(−0,4) · (f/0,67)^(−0,25) (r = largura/altura do produto; f = preenchimento da silhueta): produtos largos ficam mais baixos, altos mais estreitos,
  // com peso visual parecido. Limites: H ≤ 0,74 e L ≤ 0,50 do quadrado. O centro do produto fica em 51% (centro óptico).
  // Hover: zoom próprio para o produto chegar a ~115% da altura do card (entre 1,3× e 1,85×), a partir do centro do produto.
  // (Calibrado pelos ajustes manuais do responsável na prancha da rodada 12, que levaram o Hover a ~1,6–1,7×.)
  const T = .54, CY = .51, HMAX = .74, LMAX = .5;
  // Hover calibrado produto a produto (rodada 14): zh = zoom; fy = ponto de ancoragem, em fração da altura do produto a partir
  // do topo (0 = topo); ty = onde esse ponto fica no card no Hover (fração da altura do card; o mínimo real é a faixa do "+").
  const HOVER = {
    copo:      { zh: 1.56, fy: 0,    ty: .19 },  // topo do sorvete; o copo branco desce e é recortado
    casquinha: { zh: 1.62, fy: 0,    ty: .17 },  // bola inteira e boa parte da casquinha
    milkshake: { zh: 1.78, fy: 0,    ty: .15 },  // canudo, chantilly e biscoitos em destaque
    waffle:    { zh: 1.74, fy: 0,    ty: .16 },  // canudos de biscoito, cookies e recheio
    acai:      { zh: 1.74, fy: 0,    ty: .18 },  // granola, banana e borda do copo
    pote:      { zh: 1.5,  fy: .5,   ty: .60 },  // rótulo (miolo) no centro óptico; tampa e base com respiro
  };
  const pct = n => (Math.round(n * 10000) / 100) + '%';
  prods.forEach(p => {
    const [nw, nh, x0, y0, x1, y1, f] = p.caixa, cw = x1 - x0, ch = y1 - y0, r = cw / ch;
    // f = fração da caixa preenchida pela silhueta: silhuetas cheias (pote) pesam mais e recuam um pouco; vazadas (casquinha) crescem.
    let H = Math.min(HMAX, T * Math.pow(r, -.4) * Math.pow(f / .67, -.25)); if (H * r > LMAX) H = LMAX / r;
    const k = H / ch, z = Math.min(1.85, Math.max(1.3, 1.15 / H));
    const hv = HOVER[p.id] || { zh: z, fy: .5, ty: CY }, ancY = y0 + ch * hv.fy, ancCard = CY - H / 2 + H * hv.fy;
    // --ay: ponto de ancoragem no card (Default); --ty: posição dele no Hover; --hc: altura do produto no card.
    p.geo = '--w: ' + pct(nw * k) + '; --l: ' + pct(.5 - (x0 + cw / 2) * k) + '; --t: ' + pct(CY - (y0 + ch / 2) * k) + '; --ox: ' + pct((x0 + cw / 2) / nw) + '; --oy: ' + pct(ancY / nh) + '; --ay: ' + (Math.round(ancCard * 1000) / 1000) + '; --ty: ' + hv.ty + '; --fy: ' + hv.fy + '; --hc: ' + (Math.round(H * 1000) / 1000) + '; --z: ' + hv.zh;
    p.largo = r > .6;
    p.fw = nw; p.fh = nh;
  });
  prods.forEach(p => { p.idx = norm(p.nome + ' ' + p.termos); });
  const D = {
    WA, sabores, prods,
    cats: [{ id: 'sorvetes', nome: 'Sorvetes' }, { id: 'milkshakes', nome: 'Milkshakes' }, { id: 'acai', nome: 'Açaí' }, { id: 'sobremesas', nome: 'Sobremesas' }],
    linhas: LINHAS.map(l => ({ id: l.id, nome: l.nome })),
    perfis: PERFIS.map(p => ({ id: p.id, nome: p.nome })),
    carrossel: ['gelatto-cereja', 'morango', 'coco-maracuja', 'pistache', 'chocolate', 'baunilha', 'cherry-cheesecake', 'acai-power', 'limao', 'tiramisu', 'gelatto-cioccolato-nero', 'nutella-trufado', 'gelatto-pistacchio', 'amendoim-crocante', 'matcha-limao', 'gelatto-fiordilatte'],
  };

  function tudo(st, H, D) {
    var P = {}, S = {}; D.prods.forEach(function (p) { P[p.id] = p; }); D.sabores.forEach(function (s) { S[s.slug] = s; });
    var norm = function (v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };
    var tt = function (n) { return n === 1 ? '1 item' : n + ' itens'; };
    var cart = st.cart || [];
    var grupo = function (p, tipo) { return p.grupos.filter(function (g) { return g.tipo === tipo; })[0] || null; };
    var tamDe = function (p, id) { var g = grupo(p, 'tamanho'); return g && id ? g.opcoes.filter(function (o) { return o.id === id; })[0] || null : null; };
    var lista = function (a) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; };
    var compNomes = function (p, ids) { var g = grupo(p, 'complementos'); return (ids || []).map(function (id) { var o = g && g.opcoes.filter(function (x) { return x.id === id; })[0]; return o ? o.nome : id; }); };
    var detalhes = function (it) {
      var p = P[it.prod], out = [], t = tamDe(p, it.tam);
      if (t) out.push({ rot: 'Tamanho', val: t.nome + (t.det ? ' (' + t.det + ')' : '') });
      if (grupo(p, 'sabores')) out.push({ rot: it.sab.length > 1 ? 'Sabores' : 'Sabor', val: lista(it.sab.map(function (s) { return S[s] ? S[s].nome : s; })) });
      var c = compNomes(p, it.comp); if (c.length) out.push({ rot: grupo(p, 'complementos').titulo, val: lista(c) });
      return out;
    };
    var necessidade = function (p, c) {
      var g = grupo(p, 'sabores'); if (!g) return { min: 0, max: 0 };
      if (g.fixo) return { min: g.fixo.length, max: g.fixo.length, fixo: true };
      if (g.porTamanho) { var t = tamDe(p, c.tam); return t ? { min: t.bolas, max: t.bolas } : { min: 1, max: 0, semTam: true }; }
      if (g.livre) return { min: g.min || 1, max: 0, livre: true };
      return { min: g.min, max: g.max };
    };
    var faltas = function (p, c) {
      var f = []; if (grupo(p, 'tamanho') && !c.tam) f.push('o tamanho');
      var n = necessidade(p, c);
      if (grupo(p, 'sabores') && !n.fixo && !n.semTam && c.sab.length < n.min) { var k = n.min - c.sab.length; f.push(k + (k > 1 ? ' sabores' : ' sabor')); }
      if (n.semTam && grupo(p, 'sabores')) f.push('os sabores');
      return f;
    };
    var chave = function (it) { return [it.prod, it.tam || '', it.sab.slice().sort().join('+'), (it.comp || []).slice().sort().join('+')].join('|'); };
    var total = cart.reduce(function (s, i) { return s + i.qtd; }, 0);

    // Ações
    var abrirProduto = function (id, sabor, editId) {
      var p = P[id], g = grupo(p, 'sabores'); var sab = g && g.fixo ? g.fixo.slice() : [];
      if (sabor && g && !g.fixo && g.compat.indexOf(sabor) >= 0) sab = [sabor];
      H.set({ cfg: { prod: id, tam: null, sab: sab, comp: [], qtd: 1, editId: null, linha: 'todos', preset: sabor || null, inline: !!editId }, escolha: null, aberto: false, toast: null, detalhe: editId ? id : st.detalhe || null });
    };
    var novoCfg = function (id, sabor) { var p = P[id], g = grupo(p, 'sabores'); var sab = g && g.fixo ? g.fixo.slice() : []; if (sabor && g && !g.fixo && g.compat.indexOf(sabor) >= 0) sab = [sabor]; return { prod: id, tam: null, sab: sab, comp: [], qtd: 1, editId: null, linha: 'todos', preset: sabor || null, inline: true }; };
    var abrirDetalhe = function (id, sabor) { H.set({ detalhe: id, cfg: novoCfg(id, sabor), escolha: null, aberto: false, toast: null }); };
    var editar = function (it) { H.set({ cfg: { prod: it.prod, tam: it.tam, sab: it.sab.slice(), comp: (it.comp || []).slice(), qtd: it.qtd, editId: it.id, linha: 'todos', preset: null }, aberto: false }); };
    var salvar = function (c) {
      var item = { prod: c.prod, tam: c.tam || null, sab: c.sab.slice(), comp: c.comp.slice(), qtd: c.qtd };
      var novo = cart.filter(function (x) { return x.id !== c.editId; });
      var igual = novo.filter(function (x) { return chave(x) === chave(item); })[0], id;
      if (igual) { id = igual.id; novo = novo.map(function (x) { return x === igual ? Object.assign({}, x, { qtd: Math.min(99, x.qtd + item.qtd) }) : x; }); }
      else { id = 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1000); item.id = id; var pos = c.editId ? cart.map(function (x) { return x.id; }).indexOf(c.editId) : -1; if (pos >= 0) novo.splice(pos, 0, item); else novo.push(item); }
      H.set({ cart: novo, cfg: st.detalhe ? novoCfg(st.detalhe) : null, escolha: null, toast: id, ultimo: id, removido: null, aberto: !!c.editId });
      if (!c.editId) H.depois(function () { H.set({ toast: null }); }, 3600);
    };
    var muda = function (id, d) { return cart.map(function (x) { return x.id === id ? Object.assign({}, x, { qtd: Math.max(1, Math.min(99, x.qtd + d)) }) : x; }); };
    var remove = function (it) { H.set({ cart: cart.filter(function (x) { return x.id !== it.id; }), removido: P[it.prod].nome, antes: cart }); };

    // Carrinho
    var itens = cart.map(function (it) {
      var p = P[it.prod];
      return { nome: p.nome, foto: p.foto, fw: p.fw, fh: p.fh, semFoto: !!p.semFoto, comFoto: !p.semFoto, fundo: p.fundo, qtd: it.qtd, detTexto: detalhes(it).map(function (d) { return d.rot + ': ' + d.val; }).join('\n'), destaque: st.destaque === it.id ? ' gav__item--destaque' : '',
        um: it.qtd === 1, varios: it.qtd > 1, numCls: it.qtd % 2 ? 'pulsa-a' : 'pulsa-b',
        inc: function () { H.set({ cart: muda(it.id, 1) }); }, dec: function () { if (it.qtd > 1) H.set({ cart: muda(it.id, -1) }); else remove(it); },
        rem: function () { remove(it); }, editar: function () { editar(it); },
        rotuloMais: 'Mais um ' + p.nome, rotuloMenos: it.qtd > 1 ? 'Menos um ' + p.nome : 'Remover ' + p.nome, rotuloRem: 'Remover ' + p.nome + ' da lista', rotuloEditar: 'Editar ' + p.nome };
    });
    var msg = 'Olá, CreamCherry! Gostaria de uma cotação para os seguintes produtos:\n\n' + cart.map(function (it, k) {
      return (k + 1) + '. ' + P[it.prod].nome + '\n   • Quantidade: ' + it.qtd + detalhes(it).map(function (d) { return '\n   • ' + d.rot + ': ' + d.val; }).join('');
    }).join('\n') + '\n\nTotal: ' + tt(total) + '.\n\nPoderiam me informar os tamanhos, os valores e a disponibilidade?';
    var tp = null; var tid = st.toast || st.ultimo; cart.forEach(function (x) { if (x.id === tid) tp = x; });

    // Configurador
    var cfg = st.cfg, C = {};
    if (cfg && P[cfg.prod]) {
      var p = P[cfg.prod], gT = grupo(p, 'tamanho'), gS = grupo(p, 'sabores'), gC = grupo(p, 'complementos'), n = necessidade(p, cfg), f = faltas(p, cfg);
      var setC = function (o) { H.set({ cfg: Object.assign({}, cfg, o) }); };
      var lin = cfg.linha || 'todos';
      C = {
        cfgAberto: true, cfgCls: ' aberta', cfgNome: p.nome, cfgFoto: p.foto, cfgFw: p.fw, cfgFh: p.fh, cfgFundo: p.fundo, cfgComFoto: !p.semFoto, cfgSemFoto: !!p.semFoto,
        cfgEditando: !!cfg.editId, cfgNovo: !cfg.editId,
        temTam: !!gT, tamOpcoes: gT ? gT.opcoes.map(function (o) { var a = cfg.tam === o.id; return { nome: o.nome, det: o.det, temDet: !!o.det, cls: a ? ' opcao--ativa' : '', ativo: a ? 'true' : 'false',
          pick: function () { var t = o; var max = t.bolas || (gS && gS.porTamanho ? 0 : 99); var sab = gS && gS.porTamanho ? cfg.sab.slice(0, t.bolas) : cfg.sab; setC({ tam: o.id, sab: sab }); } }; }) : [],
        tamOk: !gT || !!cfg.tam,
        temSab: !!gS && !gS.fixo, sabFixo: !!gS && !!gS.fixo, sabFixoNome: gS && gS.fixo ? gS.fixo.map(function (s) { return S[s].nome; }).join(', ') : '', sabFixoFoto: gS && gS.fixo ? S[gS.fixo[0]].foto : '',
        sabTitulo: gS ? gS.titulo : '',
        sabRegra: !gS || gS.fixo ? '' : n.livre ? 'Escolha um ou mais' : n.semTam ? 'Escolha o tamanho para liberar os sabores' : (n.min === n.max ? 'Escolha ' + n.max + (n.max > 1 ? ' sabores' : ' sabor') : 'Escolha de ' + n.min + ' a ' + n.max + ' sabores'),
        sabConta: gS && !gS.fixo ? (n.livre ? (cfg.sab.length === 1 ? '1 escolhido' : cfg.sab.length + ' escolhidos') : cfg.sab.length + ' de ' + (n.semTam ? '—' : n.max)) : '',
        sabOk: !gS || !!gS.fixo || (!n.semTam && cfg.sab.length >= n.min),
        sabBloq: !!n.semTam,
        linhasSab: [{ id: 'todos', nome: 'Todas' }].concat(D.linhas).map(function (l) { var a = lin === l.id; return { nome: l.nome, cls: a ? ' cchip--ativo' : '', ativo: a ? 'true' : 'false', pick: function () { setC({ linha: l.id }); } }; }),
        sabOpcoes: gS && !gS.fixo ? gS.compat.map(function (s) { return S[s]; }).filter(function (s) { return lin === 'todos' || s.linha === lin; }).map(function (s) {
          var sel = cfg.sab.indexOf(s.slug) >= 0, cheio = !sel && !n.livre && (n.semTam || cfg.sab.length >= n.max);
          return { nome: s.nome, foto: s.foto, fundo: s.fundo, linha: s.linhaNome, sel: sel, cls: (sel ? ' sabor-op--sel' : '') + (cheio ? ' sabor-op--cheio' : ''), marcado: sel ? 'true' : 'false', ordem: sel ? cfg.sab.indexOf(s.slug) + 1 : '',
            pick: function () { if (sel) setC({ sab: cfg.sab.filter(function (x) { return x !== s.slug; }) }); else if (!cheio) setC({ sab: cfg.sab.concat([s.slug]) }); else if (n.max === 1) setC({ sab: [s.slug] }); } };
        }) : [],
        temComp: !!gC, compTitulo: gC ? gC.titulo : '', compRegra: gC ? (gC.max === 1 ? 'Opcional · escolha 1' : 'Opcional · até ' + gC.max) : '', compConta: gC ? cfg.comp.length + ' de ' + gC.max : '',
        compOpcoes: gC ? gC.opcoes.map(function (o) { var sel = cfg.comp.indexOf(o.id) >= 0, cheio = !sel && cfg.comp.length >= gC.max;
          return { nome: o.nome, cls: (sel ? ' opcao--ativa' : '') + (cheio ? ' opcao--cheia' : ''), ativo: sel ? 'true' : 'false',
            pick: function () { if (sel) setC({ comp: cfg.comp.filter(function (x) { return x !== o.id; }) }); else if (!cheio) setC({ comp: cfg.comp.concat([o.id]) }); else if (gC.max === 1) setC({ comp: [o.id] }); } }; }) : [],
        cfgQtd: cfg.qtd, cfgNumCls: cfg.qtd % 2 ? 'pulsa-a' : 'pulsa-b',
        cfgMais: function () { setC({ qtd: Math.min(99, cfg.qtd + 1) }); }, cfgMenos: function () { setC({ qtd: Math.max(1, cfg.qtd - 1) }); },
        cfgPronto: f.length === 0, cfgIncompleto: f.length > 0, cfgFalta: f.length ? 'Falta escolher ' + lista(f) + '.' : '',
        cfgBotao: cfg.editId ? 'Salvar alterações' : 'Adicionar ao carrinho', cfgBotaoCls: f.length ? ' cfg__add--off' : '', cfgIncompletoTxt: f.length ? 'true' : 'false', sabBloqCls: n.semTam ? ' sabores-op--bloq' : '',
        cfgAdd: function () { if (!f.length) salvar(cfg); },
        cfgResumo: f.length ? '' : detalhes({ prod: cfg.prod, tam: cfg.tam, sab: cfg.sab, comp: cfg.comp }).map(function (d) { return d.val; }).join(' · '),
      };
    } else { C = { cfgAberto: false, cfgCls: '', tamOpcoes: [], sabOpcoes: [], compOpcoes: [], linhasSab: [] }; }
    C.cfgOculto = C.cfgAberto ? 'false' : 'true';
    C.cfgFechar = function () { H.set({ cfg: st.detalhe ? novoCfg(st.detalhe) : null, escolha: null }); };

    // Escolha de produto a partir de um sabor (Home e seção de sabores)
    var esc = st.escolha, E = { escAberto: false };
    if (esc && S[esc.sabor]) {
      var s0 = S[esc.sabor];
      E = { escAberto: true, escNome: s0.nome, escFoto: s0.foto, escFundo: s0.fundo,
        escProdutos: D.prods.filter(function (p) { var g = grupo(p, 'sabores'); return g && g.compat.indexOf(s0.slug) >= 0; }).map(function (p) {
          return { nome: p.nome, foto: p.foto, fw: p.fw, fh: p.fh, comFoto: !p.semFoto, semFoto: !!p.semFoto, fundo: p.fundo, regra: (function () { var g = grupo(p, 'sabores'); if (g.fixo) return 'Sabor definido'; if (g.livre) return 'Um ou mais sabores'; if (g.porTamanho) { var t = grupo(p, 'tamanho'); return t.opcoes[0].det + ' a ' + t.opcoes[t.opcoes.length - 1].det; } return g.min === g.max ? g.max + (g.max > 1 ? ' sabores' : ' sabor') : 'até ' + g.max + ' sabores'; })(),
            pick: function () { abrirProduto(p.id, s0.slug); } }; }) };
    }
    if (C.cfgAberto) E.escAberto = false;
    var painelAberto = !!((C.cfgAberto && !(cfg && cfg.inline)) || E.escAberto);
    var emLinha = !!(C.cfgAberto && cfg && cfg.inline);

    // Cardápio de produtos: busca por produto e por sabor
    var q = st.q || '', nq = norm(q), termos = nq ? nq.split(/\s+/) : [], cat = st.cat || 'todos';
    var sabAchados = termos.length ? D.sabores.filter(function (s) { return termos.every(function (t) { return s.idx.indexOf(t) >= 0; }); }) : [];
    var compativel = function (p) { var g = grupo(p, 'sabores'); return g && sabAchados.some(function (s) { return g.compat.indexOf(s.slug) >= 0; }); };
    var prodLista = D.prods.filter(function (p) { return (cat === 'todos' || p.cat === cat) && (!termos.length || termos.every(function (t) { return p.idx.indexOf(t) >= 0; }) || compativel(p)); });
    var sabNome = termos.length ? D.sabores.filter(function (s) { var n = norm(s.nome); return termos.every(function (x) { return n.indexOf(x) >= 0; }); }) : [];
    var sabFoco = sabNome.length ? sabNome : sabAchados;
    var presetBusca = sabFoco.length === 1 ? sabFoco[0].slug : null;
    var linS = st.linhaS || 'todos', perS = st.perfilS || null;

    // Home: sabores populares e favoritos
    var ordem = D.carrossel.map(function (s) { return S[s]; }).filter(Boolean);
    var R = {
      p1i: st.p1i || 0, p2i: st.p2i || 0,
      p1Itens: ordem.map(function (s, k) { return { nome: s.nome, fundo: s.fundo, foto: s.foto, alt: 'Bola de sorvete ' + s.nome, borda: (k === (st.p1i || 0) || k === (st.p1i || 0) + 5) ? ' sabor--borda' : '', tem: false, qtd: 0, cls: '', rotulo: 'Escolher um produto com ' + s.nome, add: function () { H.set({ escolha: { sabor: s.slug }, cfg: null, aberto: false }); } }; }),
      m_acai_power: { add: function () { abrirProduto('acai'); }, tem: false, qtd: 0, cls: '' },
      m_milkshake: { add: function () { abrirProduto('milkshake'); }, tem: false, qtd: 0, cls: '' },
      p1Ant: function () { H.set({ p1i: Math.max(0, (st.p1i || 0) - 1) }); }, p1Prox: function () { H.set({ p1i: Math.min(ordem.length - 6, (st.p1i || 0) + 1) }); },
      p2Ant: function () { H.set({ p2i: Math.max(0, (st.p2i || 0) - 1) }); }, p2Prox: function () { H.set({ p2i: Math.min(9, (st.p2i || 0) + 1) }); },

      // Carrinho
      itens: itens, total: total, totalTexto: tt(total), temItens: total > 0, vazio: total === 0 && !st.removido,
      rotuloCarrinho: total ? 'Abrir lista, ' + tt(total) : 'Abrir lista, vazia', contadorCls: total % 2 ? ' pulsa-a' : ' pulsa-b',
      confirmar: !!st.confirmar, semConfirmar: !st.confirmar, verMsg: !!st.verMsg, naoVerMsg: !st.verMsg, verMsgTxt: st.verMsg ? 'true' : 'false',
      rotuloMsg: st.verMsg ? 'Ocultar a mensagem' : 'Ver a mensagem que será enviada',
      mensagem: msg, waHref: 'https://wa.me/' + D.WA + '?text=' + encodeURIComponent(msg),
      msgItens: cart.map(function (it, k) { return { n: k + 1, nome: P[it.prod].nome, qtd: it.qtd, detTexto: ['Quantidade: ' + it.qtd].concat(detalhes(it).map(function (d) { return d.rot + ': ' + d.val; })).join('\n') }; }),
      removido: !!st.removido, removidoNome: st.removido || '',
      temToast: !!st.toast, avisoCls: st.toast ? ' aviso--visivel' : '', toastNome: tp ? P[tp.prod].nome : '', toastFoto: tp ? P[tp.prod].foto : '', toastFw: tp ? P[tp.prod].fw : 1, toastFh: tp ? P[tp.prod].fh : 1, toastFundo: tp ? P[tp.prod].fundo : '#fff',
      toastResumo: tp ? detalhes(tp).map(function (d) { return d.val; }).join(' · ') : '',
      aberto: !!st.aberto, gavCls: st.aberto ? ' aberta' : '', gavOculto: st.aberto ? 'false' : 'true',
      sugestoes: D.prods.slice(0, 3).map(function (p) { return { nome: p.nome, foto: p.foto, fw: p.fw, fh: p.fh, fundo: p.fundo, add: function () { abrirProduto(p.id); }, rotulo: 'Montar ' + p.nome }; }),
      abrir: function () { H.set({ aberto: true, toast: null, cfg: null, escolha: null }); },
      fechar: function () { H.set({ aberto: false, confirmar: false, removido: null }); },
      pedirLimpar: function () { H.set({ confirmar: true }); }, cancelarLimpar: function () { H.set({ confirmar: false }); },
      limparTudo: function () { H.set({ cart: [], confirmar: false, verMsg: false, removido: null }); },
      alternarMsg: function () { H.set({ verMsg: !st.verMsg }); }, desfazer: function () { H.set({ cart: st.antes || cart, removido: null }); },

      // Painéis (configurador e escolha)
      painelCls: painelAberto ? ' aberta' : '', painelOculto: painelAberto ? 'false' : 'true', fundoPainelCls: painelAberto ? ' aberta' : '',

      // Cardápio
      q: q, temQ: !!q,
      buscar: function (e) { H.set({ q: e && e.target ? String(e.target.value).slice(0, 60) : '' }); }, limparBusca: function () { H.set({ q: '' }); },
      chipsCat: [{ id: 'todos', nome: 'Todos' }].concat(D.cats).map(function (c) { var a = cat === c.id, nn = c.id === 'todos' ? D.prods.length : D.prods.filter(function (p) { return p.cat === c.id; }).length; return { nome: c.nome, n: nn, temN: true, cls: a ? ' cchip--ativo' : '', ativo: a ? 'true' : 'false', pick: function () { H.set({ cat: c.id }); } }; }),
      pItens: prodLista.map(function (p, i) { return { href: '?produto=' + p.id, nome: p.nome, foto: p.foto, fw: p.fw, fh: p.fh, comFoto: !p.semFoto, semFoto: !!p.semFoto, cobre: p.largo ? ' pcard--largo' : '', geo: p.geo, fundo: p.fundo, k: i % 4, estado: (st.pEstados && st.pEstados[p.id]) || '',
        rotulo: 'Ver detalhes de ' + p.nome, rotuloRapido: 'Montar ' + p.nome + (presetBusca ? ' com ' + S[presetBusca].nome : '') + ' agora', abrir: function () { abrirDetalhe(p.id, presetBusca); }, rapido: function () { abrirProduto(p.id, presetBusca); } }; }),
      pConta: prodLista.length === 1 ? '1 produto.' : prodLista.length + ' produtos.',
      temSabBusca: sabFoco.length > 0, sabBuscaTexto: sabFoco.length === 1 ? 'Produtos que podem levar ' + sabFoco[0].nome + '. O sabor já vem marcado ao montar.' : sabFoco.length > 1 ? 'Produtos compatíveis com ' + sabFoco.length + ' sabores encontrados.' : '',
      pVazio: prodLista.length === 0, pTem: prodLista.length > 0,
      temFiltro: cat !== 'todos' || !!q, limparFiltros: function () { H.set({ q: '', cat: 'todos' }); },
      chipsLinhaS: [{ id: 'todos', nome: 'Todas as linhas' }].concat(D.linhas).map(function (l) { var a = linS === l.id; return { nome: l.nome, n: l.id === 'todos' ? D.sabores.length : D.sabores.filter(function (s) { return s.linha === l.id; }).length, temN: true, cls: a ? ' cchip--ativo' : '', ativo: a ? 'true' : 'false', pick: function () { H.set({ linhaS: l.id }); } }; }),
      chipsHumor: D.perfis.map(function (h) { var a = perS === h.id; return { nome: h.nome, n: D.sabores.filter(function (s) { return s.perfis.indexOf(h.id) >= 0; }).length, temN: true, cls: a ? ' cchip--ativo' : '', ativo: a ? 'true' : 'false', pick: function () { H.set({ perfilS: a ? null : h.id }); } }; }),
      sItens: D.sabores.filter(function (s) { return (linS === 'todos' || s.linha === linS) && (!perS || s.perfis.indexOf(perS) >= 0); }).map(function (s, i) { return { ficha: D.raiz + 'pages/sabores/' + s.slug + '.html', nome: s.nome, foto: s.foto, fundo: s.fundo, linha: s.linhaNome, k: i % 8, rotulo: 'Escolher um produto com ' + s.nome, pick: function () { H.set({ escolha: { sabor: s.slug }, cfg: null }); } }; }),
    };
    var dp = st.detalhe ? P[st.detalhe] : null, Dt = { emDetalhe: !!dp, emCatalogo: !dp, cfgEmLinha: emLinha, cfgEditandoFora: !!(dp && cfg && !cfg.inline) };
    if (dp) {
      var gT2 = grupo(dp, 'tamanho'), gS2 = grupo(dp, 'sabores'), gC2 = grupo(dp, 'complementos');
      var catN = (D.cats.filter(function (c) { return c.id === dp.cat; })[0] || {}).nome || '';
      Dt = Object.assign(Dt, {
        detNome: dp.nome, detCat: catN, detDesc: dp.desc || '', detFoto: dp.foto, detFw: dp.fw, detFh: dp.fh, detFundo: dp.fundo, detComFoto: !dp.semFoto, detSemFoto: !!dp.semFoto, detCobre: dp.cobre ? ' det__foto--fundo-proprio' : '',
        detApres: gT2 ? gT2.opcoes.map(function (o) { return o.nome + (o.det ? ' · ' + o.det : ''); }).join('  /  ') : 'Tamanhos e valores informados na cotação',
        detInds: [
          gS2 ? { val: gS2.fixo ? '1' : String(gS2.compat.length), rot: gS2.fixo ? 'sabor definido' : 'sabores compatíveis' } : null,
          gT2 ? { val: String(gT2.opcoes.length), rot: gT2.opcoes.length > 1 ? 'tamanhos' : 'tamanho' } : null,
          gC2 ? { val: 'até ' + gC2.max, rot: gC2.titulo.toLowerCase() } : null,
        ].filter(Boolean),
        detTags: (dp.tags || []).map(function (x) { return { nome: x }; }),
        detRegras: [gT2 ? 'Tamanho: obrigatório, escolha 1.' : null,
          gS2 && gS2.livre ? 'Sabores: escolha um ou mais entre os do cardápio.' : gS2 && !gS2.fixo ? (gS2.porTamanho ? 'Sabores: a quantidade acompanha o tamanho.' : (gS2.min === gS2.max ? 'Sabor: escolha ' + gS2.max + '.' : 'Sabores: de ' + gS2.min + ' a ' + gS2.max + '.')) : null,
          gS2 && gS2.fixo ? 'Sabor: Açaí Power, já definido.' : null,
          gC2 ? gC2.titulo + ': opcional, até ' + gC2.max + '.' : null, 'Tamanho, valores e disponibilidade: a equipe informa na cotação pelo WhatsApp.'].filter(Boolean).map(function (x) { return { txt: x }; }),
        voltar: function () { H.set({ detalhe: null, cfg: null }); },
        compartilhar: function () { if (H.compartilhar) H.compartilhar(dp); H.set({ compartilhado: true }); }, compartilhado: !!st.compartilhado, naoCompartilhado: !st.compartilhado,
      });
    }
    return Object.assign(R, C, E, Dt);
  }

  return { D, tudo };
};
