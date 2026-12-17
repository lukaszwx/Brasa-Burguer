/** Exclusivo da branch de laboratório. Não importe na versão comercial. */
export const projetoLaboratorio = 'demo-brasa-lab';
export const origemLaboratorio = 'http://127.0.0.1:3001';
export const numeroLaboratorio = '5500000000000'; // DDD inexistente: destino fictício.

export function assertAmbienteLaboratorio(env: Record<string, string | undefined> = process.env): void {
  if (env.VERCEL || env.FIREBASE_PROJECT_ID !== projetoLaboratorio ||
      env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' ||
      env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' ||
      env.FIREBASE_WEB_API_KEY !== 'fake-api-key' ||
      !!env.FIREBASE_PRIVATE_KEY || !!env.FIREBASE_CLIENT_EMAIL ||
      !!env.GOOGLE_APPLICATION_CREDENTIALS || !!env.CLOUDINARY_API_SECRET ||
      !!env.CLOUDINARY_API_KEY || !!env.CLOUDINARY_CLOUD_NAME) {
    throw new Error('Laboratório bloqueado: use apenas o projeto demo-brasa-lab e os emuladores locais. Execute npm run laboratorio.');
  }
}

export function urlWhatsAppLaboratorio(mensagem: string) {
  return origemLaboratorio + '/laboratorio/whatsapp?text=' + encodeURIComponent(mensagem);
}
