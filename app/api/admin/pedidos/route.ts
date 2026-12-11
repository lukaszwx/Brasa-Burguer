import {atualizarPagamentoOnline} from '../../../../lib/provedores/pagamentos-online';
import {mesmaOrigem, verificarAdministrador} from '../../../../lib/autorizacao';
import {confirmarRecebimento, editarPedido, listarPedidos} from '../../../../lib/provedores/pedidos';

const cabecalhos = {'Cache-Control': 'no-store'};
const idValido = /^[a-zA-Z0-9-]{1,80}$/;

function falha(erro: string, status: number) {
  return Response.json({erro}, {status, headers: cabecalhos});
}

export async function GET(requisicao: Request) {
  if (!await verificarAdministrador()) return falha('Acesso restrito.', 403);
  const parametros = new URL(requisicao.url).searchParams;
  const antes = Number(parametros.get('antes'));
  const ultimo = parametros.get('ultimo') || '';
  if (parametros.has('antes') && (!Number.isSafeInteger(antes) || antes < 1 || !idValido.test(ultimo))) {
    return falha('Página inválida.', 400);
  }
  try {
    return Response.json(await listarPedidos(antes, ultimo), {headers: cabecalhos});
  } catch {
    return falha('Não foi possível carregar os pedidos.', 503);
  }
}

export async function PATCH(requisicao: Request) {
  const operador = mesmaOrigem(requisicao) ? await verificarAdministrador() : null;
  if (!operador) return falha('Acesso restrito.', 403);
  const dados = await requisicao.json().catch(() => null) as Record<string,unknown>|null;
  if (!dados || typeof dados.id !== 'string' || !idValido.test(dados.id)) return falha('Pedido inválido.', 400);
  try {
    const erro = dados.acao==='confirmar_recebimento'
      ? await confirmarRecebimento(dados.id,operador.uid,dados.valorCentavos,dados.referencia)
      : dados.acao==='consultar_pagamento_online'
      ? await atualizarPagamentoOnline(dados.id)
      : await editarPedido(dados.id, typeof dados.estado === 'string' ? dados.estado : '', dados.apagarDados === true);
    return erro ? falha(erro, 400) : Response.json({sucesso:true}, {headers: cabecalhos});
  } catch {
    return falha('Não foi possível atualizar o pedido.', 503);
  }
}
