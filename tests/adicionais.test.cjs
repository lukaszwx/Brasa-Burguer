const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
function carregar(arquivo,dependencias={}){const contexto={exports:{},require:n=>dependencias[n]||{}};vm.createContext(contexto);vm.runInContext(ts.transpileModule(fs.readFileSync(arquivo,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,contexto);return contexto.exports}
const imagens=carregar('lib/imagens-ingredientes.ts'),{completarAdicionais}=carregar('lib/adicionais-hamburguer.ts',{'./imagens-ingredientes':imagens});
const base={categorias:[{id:'b',nome:'Burgers'},{id:'d',nome:'Bebidas'}],produtos:[{id:'a',nome:'Clássico',categoriaId:'b'},{id:'z',nome:'Bacon',categoriaId:'b'},{id:'agua',nome:'Água',categoriaId:'d'}],ingredientes:[{id:'original',produtoId:'a',nome:'Queijo',incluida:1,maxima:4,precoExtraCentavos:350}],grupos:[],vinculos:[]};
const resultado=completarAdicionais(base);
for(const id of ['a','z']){const lista=resultado.ingredientes.filter(i=>i.produtoId===id);assert.equal(lista.length,13);assert(lista.every(i=>i.imagem));assert.equal(new Set(lista.map(i=>i.id)).size,13)}
assert.equal(resultado.ingredientes.find(i=>i.id==='original').precoExtraCentavos,350);
assert.equal(resultado.ingredientes.filter(i=>i.produtoId==='agua').length,0);
assert.equal(completarAdicionais(resultado).ingredientes.length,26);
assert.equal(base.ingredientes.length,1);
const tipos=carregar('lib/tipos.ts'),regras=carregar('lib/regras.ts',{'./tipos':tipos});resultado.configuracao=tipos.configuracaoPadrao;resultado.produtos[1]={...resultado.produtos[1],precoCentavos:2490,disponibilidade:'ativo'};
const carne=resultado.ingredientes.find(i=>i.produtoId==='z'&&i.nome==='Carne bovina');const pedido=regras.calcularPedido(resultado,[{produtoId:'z',quantidade:1,removidos:[],opcoes:{},quantidadesIngredientes:{[carne.id]:2},observacao:''}],'retirada');assert.equal(pedido.total,4090);
console.log('OK: 13 adicionais por hambúrguer, bebidas excluídas, configurações preservadas e preço validado no servidor.');

assert.equal(carne.id,'z-extra-carne');
const legado=completarAdicionais({...base,ingredientes:[{id:'antigo',produtoId:'z',nome:'Nome personalizado',imagem:'/cardapio/ingredientes/carne.png',incluida:0,maxima:2,precoExtraCentavos:900}]});assert.equal(legado.ingredientes.filter(i=>i.produtoId==='z').length,13);assert.equal(legado.ingredientes.find(i=>i.id==='antigo').precoExtraCentavos,900);

const semCarne=completarAdicionais({...base,disponibilidadeAdicionais:{carne:false},grupos:[{id:'g',nome:'Extras',opcoes:[{id:'o',nome:'Carne extra',disponivel:true}]}]});const adicionalCarne=semCarne.ingredientes.find(i=>i.produtoId==='z'&&i.nome==='Carne bovina');assert.equal(adicionalCarne.disponivel,false);assert.equal(adicionalCarne.id,'z-extra-carne');assert.equal(completarAdicionais({...base,disponibilidadeAdicionais:{carne:true}}).ingredientes.find(i=>i.produtoId==='z'&&i.nome==='Carne bovina').disponivel,true);
resultado.ingredientes.find(i=>i.id===carne.id).disponivel=false;assert.throws(()=>regras.calcularPedido(resultado,[{produtoId:'z',quantidade:1,removidos:[],opcoes:{},quantidadesIngredientes:{[carne.id]:1},observacao:''}],'retirada'),/indisponível/);assert.equal(regras.calcularPedido(resultado,[{produtoId:'z',quantidade:1,removidos:[],opcoes:{},quantidadesIngredientes:{[carne.id]:0},observacao:''}],'retirada').total,2490);
console.log('OK: estoque global respeitado; servidor bloqueia adicional indisponível e permite removê-lo.');

assert.equal(semCarne.grupos[0].opcoes[0].disponivel,false);assert.equal(completarAdicionais({...base,disponibilidadeAdicionais:{carne:false},grupos:[{id:'g',opcoes:[{nome:'Carne extra',disponivel:true}]}]},false).grupos[0].opcoes[0].disponivel,true);
