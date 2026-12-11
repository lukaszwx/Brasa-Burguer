export const meiosManuais = {
  pix_manual: 'Pix pelo WhatsApp',
  cartao_presencial: 'Cartão na entrega ou retirada',
  dinheiro: 'Dinheiro',
} as const;

export type MeioManual = keyof typeof meiosManuais;
export type PagamentoManual = {
  fluxo:'manual';
  meio:MeioManual;
  estado:'pendente'|'recebido';
  trocoParaCentavos:number|null;
  confirmacao?:{valorCentavos:number; operador:string; confirmadoEm:number; referencia:string|null};
};

export function meioManualValido(meio:unknown):meio is MeioManual {
  return typeof meio==='string' && Object.hasOwn(meiosManuais,meio);
}

export function selecionarPagamento(meios:MeioManual[]|undefined, meio:unknown, troco:unknown, total:number):PagamentoManual|null {
  if (!meios?.length && (meio===undefined || meio==='') && (troco===undefined || troco===null)) return null;
  if (!meioManualValido(meio) || !meios?.includes(meio)) throw new Error('Escolha uma forma de pagamento disponível.');
  if (troco!==undefined && troco!==null && (meio!=='dinheiro' || typeof troco!=='number' ||
      !Number.isSafeInteger(troco) || troco<total || troco>total+100000)) {
    throw new Error('Informe um valor para troco entre o total do pedido e até R$ 1.000 a mais.');
  }
  return {fluxo:'manual',meio,estado:'pendente',trocoParaCentavos:typeof troco==='number'?troco:null};
}

export function referenciaPix(valor:unknown) {
  if (typeof valor!=='string') return null;
  const referencia=valor.trim().toUpperCase();
  return /^E[A-Z0-9]{31}$/.test(referencia)?referencia:null;
}

export function rotuloPagamento(meio:MeioManual, recebimento:string) {
  if(meio==='pix_manual') return meiosManuais[meio];
  return (meio==='dinheiro'?'Dinheiro':'Cartão')+(recebimento==='entrega'?' na entrega':' na retirada');
}

export type EstadoOnline = 'pendente'|'recebido'|'encerrado'|'em_revisao'|'estornado';

export type PagamentoOnline = {
  fluxo:'online';
  meio:'mercado_pago';
  estado:EstadoOnline;
  trocoParaCentavos:null;
  acesso:string;
  conta:string;
  provedorId?:string;
  checkoutUrl?:string;
  atualizadoEm?:number;
};

export type Pagamento = PagamentoManual|PagamentoOnline;
