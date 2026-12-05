import Formulario from './formulario';

export const metadata = {
  title: 'Entrar na administração | Brasa Burger',
  robots: {index: false, follow: false},
};

export default function Entrar() {
  return (
    <main className="acesso">
      <h1>Entrar na administração</h1>
      <Formulario />
      <p><a href="/">Voltar ao cardápio</a></p>
    </main>
  );
}
