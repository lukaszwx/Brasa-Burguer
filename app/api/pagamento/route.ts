import {mesmaOrigem} from '../../../lib/autorizacao';
import {consultarPedidoOnline,iniciarCobrancaOnline,uuidValido} from '../../../lib/provedores/pagamentos-online';

const headers={'Cache-Control':'no-store'};
function erro(mensagem:string,status:number) {
  return Response.json({erro:mensagem},{status,headers});
}

export async function POST(requisicao:Request) {
  if (!mesmaOrigem(requisicao)) return erro('Origem não permitida.',403);
  const dados=await requisicao.json().catch(()=>null) as Record<string,unknown>|null;
  if (!dados || typeof dados.id!=='string' || typeof dados.acesso!=='string' || !uuidValido.test(dados.acesso)) {
    return erro('Pedido inválido.',400);
  }
  try {
    if (dados.acao==='iniciar') {
      const url=await iniciarCobrancaOnline(dados.id,dados.acesso);
      return url?Response.json({url},{headers}):erro('Esta cobrança não pode ser aberta.',409);
    }
    const registro=await consultarPedidoOnline(dados.id,dados.acesso);
    if (!registro) return erro('Pedido não encontrado.',404);
    return Response.json({
      estado:registro.pagamento.estado,cancelado:registro.pedido.estado==='cancelado',total:registro.total,
    },{headers});
  } catch {
    return erro('Pagamento indisponível. Tente novamente no mesmo pedido.',503);
  }
}
