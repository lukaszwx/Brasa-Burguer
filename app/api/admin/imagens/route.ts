import {salvarImagem} from '../../../../lib/provedores/cloudinary';
import {verificarAdministrador,mesmaOrigem} from '../../../../lib/autorizacao';
export async function POST(requisicao:Request){
 if(!mesmaOrigem(requisicao)||!await verificarAdministrador())return Response.json({erro:'Acesso restrito.'},{status:403});
 if(Number(requisicao.headers.get('content-length')||0)>4*1024*1024+16384)return Response.json({erro:'Imagem muito grande.'},{status:413});
 try{const formulario=await requisicao.formData();const arquivo=formulario.get('imagem');if(!(arquivo instanceof File)||arquivo.size>4*1024*1024)throw new Error('Envie uma imagem de até 4 MB.');
 const bytes=new Uint8Array(await arquivo.arrayBuffer());let extensao='';
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255){extensao='jpg'}
 else if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)){extensao='png'}
 else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP'){extensao='webp'}
 else throw new Error('Formatos aceitos: JPG, PNG e WebP.');
 const chave=crypto.randomUUID()+'.'+extensao;await salvarImagem(chave,bytes);return Response.json({imagem:'/api/imagens/'+chave});
 }catch(erro){return Response.json({erro:erro instanceof Error?erro.message:'Falha no upload.'},{status:400})}
}
