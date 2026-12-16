import Formulario from './formulario';

export const metadata = {
  title: 'Entrar na administração | Brasa Burger',
  robots: {index: false, follow: false},
  referrer: 'no-referrer' as const,
};

export default function Entrar() {
  return (
    <main className="acesso" style={{maxWidth:480,margin:'clamp(32px, 9vh, 90px) auto'}}>
      <a href="/" style={{fontWeight:900,letterSpacing:1,color:'#ff873b',textDecoration:'none'}}>BRASA BURGER</a>
      <section className="caixa" style={{marginTop:24}}>
        <h1 style={{margin:'0 0 8px',fontSize:26}}>Administração</h1>
        <p className="muted">Acesse sua conta para gerenciar o restaurante.</p>
        <Formulario />
      </section>
      <p className="muted"><a href="/">Voltar ao cardápio</a></p>
    </main>
  );
}
