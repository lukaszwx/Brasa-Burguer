import {eventoSeguranca} from './seguranca';
import {cookies} from 'next/headers';
import {administradorFirebase, cookieAdmin, identidadeBrasa} from './provedores/firebase';

export async function verificarAdministrador() {
  const sessao = (await cookies()).get(cookieAdmin)?.value;
  if (!sessao) return null;
  try {
    const conta = await identidadeBrasa().verifySessionCookie(sessao, true);
    return administradorFirebase(conta) ? conta : null;
  } catch {
    eventoSeguranca('sessao_invalida','admin',403);
    return null;
  }
}

export function mesmaOrigem(requisicao: Request) {
  const destino = new URL(requisicao.url);
  const host = requisicao.headers.get('host') || destino.host;
  return requisicao.headers.get('origin') === destino.protocol + '//' + host;
}
