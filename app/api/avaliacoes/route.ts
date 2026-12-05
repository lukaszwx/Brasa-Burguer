import {mesmaOrigem} from '../../../lib/autorizacao';
import {validarAvaliacao} from '../../../lib/estados-pedido';
import {avaliacoesPublicas,enviarAvaliacao} from '../../../lib/provedores/avaliacoes';

const headers = {'Cache-Control':'no-store'};

export async function GET() {
  try {
    return Response.json(await avaliacoesPublicas(),{headers});
  } catch {
    return Response.json([],{status:503,headers});
  }
}

export async function POST(requisicao:Request) {
  if (!mesmaOrigem(requisicao)) return Response.json({erro:'Origem não permitida.'},{status:403,headers});
  const dados = await requisicao.json().catch(()=>null) as Record<string,unknown>|null;
  if (!dados || typeof dados.token !== 'string' || !/^[a-f0-9]{64}$/.test(dados.token)) {
    return Response.json({erro:'Link de avaliação inválido.'},{status:400,headers});
  }
  let avaliacao;
  try {
    if (dados.contexto !== true) avaliacao = validarAvaliacao(dados);
  } catch (erro) {
    return Response.json({erro:erro instanceof Error ? erro.message : 'Avaliação inválida.'},{status:400,headers});
  }
  try {
    const {corpo,status} = await enviarAvaliacao(dados.token,avaliacao);
    return Response.json(corpo,{status,headers});
  } catch {
    return Response.json({erro:'Não foi possível acessar a avaliação.'},{status:503,headers});
  }
}
