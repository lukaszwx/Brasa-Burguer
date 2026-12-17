import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {initializeApp, deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {assertAmbienteLaboratorio, projetoLaboratorio, numeroLaboratorio} from '../lib/laboratorio.ts';
import {catalogoExemplo} from '../lib/exemplo.ts';
import {configuracaoPadrao} from '../lib/tipos.ts';

// Bloqueio antes de criar qualquer cliente SDK.
assertAmbienteLaboratorio();
const app=initializeApp({projectId:projetoLaboratorio},'brasa-lab-seed');
const auth=getAuth(app), banco=getFirestore(app);
const senha='BrasaLab!2026'; // Conta fictícia, válida somente no emulador.
try {
  for (const conta of [
    {uid:'lab-admin',email:'admin@brasa-lab.test',emailVerified:true,admin:true},
    {uid:'lab-cliente',email:'cliente@brasa-lab.test',emailVerified:true,admin:false},
  ]) {
    const {admin,...usuario}=conta;
    try {await auth.getUser(usuario.uid);} catch(erro) {
      if(erro.code!=='auth/user-not-found')throw erro;
      await auth.createUser({...usuario,password:senha});
    }
    await auth.setCustomUserClaims(usuario.uid,{admin});
  }
  const categorias=['Burgers','Combos','Porções','Bebidas'];
  const batch=banco.batch();
  for(const [ordem,nome] of categorias.entries()){
    const id='lab-categoria-'+ordem;
    batch.set(banco.collection('brasa_categorias').doc(id),{id,nome,ordem});
  }
  for(const produto of catalogoExemplo){
    const id=String(produto.id);
    batch.set(banco.collection('brasa_produtos').doc(id),{
      id,nome:produto.name,descricao:produto.desc,precoCentavos:Math.round(produto.price*100),
      imagem:'/cardapio/assets/'+produto.image+'.jpg',categoriaId:'lab-categoria-'+categorias.indexOf(produto.category),
      disponibilidade:'ativo',destaque:Boolean(produto.badge),ingredientes:[],grupos:[],
    });
  }
  batch.set(banco.collection('brasa_configuracoes').doc('negocio'),{
    ...configuracaoPadrao,nome:'Brasa Burger — LAB',whatsapp:numeroLaboratorio,taxaEntregaCentavos:500,
    pedidoMinimoCentavos:0,horarios:[],googleAnalyticsId:'',indexacaoAtiva:false,
  });
  await batch.commit();
} finally {await deleteApp(app);}

console.log('\nLAB PRONTO — dados fictícios, sem serviços reais.');
console.log('Site: http://127.0.0.1:3001 | Admin: http://127.0.0.1:3001/admin');
console.log('Emuladores: http://127.0.0.1:4000');
console.log('Admin: admin@brasa-lab.test | Cliente: cliente@brasa-lab.test | Senha fictícia: '+senha);
const bin=join(process.cwd(),'node_modules','next','dist','bin','next');
let filho;
function executar(args){return new Promise((resolve,reject)=>{
  filho=spawn(process.execPath,[bin,...args],{stdio:'inherit',env:process.env});
  filho.on('error',reject);filho.on('exit',(codigo,sinal)=>codigo===0||sinal?resolve():reject(new Error('Next.js terminou com código '+codigo)));
});}
for(const sinal of ['SIGINT','SIGTERM'])process.on(sinal,()=>filho?.kill(sinal));
if(process.argv.includes('--producao')){await executar(['build']);await executar(['start','--hostname','127.0.0.1','--port','3001']);}
else await executar(['dev','--hostname','127.0.0.1','--port','3001']);
