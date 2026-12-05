export const dynamic = 'force-dynamic';
import {carregarConfiguracao} from '../../lib/configuracao-site';
import {origemSite} from '../../lib/site';
export async function GET(){let ativo=false;try{ativo=(await carregarConfiguracao()).indexacaoAtiva===true}catch{}const rotas=ativo?['/','/faq','/localizacao','/privacidade','/termos']:[];return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+rotas.map(rota=>'<url><loc>'+origemSite+rota+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-cache'}})}
