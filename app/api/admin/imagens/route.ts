import {env} from 'cloudflare:workers';
import {verificarAdministrador,mesmaOrigem} from '../../../../lib/autorizacao';
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao)||!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});
 if(!env.BUCKET)return Response.json({erro:'Armazenamento indisponível.'},{status:503});
 if(Number(requisicao.headers.get('content-length')||0)>6*1024*1024)return Response.json({erro:'Imagem muito grande.'},{status:413});
 try{const formulario=await requisicao.formData();const arquivo=formulario.get('imagem');if(!(arquivo instanceof File)||arquivo.size>5*1024*1024)throw new Error('Envie uma imagem de até 5 MB.');
 const bytes=new Uint8Array(await arquivo.arrayBuffer());let extensao='';let tipo='';
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255){extensao='jpg';tipo='image/jpeg'}
 else if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)){extensao='png';tipo='image/png'}
 else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP'){extensao='webp';tipo='image/webp'}
 else throw new Error('Formatos aceitos: JPG, PNG e WebP.');
 const chave=crypto.randomUUID()+'.'+extensao;await env.BUCKET.put(chave,bytes,{httpMetadata:{contentType:tipo}});return Response.json({imagem:'/api/imagens/'+chave});
 }catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Falha no upload.'},{status:400})}
}
