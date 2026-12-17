import 'server-only';
import {createHmac, createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {bancoBrasa} from './provedores/firebase';
import {avaliarLimites, type Contadores, type EscopoLimite} from './seguranca-core';

const diaMs = 24 * 60 * 60_000;

// Somente a Vercel fornece um IP de origem confiável neste deploy.
// Fora dela, não aceitar cabeçalhos de IP fornecidos pelo cliente.
function chaveLimite(requisicao: Request, escopo: EscopoLimite) {
  const ip = process.env.VERCEL ? (requisicao.headers.get('x-forwarded-for') ?? '').trim() : '';
  const origem = isIP(ip) ? ip : 'origem-desconhecida';
  const segredo = process.env.BRASA_SECURITY_SECRET || process.env.FIREBASE_PRIVATE_KEY ||
    (!process.env.VERCEL && process.env.FIRESTORE_EMULATOR_HOST ? 'brasa-emulador-local' : '');
  if (!segredo) throw new Error('Configuração de segurança indisponível.');
  // Chave derivada e separada do contexto de autenticação Firebase. Nenhum IP em claro é salvo.
  const chave = createHash('sha256').update('brasa-rate-limit-v1\0' + segredo).digest();
  return createHmac('sha256', chave).update(escopo + '\0' + origem).digest('hex');
}

export function eventoSeguranca(evento: string, escopo: string, status: number) {
  // Logs estruturados, sem corpo HTTP, IP, e-mail, senha ou token.
  console.warn(JSON.stringify({servico:'brasa-burger',evento,escopo,status,em:new Date().toISOString()}));
}

/** Limitação distribuída, atômica e fail-closed em todas as instâncias serverless. */
export async function limitarRequisicao(requisicao: Request, escopo: EscopoLimite): Promise<Response | null> {
  try {
    const banco = bancoBrasa();
    const referencia = banco.collection('brasa_limites').doc(chaveLimite(requisicao,escopo));
    const resultado = await banco.runTransaction(async transacao => {
      const documento = await transacao.get(referencia);
      const agora = Date.now();
      const anterior = documento.data() as Contadores|undefined;
      const decisao = avaliarLimites(anterior, agora, escopo);
      if (decisao.permitido) transacao.set(referencia, {...decisao.contadores, expiraEm: new Date(agora + 2 * diaMs)});
      return decisao;
    });
    if (resultado.permitido) return null;
    eventoSeguranca('limite_excedido',escopo,429);
    return Response.json({erro:'Muitas tentativas. Aguarde e tente novamente.'},{status:429,headers:{'Retry-After':String(resultado.retryAfter),'Cache-Control':'no-store'}});
  } catch {
    eventoSeguranca('limite_indisponivel',escopo,503);
    return Response.json({erro:'Serviço temporariamente indisponível. Tente novamente.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}

/** Registra ação concluída, sem incluir PII de clientes nem conteúdo alterado.
 * Falha de auditoria é sinalizada no log; não repete uma mutação já executada.
 */
export async function auditarAdmin(uid: string, acao: string, alvo?: string) {
  const agora = Date.now();
  const registro = {acao, ator:uid, ...(alvo && /^[a-zA-Z0-9.-]{1,100}$/.test(alvo)?{alvo}:{}), em:new Date(agora), expiraEm:new Date(agora + 90 * diaMs)};
  try {
    await bancoBrasa().collection('brasa_auditoria').add(registro);
    console.info(JSON.stringify({servico:'brasa-burger',evento:'auditoria_admin',acao,em:new Date(agora).toISOString()}));
  } catch {
    eventoSeguranca('auditoria_indisponivel',acao,503);
  }
}
