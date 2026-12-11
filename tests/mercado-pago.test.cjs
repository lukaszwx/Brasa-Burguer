const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHmac}=require('node:crypto');
const vm=require('node:vm');
const ts=require('typescript');

const contexto={exports:{},require:nome=>nome==='node:crypto'?require(nome):{},Buffer,URL};
const fonte=readFileSync('lib/provedores/mercado-pago.ts','utf8');
vm.runInNewContext(ts.transpileModule(fonte,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,contexto);
const {conferirCobranca,estadoCobranca,urlCheckout,assinaturaValida}=contexto.exports;

const id='ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9';
const pedido='11111111-1111-4111-8111-111111111111';
const cobranca={id,external_reference:pedido,currency:'BRL',user_id:'123',total_amount:'50.00',status:'processed',status_detail:'accredited',total_paid_amount:'50.00'};
assert(conferirCobranca(cobranca,pedido,5000,'123'));
assert(!conferirCobranca({...cobranca,user_id:'456'},pedido,5000,'123'));
assert(!conferirCobranca({...cobranca,currency:'USD'},pedido,5000,'123'));
assert(!conferirCobranca({...cobranca,id:id.replace('ORDTST','ORD')},pedido,5000,'123'));
assert(!conferirCobranca(cobranca,'outro',5000,'123'));
assert(!conferirCobranca(cobranca,pedido,5100,'123'));
assert.equal(estadoCobranca(cobranca,5000),'recebido');
assert.equal(estadoCobranca({...cobranca,total_paid_amount:'50'},5000),'recebido');
assert.equal(estadoCobranca({...cobranca,total_paid_amount:'49.99'},5000),'em_revisao');
assert.equal(estadoCobranca({...cobranca,status:'processing'},5000),'pendente');
assert.equal(estadoCobranca({...cobranca,status_detail:'partially_refunded'},5000),'em_revisao');
assert.equal(estadoCobranca({...cobranca,status:'refunded'},5000),'estornado');
assert.equal(urlCheckout('https://www.mercadopago.com.br/checkout/v1/redirect?order_id='+id)?.includes(id),true);
assert.equal(urlCheckout('https://www.mercadopago.com.br.example.test/checkout/v1/redirect'),null);

const tsAssinatura='1742505638683';
const requestId='teste-webhook';
const segredo='segredo-sintetico';
const assinatura=createHmac('sha256',segredo).update(`id:${id.toLowerCase()};request-id:${requestId};ts:${tsAssinatura};`).digest('hex');
const requisicao=new Request('https://example.test/webhook',{headers:{'x-signature':`ts=${tsAssinatura},v1=${assinatura}`,'x-request-id':requestId}});
assert(assinaturaValida(requisicao,id,segredo));
assert(!assinaturaValida(requisicao,id+'A',segredo));
assert(!assinaturaValida(requisicao,id,'outro-segredo'));
