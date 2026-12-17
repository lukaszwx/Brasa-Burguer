import {spawn} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';

if (process.env.VERCEL) throw new Error('Este laboratório nunca pode ser publicado na Vercel.');
if (!existsSync('node_modules/next/dist/bin/next')) throw new Error('Execute npm ci antes de iniciar o laboratório.');
if (readdirSync('.').some(nome=>/^\.env(?:\.|$)/.test(nome)&&nome!=='.env.example')) {
  throw new Error('Remova/mova os arquivos .env reais desta cópia. O laboratório não precisa de segredos.');
}
const producao = process.argv.slice(2).includes('--producao');
const ambiente = {...process.env};
for (const nome of ['FIREBASE_PRIVATE_KEY','FIREBASE_CLIENT_EMAIL','GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_CONFIG','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET','CLOUDINARY_CLOUD_NAME','BRASA_ADMIN_EMAIL','NODE_ENV','GOOGLE_CLOUD_PROJECT','GCLOUD_PROJECT']) delete ambiente[nome];
Object.assign(ambiente, {
  FIREBASE_PROJECT_ID:'demo-brasa-lab', GCLOUD_PROJECT:'demo-brasa-lab', GOOGLE_CLOUD_PROJECT:'demo-brasa-lab',
  FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080', FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',
  FIREBASE_WEB_API_KEY:'fake-api-key', BRASA_ADMIN_UID:'lab-admin', BRASA_SECURITY_SECRET:'apenas-laboratorio-local-sem-credenciais-reais',
  NEXT_PUBLIC_SITE_URL:'http://127.0.0.1:3001', FIREBASE_CLI_DISABLE_USAGE_REPORTING:'true',
});
const comando='npx --yes firebase-tools emulators:exec --non-interactive --project demo-brasa-lab --config firebase.json --only auth,firestore "node scripts/lab-run.mjs'+(producao?' --producao':'')+'"';
// Comando inteiramente fixo, sem parâmetros fornecidos pelo cliente.
const filho=spawn(comando, {shell:true,stdio:'inherit',env:ambiente});
filho.on('error', erro=>{console.error(erro.message);process.exitCode=1;});
filho.on('exit', codigo=>{process.exitCode=codigo??0;});
for(const sinal of ['SIGINT','SIGTERM'])process.on(sinal,()=>filho.kill(sinal));
