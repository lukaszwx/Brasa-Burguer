import {auditarAdmin} from '../../../../lib/seguranca';
import {lerJsonLimitado,respostaErroCorpo} from '../../../../lib/seguranca-core';
import {validarAdicionalCadastrado} from '../../../../lib/adicional-cadastrado';
import {imagensIngredientes} from '../../../../lib/imagens-ingredientes';
import type {Ingrediente} from '../../../../lib/tipos';
import {imagemExiste} from '../../../../lib/provedores/cloudinary';
import {colecoesCatalogo} from '../../../../lib/provedores/catalogo';
import {verificarAdministrador, mesmaOrigem} from '../../../../lib/autorizacao';
import {validarConfiguracao, validarGrupo} from '../../../../lib/regras';

const identificador = (valor:unknown):valor is string => typeof valor==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(valor);
const normalizar = (nome:string) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const slugs = imagensIngredientes.map(item => item.imagem.split('/').pop()!.replace('-v1-192.webp',''));

function validarIngrediente(ingrediente:Ingrediente, produtoId:string) {
  if (!ingrediente || !identificador(ingrediente.id) || typeof ingrediente.nome !== 'string' ||
      !ingrediente.nome.trim() || ingrediente.nome.length > 80) throw new Error('Ingrediente inválido.');
  const {incluida=1,maxima=1,precoExtraCentavos=0,imagem=''} = ingrediente;
  if (!Number.isInteger(incluida) || !Number.isInteger(maxima) || incluida < 0 || maxima < incluida || maxima > 30 ||
      !Number.isInteger(precoExtraCentavos) || precoExtraCentavos < 0 || precoExtraCentavos > 10000000) {
    throw new Error('Quantidade ou preço de ingrediente inválido.');
  }
  if (imagem && !/^\/(?:api\/imagens\/[a-zA-Z0-9.-]+|cardapio\/ingredientes\/[a-z-]+(?:\.png|-v1-(?:96|192)\.webp))$/.test(imagem)) {
    throw new Error('Imagem inválida.');
  }
  return {id:ingrediente.id,produtoId,nome:ingrediente.nome.trim(),incluida,maxima,precoExtraCentavos,imagem};
}

