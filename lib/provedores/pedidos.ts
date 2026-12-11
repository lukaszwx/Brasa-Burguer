import {referenciaPix,type Pagamento} from '../pagamentos';
import {FieldPath} from 'firebase-admin/firestore';
import {bancoBrasa} from './firebase';
import {podeMudarEstado} from '../estados-pedido';

type EntradaPedido = {
  resumo: string;
  nome: string;
  endereco: string;
  observacao: string;
  recebimento: string;
  pagamento?: Pagamento|null;
};

export type Pedido = EntradaPedido & {
  id: string;
  token: string;
  estado: string;
  criado_em: number;
};

const pedidoEntregue = 'entregue';

export async function registrarPedido(chave: string, entrada: EntradaPedido) {
  const banco = bancoBrasa();
  const indice = banco.collection('brasa_chaves_pedido').doc(chave);
  const pedido = banco.collection('brasa_pedidos').doc(crypto.randomUUID());
  const token = crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
  const acesso = banco.collection('brasa_links_avaliacao').doc(token);
  return banco.runTransaction(async transacao => {
    const existente = await transacao.get(indice);
    if (existente.exists) {
      const anterior = await transacao.get(banco.collection('brasa_pedidos').doc(existente.get('id')));
      return anterior.data() as Pedido | undefined;
    }
    const novo = {...entrada, id: pedido.id, token, estado: 'preparado', criado_em: Date.now()};
    transacao.create(pedido, novo);
    transacao.create(indice, {id: pedido.id});
    transacao.create(acesso, {id: pedido.id});
    return novo;
  });
}

export async function listarPedidos(antes?: number, ultimo?: string) {
  const consulta = bancoBrasa().collection('brasa_pedidos')
    .orderBy('criado_em', 'desc').orderBy(FieldPath.documentId(), 'desc').limit(50);
  const resultado = await (antes && ultimo ? consulta.startAfter(antes, ultimo) : consulta).get();
  return resultado.docs.map(doc => {
    const pedido = doc.data() as Pedido;
    const pagamento = pedido.pagamento?.fluxo==='online'
      ? {fluxo:pedido.pagamento.fluxo,meio:pedido.pagamento.meio,estado:pedido.pagamento.estado,trocoParaCentavos:null}
      : pedido.pagamento;
    return {...pedido, pagamento, token: pedido.estado === pedidoEntregue ? pedido.token : null};
  });
}

export async function editarPedido(id: string, estado: string, apagarDados: boolean) {
  const banco = bancoBrasa();
  const documento = banco.collection('brasa_pedidos').doc(id);
  return banco.runTransaction(async transacao => {
    const pedido = (await transacao.get(documento)).data() as Pedido | undefined;
    if (!pedido) return 'Pedido não encontrado.';
    if (apagarDados) {
      if (![pedidoEntregue, 'cancelado'].includes(pedido.estado)) return 'Conclua o atendimento primeiro.';
      const resumo = JSON.parse(pedido.resumo);
      for (const linha of resumo.linhas) linha.observacao = '';
      transacao.update(documento, {nome: '', endereco: '', observacao: '', resumo: JSON.stringify(resumo)});
      return null;
    }
    if (!podeMudarEstado(pedido.estado, estado)) return 'Transição de estado inválida.';
    if (estado==='preparando' && pedido.pagamento?.fluxo==='online' && pedido.pagamento.estado!=='recebido') {
      return 'Aguarde a aprovação do pagamento online antes de preparar o pedido.';
    }
    if (estado===pedidoEntregue && pedido.pagamento && pedido.pagamento.estado!=='recebido') return 'Confirme o recebimento antes de concluir o pedido.';
    transacao.update(documento, {estado});
    return null;
  });
}

export async function confirmarRecebimento(id:string, operador:string, valor:unknown, referenciaInformada:unknown) {
  const banco=bancoBrasa();
  const documento=banco.collection('brasa_pedidos').doc(id);
  return banco.runTransaction(async transacao=>{
    const pedido=(await transacao.get(documento)).data() as Pedido|undefined;
    const pagamento=pedido?.pagamento;
    if (!pedido || pagamento?.fluxo!=='manual') return 'Pedido sem pagamento manual.';
    if (!['confirmado','preparando'].includes(pedido.estado)) return 'Confirme o pedido antes de registrar o recebimento.';
    const {total}=JSON.parse(pedido.resumo) as {total:number};
    if (!Number.isSafeInteger(valor) || valor!==total) return 'O valor recebido precisa ser igual ao total do pedido.';
    const referencia=pagamento.meio==='pix_manual'?referenciaPix(referenciaInformada):null;
    if (pagamento.meio==='pix_manual'&&!referencia) return 'Informe o identificador da transação Pix (EndToEndId).';
    if (pagamento.estado==='recebido') {
      return pagamento.confirmacao?.referencia===referencia?null:'Este pedido já tem um recebimento registrado.';
    }
    if (referencia) {
      const indice=banco.collection('brasa_referencias_pix').doc(referencia);
      const anterior=await transacao.get(indice);
      if (anterior.exists) return 'Esse Pix já foi usado para confirmar um pedido.';
      transacao.create(indice,{pedidoId:id});
    }
    transacao.update(documento,{
      'pagamento.estado':'recebido',
      'pagamento.confirmacao':{valorCentavos:total,operador,confirmadoEm:Date.now(),referencia},
    });
    return null;
  });
}
