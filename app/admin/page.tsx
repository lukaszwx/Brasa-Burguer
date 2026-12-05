import {redirect} from 'next/navigation';
import {verificarAdministrador} from '../../lib/autorizacao';
import Painel from './painel';
import Sair from './sair';

export const metadata = {
  title: 'Administração do cardápio | Brasa Burger',
  description: 'Painel de produtos, pedidos e configurações.',
  robots: {index: false, follow: false},
};

export const dynamic = 'force-dynamic';

export default async function Administracao() {
  if (!await verificarAdministrador()) redirect('/admin/entrar');

  return (
    <>
      <header className="cabecalho-admin">
        <a href="/">BRASA BURGER</a>
        <span>Administração</span>
        <Sair />
      </header>
      <Painel />
    </>
  );
}
