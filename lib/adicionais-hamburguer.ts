import {idAdicionalProduto} from './adicional-cadastrado';
import {imagensIngredientes} from './imagens-ingredientes';
import type {Catalogo,Ingrediente} from './tipos';
const precos=[100,300,800,100,100,400,150,400,150,100,100,200,300];
const normalizar=(nome:string)=>nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const equivalentes:Record<string,string>={'queijo':'cheddar em fatia','cheddar':'cheddar em fatia','carne':'carne bovina','carne extra':'carne bovina','cebola':'cebola roxa','ovo':'ovo frito','molho barbecue':'barbecue'};
export function completarAdicionais(catalogo:Catalogo,aplicarEstoqueGrupos=true):Catalogo{
 const ingredientes=[...catalogo.ingredientes];
 for(const produto of catalogo.produtos){
 const categoria=catalogo.categorias.find(c=>c.id===produto.categoriaId)?.nome||'';
 if(!/burger|burguer|hamb[uú]rguer|hamburguer|lanche|combo/i.test(categoria+' '+produto.nome))continue;
 for(const [indice,opcao] of imagensIngredientes.entries()){
 const nome=normalizar(opcao.nome),posicao=ingredientes.findIndex(i=>i.produtoId===produto.id&&(i.imagem===opcao.imagem||i.imagem===opcao.imagem.replace('-v1-192.webp','.png')||(equivalentes[normalizar(i.nome)]||normalizar(i.nome))===nome));
 if(posicao>=0){const atual=ingredientes[posicao];ingredientes[posicao]={...atual,imagem:atual.imagem||opcao.imagem};continue}
 const slug=opcao.imagem.split('/').pop()!.replace('-v1-192.webp','').replace('.png','');
 const adicional:Ingrediente={id:produto.id+'-extra-'+slug,produtoId:produto.id,nome:opcao.nome,imagem:opcao.imagem,incluida:0,maxima:3,precoExtraCentavos:precos[indice]};
 ingredientes.push(adicional);
 }
 for(const adicional of catalogo.adicionaisCadastrados||[]){const id=idAdicionalProduto(produto.id,adicional.id),posicao=ingredientes.findIndex(i=>i.produtoId===produto.id&&i.id===id);if(posicao>=0){ingredientes[posicao]={...ingredientes[posicao],nome:adicional.nome,imagem:adicional.imagem,disponivel:adicional.disponivel};continue}ingredientes.push({id,produtoId:produto.id,nome:adicional.nome,imagem:adicional.imagem,incluida:0,maxima:adicional.limite,precoExtraCentavos:adicional.precoCentavos,disponivel:adicional.disponivel})}
 }
 return {...catalogo,grupos:aplicarEstoqueGrupos?catalogo.grupos.map(grupo=>({...grupo,opcoes:grupo.opcoes.map(opcao=>{const imagem=imagensIngredientes.find(i=>normalizar(i.nome)===(equivalentes[normalizar(opcao.nome)]||normalizar(opcao.nome))),slug=imagem?.imagem.split('/').pop()!.replace('-v1-192.webp','');const personalizado=catalogo.adicionaisCadastrados?.find(a=>normalizar(a.nome)===normalizar(opcao.nome));return {...opcao,disponivel:personalizado?.disponivel!==false&&Boolean(opcao.disponivel)&&(!slug||catalogo.disponibilidadeAdicionais?.[slug]!==false)}})})):catalogo.grupos,ingredientes:ingredientes.map(ingrediente=>{const imagem=imagensIngredientes.find(opcao=>opcao.imagem===ingrediente.imagem||opcao.imagem.replace('-v1-192.webp','.png')===ingrediente.imagem);const slug=imagem?.imagem.split('/').pop()!.replace('-v1-192.webp','');return {...ingrediente,disponivel:slug?catalogo.disponibilidadeAdicionais?.[slug]!==false:ingrediente.disponivel!==false}})};
}
