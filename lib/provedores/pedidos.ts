import {FieldPath} from 'firebase-admin/firestore';
import {bancoBrasa} from './firebase';
import {podeMudarEstado} from '../estados-pedido';

type EntradaPedido = {
  resumo: string;
  nome: string;
  endereco: string;
  observacao: string;
  recebimento: string;
};

type Pedido = EntradaPedido & {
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
    return {...pedido, token: pedido.estado === pedidoEntregue ? pedido.token : null};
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
    transacao.update(documento, {estado});
    return null;
  });
}
