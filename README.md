# CreamCherry Sobremesas

Site estático (HTML, CSS e JavaScript, sem framework) publicado pelo GitHub Pages em <https://www.creamcherry.com.br>.

## Desenvolvimento

Requer Node.js 18 ou superior. O site publicado não tem dependências.

```bash
npm run build    # gera as páginas, o CSS, o índice da busca e o sitemap a partir de _src/
npm run serve    # servidor local em http://localhost:4173
npm run check    # build e validação estática (caminhos, âncoras, catálogo e regras editoriais)
```

As páginas HTML, `css/site.css`, `js/busca-indice.json`, `js/loja-dados.js`, `sitemap.xml` e `robots.txt` são gerados: edite `_src/`, `js/catalog-data.js` ou `js/config.js` e rode o build.

| Pasta | Conteúdo |
| --- | --- |
| `_src/` | Páginas, estilos e componentes; `_src/loja/`: cardápio por produtos, montagem e carrinho para cotação (dados, regras e modelos de tela) |
| `js/` | Scripts, catálogo, configuração e índice da busca |
| `images/`, `fonts/` | Imagens otimizadas e fontes (SIL OFL 1.1, textos em `fonts/`) |
| `tools/`, `scripts/` | Gerador, servidor local, imagens e testes (não publicados no site) |

Os originais das imagens e a documentação interna não fazem parte deste repositório. Testes de navegador: dependências em `tools/qa/` (`npm install` nessa pasta) e `node tools/qa/e2e.cjs`; jornada do cardápio ao WhatsApp em `node tools/qa/jornada.cjs`.
