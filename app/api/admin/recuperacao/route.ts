import {limitarRequisicao} from '../../../../lib/seguranca';
import {lerFormularioLimitado,respostaErroCorpo} from '../../../../lib/seguranca-core';
import {NextResponse} from 'next/server';
import {mesmaOrigem} from '../../../../lib/autorizacao';
import {identidadeBrasa, papelAdministrativo} from '../../../../lib/provedores/firebase';

const resposta = (dados: object, status = 200) => NextResponse.json(dados, {
  status, headers: {'Cache-Control': 'no-store'},
});

export async function POST(requisicao: Request) {
  if (!mesmaOrigem(requisicao)) return resposta({erro: 'Acesso restrito.'}, 403);
  const bloqueio=await limitarRequisicao(requisicao,'recuperacao');if(bloqueio)return bloqueio;
  const chave = process.env.FIREBASE_WEB_API_KEY;
  if (!chave) return resposta({erro: 'Recuperação indisponível.'}, 503);
  const sucesso = () => resposta({sucesso: true});
  try {
    const dados = await lerFormularioLimitado(requisicao,4096);
    const endereco = dados.get('email');
    const email = typeof endereco === 'string' ? endereco.trim() : '';
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return resposta({erro: 'Informe um e-mail válido.'}, 400);
    }
    // Não permitir que o endpoint de administração crie novas contas.
    // A resposta pública é a mesma para contas inexistentes ou não autorizadas.
    const auth = identidadeBrasa();
    const conta = await auth.getUserByEmail(email).catch((erro: {code?: string}) => {
      if (erro.code === 'auth/user-not-found') return null;
      throw erro;
    });
    if (!conta || conta.disabled || !papelAdministrativo({uid: conta.uid, email: conta.email, admin: conta.customClaims?.admin})) return sucesso();
    const emulador = !process.env.VERCEL && process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const origem = (emulador ? `http://${emulador}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com');
    const payload = {requestType: 'PASSWORD_RESET', email};
    const envio = await fetch(origem + '/v1/accounts:sendOobCode?' + new URLSearchParams({key: chave}), {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload), cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (!envio.ok) {
      // Não registrar e-mails, links, tokens, chaves ou dados da resposta.
      console.warn('Brasa: falha no envio de recuperação', envio.status);
    }
    return sucesso();
  } catch (erro) {
    const falha=respostaErroCorpo(erro);if(falha)return falha;
    return resposta({erro: 'Não foi possível concluir a solicitação. Tente novamente mais tarde.'}, 503);
  }
}
