import {mercadoPagoTeste} from '../../../lib/provedores/mercado-pago-config';
import type {Pagamento} from '../../../lib/pagamentos';
import {rotuloPagamento,selecionarPagamento} from '../../../lib/pagamentos';
import {registrarPedido} from '../../../lib/provedores/pedidos';
import {carregarCatalogo} from '../../../lib/catalogo';
import {calcularPedido,estaAberto} from '../../../lib/regras';
import type {ItemPedido} from '../../../lib/tipos';
import {mesmaOrigem} from '../../../lib/autorizacao';
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao))return Response.json({erro:'Origem não permitida.'},{status:403});
 try{
 const dados=await requisicao.json() as {itens:ItemPedido[];recebimento:string;nome:string;endereco:string;observacao:string;totalExibido:number;precosExibidos:number[];chave:string;meioPagamento?:unknown;trocoParaCentavos?:unknown};
 if(typeof dados.nome!=='string'||!dados.nome.trim()||dados.nome.length>80||/[<>\p{Cc}]/u.test(dados.nome))throw new Error('Informe seu nome.');
 if(typeof dados.endereco!=='string'||dados.endereco.length>220||(dados.recebimento==='entrega'&&!dados.endereco.trim()))throw new Error('Informe o endereço completo.');
 if(typeof dados.observacao!=='string'||dados.observacao.length>500)throw new Error('Observação inválida.');
 if(typeof dados.chave!=='string'||!/^[-a-zA-Z0-9]{20,80}$/.test(dados.chave))throw new Error('Identificador do pedido inválido.');
 const catalogo=await carregarCatalogo().catch(()=>null);
 if(!catalogo)return Response.json({erro:'Cardápio indisponível.'},{status:503});
 const config=catalogo.configuracao;if(!estaAberto(config))throw new Error('Estamos fora do horário de funcionamento.');
 if(!/^55\d{10,11}$/.test(config.whatsapp))throw new Error('O estabelecimento ainda não configurou o WhatsApp.');
 const pedido=calcularPedido(catalogo,dados.itens,dados.recebimento);if(pedido.subtotal<config.pedidoMinimoCentavos)throw new Error(`O pedido mínimo é ${(config.pedidoMinimoCentavos/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}.`);
 if(dados.totalExibido!==pedido.total||!Array.isArray(dados.precosExibidos)||dados.precosExibidos.length!==pedido.linhas.length||pedido.linhas.some((linha,i)=>linha.precoUnitario!==dados.precosExibidos[i]))return Response.json({erro:'Os valores mudaram. Confira o carrinho atualizado e finalize novamente.',pedido},{status:409});
 const online=mercadoPagoTeste();
 let pagamento:Pagamento|null;
 if (dados.meioPagamento==='mercado_pago') {
   if (!online || pedido.total<1 || dados.trocoParaCentavos!=null) throw new Error('Pagamento online indisponível.');
   pagamento={fluxo:'online',meio:'mercado_pago',estado:'pendente',conta:online.conta,acesso:crypto.randomUUID(),trocoParaCentavos:null};
 } else {
   pagamento=selecionarPagamento(online?config.meiosPagamento?.filter(meio=>meio!=='pix_manual'):config.meiosPagamento,dados.meioPagamento,dados.trocoParaCentavos,pedido.total);
   if (online&&!pagamento) throw new Error('Escolha a forma de pagamento.');
 }
 const dinheiro=(valor:number)=>(valor/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const resumo=JSON.stringify(pedido),nome=dados.nome.trim(),endereco=dados.recebimento==='entrega'?dados.endereco.trim():'',observacao=dados.observacao.trim();
 let registrado;
 try{
 registrado=await registrarPedido(dados.chave,{resumo,nome,endereco,observacao,recebimento:dados.recebimento,pagamento});
 }catch{return Response.json({erro:'Não foi possível salvar o pedido.'},{status:503});}
 if(!registrado||registrado.resumo!==resumo||registrado.nome!==nome||registrado.endereco!==endereco||registrado.observacao!==observacao||registrado.recebimento!==dados.recebimento||(registrado.pagamento?.meio??null)!==(pagamento?.meio??null)||(registrado.pagamento?.trocoParaCentavos??null)!==(pagamento?.trocoParaCentavos??null))return Response.json({erro:'O pedido mudou. Atualize a página e finalize novamente.'},{status:409});
 if (registrado.pagamento?.fluxo==='online') {
   return Response.json({id:registrado.id,acesso:registrado.pagamento.acesso},{headers:{'Cache-Control':'no-store'}});
 }
 const mensagem=[`Pedido #${registrado.id.slice(0,8)}`,
`Olá, ${config.nome}! Quero fazer um pedido:`,'',...pedido.linhas.flatMap(linha=>[`${linha.quantidade}x ${linha.nome} (${dinheiro(linha.precoTotal)})`,...linha.removidos.map(nome=>`  Sem ${nome}`),...linha.ingredientesReduzidos.map(i=>`  ${i.quantidade}x ${i.nome}`),...linha.adicionais.map(a=>`  + ${a.quantidade}x ${a.nome} (${dinheiro(a.precoCentavos*a.quantidade)} por unidade)`),...(linha.observacao?[`  Observação: ${linha.observacao}`]:[])]),'',`Subtotal: ${dinheiro(pedido.subtotal)}`,`Entrega: ${dinheiro(pedido.taxa)}`,`Total: ${dinheiro(pedido.total)}`,`Nome: ${dados.nome.trim()}`,`Recebimento: ${dados.recebimento==='entrega'?'Entrega':'Retirada'}`,...(dados.recebimento==='entrega'?[`Endereço: ${dados.endereco.trim()}`]:[]),...(dados.observacao?[`Observações: ${dados.observacao.trim()}`]:[]),...(pagamento?.fluxo==='manual'?['Pagamento escolhido: '+rotuloPagamento(pagamento.meio,dados.recebimento),...(pagamento.trocoParaCentavos!==null?['Troco para: '+dinheiro(pagamento.trocoParaCentavos)]:[])]:[]),'','Aguardo confirmação de disponibilidade e pagamento.'].join('\n');
 return Response.json({url:'https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(mensagem),pedido,id:registrado.id},{headers:{'Cache-Control':'no-store'}});
 }catch(erro){return Response.json({erro:erro instanceof Error&&erro.name==='Error'?erro.message:'Não foi possível preparar o pedido.'},{status:erro instanceof Error&&/indisponível|esgotado/i.test(erro.message)?409:400})}
}
