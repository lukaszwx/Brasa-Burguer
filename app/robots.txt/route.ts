export const dynamic = 'force-dynamic';
import {carregarConfiguracao} from '../../lib/configuracao-site';
import {origemSite} from '../../lib/site';
export async function GET(){let publico=false;try{publico=(await carregarConfiguracao()).indexacaoAtiva===true}catch{}const texto=publico?`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /carrinho\nDisallow: /avaliar\nDisallow: /obrigado\nDisallow: /erro\nDisallow: /*?demonstracao=\nSitemap: ${origemSite}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n';return new Response(texto,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-cache'}})}
