export const metadata={title:'Página não encontrada | Brasa Burger',description:'O endereço procurado não está disponível. Volte ao cardápio.',robots:{index:false,follow:false}};
import IlustracaoErro from './erro/ilustracao-erro';
export default function PaginaNaoEncontrada(){return <IlustracaoErro codigo="404" titulo="Não encontramos esta página." mensagem="O endereço pode ter mudado ou não estar disponível. Volte ao cardápio para continuar."/>}
