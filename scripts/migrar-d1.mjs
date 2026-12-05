import {parseArgs} from 'node:util';
import {DatabaseSync} from 'node:sqlite';
import {stat,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {cert,initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {v2 as cloudinary} from 'cloudinary';

const {values} = parseArgs({options:{
  banco:{type:'string'},
  imagens:{type:'string'},
  aplicar:{type:'boolean',default:false},
}});

if (!values.banco) throw new Error('Informe --banco com uma cópia SQLite migrada do D1.');
const banco = new DatabaseSync(values.banco,{readOnly:true});
const ler = sql => banco.prepare(sql).all();
const categorias = ler('SELECT id,nome,ordem FROM categorias');
const produtos = ler('SELECT id,nome,descricao,preco_centavos AS precoCentavos,imagem,categoria_id AS categoriaId,disponibilidade,destaque FROM produtos');
const grupos = ler('SELECT id,nome,minimo,maximo FROM grupos');
const opcoes = ler('SELECT id,grupo_id AS grupoId,nome,preco_centavos AS precoCentavos,limite,disponivel FROM opcoes ORDER BY rowid');
const ingredientes = ler('SELECT id,produto_id AS produtoId,nome,imagem,incluida,maxima,preco_extra_centavos AS precoExtraCentavos FROM ingredientes ORDER BY rowid');
const vinculos = ler('SELECT produto_id AS produtoId,grupo_id AS grupoId FROM produto_grupo');
const pedidos = ler('SELECT id,chave,resumo,nome,endereco,observacao,recebimento,token,estado,criado_em FROM pedidos');
const avaliacoes = ler('SELECT * FROM avaliacoes_pedidos');
const configuracoes = new Map(ler('SELECT id,dados FROM configuracoes').map(({id,dados})=>[id,JSON.parse(dados)]));
banco.close();

const tarefas = [
  ...categorias.map(dados=>['brasa_categorias',dados.id,{...dados}]),
  ...produtos.map(dados=>['brasa_produtos',dados.id,{
    ...dados, ingredientes:ingredientes.filter(item=>item.produtoId===dados.id).map(item=>({...item})),
    grupos:vinculos.filter(item=>item.produtoId===dados.id).map(item=>item.grupoId),
  }]),
  ...grupos.map(dados=>['brasa_grupos',dados.id,{...dados,opcoes:opcoes.filter(item=>item.grupoId===dados.id).map(item=>({...item}))}]),
  ...[...configuracoes].flatMap(([id,dados])=>{
    const destino = {'negocio':'negocio','adicionais-cadastrados':'adicionais','disponibilidade-adicionais':'disponibilidade'}[id];
    return destino ? [['brasa_configuracoes',destino,dados]] : [];
  }),
  ...pedidos.flatMap(({chave,...dados})=>[
    ['brasa_pedidos',dados.id,dados],
    ['brasa_chaves_pedido',chave,{id:dados.id}],
    ['brasa_links_avaliacao',dados.token,{id:dados.id}],
  ]),
  ...avaliacoes.map(dados=>['brasa_avaliacoes',dados.pedido_id,{...dados,id:dados.pedido_id}]),
];

const imagens = new Set();
for (const [, , dados] of tarefas) {
  for (const [,chave] of JSON.stringify(dados).matchAll(/\/api\/imagens\/([a-zA-Z0-9-]+\.(?:jpg|png|webp))/g)) imagens.add(chave);
}
console.log(JSON.stringify({categorias:categorias.length,produtos:produtos.length,grupos:grupos.length,pedidos:pedidos.length,avaliacoes:avaliacoes.length,imagens:imagens.size}));
if (!values.aplicar) process.exit(0);

const {
  FIREBASE_PROJECT_ID:projectId, FIREBASE_CLIENT_EMAIL:clientEmail, FIREBASE_PRIVATE_KEY:privateKey,
  CLOUDINARY_CLOUD_NAME:cloud_name, CLOUDINARY_API_KEY:api_key, CLOUDINARY_API_SECRET:api_secret,
} = process.env;
if (!projectId || !clientEmail || !privateKey) throw new Error('Configure as credenciais Firebase do servidor.');
if (imagens.size && (!values.imagens || !cloud_name || !api_key || !api_secret)) {
  throw new Error('Informe --imagens com a cópia do R2 e configure as credenciais Cloudinary.');
}

if (imagens.size) {
  const presentes = new Set(await readdir(values.imagens));
  for (const chave of imagens) {
    if (!presentes.has(chave) || !(await stat(join(values.imagens,chave))).isFile()) {
      throw new Error('A cópia do R2 está incompleta.');
    }
  }
  cloudinary.config({cloud_name,api_key,api_secret});
  for (const chave of imagens) {
    const [id,formato] = chave.split('.');
    await cloudinary.uploader.upload(join(values.imagens,chave),{
      public_id:'brasa-burger/'+id,format:formato,resource_type:'image',overwrite:false,
    });
  }
}

const firebase = initializeApp({projectId,credential:cert({projectId,clientEmail,privateKey:privateKey.replace(/\\n/g,'\n')})});
const firestore = getFirestore(firebase);
for (let inicio=0; inicio<tarefas.length; inicio+=200) {
  const documentos = tarefas.slice(inicio,inicio+200).map(([colecao,id,dados])=>({ref:firestore.collection(colecao).doc(id),dados}));
  await firestore.runTransaction(async transacao=>{
    const existentes = await transacao.getAll(...documentos.map(item=>item.ref));
    documentos.forEach(({ref,dados},indice)=>{
      if (!existentes[indice].exists) transacao.create(ref,dados);
    });
  });
}
console.log('Importação concluída.');
