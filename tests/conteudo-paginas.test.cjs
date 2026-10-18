const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/cardapio/index.html','utf8');
for(const arquivo of ['app/page.tsx','app/carrinho/page.tsx']){
 const fonte=fs.readFileSync(arquivo,'utf8');const expressao=fonte.match(/conteudo=html\.match\((\/[\s\S]*?\/)(?=\))/)[1];const extrair=new Function('html',`return html.match(${expressao})?.[1]||''`);
 for(const variante of [html,html.replace(/<body[^>]*>/,'<body>'),html.replace(/<body[^>]*>/,'<body class="teste" data-pagina="cardapio">')]){
 const conteudo=extrair(variante);assert(conteudo.includes('id="products"'),arquivo+' precisa renderizar produtos');assert(conteudo.includes('id="order"'),arquivo+' precisa renderizar formulário');assert(conteudo.includes('id="personalizar"'),arquivo+' precisa renderizar personalização');
 }
}
console.log('OK: conteúdo real do cardápio e carrinho renderizado com e sem atributos no body.');
