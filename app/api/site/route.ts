import {carregarConfiguracao} from '../../../lib/configuracao-site';
import {cabecalhosCachePublico,semCache} from '../../../lib/cache-publico';

export async function GET() {
  try {
    return Response.json(await carregarConfiguracao(),{headers:cabecalhosCachePublico(60)});
  } catch {
    return Response.json({erro:'Configuração indisponível.'},{status:503,headers:semCache});
  }
}
