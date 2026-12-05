const fs = require('node:fs');
const assert = require('node:assert/strict');
const ts = require('typescript');
const vm = require('node:vm');

const html = fs.readFileSync('public/cardapio/index.html', 'utf8');
const fonte = fs.readFileSync('lib/cardapio-template.ts', 'utf8');
const contexto = {exports: {}, require: nome => nome === 'server-only' ? {} : require(nome)};
vm.runInNewContext(ts.transpileModule(fonte, {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, contexto);
const {extrairTemplateCardapio} = contexto.exports;

for (const arquivo of ['app/page.tsx', 'app/carrinho/page.tsx']) {
  assert.match(fs.readFileSync(arquivo,'utf8'), /carregarTemplateCardapio\(\)/);
}
for (const variante of [html, html.replace(/<body[^>]*>/,'<body>'), html.replace(/<body[^>]*>/,'<body data-pagina="cardapio">')]) {
  const {conteudo} = extrairTemplateCardapio(variante);
  for (const id of ['products','order','personalizar']) assert(conteudo.includes('id="' + id + '"'));
  assert(!conteudo.includes('<script'));
}
