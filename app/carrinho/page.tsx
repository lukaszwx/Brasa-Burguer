import {carregarTemplateCardapio} from '../../lib/cardapio-template';
export const metadata={title:'Seu carrinho | Brasa Burger',description:'Revise os produtos, personalize adicionais e finalize seu pedido pelo WhatsApp.',robots:{index:false,follow:true}};
export default function Carrinho(){const {estilos,conteudo}=carregarTemplateCardapio();return <><style dangerouslySetInnerHTML={{__html:estilos}}/><div className="pagina-carrinho" dangerouslySetInnerHTML={{__html:conteudo}}/><script src="/cardapio/cardapio.js" defer/></>}
