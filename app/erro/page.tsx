export const metadata={title:'Página não encontrada | Brasa Burger',description:'Este endereço não está disponível. Volte ao cardápio para escolher seu pedido.',robots:{index:false,follow:false}};
import IlustracaoErro from './ilustracao-erro';
export default function DemonstracaoErro(){return <IlustracaoErro codigo="404" titulo="Não encontramos esta página." mensagem="O endereço pode ter mudado ou não estar disponível. Você pode voltar ao cardápio com tranquilidade."/>}
