import Confirmacao from './confirmacao';
import {carregarConfiguracao} from '../../lib/configuracao-site';
import {metadadosPagina} from '../../lib/site';
export async function generateMetadata(){return metadadosPagina(await carregarConfiguracao(),'/obrigado','Obrigado pela visita','Seu pedido preparado pode ser enviado pelo WhatsApp para confirmar disponibilidade, pagamento e prazo com o restaurante.',true)}
export default function Obrigado(){return <Confirmacao/>}
