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
        <a className="admin-marca" href="/"><img src="/favicon.svg" alt="" width="40" height="40"/><span>Brasa Burger<small>Administração</small></span></a>
        <div className="admin-header-acoes"><a className="secundario admin-cardapio-link" href="/" target="_blank" rel="noreferrer">Ver cardápio <span aria-hidden="true">↗</span></a><Sair /></div>
      </header>
      <Painel />
    </>
  );
}
