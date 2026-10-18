import MolduraPublica from '../moldura-publica';
import {carregarConfiguracao} from '../../lib/configuracao-site';
import {faqPadrao,metadadosPagina} from '../../lib/site';
export async function generateMetadata(){return metadadosPagina(await carregarConfiguracao(),'/faq','Dúvidas frequentes','Saiba como personalizar seu hambúrguer, finalizar pelo WhatsApp, combinar pagamento e consultar o prazo do pedido.')}
export default function Perguntas(){return <MolduraPublica nome="Dúvidas frequentes" titulo="Pode perguntar." descricao="As respostas para pedir com tranquilidade."><section className="faq-lista" aria-label="Perguntas e respostas">{faqPadrao.map(item=><details key={item.pergunta}><summary>{item.pergunta}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></summary><p>{item.resposta}</p></details>)}</section></MolduraPublica>}
