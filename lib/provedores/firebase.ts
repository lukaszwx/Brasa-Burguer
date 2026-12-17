import 'server-only';
import {getApps, initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {assertAmbienteLaboratorio, projetoLaboratorio} from '../laboratorio';

export const cookieAdmin = 'brasa_lab_admin';
export const duracaoSessao = 4 * 60 * 60;

function firebase() {
  // Não existe caminho alternativo para o Firebase real nesta branch.
  assertAmbienteLaboratorio();
  const existente = getApps().find(app => app.name === 'brasa-lab');
  if (existente) return existente;
  return initializeApp({projectId: projetoLaboratorio}, 'brasa-lab');
}

export function bancoBrasa() {return getFirestore(firebase());}
export function identidadeBrasa() {return getAuth(firebase());}
export {administradorFirebase, papelAdministrativo} from '../papel-admin';
