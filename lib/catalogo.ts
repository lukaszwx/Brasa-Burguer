export {carregarCatalogo} from './provedores/catalogo';
export function validarProduto(dados:Record<string,unknown>) {
 const nome=typeof dados.nome==='string'?dados.nome.trim():'';
 const descricao=typeof dados.descricao==='string'?dados.descricao.trim():'';
 const imagem=typeof dados.imagem==='string'?dados.imagem:'';
 if (!nome||nome.length>100||descricao.length>1000) throw new Error('Informe um nome de até 100 caracteres e uma descrição de até 1000.');
 if (!Number.isInteger(dados.precoCentavos)||Number(dados.precoCentavos)<1||Number(dados.precoCentavos)>10000000) throw new Error('Preço inválido.');
 if(typeof dados.categoriaId!=='string'||! /^[a-zA-Z0-9-]{1,80}$/.test(dados.categoriaId)) throw new Error('Selecione a categoria.');
 if(!['ativo','esgotado','oculto'].includes(String(dados.disponibilidade))) throw new Error('Disponibilidade inválida.');
 if(imagem&&!/^\/(?:api\/imagens\/[a-zA-Z0-9.-]+|cardapio\/assets\/[a-z]+\.jpg)$/.test(imagem))throw new Error('Imagem inválida.');
 return {nome,descricao,imagem,precoCentavos:Number(dados.precoCentavos),categoriaId:dados.categoriaId,disponibilidade:String(dados.disponibilidade),destaque:dados.destaque===true?1:0};
}
