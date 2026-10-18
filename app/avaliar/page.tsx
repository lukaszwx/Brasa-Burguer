import MolduraPublica from '../moldura-publica';
import FormularioAvaliacao from './formulario';
export const metadata={title:'Avaliar seu pedido | Brasa Burger',description:'Conte como foi seu pedido concluído, sem criar uma conta.',robots:{index:false,follow:false}};
export default function Avaliar(){return <MolduraPublica nome="Avaliar pedido" titulo="Como foi seu pedido?" descricao="Sua experiência ajuda a melhorar cada detalhe."><FormularioAvaliacao/></MolduraPublica>}
