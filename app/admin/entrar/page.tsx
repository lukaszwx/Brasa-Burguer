import Formulario from './formulario';

export const metadata = {
  title: 'Entrar na administração | Brasa Burger',
  robots: {index: false, follow: false},
  referrer: 'no-referrer' as const,
};

export default function Entrar() {
  return (
    <main className="login-admin">
      <aside className="login-foto" aria-hidden="true" />
      <section className="login-conteudo">
        <a className="admin-marca login-marca" href="/"><img src="/favicon.svg" alt="" width="48" height="48"/><span>Brasa Burger<small>Administração</small></span></a>
        <div className="login-card">
          <h1>Acessar painel</h1>
          <p className="muted">Entre com sua conta administrativa.</p>
          <Formulario />
        </div>
        <a className="login-voltar" href="/"><span aria-hidden="true">←</span> Voltar ao cardápio</a>
      </section>
    </main>
  );
}
