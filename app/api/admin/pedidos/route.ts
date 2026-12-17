import {auditarAdmin} from '../../../../lib/seguranca';
import {lerJsonLimitado,respostaErroCorpo} from '../../../../lib/seguranca-core';
import {mesmaOrigem, verificarAdministrador} from '../../../../lib/autorizacao';
import {editarPedido, listarPedidos} from '../../../../lib/provedores/pedidos';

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
  const admin=mesmaOrigem(requisicao)?await verificarAdministrador():null;
  if (!admin) return falha('Acesso restrito.',403);
  let dados:Record<string,unknown>;
  try {dados=await lerJsonLimitado(requisicao,8192) as Record<string,unknown>;}
  catch(erro){return respostaErroCorpo(erro)??falha('Dados inválidos.',400);}
  if (!dados || typeof dados.id !== 'string' || !idValido.test(dados.id)) return falha('Pedido inválido.', 400);
  try {
    const erro = await editarPedido(dados.id, typeof dados.estado === 'string' ? dados.estado : '', dados.apagarDados === true);
    if(erro)return falha(erro,400);
    await auditarAdmin(admin.uid,dados.apagarDados===true?'pedido.apagar_dados':'pedido.alterar_estado',dados.id);
    return Response.json({sucesso:true}, {headers:cabecalhos});
  } catch {
    return falha('Não foi possível atualizar o pedido.', 503);
  }
}
