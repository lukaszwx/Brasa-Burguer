import {numeroLaboratorio} from '../laboratorio';
import {bancoBrasa} from './firebase';
import {configuracaoPadrao, type AdicionalCadastrado, type Categoria, type Configuracao, type Grupo, type Ingrediente, type Produto} from '../tipos';
import {completarAdicionais} from '../adicionais-hamburguer';

export type ProdutoSalvo = Produto & {ingredientes?: Ingrediente[]; grupos?: string[]};

export function colecoesCatalogo() {
  const banco = bancoBrasa();
  return {
    banco,
    categorias: banco.collection('brasa_categorias'),
    produtos: banco.collection('brasa_produtos'),
    grupos: banco.collection('brasa_grupos'),
    configuracao: banco.collection('brasa_configuracoes').doc('negocio'),
    adicionais: banco.collection('brasa_configuracoes').doc('adicionais'),
    disponibilidade: banco.collection('brasa_configuracoes').doc('disponibilidade'),
  };
}

function configLocal(config:Partial<Configuracao>):Configuracao {
  return {...configuracaoPadrao,...config,whatsapp:numeroLaboratorio,googleAnalyticsId:'',indexacaoAtiva:false};
}

export async function carregarConfiguracao() {
  if (!process.env.FIREBASE_PROJECT_ID) return configLocal({});
  const config = await colecoesCatalogo().configuracao.get();
  return configLocal(config.data()||{});
}

export async function carregarCatalogo(administrativo = false) {
  const {banco, categorias, produtos, grupos, configuracao, adicionais, disponibilidade} = colecoesCatalogo();
  const [cat, prod, grupo, config, extra, estoque] = await banco.runTransaction(transacao => Promise.all([
    transacao.get(categorias.orderBy('ordem')),
    transacao.get(produtos.orderBy('nome')),
    transacao.get(grupos.orderBy('nome')),
    transacao.get(configuracao),
    transacao.get(adicionais),
    transacao.get(disponibilidade),
  ]), {readOnly:true}).catch((erro:unknown) => {
    const codigo = (erro as {code?:unknown} | null)?.code;
    console.error('Falha na consulta do catálogo ao Firestore', typeof codigo === 'number' ? codigo : 'sem código');
    throw erro;
  });
  const registros = prod.docs.map(doc => doc.data() as ProdutoSalvo)
    .filter(produto => administrativo || produto.disponibilidade !== 'oculto');
  return completarAdicionais({
    categorias: cat.docs.map(doc => doc.data() as Categoria)
      .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR')),
    produtos: registros.map(({id,nome,descricao,precoCentavos,imagem,categoriaId,disponibilidade,destaque}) =>
      ({id,nome,descricao,precoCentavos,imagem,categoriaId,disponibilidade,destaque})),
    grupos: grupo.docs.map(doc => doc.data() as Grupo),
    configuracao: configLocal(config.data()||{}),
    adicionaisCadastrados: Object.values(extra.data() || {}) as AdicionalCadastrado[],
    disponibilidadeAdicionais: estoque.data() || {},
    ingredientes: registros.flatMap(produto => produto.ingredientes || []),
    vinculos: registros.flatMap(produto => (produto.grupos || []).map(grupoId => ({grupoId, produtoId:produto.id}))),
  }, !administrativo);
}
