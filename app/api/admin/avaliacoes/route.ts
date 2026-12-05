import {mesmaOrigem,verificarAdministrador} from '../../../../lib/autorizacao';
import {listarAvaliacoes,moderarAvaliacao} from '../../../../lib/provedores/avaliacoes';

const headers = {'Cache-Control':'no-store'};
const idValido = /^[a-zA-Z0-9-]{1,80}$/;
const motivos = ['Dados pessoais','Ofensa ou ameaça','Spam ou conteúdo sem relação com o pedido'];

function falha(erro:string,status:number) {
  return Response.json({erro},{status,headers});
}

export async function GET(requisicao:Request) {
  if (!await verificarAdministrador()) return falha('Acesso restrito.',403);
  const parametros = new URL(requisicao.url).searchParams;
  const antes = Number(parametros.get('antes'));
  const ultimo = parametros.get('ultimo') || '';
  if (parametros.has('antes') && (!Number.isSafeInteger(antes) || antes < 1 || !idValido.test(ultimo))) return falha('Página inválida.',400);
  try {
    return Response.json(await listarAvaliacoes(antes,ultimo),{headers});
  } catch {
    return falha('Não foi possível listar as avaliações.',503);
  }
}

export async function PATCH(requisicao:Request) {
  if (!mesmaOrigem(requisicao) || !await verificarAdministrador()) return falha('Acesso restrito.',403);
  const dados = await requisicao.json().catch(()=>null) as Record<string,unknown>|null;
  if (!dados || typeof dados.id!=='string' || !idValido.test(dados.id) || typeof dados.estado!=='string' || !['pendente','publicada','oculta'].includes(dados.estado) ||
      typeof dados.resposta!=='string' || dados.resposta.length>1000) return falha('Dados inválidos.',400);
  if (dados.estado==='oculta' && (typeof dados.motivo!=='string' || !motivos.includes(dados.motivo))) return falha('Informe um motivo de moderação.',400);
  try {
    await moderarAvaliacao(dados.id,{estado:dados.estado,motivo:dados.estado==='oculta'?String(dados.motivo):'',resposta:dados.resposta.trim()});
    return Response.json({sucesso:true},{headers});
  } catch {
    return falha('Não foi possível atualizar a avaliação.',503);
  }
}
