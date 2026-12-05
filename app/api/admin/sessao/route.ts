import {NextResponse} from 'next/server';
import {mesmaOrigem} from '../../../../lib/autorizacao';
import {administradorFirebase, cookieAdmin, duracaoSessao, identidadeBrasa} from '../../../../lib/provedores/firebase';

function falha(mensagem: string, status: number) {
  return NextResponse.json({erro: mensagem}, {status, headers: {'Cache-Control': 'no-store'}});
}

export async function POST(requisicao: Request) {
  if (!mesmaOrigem(requisicao)) return falha('Acesso restrito.', 403);
  if (Number(requisicao.headers.get('content-length')) > 8192) return falha('Credenciais inválidas.', 400);
  const chave = process.env.FIREBASE_WEB_API_KEY;
  if (!chave) return falha('Login indisponível.', 503);

  try {
    const formulario = await requisicao.formData();
    const email = formulario.get('email');
    const password = formulario.get('senha');
    if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 256 || !email || !password) {
      return falha('Credenciais inválidas.', 401);
    }

    const emulador = !process.env.VERCEL && process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const origem = emulador ? `http://${emulador}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
    const login = await fetch(origem + '/v1/accounts:signInWithPassword?' + new URLSearchParams({key: chave}), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password, returnSecureToken: true}),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    const {idToken,error} = await login.json() as {idToken?: string;error?:{message?:string}};
    if (login.status === 429 || error?.message?.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER')) {
      return falha('Muitas tentativas. Tente novamente mais tarde.', 429);
    }
    if (!login.ok) return falha('Credenciais inválidas.', 401);
    if (!idToken) return falha('Credenciais inválidas.', 401);
    const auth = identidadeBrasa();
    const conta = await auth.verifyIdToken(idToken, true);
    if (!administradorFirebase(conta) || Date.now() / 1000 - conta.auth_time > 300) {
      return falha('Credenciais inválidas.', 401);
    }

    const sessao = await auth.createSessionCookie(idToken, {expiresIn: duracaoSessao * 1000});
    const resposta = NextResponse.json({sucesso: true}, {headers: {'Cache-Control': 'no-store'}});
    resposta.cookies.set(cookieAdmin, sessao, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' && !emulador,
      sameSite: 'strict',
      path: '/',
      maxAge: duracaoSessao,
    });
    return resposta;
  } catch {
    return falha('Login indisponível.', 503);
  }
}

export async function DELETE(requisicao: Request) {
  if (!mesmaOrigem(requisicao)) return falha('Acesso restrito.', 403);
  const resposta = NextResponse.json({sucesso: true}, {headers: {'Cache-Control': 'no-store'}});
  resposta.cookies.delete(cookieAdmin);
  return resposta;
}
