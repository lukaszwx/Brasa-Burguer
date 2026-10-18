import {env} from 'cloudflare:workers';
import {carregarCatalogo} from '../../../lib/catalogo';
import {calcularPedido,estaAberto} from '../../../lib/regras';
import type {ItemPedido} from '../../../lib/tipos';
import {mesmaOrigem} from '../../../lib/autorizacao';
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao))return Response.json({erro:'Origem não permitida.'},{status:403});
 try{
 if(!env.DB)return Response.json({erro:'Banco indisponível.'},{status:503});
 const dados=await requisicao.json() as {itens:ItemPedido[];recebimento:string;nome:string;endereco:string;observacao:string;totalExibido:number;precosExibidos:number[];chave:string};
 if(typeof dados.nome!=='string'||!dados.nome.trim()||dados.nome.length>80)throw new Error('Informe seu nome.');
 if(typeof dados.endereco!=='string'||dados.endereco.length>220||(dados.recebimento==='entrega'&&!dados.endereco.trim()))throw new Error('Informe o endereço completo.');
 if(typeof dados.observacao!=='string'||dados.observacao.length>500)throw new Error('Observação inválida.');
 if(typeof dados.chave!=='string'||!/^[-a-zA-Z0-9]{20,80}$/.test(dados.chave))throw new Error('Identificador do pedido inválido.');
 const catalogo=await carregarCatalogo(),config=catalogo.configuracao;if(!estaAberto(config))throw new Error('Estamos fora do horário de funcionamento.');
 if(!/^55\d{10,11}$/.test(config.whatsapp))throw new Error('O estabelecimento ainda não configurou o WhatsApp.');
 const pedido=calcularPedido(catalogo,dados.itens,dados.recebimento);if(pedido.subtotal<config.pedidoMinimoCentavos)throw new Error(`O pedido mínimo é ${(config.pedidoMinimoCentavos/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}.`);
 if(dados.totalExibido!==pedido.total||!Array.isArray(dados.precosExibidos)||dados.precosExibidos.length!==pedido.linhas.length||pedido.linhas.some((linha,i)=>linha.precoUnitario!==dados.precosExibidos[i]))return Response.json({erro:'Os valores mudaram. Confira o carrinho atualizado e finalize novamente.',pedido},{status:409});
 const dinheiro=(valor:number)=>(valor/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const resumo=JSON.stringify(pedido),nome=dados.nome.trim(),endereco=dados.recebimento==='entrega'?dados.endereco.trim():'',observacao=dados.observacao.trim();
 const id=crypto.randomUUID(),token=crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
 await env.DB!.prepare('INSERT OR IGNORE INTO pedidos (id,chave,resumo,nome,endereco,observacao,recebimento,token,criado_em) VALUES (?,?,?,?,?,?,?,?,?)').bind(id,dados.chave,resumo,nome,endereco,observacao,dados.recebimento,token,Date.now()).run();
 const registrado=await env.DB!.prepare('SELECT id,token,resumo,nome,endereco,observacao,recebimento FROM pedidos WHERE chave=?').bind(dados.chave).first<{id:string;token:string;resumo:string;nome:string;endereco:string;observacao:string;recebimento:string}>();
 if(!registrado||registrado.resumo!==resumo||registrado.nome!==nome||registrado.endereco!==endereco||registrado.observacao!==observacao||registrado.recebimento!==dados.recebimento)return Response.json({erro:'O pedido mudou. Atualize a página e finalize novamente.'},{status:409});
 const mensagem=[`Pedido #${registrado.id.slice(0,8)}`,
`Olá, ${config.nome}! Quero fazer um pedido:`,'',...pedido.linhas.flatMap(linha=>[`${linha.quantidade}x ${linha.nome} — ${dinheiro(linha.precoTotal)}`,...linha.removidos.map(nome=>`  Sem ${nome}`),...linha.ingredientesReduzidos.map(i=>`  ${i.quantidade}x ${i.nome}`),...linha.adicionais.map(a=>`  + ${a.quantidade}x ${a.nome} (${dinheiro(a.precoCentavos*a.quantidade)} por unidade)`),...(linha.observacao?[`  Observação: ${linha.observacao}`]:[])]),'',`Subtotal: ${dinheiro(pedido.subtotal)}`,`Entrega: ${dinheiro(pedido.taxa)}`,`Total: ${dinheiro(pedido.total)}`,`Nome: ${dados.nome.trim()}`,`Recebimento: ${dados.recebimento==='entrega'?'Entrega':'Retirada'}`,...(dados.recebimento==='entrega'?[`Endereço: ${dados.endereco.trim()}`]:[]),...(dados.observacao?[`Observações: ${dados.observacao.trim()}`]:[]),'','Aguardo confirmação de disponibilidade e pagamento.'].join('\n');
 return Response.json({url:'https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(mensagem),pedido,id:registrado.id,avaliar:"/avaliar#"+registrado.token});
 }catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Não foi possível preparar o pedido.'},{status:erro instanceof Error&&/indisponível|esgotado/i.test(erro.message)?409:400})}
}
