import {configuracaoPadrao,type Catalogo,type Grupo,type Opcao,type Configuracao} from './tipos';
import {completarAdicionais} from './adicionais-hamburguer';
import {env} from 'cloudflare:workers';
export async function carregarCatalogo(administrativo=false) {
 if (!env.DB) throw new Error('Banco indisponível');
 const [listaCategorias,listaProdutos]=await Promise.all([env.DB.prepare('SELECT * FROM categorias ORDER BY ordem,nome').all(),env.DB.prepare(`SELECT id,nome,descricao,preco_centavos AS precoCentavos,imagem,categoria_id AS categoriaId,disponibilidade,destaque FROM produtos ${administrativo?'':"WHERE disponibilidade != 'oculto'"} ORDER BY nome`).all()]);
 const [listaGrupos,listaOpcoes,listaIngredientes,listaVinculos,configuracaoSalva,disponibilidadeSalva,adicionaisSalvos]=await Promise.all([
 env.DB.prepare('SELECT * FROM grupos ORDER BY nome').all(),
 env.DB.prepare('SELECT id,grupo_id AS grupoId,nome,preco_centavos AS precoCentavos,limite,disponivel FROM opcoes ORDER BY rowid').all(),
 env.DB.prepare('SELECT id,produto_id AS produtoId,nome,imagem,incluida,maxima,preco_extra_centavos AS precoExtraCentavos FROM ingredientes ORDER BY rowid').all(),
 env.DB.prepare('SELECT produto_id AS produtoId,grupo_id AS grupoId FROM produto_grupo').all(),
 env.DB.prepare("SELECT dados FROM configuracoes WHERE id='negocio'").first<{dados:string}>(),env.DB.prepare("SELECT dados FROM configuracoes WHERE id='disponibilidade-adicionais'").first<{dados:string}>(),env.DB.prepare("SELECT dados FROM configuracoes WHERE id='adicionais-cadastrados'").first<{dados:string}>()]);
 const grupos=(listaGrupos.results as unknown as Grupo[]).map(grupo=>({...grupo,opcoes:(listaOpcoes.results as unknown as Opcao[]).filter(opcao=>opcao.grupoId===grupo.id)}));
 return completarAdicionais({adicionaisCadastrados:adicionaisSalvos?Object.values(JSON.parse(adicionaisSalvos.dados)):[],disponibilidadeAdicionais:disponibilidadeSalva?JSON.parse(disponibilidadeSalva.dados):{},categorias:listaCategorias.results,produtos:listaProdutos.results,grupos,ingredientes:listaIngredientes.results,vinculos:listaVinculos.results,configuracao:configuracaoSalva?JSON.parse(configuracaoSalva.dados) as Configuracao:configuracaoPadrao} as unknown as Catalogo,!administrativo);
}
export function validarProduto(dados:Record<string,unknown>) {
 const nome=typeof dados.nome==='string'?dados.nome.trim():'';
 const descricao=typeof dados.descricao==='string'?dados.descricao.trim():'';
 const imagem=typeof dados.imagem==='string'?dados.imagem:'';
 if (!nome||nome.length>100||descricao.length>1000) throw new Error('Informe um nome de até 100 caracteres e uma descrição de até 1000.');
 if (!Number.isInteger(dados.precoCentavos)||Number(dados.precoCentavos)<1||Number(dados.precoCentavos)>10000000) throw new Error('Preço inválido.');
 if(typeof dados.categoriaId!=='string'||!dados.categoriaId) throw new Error('Selecione a categoria.');
 if(!['ativo','esgotado','oculto'].includes(String(dados.disponibilidade))) throw new Error('Disponibilidade inválida.');
 if(imagem&&!/^\/(?:api\/imagens\/[a-zA-Z0-9.-]+|cardapio\/assets\/[a-z]+\.jpg)$/.test(imagem))throw new Error('Imagem inválida.');
 return {nome,descricao,imagem,precoCentavos:Number(dados.precoCentavos),categoriaId:dados.categoriaId,disponibilidade:String(dados.disponibilidade),destaque:dados.destaque===true?1:0};
}
