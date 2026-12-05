import {FieldPath} from 'firebase-admin/firestore';
import {bancoBrasa} from './firebase';

type Avaliacao = {nome:string;nota:number;comentario:string};

export async function avaliacoesPublicas() {
  const documentos = await bancoBrasa().collection('brasa_avaliacoes')
    .where('estado','==','publicada').orderBy('criado_em','desc').limit(30).get();
  return documentos.docs.map(doc=>{
    const {nome,nota,comentario,resposta,criado_em} = doc.data();
    return {nome,nota,comentario,resposta,criado_em};
  });
}

export async function enviarAvaliacao(token:string, avaliacao?:Avaliacao) {
  const banco = bancoBrasa();
  return banco.runTransaction(async transacao=>{
    const acesso = await transacao.get(banco.collection('brasa_links_avaliacao').doc(token));
    if (!acesso.exists) return {status:400,corpo:{erro:'Link de avaliação inválido.'}};
    const id = acesso.get('id') as string;
    const referencia = banco.collection('brasa_avaliacoes').doc(id);
    const [pedido, existente] = await transacao.getAll(banco.collection('brasa_pedidos').doc(id),referencia);
    if (!pedido.exists) return {status:400,corpo:{erro:'Link de avaliação inválido.'}};
    const disponivel = pedido.get('estado')==='entregue';
    if (!avaliacao) return {status:200,corpo:{disponivel,avaliada:existente.exists}};
    if (!disponivel) return {status:400,corpo:{erro:'A avaliação fica disponível quando o restaurante conclui o pedido.'}};
    if (existente.exists) return {status:409,corpo:{erro:'Este pedido já foi avaliado.'}};
    transacao.create(referencia,{...avaliacao,id,pedido_id:id,estado:'pendente',motivo:'',resposta:'',criado_em:Date.now()});
    return {status:200,corpo:{sucesso:true}};
  });
}

export async function listarAvaliacoes(antes?:number, ultimo?:string) {
  const consulta = bancoBrasa().collection('brasa_avaliacoes').orderBy('criado_em','desc').orderBy(FieldPath.documentId(),'desc').limit(50);
  const resultado = await (antes && ultimo ? consulta.startAfter(antes,ultimo) : consulta).get();
  return resultado.docs.map(doc=>doc.data());
}

export async function moderarAvaliacao(id:string, dados:{estado:string;motivo:string;resposta:string}) {
  await bancoBrasa().collection('brasa_avaliacoes').doc(id).update(dados);
}
