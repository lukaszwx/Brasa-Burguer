import 'server-only';
import {createHmac,timingSafeEqual} from 'node:crypto';
import type {EstadoOnline} from '../pagamentos';
import {mercadoPagoTeste} from './mercado-pago-config';

type Config = NonNullable<ReturnType<typeof mercadoPagoTeste>>;
export type CobrancaMercadoPago = {
  id:string;
  external_reference:string;
  total_amount:string;
  total_paid_amount?:string;
  checkout_url?:string;
  status:string;
  status_detail:string;
  currency:string;
  user_id:string;
  last_updated_date:string;
};

export const idCobrancaValido = /^ORDTST[A-Z0-9]{8,54}$/;

function valorCorresponde(valor:unknown,centavos:number) {
  if(typeof valor!=='string'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(valor))return false;
  const [inteiro,fracao='']=valor.split('.');
  return Number(inteiro)*100+Number(fracao.padEnd(2,'0'))===centavos;
}

export function conferirCobranca(cobranca:CobrancaMercadoPago,id:string,total:number,conta:string) {
  return idCobrancaValido.test(cobranca.id) && cobranca.external_reference===id &&
    String(cobranca.user_id)===conta && cobranca.currency==='BRL' && valorCorresponde(cobranca.total_amount,total);
}

export function estadoCobranca(cobranca:CobrancaMercadoPago,total:number):EstadoOnline {
  if (cobranca.status==='processed' && cobranca.status_detail==='accredited') {
    return valorCorresponde(cobranca.total_paid_amount,total)?'recebido':'em_revisao';
  }
  if (cobranca.status==='refunded') return 'estornado';
  if (['charged_back','in_mediation'].includes(cobranca.status) || cobranca.status_detail==='partially_refunded') return 'em_revisao';
  if (['canceled','expired'].includes(cobranca.status)) return 'encerrado';
  return 'pendente';
}

export function urlCheckout(url:unknown) {
  if (typeof url!=='string') return null;
  const destino=URL.parse(url);
  return destino&&destino.origin==='https://www.mercadopago.com.br'&&
    destino.pathname==='/checkout/v1/redirect'&&!destino.username&&!destino.password?destino.href:null;
}

async function requisitar(config:Config,caminho:string,opcoes:RequestInit={}) {
  const resposta=await fetch('https://api.mercadopago.com'+caminho,{
    ...opcoes,
    headers:{Authorization:'Bearer '+config.token,Accept:'application/json',...opcoes.headers},
    cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000),
  });
  if (!resposta.ok) throw new Error('O Mercado Pago não respondeu à solicitação.');
  return await resposta.json() as CobrancaMercadoPago;
}

export function criarCobranca(config:Config,id:string,total:number) {
  const valor=(total/100).toFixed(2);
  const retorno=config.origem+'/pagamento';
  return requisitar(config,'/v1/orders',{
    method:'POST',
    headers:{'Content-Type':'application/json','X-Idempotency-Key':id},
    body:JSON.stringify({
      type:'online',processing_mode:'manual',capture_mode:'automatic_async',
      external_reference:id,total_amount:valor,
      items:[{title:'Pedido Brasa Burger',unit_price:valor,quantity:1}],
      config:{online:{success_url:retorno,pending_url:retorno,failure_url:retorno,auto_return:'all'}},
    }),
  });
}

export function consultarCobranca(config:Config,id:string) {
  if (!idCobrancaValido.test(id)) throw new Error('Identificador de cobrança inválido.');
  return requisitar(config,'/v1/orders/'+id);
}

export function assinaturaValida(requisicao:Request,id:string,segredo:string) {
  const assinatura=requisicao.headers.get('x-signature')||'';
  const requestId=requisicao.headers.get('x-request-id')||'';
  const ts=/(?:^|,)\s*ts=(\d{1,16})(?:,|$)/.exec(assinatura)?.[1];
  const hash=/(?:^|,)\s*v1=([a-f0-9]{64})(?:,|$)/i.exec(assinatura)?.[1];
  if (!ts||!hash||!/^[a-zA-Z0-9_-]{1,128}$/.test(requestId)) return false;
  const esperado=createHmac('sha256',segredo).update(`id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`).digest();
  return timingSafeEqual(esperado,Buffer.from(hash,'hex'));
}
