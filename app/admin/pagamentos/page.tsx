import Link from 'next/link';
import {redirect} from 'next/navigation';
import {verificarAdministrador} from '../../../lib/autorizacao';
import {configuracaoMercadoPago,mercadoPagoTeste} from '../../../lib/provedores/mercado-pago-config';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Pagamento online | Brasa Burger',
  robots: {index:false,follow:false},
};

export default async function Pagamentos() {
  if (!await verificarAdministrador()) redirect('/admin/entrar');

  const config = configuracaoMercadoPago();
  const itens = [
    ['Ambiente', config.ambiente === 'teste' ? 'Teste' : config.ambiente === 'producao' ? 'Produção' : 'Pendente'],
    ['Access Token', config.tokenCadastrado ? 'Cadastrado' : 'Pendente'],
    ['ID da conta recebedora', config.contaRecebedoraCadastrada ? 'Cadastrado' : 'Pendente'],
    ['Assinatura das notificações', config.segredoWebhookCadastrado ? 'Cadastrada' : 'Pendente'],
  ];

  return (
    <main className="acesso">
      <Link href="/admin">Voltar ao painel</Link>
      <h1>Pagamento online</h1>
      <section className="caixa" aria-label="Mercado Pago">
        <h2>Mercado Pago Checkout Pro</h2>
        <p><strong>{mercadoPagoTeste()?'Checkout online em teste':'Checkout online desativado'}</strong></p>
        <p>Esta tela indica quais dados foram cadastrados na hospedagem. A liberação é exclusiva para o ambiente de teste. Nesta fase, use somente credenciais de teste.</p>
        <dl>
          {itens.map(([nome,estado])=>(
            <div key={nome}>
              <dt>{nome}</dt>
              <dd>{estado}</dd>
            </div>
          ))}
        </dl>
        <a href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noopener noreferrer">Abrir Suas integrações</a>
      </section>
    </main>
  );
}
