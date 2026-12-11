import {carregarCatalogo} from '../../../lib/catalogo';
import {cabecalhosCachePublico,semCache} from '../../../lib/cache-publico';

export async function GET(requisicao:Request) {
  const atualizar=new URL(requisicao.url).searchParams.get('atualizar')==='1';
  try {
    const catalogo=await carregarCatalogo();
    return Response.json(catalogo,{headers:atualizar?semCache:cabecalhosCachePublico(20)});
  } catch {
    return Response.json({erro:'Não foi possível carregar o cardápio.'},{status:503,headers:semCache});
  }
}
