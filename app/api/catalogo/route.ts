import {carregarCatalogo} from '../../../lib/catalogo';
export async function GET(){try{return Response.json(await carregarCatalogo(),{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({erro:'Não foi possível carregar o cardápio.'},{status:503})}}
