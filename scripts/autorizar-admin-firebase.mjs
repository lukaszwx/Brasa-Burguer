import {cert,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';

const [uid] = process.argv.slice(2);
if (!uid || uid.length > 128) throw new Error('Informe o UID exato da conta Firebase.');
const {FIREBASE_PROJECT_ID:projectId,FIREBASE_CLIENT_EMAIL:clientEmail,FIREBASE_PRIVATE_KEY:privateKey} = process.env;
if (!projectId || !clientEmail || !privateKey) throw new Error('Configure as credenciais Firebase do servidor.');
const auth = getAuth(initializeApp({projectId,credential:cert({projectId,clientEmail,privateKey:privateKey.replace(/\\n/g,'\n')})}));
const conta = await auth.getUser(uid);
if (!conta.emailVerified || conta.disabled) throw new Error('A conta precisa estar ativa e com o e-mail verificado.');
await auth.setCustomUserClaims(uid,{...conta.customClaims,admin:true});
console.log('Administrador autorizado. Entre novamente para renovar a sessão.');
