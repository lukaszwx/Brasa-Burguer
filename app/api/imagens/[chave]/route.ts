import {urlImagem} from '../../../../lib/provedores/cloudinary';

export async function GET(requisicao: Request) {
  const chave = new URL(requisicao.url).pathname.split('/').pop() || '';
  const url = urlImagem(chave);
  if (!url) return new Response(null, {status: 404});
  return new Response(null, {status: 302, headers: {Location: url, 'Cache-Control': 'public,max-age=3600'}});
}
