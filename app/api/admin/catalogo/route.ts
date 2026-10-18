import {catalogoExemplo} from '../../../../lib/exemplo';
import {env} from 'cloudflare:workers';
import {verificarAdministrador,mesmaOrigem} from '../../../../lib/autorizacao';
import {carregarCatalogo,validarProduto} from '../../../../lib/catalogo';
export async function GET(){if(!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});return Response.json(await carregarCatalogo(true),{headers:{'Cache-Control':'no-store'}})}
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao))return Response.json({erro:'Origem não permitida.'},{status:403});
 if(!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});
 if(!env.DB)return Response.json({erro:'Banco indisponível.'},{status:503});
 try{
 const dados=await requisicao.json() as Record<string,unknown>;const id=typeof dados.id==='string'?dados.id:crypto.randomUUID();if(!/^[a-zA-Z0-9-]{1,80}$/.test(id))throw new Error('Identificador inválido.');
 if(dados.tipo==='exemplo'){
 const listaCategorias=['Burgers','Combos','Porções','Bebidas'];
 const comandos=listaCategorias.map((nome,ordem)=>env.DB!.prepare('INSERT OR IGNORE INTO categorias (id,nome,ordem) VALUES (?,?,?)').bind('exemplo-'+ordem,nome,ordem));
 for(const produto of catalogoExemplo)comandos.push(env.DB.prepare('INSERT OR IGNORE INTO produtos (id,nome,descricao,preco_centavos,imagem,categoria_id,disponibilidade,destaque) VALUES (?,?,?,?,?,?,?,?)').bind(String(produto.id),produto.name,produto.desc,Math.round(produto.price*100),'/cardapio/assets/'+produto.image+'.jpg','exemplo-'+listaCategorias.indexOf(produto.category),'ativo',produto.badge?1:0));
 await env.DB.batch(comandos);
 }else if(dados.tipo==='categoria'){
 const nome=typeof dados.nome==='string'?dados.nome.trim():'';
 if(!nome||nome.length>60)throw new Error('Nome de categoria inválido.');
 const ordem=Number(dados.ordem);if(!Number.isInteger(ordem)||ordem<0||ordem>999)throw new Error('Ordem inválida.');
 await env.DB.prepare('INSERT INTO categorias (id,nome,ordem) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,ordem=excluded.ordem').bind(id,nome,ordem).run();
 }else if(dados.tipo==='produto'){
 const produto=validarProduto(dados);if(!await env.DB.prepare('SELECT id FROM categorias WHERE id=?').bind(produto.categoriaId).first())throw new Error('Categoria não encontrada.');
 await env.DB.prepare('INSERT INTO produtos (id,nome,descricao,preco_centavos,imagem,categoria_id,disponibilidade,destaque) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,descricao=excluded.descricao,preco_centavos=excluded.preco_centavos,imagem=excluded.imagem,categoria_id=excluded.categoria_id,disponibilidade=excluded.disponibilidade,destaque=excluded.destaque').bind(id,produto.nome,produto.descricao,produto.precoCentavos,produto.imagem,produto.categoriaId,produto.disponibilidade,produto.destaque).run();
 }else throw new Error('Operação inválida.');
 return Response.json({id});
 }catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Dados inválidos.'},{status:400})}
}
export async function DELETE(requisicao:Request){
 if(!mesmaOrigem(requisicao)||!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});
 try{const {id,tipo}=await requisicao.json() as {id:unknown;tipo:string};if(typeof id!=='string'||!['categoria','produto'].includes(tipo))throw new Error('Operação inválida.');
 if(tipo==='categoria'&&await env.DB!.prepare('SELECT id FROM produtos WHERE categoria_id=? LIMIT 1').bind(id).first())throw new Error('Mova ou exclua os produtos desta categoria antes.');
 if(tipo==='produto')await env.DB!.batch([env.DB!.prepare('DELETE FROM ingredientes WHERE produto_id=?').bind(id),env.DB!.prepare('DELETE FROM produto_grupo WHERE produto_id=?').bind(id),env.DB!.prepare('DELETE FROM produtos WHERE id=?').bind(id)]);else await env.DB!.prepare('DELETE FROM categorias WHERE id=?').bind(id).run();return Response.json({sucesso:true});
 }catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Falha ao excluir.'},{status:400})}
}
