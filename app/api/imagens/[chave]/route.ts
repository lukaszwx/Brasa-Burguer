import {lerImagemLocal} from '../../../../lib/provedores/cloudinary';
export async function GET(requisicao: Request) {
  const chave = new URL(requisicao.url).pathname.split('/').pop() || '';
  const imagem = await lerImagemLocal(chave).catch(()=>null);
  if (!imagem) return new Response(null, {status:404});
  return new Response(imagem.bytes, {headers:{'Content-Type':imagem.tipo,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