export async function POST(requisicao:Request) {
  const admin=mesmaOrigem(requisicao)?await verificarAdministrador():null;
  if (!admin) return Response.json({erro:'Acesso restrito.'},{status:403});
  try {
    const dados = await lerJsonLimitado(requisicao,256*1024) as Record<string,unknown>;
    const {banco, adicionais, disponibilidade, configuracao, grupos, produtos} = colecoesCatalogo();
    let alvo:string|undefined;
    if (dados.tipo === 'adicional-cadastrado') {
      const adicional = validarAdicionalCadastrado(dados.adicional as Record<string,unknown>);alvo=adicional.id;
      if (!await imagemExiste(adicional.imagem.split('/').pop()!)) throw new Error('Imagem não encontrada. Envie novamente.');
      await banco.runTransaction(async transacao => {
        const atuais = (await transacao.get(adicionais)).data() || {};
        const nome = normalizar(adicional.nome);
        if (imagensIngredientes.some(item=>normalizar(item.nome)===nome) ||
            Object.values(atuais).some(item=>item.id!==adicional.id && normalizar(item.nome)===nome)) {
          throw new Error('Já existe um adicional com esse nome.');
        }
        if (!Object.hasOwn(atuais,adicional.id) && Object.keys(atuais).length>=100) throw new Error('O limite é 100 adicionais cadastrados.');
        transacao.set(adicionais,{[adicional.id]:adicional},{merge:true});
      });
    } else if (dados.tipo === 'disponibilidade-adicional') {
      if (typeof dados.slug !== 'string' || !slugs.includes(dados.slug) || typeof dados.disponivel !== 'boolean') throw new Error('Adicional inválido.');
      alvo=dados.slug;await disponibilidade.set({[dados.slug]:dados.disponivel},{merge:true});
    } else if (dados.tipo === 'configuracao') {
      alvo='negocio';await configuracao.set(validarConfiguracao(dados.configuracao));
    } else if (dados.tipo === 'grupo') {
      const grupo = validarGrupo(dados.grupo);
      if (!identificador(grupo.id)) throw new Error('Identificador inválido.');alvo=grupo.id;
      const opcoes = grupo.opcoes.map(({id,nome,precoCentavos,limite,disponivel}) =>
        ({id,nome:nome.trim(),precoCentavos,limite,disponivel,grupoId:grupo.id}));
      const ids = new Set(opcoes.map(opcao=>opcao.id));
      await banco.runTransaction(async transacao => {
        const atuais = await transacao.get(grupos);
        if (atuais.docs.some(doc=>doc.id!==grupo.id && (doc.get('opcoes') as typeof opcoes).some(opcao=>ids.has(opcao.id)))) {
          throw new Error('Opção pertence a outro grupo.');
        }
        transacao.set(grupos.doc(grupo.id),{id:grupo.id,nome:grupo.nome.trim(),minimo:grupo.minimo,maximo:grupo.maximo,opcoes});
      });
    } else if (dados.tipo === 'personalizacao') {
      const id = dados.produtoId;
      const referencias = dados.grupos as string[];
      const ingredientes = dados.ingredientes as Ingrediente[];
      if (!identificador(id) || !Array.isArray(ingredientes) || ingredientes.length > 150 ||
          !Array.isArray(referencias) || referencias.length > 20 || new Set(referencias).size !== referencias.length ||
          !referencias.every(identificador)) throw new Error('Personalização inválida.');
      alvo=id;const validados = ingredientes.map(ingrediente=>validarIngrediente(ingrediente,id));
      if (new Set(validados.map(item=>item.id)).size!==validados.length) throw new Error('Ingrediente repetido.');
      await banco.runTransaction(async transacao=>{
        const [produto,...vinculos] = await transacao.getAll(produtos.doc(id),...referencias.map(grupo=>grupos.doc(grupo)));
        if (!produto.exists) throw new Error('Produto inválido.');
        if (vinculos.some(grupo=>!grupo.exists)) throw new Error('Grupo inválido.');
        transacao.update(produto.ref,{ingredientes:validados,grupos:referencias});
      });
    } else throw new Error('Operação inválida.');
    await auditarAdmin(admin.uid,'gestao.'+String(dados.tipo),alvo);
    return Response.json({sucesso:true});
  } catch (erro) {
    const resposta=respostaErroCorpo(erro);if(resposta)return resposta;
    return Response.json({erro:erro instanceof Error && erro.constructor === Error ? erro.message : 'Falha ao salvar.'},{status:400});
  }
}

export async function DELETE(requisicao:Request) {
  const admin=mesmaOrigem(requisicao)?await verificarAdministrador():null;
  if (!admin) return Response.json({erro:'Acesso restrito.'},{status:403});
  try {
    const {id} = await lerJsonLimitado(requisicao,4096) as {id:unknown};
    if (!identificador(id)) throw new Error('Grupo inválido.');
    const {banco,grupos,produtos} = colecoesCatalogo();
    await banco.runTransaction(async transacao => {
      const referencias = await transacao.get(produtos.where('grupos','array-contains',id).limit(1));
      if (!referencias.empty) throw new Error('Desvincule o grupo dos produtos antes de excluir.');
      transacao.delete(grupos.doc(id));
    });
    await auditarAdmin(admin.uid,'gestao.excluir_grupo',id);
    return Response.json({sucesso:true});
  } catch (erro) {
    const resposta=respostaErroCorpo(erro);if(resposta)return resposta;
    return Response.json({erro:erro instanceof Error && erro.constructor === Error ? erro.message : 'Falha ao excluir.'},{status:400});
  }
}
