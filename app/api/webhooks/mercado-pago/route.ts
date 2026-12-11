import {assinaturaValida,idCobrancaValido} from '../../../../lib/provedores/mercado-pago';
import {credenciaisMercadoPagoTeste} from '../../../../lib/provedores/mercado-pago-config';
import {reconciliarCobrancaOnline} from '../../../../lib/provedores/pagamentos-online';

export async function POST(requisicao:Request) {
  const config=credenciaisMercadoPagoTeste();
  if (!config) return new Response(null,{status:404});
  const id=new URL(requisicao.url).searchParams.get('data.id')||'';
  if (!idCobrancaValido.test(id) || !assinaturaValida(requisicao,id,config.assinatura)) {
    return new Response(null,{status:401});
  }
  try {
    await reconciliarCobrancaOnline(id);
    return new Response(null,{status:200});
  } catch {
    return new Response(null,{status:503});
  }
}
