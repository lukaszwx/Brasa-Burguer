import 'server-only';
import {bancoBrasa} from './firebase';
import type {Pedido} from './pedidos';
import {conferirCobranca,consultarCobranca,criarCobranca,estadoCobranca,urlCheckout} from './mercado-pago';
import {credenciaisMercadoPagoTeste,mercadoPagoTeste} from './mercado-pago-config';

export const uuidValido=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export async function consultarPedidoOnline(id:string,acesso?:string) {
  if (!uuidValido.test(id)) return null;
  const pedido=(await bancoBrasa().collection('brasa_pedidos').doc(id).get()).data() as Pedido|undefined;
  const pagamento=pedido?.pagamento;
  if (!pedido || pagamento?.fluxo!=='online' || (acesso!==undefined && pagamento.acesso!==acesso)) return null;
  return {pedido,pagamento,total:(JSON.parse(pedido.resumo) as {total:number}).total};
}

export async function iniciarCobrancaOnline(id:string,acesso:string) {
  const registro=await consultarPedidoOnline(id,acesso);
  if (!registro || registro.pedido.estado==='cancelado' || registro.pagamento.estado!=='pendente') return null;
  const {pagamento,total}=registro;
  const config=mercadoPagoTeste();
  if (!config || config.conta!==pagamento.conta) throw new Error('Pagamento online indisponível.');
  if (pagamento.checkoutUrl) return urlCheckout(pagamento.checkoutUrl);

  const cobranca=await criarCobranca(config,id,total);
  const checkoutUrl=urlCheckout(cobranca.checkout_url);
  if (!conferirCobranca(cobranca,id,total,pagamento.conta)||!checkoutUrl) throw new Error('Cobrança incompatível com o pedido.');

  const banco=bancoBrasa();
  const documento=banco.collection('brasa_pedidos').doc(id);
  return banco.runTransaction(async transacao=>{
    const pedido=(await transacao.get(documento)).data() as Pedido|undefined;
    const atual=pedido?.pagamento;
    if (atual?.fluxo!=='online' || atual.acesso!==acesso || (atual.provedorId&&atual.provedorId!==cobranca.id)) {
      return null;
    }
    transacao.update(documento,{'pagamento.provedorId':cobranca.id,'pagamento.checkoutUrl':checkoutUrl});
    return pedido?.estado==='cancelado'||atual.estado!=='pendente'?null:checkoutUrl;
  });
}

export async function reconciliarCobrancaOnline(provedorId:string) {
  const config=credenciaisMercadoPagoTeste();
  if (!config) throw new Error('Integração indisponível.');
  const cobranca=await consultarCobranca(config,provedorId);
  if (cobranca.id!==provedorId || !uuidValido.test(cobranca.external_reference)) return;
  const atualizadoEm=Date.parse(cobranca.last_updated_date);
  if (!Number.isFinite(atualizadoEm)) throw new Error('Data da cobrança inválida.');

  const banco=bancoBrasa();
  const documento=banco.collection('brasa_pedidos').doc(cobranca.external_reference);
  await banco.runTransaction(async transacao=>{
    const pedido=(await transacao.get(documento)).data() as Pedido|undefined;
    const pagamento=pedido?.pagamento;
    if (!pedido || pagamento?.fluxo!=='online' || pagamento.conta!==config.conta) return;
    const total=(JSON.parse(pedido.resumo) as {total:number}).total;
    if (!conferirCobranca(cobranca,pedido.id,total,pagamento.conta)) return;
    if (!pagamento.provedorId) throw new Error('Cobrança ainda está sendo registrada.');
    if (pagamento.provedorId!==provedorId || (pagamento.atualizadoEm??0)>=atualizadoEm) return;
    const estado=estadoCobranca(cobranca,total);
    if (estado==='pendente' && pagamento.estado!=='pendente') return;
    transacao.update(documento,{'pagamento.estado':estado,'pagamento.atualizadoEm':atualizadoEm});
  });
}

export async function atualizarPagamentoOnline(id:string) {
  const registro=await consultarPedidoOnline(id);
  if (!registro?.pagamento.provedorId) return 'Este pedido ainda não tem uma cobrança online.';
  await reconciliarCobrancaOnline(registro.pagamento.provedorId);
  return null;
}
