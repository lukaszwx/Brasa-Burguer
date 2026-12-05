import {carregarTemplateCardapio} from '../lib/cardapio-template';
import {carregarConfiguracao} from '../lib/configuracao-site';
import {metadadosPagina,dadosNegocio,jsonSeguro} from '../lib/site';
export async function generateMetadata(){return metadadosPagina(await carregarConfiguracao(),'/','Cardápio digital','Escolha seu hambúrguer, personalize os adicionais e prepare seu pedido para confirmar pelo WhatsApp. Veja preços, dúvidas e localização.')}
export default async function Cardapio(){const config=await carregarConfiguracao(),negocio=dadosNegocio(config);const {estilos,conteudo}=carregarTemplateCardapio();return <><style dangerouslySetInnerHTML={{__html:estilos}}/><div className="pagina-cardapio" dangerouslySetInnerHTML={{__html:conteudo}}/>{negocio&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonSeguro(negocio)}}/>}<script src="/cardapio/cardapio.js" defer/></>}
