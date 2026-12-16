'use client';

import {useState, type FormEvent} from 'react';

type Modo = 'senha' | 'reset';

export default function Formulario() {
  const [modo, definirModo] = useState<Modo>('senha');
  const [email, definirEmail] = useState('');
  const [visivel, definirVisivel] = useState(false);
  const [enviando, definirEnviando] = useState(false);
  const [erro, definirErro] = useState('');
  const [mensagem, definirMensagem] = useState('');

  function mudarModo(proximo: Modo) {
    definirModo(proximo); definirErro(''); definirMensagem(''); definirVisivel(false);
  }

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const credenciais = new FormData(evento.currentTarget);
    const recuperacao = modo === 'reset';
    definirEnviando(true); definirErro(''); definirMensagem('');
    try {
      const resposta = await fetch(recuperacao ? '/api/admin/recuperacao' : '/api/admin/sessao', {method: 'POST', body: credenciais});
      if (resposta.ok) {
        if (recuperacao) definirMensagem('Se o endereço estiver autorizado, você receberá instruções para redefinir a senha. Confira também o spam.');
        else window.location.replace('/admin');
        return;
      }
      const resultado = await resposta.json() as {erro?: string};
      definirErro(resultado.erro || 'Não foi possível continuar.');
    } catch {
      definirErro('Não foi possível continuar. Tente novamente.');
    } finally { definirEnviando(false); }
  }

  return (
    <form className="formulario brasa-login-form" onSubmit={entrar}>
      <fieldset disabled={enviando} style={{border:0,padding:0,margin:0,minWidth:0}}>
        {modo === 'reset' && <p className="muted">Informe o e-mail da conta para recuperar sua senha.</p>}
        <label htmlFor="email-admin">E-mail</label>
        <input id="email-admin" name="email" type="email" required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} value={email} onChange={e => definirEmail(e.target.value)} placeholder="Seu e-mail" />
        {modo === 'senha' && <>
          <label htmlFor="senha-admin">Senha</label>
          <div style={{position:'relative'}}>
            <input id="senha-admin" name="senha" type={visivel ? 'text' : 'password'} required autoComplete="current-password" autoCapitalize="none" spellCheck={false} maxLength={256} style={{paddingRight:92,minHeight:48}} placeholder="Sua senha" />
            <button type="button" aria-controls="senha-admin" aria-pressed={visivel} onClick={() => definirVisivel(!visivel)} style={{position:'absolute',right:4,top:2,bottom:2,minWidth:80,border:0,background:'transparent',color:'#ffae78'}}>{visivel ? 'Ocultar' : 'Exibir'}</button>
          </div>
          <button type="button" onClick={() => mudarModo('reset')} style={{background:'transparent',border:0,color:'#ffae78',padding:'12px 0',display:'block',marginLeft:'auto',minHeight:44}}>Esqueci minha senha</button>
        </>}
        <button className="primario" disabled={enviando} style={{minHeight:48}}>{enviando ? 'Aguarde…' : modo === 'reset' ? 'Enviar recuperação' : 'Entrar'}</button>
        {modo === 'reset' && <button className="secundario" type="button" onClick={() => mudarModo('senha')} style={{minHeight:44}}>Voltar ao login</button>}
      </fieldset>
      {erro && <p role="alert" style={{color:'#ffb4a4'}}>{erro}</p>}
      {mensagem && <p className="mensagem" role="status">{mensagem}</p>}
    </form>
  );
}
