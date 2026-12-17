const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {assertAmbienteLaboratorio,urlWhatsAppLaboratorio}=require('../lib/laboratorio.ts');
const {validarPedidoPreparado}=require('../lib/pedido-preparado.ts');
const env={FIREBASE_PROJECT_ID:'demo-brasa-lab',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',FIREBASE_WEB_API_KEY:'fake-api-key'};
test('aceita somente a configuração exata do emulador local',()=>assert.doesNotThrow(()=>assertAmbienteLaboratorio(env)));
test('falha fechada se houver projeto, host ou chave real, emulador faltando ou Vercel',()=>{
  for(const alteracao of [
    {FIREBASE_PROJECT_ID:'meu-projeto-real'}, {FIRESTORE_EMULATOR_HOST:undefined},
    {FIREBASE_AUTH_EMULATOR_HOST:'example.test:9099'}, {FIRESTORE_EMULATOR_HOST:'0.0.0.0:8080'},
    {FIREBASE_WEB_API_KEY:'qualquer-outra'}, {VERCEL:'1'}, {FIREBASE_PRIVATE_KEY:'chave'},
    {FIREBASE_CLIENT_EMAIL:'real@example.test'}, {GOOGLE_APPLICATION_CREDENTIALS:'/cred.json'},
    {CLOUDINARY_API_KEY:'chave'}, {CLOUDINARY_API_SECRET:'segredo'}, {CLOUDINARY_CLOUD_NAME:'conta-real'},
  ])assert.throws(()=>assertAmbienteLaboratorio({...env,...alteracao}),/Laboratório bloqueado/);
});
test('pedido usa apenas o simulador local e não aceita URL externa',()=>{
  const url=urlWhatsAppLaboratorio('Pedido fictício <teste>');
  assert.equal(new URL(url).origin,'http://127.0.0.1:3001');
  assert.equal(new URL(url).searchParams.get('text'),'Pedido fictício <teste>');
  const dados={url,criadoEm:Date.now(),total:2490,quantidade:1};
  assert(validarPedidoPreparado(dados));
  assert.equal(validarPedidoPreparado({...dados,url:'https://wa.me/5500000000000'}),null);
  assert.equal(validarPedidoPreparado({...dados,url:'http://127.0.0.1:3001@external.test/laboratorio/whatsapp'}),null);
});
test('Vercel desabilitada para a branch e emuladores restritos a loopback',()=>{
  const v=JSON.parse(fs.readFileSync('vercel.json','utf8'));
  assert.equal(v.git.deploymentEnabled['laboratorio-seguranca'],false);
  const f=JSON.parse(fs.readFileSync('firebase.json','utf8'));
  for(const nome of ['auth','firestore','ui'])assert.equal(f.emulators[nome].host,'127.0.0.1');
});
