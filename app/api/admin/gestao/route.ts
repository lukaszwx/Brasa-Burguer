import {validarAdicionalCadastrado} from '../../../../lib/adicional-cadastrado';
import {imagensIngredientes} from '../../../../lib/imagens-ingredientes';
import type {Ingrediente} from '../../../../lib/tipos';
import {env} from 'cloudflare:workers';
import {verificarAdministrador,mesmaOrigem} from '../../../../lib/autorizacao';
import {validarConfiguracao,validarGrupo} from '../../../../lib/regras';
const identificador=(valor:unknown)=>typeof valor==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(valor);
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao)||!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});
 try{const dados=await requisicao.json() as Record<string,unknown>;const banco=env.DB!;
 if(dados.tipo==='adicional-cadastrado'){
 const adicional=validarAdicionalCadastrado(dados.adicional as Record<string,unknown>);
 if(!await env.BUCKET?.head(adicional.imagem.split('/').pop()!))throw new Error('Imagem não encontrada. Envie novamente.');
 const registro=await banco.prepare("SELECT dados FROM configuracoes WHERE id='adicionais-cadastrados'").first<{dados:string}>(),atuais=registro?JSON.parse(registro.dados):{};
 const normalizar=(nome:string)=>nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(imagensIngredientes.some(i=>normalizar(i.nome)===normalizar(adicional.nome))||Object.values(atuais).some((item)=>{const a=item as {id:string;nome:string};return a.id!==adicional.id&&normalizar(a.nome)===normalizar(adicional.nome)}))throw new Error('Já existe um adicional com esse nome.');
 if(!atuais[adicional.id]&&Object.keys(atuais).length>=100)throw new Error('O limite é 100 adicionais cadastrados.');
 await banco.prepare("INSERT INTO configuracoes (id,dados) VALUES ('adicionais-cadastrados',json_object(?,json(?))) ON CONFLICT(id) DO UPDATE SET dados=json_set(configuracoes.dados,?,json(?))").bind(adicional.id,JSON.stringify(adicional),'$.'+JSON.stringify(adicional.id),JSON.stringify(adicional)).run();
 }else if(dados.tipo==='disponibilidade-adicional'){
 const slugs=imagensIngredientes.map(i=>i.imagem.split('/').pop()!.replace('-v1-192.webp',''));
 if(typeof dados.slug!=='string'||!slugs.includes(dados.slug)||typeof dados.disponivel!=='boolean')throw new Error('Adicional inválido.');
 await banco.prepare("INSERT INTO configuracoes (id,dados) VALUES ('disponibilidade-adicionais',json_object(?,json(?))) ON CONFLICT(id) DO UPDATE SET dados=json_set(configuracoes.dados,?,json(?))").bind(dados.slug,JSON.stringify(dados.disponivel),'$.'+JSON.stringify(dados.slug),JSON.stringify(dados.disponivel)).run();
 }else if(dados.tipo==='configuracao'){const config=validarConfiguracao(dados.configuracao);await banco.prepare("INSERT INTO configuracoes (id,dados) VALUES ('negocio',?) ON CONFLICT(id) DO UPDATE SET dados=excluded.dados").bind(JSON.stringify(config)).run();}
 else if(dados.tipo==='grupo'){
 const grupo=validarGrupo(dados.grupo);if(!identificador(grupo.id))throw new Error('Identificador inválido.');
 for(const opcao of grupo.opcoes){const existente=await banco.prepare('SELECT grupo_id FROM opcoes WHERE id=?').bind(opcao.id).first<{grupo_id:string}>();if(existente&&existente.grupo_id!==grupo.id)throw new Error('Opção pertence a outro grupo.');}
 await banco.batch([banco.prepare('INSERT INTO grupos (id,nome,minimo,maximo) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,minimo=excluded.minimo,maximo=excluded.maximo').bind(grupo.id,grupo.nome.trim(),grupo.minimo,grupo.maximo),banco.prepare('DELETE FROM opcoes WHERE grupo_id=?').bind(grupo.id),...grupo.opcoes.map(o=>banco.prepare('INSERT INTO opcoes (id,grupo_id,nome,preco_centavos,limite,disponivel) VALUES (?,?,?,?,?,?)').bind(o.id,grupo.id,o.nome.trim(),o.precoCentavos,o.limite,o.disponivel?1:0))]);
 }else if(dados.tipo==='personalizacao'){
 const id=dados.produtoId;if(!identificador(id)||!await banco.prepare('SELECT id FROM produtos WHERE id=?').bind(id).first())throw new Error('Produto inválido.');
 const ingredientes=dados.ingredientes as Ingrediente[],grupos=dados.grupos as string[];
 if(!Array.isArray(ingredientes)||ingredientes.length>150||!Array.isArray(grupos)||grupos.length>20||new Set(grupos).size!==grupos.length)throw new Error('Personalização inválida.');
 for(const ingrediente of ingredientes){if(!identificador(ingrediente.id)||typeof ingrediente.nome!=='string'||!ingrediente.nome.trim()||ingrediente.nome.length>80)throw new Error('Ingrediente inválido.');const incluida=ingrediente.incluida??1,maxima=ingrediente.maxima??1,preco=ingrediente.precoExtraCentavos??0;if(!Number.isInteger(incluida)||!Number.isInteger(maxima)||incluida<0||maxima<incluida||maxima>30||!Number.isInteger(preco)||preco<0||preco>10000000)throw new Error('Quantidade ou preço de ingrediente inválido.');if(ingrediente.imagem&&!/^\/(?:api\/imagens\/[a-zA-Z0-9.-]+|cardapio\/ingredientes\/[a-z-]+(?:\.png|-v1-(?:96|192)\.webp))$/.test(ingrediente.imagem))throw new Error('Imagem inválida.');const existente=await banco.prepare('SELECT produto_id FROM ingredientes WHERE id=?').bind(ingrediente.id).first<{produto_id:string}>();if(existente&&existente.produto_id!==id)throw new Error('Ingrediente pertence a outro produto.');}
 if(new Set(ingredientes.map(i=>i.id)).size!==ingredientes.length)throw new Error('Ingrediente repetido.');
 for(const grupo of grupos)if(!identificador(grupo)||!await banco.prepare('SELECT id FROM grupos WHERE id=?').bind(grupo).first())throw new Error('Grupo inválido.');
 await banco.batch([banco.prepare('DELETE FROM ingredientes WHERE produto_id=?').bind(id),banco.prepare('DELETE FROM produto_grupo WHERE produto_id=?').bind(id),...ingredientes.map(i=>banco.prepare('INSERT INTO ingredientes (id,produto_id,nome,imagem,incluida,maxima,preco_extra_centavos) VALUES (?,?,?,?,?,?,?)').bind(i.id,id,i.nome.trim(),i.imagem||'',i.incluida??1,i.maxima??1,i.precoExtraCentavos??0)),...grupos.map(g=>banco.prepare('INSERT INTO produto_grupo (id,produto_id,grupo_id) VALUES (?,?,?)').bind(crypto.randomUUID(),id,g))]);
 }else throw new Error('Operação inválida.');return Response.json({sucesso:true});
 }catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Falha ao salvar.'},{status:400})}
}
export async function DELETE(requisicao:Request){if(!mesmaOrigem(requisicao)||!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});try{const dados=await requisicao.json() as {id:unknown};if(!identificador(dados.id))throw new Error('Grupo inválido.');if(await env.DB!.prepare('SELECT id FROM produto_grupo WHERE grupo_id=? LIMIT 1').bind(dados.id).first())throw new Error('Desvincule o grupo dos produtos antes de excluir.');await env.DB!.batch([env.DB!.prepare('DELETE FROM opcoes WHERE grupo_id=?').bind(dados.id),env.DB!.prepare('DELETE FROM grupos WHERE id=?').bind(dados.id)]);return Response.json({sucesso:true})}catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Falha ao excluir.'},{status:400})}}
