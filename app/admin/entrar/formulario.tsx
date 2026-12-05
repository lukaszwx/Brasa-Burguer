'use client';

import {useState, type FormEvent} from 'react';

export default function Formulario() {
  const [enviando, definirEnviando] = useState(false);
  const [erro, definirErro] = useState('');

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const credenciais = new FormData(evento.currentTarget);
    definirEnviando(true);
    definirErro('');
    try {
      const resposta = await fetch('/api/admin/sessao', {method: 'POST', body: credenciais});
      if (resposta.ok) {
        window.location.replace('/admin');
        return;
      }
      const resultado = await resposta.json() as {erro?: string};
      definirErro(resultado.erro || 'Não foi possível entrar.');
    } catch {
      definirErro('Não foi possível entrar. Tente novamente.');
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={entrar}>
      <label htmlFor="email-admin">E-mail</label>
      <input id="email-admin" name="email" type="email" required autoComplete="username" maxLength={254} />
      <label htmlFor="senha-admin">Senha</label>
      <input id="senha-admin" name="senha" type="password" required autoComplete="current-password" maxLength={256} />
      <button className="primario" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      {erro && <p role="alert">{erro}</p>}
    </form>
  );
}
