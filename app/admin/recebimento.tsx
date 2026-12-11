'use client';

import {rotuloPagamento,type PagamentoManual} from '../../lib/pagamentos';

const dinheiro=(centavos:number)=>(centavos/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

export default function Recebimento({pagamento,recebimento,estado,total,ocupado,confirmar}:{
  pagamento:PagamentoManual;
  recebimento:string;
  estado:string;
  total:number;
  ocupado:boolean;
  confirmar:(valorCentavos:number,referencia:FormDataEntryValue|null)=>void;
}) {
  const pix=pagamento.meio==='pix_manual';
  const recebido=pagamento.estado==='recebido';
  const status=recebido?(estado==='cancelado'?'Recebido. Confira se há devolução pendente.':'Recebimento registrado'):
    estado==='cancelado'?'Cancelado sem recebimento registrado':pix?'Aguardando conferência do Pix':
      recebimento==='entrega'?'Cobrar na entrega':'Cobrar na retirada';

  return <section className="opcao-admin" aria-label="Pagamento">
    <strong>{rotuloPagamento(pagamento.meio,recebimento)} · {dinheiro(total)}</strong>
    <p>{status}</p>
    {pagamento.confirmacao&&<p className="muted">Registrado em {new Date(pagamento.confirmacao.confirmadoEm).toLocaleString('pt-BR')}{pagamento.confirmacao.referencia&&<> · Pix {pagamento.confirmacao.referencia}</>}</p>}
    {pagamento.trocoParaCentavos!==null&&<p>Troco para {dinheiro(pagamento.trocoParaCentavos)}</p>}
    {!recebido&&['confirmado','preparando'].includes(estado)&&<details>
      <summary>Registrar recebimento</summary>
      <form className="formulario" onSubmit={evento=>{
        evento.preventDefault();
        const dados=new FormData(evento.currentTarget);
        confirmar(Math.round(Number(dados.get('valor'))*100),dados.get('referencia'));
      }}>
        <p>{pix?'Confira o crédito no extrato da conta do restaurante.':'Registre depois de receber o dinheiro ou conferir a aprovação na maquininha.'}</p>
        <label>Valor recebido (R$)<input type="number" inputMode="decimal" name="valor" min="0.01" step="0.01" required/></label>
        {pix&&<label>Identificador do Pix no extrato (EndToEndId)<input name="referencia" required minLength={32} maxLength={32} autoComplete="off" spellCheck={false}/></label>}
        <button className="secundario" disabled={ocupado}>Confirmar recebimento</button>
      </form>
    </details>}
  </section>;
}
