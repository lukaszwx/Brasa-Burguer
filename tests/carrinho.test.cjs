const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const elementos={},salvos={};const elemento=id=>elementos[id]||(elementos[id]={value:'retirada',style:{},addEventListener(){},focus(){}});
const contexto={document:{getElementById:elemento,querySelector:elemento,addEventListener(){}},localStorage:{getItem:chave=>salvos[chave]||null,setItem:(chave,valor)=>salvos[chave]=valor},setTimeout,clearTimeout,Intl,URLSearchParams,location:{search:''},structuredClone};vm.createContext(contexto);
const codigo=fs.readFileSync('public/cardapio/cardapio.js','utf8').replace(/^carregarCatalogo\(\);/m,'');vm.runInContext(codigo,contexto);
vm.runInContext(`catalogo={categorias:[{id:'c',nome:'Burgers'}],produtos:[{id:'p',nome:'<script>teste</script>',descricao:'',precoCentavos:2490,categoriaId:'c',disponibilidade:'ativo'}],ingredientes:[],grupos:[{id:'g',nome:'Extras',minimo:0,maximo:2,opcoes:[{id:'b',nome:'Bacon',precoCentavos:400,limite:2,disponivel:true}]}],vinculos:[{produtoId:'p',grupoId:'g'}],configuracao:{taxaEntregaCentavos:500,pedidoMinimoCentavos:0}};itens=[{produtoId:'p',quantidade:2,removidos:[],opcoes:{b:1},observacao:''}];desenharProdutos();desenharCarrinho();`,contexto);
assert.equal(elementos.total.textContent,'R$ 57,80');assert.equal(elementos.count.textContent,2);assert(elementos.products.innerHTML.includes('&lt;script&gt;'));assert.equal(JSON.parse(salvos['brasa-itens'])[0].opcoes.b,1);
elementos.delivery.value='entrega';vm.runInContext('desenharCarrinho()',contexto);assert.equal(elementos.total.textContent,'R$ 62,80');
vm.runInContext('catalogo.grupos[0].opcoes[0].disponivel=false;desenharCarrinho()',contexto);assert.equal(elementos.checkout.disabled,true);assert(elementos.items.innerHTML.includes('Um adicional mudou'));
const iguais=vm.runInContext(`assinatura({produtoId:'p',removidos:['b','a'],opcoes:{x:1,y:2},observacao:''})===assinatura({produtoId:'p',removidos:['a','b'],opcoes:{y:2,x:1},observacao:''})`,contexto);assert.equal(iguais,true);
const diferentes=vm.runInContext(`assinatura({produtoId:'p',removidos:[],opcoes:{x:1},observacao:''})!==assinatura({produtoId:'p',removidos:[],opcoes:{x:2},observacao:''})`,contexto);assert.equal(diferentes,true);
console.log('OK: persistência, preços de adicionais, taxa, HTML escapado, indisponibilidade e separação de personalizações.');

let destino='';contexto.location.assign=url=>destino=url;vm.runInContext('irParaCarrinho()',contexto);assert.equal(destino,'/carrinho');
assert.equal(elementos['quantidade-carrinho-mobile'].textContent,'2 itens');assert.equal(elementos['total-carrinho-mobile'].textContent,elementos.total.textContent);
assert(!fs.readFileSync('public/cardapio/index.html','utf8').includes('href="/admin"'));
console.log('OK: navegação para carrinho, resumo mobile e ausência de link administrativo.');

const miniatura=vm.runInContext(`imagemIngrediente({nome:'Alface',imagem:'/cardapio/ingredientes/alface.png'},0)`,contexto);assert(miniatura.includes('alface-v1-96.webp'));assert(miniatura.includes('192.webp 192w'));assert(miniatura.includes('loading="eager"'));assert(miniatura.includes('decoding="async"'));assert(!miniatura.includes('alface.png'));
assert(vm.runInContext(`imagemIngrediente({nome:'Alface',imagem:'/cardapio/ingredientes/alface-v1-192.webp'},8)`,contexto).includes('loading="lazy"'));
assert.equal(vm.runInContext(`miniaturaOtimizada('/api/imagens/ingrediente-do-cliente.png')`,contexto),null);
console.log('OK: arquivos legados usam miniaturas WebP responsivas; imagens próprias mantidas.');

// O catálogo também pode conter dados legados/importados: escapar atributos e restringir URLs.
vm.runInContext(`catalogo.produtos[0].id='p" onerror="alert(1)';catalogo.produtos[0].imagem='javascript:alert(1)';desenharProdutos()`,contexto);
assert(elementos.products.innerHTML.includes('p&quot; onerror=&quot;alert(1)'));
assert(!elementos.products.innerHTML.includes('src="javascript:'));
assert(!elementos.products.innerHTML.includes('data-produto="p" onerror='));
assert(vm.runInContext(`controleQuantidade('opcao','x" onclick="alert(1)','<img src=x onerror=alert(1)>',1)`,contexto).includes('&lt;img'));
console.log('OK: atributos HTML, quantidades e URLs não confiáveis escapados/restritos.');
