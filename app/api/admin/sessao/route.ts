import {NextResponse} from 'next/server';
import {mesmaOrigem} from '../../../../lib/autorizacao';
import {administradorFirebase, cookieAdmin, duracaoSessao, identidadeBrasa, papelAdministrativo} from '../../../../lib/provedores/firebase';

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
    const endereco = formulario.get('email');
    const email = typeof endereco === 'string' ? endereco.trim() : '';
    const password = formulario.get('senha');
    if (!email || email.length > 254 || typeof password !== 'string' || !password || password.length > 256) {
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
    if (!login.ok) {
      if (error?.message === 'OPERATION_NOT_ALLOWED' || error?.message === 'API_KEY_INVALID' || login.status >= 500) {
        return falha('Método de acesso indisponível. Consulte a configuração do Firebase.', 503);
      }
      return falha('E-mail ou senha inválidos. Confira os dados ou redefina a senha.', 401);
    }
    if (!idToken) return falha('Credenciais inválidas.', 401);
    const auth = identidadeBrasa();
    const conta = await auth.verifyIdToken(idToken, true);
    if (!papelAdministrativo(conta)) {
      // Diagnóstico somente depois da autenticação e da validação do token.
      // Nunca registrar senha, token, UID, e-mail ou valores da configuração.
      const uidConfigurado = process.env.BRASA_ADMIN_UID?.trim();
      const emailConfigurado = process.env.BRASA_ADMIN_EMAIL?.trim().toLowerCase();
      const configurado = Boolean(uidConfigurado && emailConfigurado);
      const uidConfere = Boolean(uidConfigurado && conta.uid === uidConfigurado);
      const emailConfere = Boolean(emailConfigurado && conta.email?.toLowerCase() === emailConfigurado);
      console.info('BRASA_ADMIN_DIAGNOSTICO', JSON.stringify({configurado, uidConfere, emailConfere, emailVerificado: conta.email_verified === true}));
      const codigo = !configurado ? 'ADM-CFG' : !uidConfere ? 'ADM-UID' : 'ADM-EMAIL';
      return falha('Conta autenticada, mas sem permissão administrativa (' + codigo + '). UID desta conta: ' + conta.uid, 403);
    }
    if (!administradorFirebase(conta)) return falha('Verifique seu e-mail no Firebase antes de acessar o painel.', 403);
    if (Date.now() / 1000 - conta.auth_time > 300) return falha('Sessão expirada. Entre novamente.', 401);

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
