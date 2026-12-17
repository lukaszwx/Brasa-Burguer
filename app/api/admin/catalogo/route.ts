import {auditarAdmin} from '../../../../lib/seguranca';
import {lerJsonLimitado,respostaErroCorpo} from '../../../../lib/seguranca-core';
import {catalogoExemplo} from '../../../../lib/exemplo';
import {colecoesCatalogo} from '../../../../lib/provedores/catalogo';
import {verificarAdministrador,mesmaOrigem} from '../../../../lib/autorizacao';
import {carregarCatalogo,validarProduto} from '../../../../lib/catalogo';
export async function GET(){if(!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});return Response.json(await carregarCatalogo(true),{headers:{'Cache-Control':'no-store'}})}
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao))return Response.json({erro:'Origem não permitida.'},{status:403});
 const admin=await verificarAdministrador();if(!admin)return Response.json({erro:'Acesso restrito.'},{status:403});
 try{
 const dados=await lerJsonLimitado(requisicao,32*1024) as Record<string,unknown>;const id=typeof dados.id==='string'?dados.id:crypto.randomUUID();if(!/^[a-zA-Z0-9-]{1,80}$/.test(id))throw new Error('Identificador inválido.');
 const {banco,categorias,produtos}=colecoesCatalogo();
 if(dados.tipo==='exemplo'){
 const listaCategorias=['Burgers','Combos','Porções','Bebidas'];
 const registros = [
 ...listaCategorias.map((nome,ordem)=>({referencia:categorias.doc('exemplo-'+ordem),dados:{id:'exemplo-'+ordem,nome,ordem}})),
 ...catalogoExemplo.map(produto=>({referencia:produtos.doc(String(produto.id)),dados:{
 id:String(produto.id),nome:produto.name,descricao:produto.desc,precoCentavos:Math.round(produto.price*100),
 imagem:'/cardapio/assets/'+produto.image+'.jpg',categoriaId:'exemplo-'+listaCategorias.indexOf(produto.category),
 disponibilidade:'ativo',destaque:produto.badge?1:0,
 }})),
 ];
 await banco.runTransaction(async transacao=>{
 const existentes=await transacao.getAll(...registros.map(registro=>registro.referencia));
 registros.forEach((registro,indice)=>{if(!existentes[indice].exists)transacao.create(registro.referencia,registro.dados)});
 });
 }else if(dados.tipo==='categoria'){
 const nome=typeof dados.nome==='string'?dados.nome.trim():'';
 if(!nome||nome.length>60)throw new Error('Nome de categoria inválido.');
 const ordem=Number(dados.ordem);if(!Number.isInteger(ordem)||ordem<0||ordem>999)throw new Error('Ordem inválida.');
 await categorias.doc(id).set({id,nome,ordem});
 }else if(dados.tipo==='produto'){
 const produto=validarProduto(dados);
 await banco.runTransaction(async transacao=>{
 if(!(await transacao.get(categorias.doc(produto.categoriaId))).exists)throw new Error('Categoria não encontrada.');
 transacao.set(produtos.doc(id),{id,...produto},{merge:true});
 });
 }else throw new Error('Operação inválida.');
 await auditarAdmin(admin.uid,'catalogo.'+String(dados.tipo),dados.tipo==='exemplo'?undefined:id);
 return Response.json({id});
 }catch(erro){const resposta=respostaErroCorpo(erro);if(resposta)return resposta;return Response.json({erro:erro instanceof Error && erro.constructor===Error && !('code' in erro)?erro.message:'Dados inválidos.'},{status:400})}
}
export async function DELETE(requisicao:Request){
 const admin=mesmaOrigem(requisicao)?await verificarAdministrador():null;if(!admin)return Response.json({erro:'Acesso restrito.'},{status:403});
 try{const {id,tipo}=await lerJsonLimitado(requisicao,4096) as {id:unknown;tipo:string};if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(id)||!['categoria','produto'].includes(tipo))throw new Error('Operação inválida.');
 const {banco,categorias,produtos}=colecoesCatalogo();
 if(tipo==='produto')await produtos.doc(id).delete();
 else await banco.runTransaction(async transacao=>{
 const vinculados=await transacao.get(produtos.where('categoriaId','==',id).limit(1));
 if(!vinculados.empty)throw new Error('Mova ou exclua os produtos desta categoria antes.');
 transacao.delete(categorias.doc(id));
 });
 await auditarAdmin(admin.uid,'catalogo.excluir_'+tipo,id);
 return Response.json({sucesso:true});
 }catch(erro){const resposta=respostaErroCorpo(erro);if(resposta)return resposta;return Response.json({erro:erro instanceof Error && erro.constructor===Error && !('code' in erro)?erro.message:'Falha ao excluir.'},{status:400})}
}
