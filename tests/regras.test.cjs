const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),ts=require('typescript');
function carregar(caminho,dependencias={}){const codigo=ts.transpileModule(fs.readFileSync(caminho,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const contexto={exports:{},require:nome=>dependencias[nome]||{},Intl,Date,Set,URL};vm.createContext(contexto);vm.runInContext(codigo,contexto);return contexto.exports;}
const tipos=carregar('lib/tipos.ts'),pagamentos=carregar('lib/pagamentos.ts'),regras=carregar('lib/regras.ts',{'./tipos':tipos,'./pagamentos':pagamentos});
const config={...tipos.configuracaoPadrao,whatsapp:'5586999999999',taxaEntregaCentavos:500};
const catalogo={configuracao:config,produtos:[{id:'p',nome:'Burger',precoCentavos:2490,disponibilidade:'ativo'}],ingredientes:[{id:'cebola',produtoId:'p',nome:'Cebola'}],vinculos:[{produtoId:'p',grupoId:'extras'},{produtoId:'p',grupoId:'ponto'}],grupos:[{id:'extras',nome:'Extras',minimo:0,maximo:3,opcoes:[{id:'bacon',nome:'Bacon',precoCentavos:400,limite:2,disponivel:true},{id:'carne',nome:'Carne extra',precoCentavos:800,limite:1,disponivel:true}]},{id:'ponto',nome:'Ponto da carne',minimo:1,maximo:1,opcoes:[{id:'medio',nome:'Ao ponto',precoCentavos:0,limite:1,disponivel:true}]}]};
const item={produtoId:'p',quantidade:2,removidos:['cebola'],opcoes:{bacon:2,carne:1,medio:1},observacao:''};
const pedido=regras.calcularPedido(catalogo,[item],'entrega');assert.equal(pedido.subtotal,8180);assert.equal(pedido.total,8680);assert.equal(pedido.linhas[0].removidos[0],'Cebola');
for(const invalido of [{...item,opcoes:{bacon:3,medio:1}},{...item,opcoes:{}},{...item,removidos:['tomate']},{...item,removidos:['cebola','cebola']},{...item,quantidade:0},{...item,quantidade:-1},{...item,quantidade:1.5},{...item,opcoes:{medio:1,inventado:1}}])assert.throws(()=>regras.calcularPedido(catalogo,[invalido],'retirada'));
assert.throws(()=>regras.calcularPedido({...catalogo,produtos:[{...catalogo.produtos[0],disponibilidade:'esgotado'}]},[item],'retirada'));
assert.throws(()=>regras.calcularPedido({...catalogo,configuracao:{...config,entrega:false}},[item],'entrega'));
const horario={...config,horarios:[{dia:1,inicio:'18:00',fim:'02:00'}]};assert.equal(regras.estaAberto(horario,new Date('2026-10-12T22:00:00Z')),true);assert.equal(regras.estaAberto(horario,new Date('2026-10-13T04:00:00Z')),true);assert.equal(regras.estaAberto(horario,new Date('2026-10-13T05:00:00Z')),false);assert.equal(regras.estaAberto(horario,new Date('2026-10-12T20:00:00Z')),false);
assert.equal(regras.validarConfiguracao(config).nome,'Brasa Burger');assert.throws(()=>regras.validarConfiguracao({...config,whatsapp:'123'}));assert.throws(()=>regras.validarConfiguracao({...config,taxaEntregaCentavos:-1}));assert.throws(()=>regras.validarConfiguracao({...config,horarios:[{dia:0,inicio:'18:00',fim:'18:00'}]}));
assert.throws(()=>regras.validarGrupo({nome:'Obrigatório',minimo:2,maximo:2,opcoes:[{id:'a',nome:'A',precoCentavos:0,limite:1,disponivel:true}]}));
console.log('OK: preço por unidade, taxa, escolhas obrigatórias, limites, indisponibilidade, ingredientes e horários noturnos.');

const personalizado={...catalogo,ingredientes:[{id:'queijo',produtoId:'p',nome:'Queijo',incluida:2,maxima:4,precoExtraCentavos:300}]};
const base={...item,removidos:[],opcoes:{medio:1},quantidade:1};
const calcular=quantidade=>regras.calcularPedido(personalizado,[{...base,quantidadesIngredientes:{queijo:quantidade}}],'retirada').linhas[0];
assert.equal(calcular(4).precoUnitario,3090);
assert.equal(calcular(2).precoUnitario,2490);
assert.equal(calcular(1).precoUnitario,2490);
assert.equal(calcular(1).ingredientesReduzidos[0].quantidade,1);
assert.equal(calcular(0).removidos[0],'Queijo');
for(const quantidade of [-1,5,1.5])assert.throws(()=>calcular(quantidade));
assert.throws(()=>regras.calcularPedido(personalizado,[{...base,quantidadesIngredientes:{inventado:1}}],'retirada'));
console.log('OK: extras por ingrediente, remoção sem desconto, redução parcial e limites.');

assert.throws(()=>regras.validarConfiguracao({...config,googleAnalyticsId:'<script>'}));
assert.throws(()=>regras.validarConfiguracao({...config,prazoRetiradaMin:30,prazoRetiradaMax:20}));
assert.equal(regras.validarConfiguracao({...config,googleAnalyticsId:'G-TESTE12345',prazoRetiradaMin:20,prazoRetiradaMax:35}).prazoRetiradaMax,35);
const avaliacao={autor:'Cliente real',nota:5,texto:'Avaliação recebida',fonteUrl:'https://example.test/avaliacao',data:'2026-10-01',autorizada:true};
assert.equal(regras.validarConfiguracao({...config,avaliacoes:[avaliacao]}).avaliacoes.length,1);
for(const invalida of [{...avaliacao,autorizada:false},{...avaliacao,fonteUrl:'javascript:alert(1)'},{...avaliacao,data:'2026-02-30'},{...avaliacao,nota:6}])assert.throws(()=>regras.validarConfiguracao({...config,avaliacoes:[invalida]}));
console.log('OK: GA4, prazos e avaliações com fonte, data válida e autorização.');

assert.equal(pagamentos.selecionarPagamento(undefined,'',null,3500),null);
assert.equal(pagamentos.selecionarPagamento(['dinheiro'],'dinheiro',5000,3500).estado,'pendente');
assert.throws(()=>pagamentos.selecionarPagamento(['dinheiro'],'pix_manual',null,3500),/disponível/);
assert.throws(()=>pagamentos.selecionarPagamento(['dinheiro'],'dinheiro',3499,3500),/troco/);
assert.throws(()=>pagamentos.selecionarPagamento(['pix_manual'],'pix_manual',5000,3500),/troco/);
assert.throws(()=>regras.validarConfiguracao({...config,meiosPagamento:['pix_manual','pix_manual']}),/pagamento/);
assert.throws(()=>regras.validarConfiguracao({...config,meiosPagamento:['__proto__']}),/pagamento/);
assert.equal(pagamentos.referenciaPix('e'+'0'.repeat(31)),'E'+'0'.repeat(31));
assert.equal(pagamentos.referenciaPix('comprovante'),null);
