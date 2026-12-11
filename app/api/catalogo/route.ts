import {mercadoPagoTeste} from '../../../lib/provedores/mercado-pago-config';
import {carregarCatalogo} from '../../../lib/catalogo';
export async function GET(){try{return Response.json({...await carregarCatalogo(),pagamentoOnline:Boolean(mercadoPagoTeste())},{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({erro:'Não foi possível carregar o cardápio.'},{status:503})}}
