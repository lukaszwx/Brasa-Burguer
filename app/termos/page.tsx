import Link from 'next/link';
import MolduraPublica from '../moldura-publica';
import {carregarConfiguracao} from '../../lib/configuracao-site';
import {metadadosPagina} from '../../lib/site';

const titulo = 'Termos e condições';
const descricao = 'Como funcionam os pedidos, os pagamentos e as avaliações no Brasa Burger.';

export async function generateMetadata() {
  return metadadosPagina(await carregarConfiguracao(), '/termos', titulo, descricao);
}

export default function Termos() {
  return (
    <MolduraPublica nome={titulo} titulo={titulo} descricao={descricao}>
      <article className="texto-politica">
        <section>
          <h2>Pedidos e preços</h2>
          <p>O cardápio mostra o preço dos produtos, adicionais e a taxa de entrega quando aplicável. Ao finalizar, o sistema confere o valor e a disponibilidade. Se o preço mudar, revise os valores atualizados antes de prosseguir.</p>
        </section>
        <section>
          <h2>Confirmação e pagamento</h2>
          <p>O site prepara uma mensagem para você enviar ao restaurante pelo WhatsApp. O restaurante confirma o pedido, a forma de pagamento e o prazo na conversa. O site não recebe pagamentos nem valida comprovantes de Pix.</p>
        </section>
        <section>
          <h2>Entrega, retirada e alterações</h2>
          <p>Informe o endereço completo se escolher entrega. Combine a retirada, alterações ou cancelamento com o restaurante na conversa do pedido. Se tiver alergias ou restrições alimentares, confirme os ingredientes com o restaurante antes de pedir.</p>
        </section>
        <section>
          <h2>Avaliações</h2>
          <p>Após a entrega, o restaurante pode enviar um link individual. Cada pedido concluído permite uma avaliação. A publicação depende da sua autorização e pode passar por moderação. Evite incluir endereço, telefone ou dados pessoais de terceiros.</p>
        </section>
        <section>
          <h2>Contato e privacidade</h2>
          <p>Para dúvidas sobre seu pedido, fale com o restaurante pelo WhatsApp ou consulte a página <Link href="/localizacao">Como chegar</Link>. Veja como os dados do pedido são tratados na <Link href="/privacidade">política de privacidade</Link>.</p>
        </section>
      </article>
    </MolduraPublica>
  );
}
