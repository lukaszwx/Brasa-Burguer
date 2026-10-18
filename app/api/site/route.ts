import {carregarConfiguracao} from '../../../lib/configuracao-site';
export async function GET(){try{return Response.json(await carregarConfiguracao(),{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({erro:'Configuração indisponível.'},{status:503})}}
