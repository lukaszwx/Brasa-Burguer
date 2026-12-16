// Manutenção manual; não é importado pelo aplicativo nem executado em builds normais.
import {cert, initializeApp, deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';

async function recuperar() {
  const [email, validade] = process.argv.slice(2);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isFinite(Number(validade))) {
    throw new Error('Informe o e-mail e o prazo da operação de manutenção.');
  }
  if (Date.now() > Number(validade)) {
    console.log('BRASA_RECUPERACAO: prazo encerrado; nenhuma alteração.');
    return;
  }
  const {FIREBASE_PROJECT_ID:projectId,FIREBASE_CLIENT_EMAIL:clientEmail,FIREBASE_PRIVATE_KEY:privateKey} = process.env;
  if (!projectId || !clientEmail || !privateKey) throw new Error('Credenciais de manutenção indisponíveis.');
  const app = initializeApp({projectId,credential:cert({projectId,clientEmail,privateKey:privateKey.replace(/\\n/g,'\n')})});
  try {
    const auth = getAuth(app);
    const conta = await auth.getUserByEmail(email);
    if (conta.disabled) throw new Error('Conta desativada; nenhuma alteração.');
    if (conta.customClaims?.admin !== true) {
      await auth.setCustomUserClaims(conta.uid, {...conta.customClaims, admin:true});
    }
    const confirmacao = await auth.getUser(conta.uid);
    if (confirmacao.customClaims?.admin !== true) throw new Error('Permissão não confirmada.');
    console.log('BRASA_RECUPERACAO: admin=true confirmado; email_verificado=' + confirmacao.emailVerified);
  } finally { await deleteApp(app); }
}

recuperar().catch(erro => {
  // Evita imprimir credenciais, tokens, endereços ou dados da conta nos logs.
  console.error('BRASA_RECUPERACAO: falhou; codigo=' + (erro?.code ?? 'manutencao'));
  process.exitCode = 1;
});
