import 'server-only';
import {cert, getApps, initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

export const cookieAdmin = 'brasa_admin';
export const duracaoSessao = 4 * 60 * 60;

function firebase() {
  if (process.env.VERCEL && (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST)) {
    throw new Error('Configuração Firebase inválida para o deploy.');
  }
  const existente = getApps().find(app => app.name === 'brasa');
  if (existente) return existente;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (projectId && process.env.FIRESTORE_EMULATOR_HOST && !process.env.VERCEL) {
    return initializeApp({projectId}, 'brasa');
  }
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase do servidor indisponível.');
  }
  return initializeApp({projectId, credential: cert({projectId, clientEmail, privateKey})}, 'brasa');
}

export function bancoBrasa() {
  return getFirestore(firebase());
}

export function identidadeBrasa() {
  return getAuth(firebase());
}

export function administradorFirebase(conta: {admin?: unknown; email_verified?: boolean}) {
  return conta.admin === true && conta.email_verified === true;
}
