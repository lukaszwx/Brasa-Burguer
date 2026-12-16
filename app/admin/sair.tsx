'use client';

import {useState} from 'react';

export default function Sair() {
  const [erro, definirErro] = useState(false);
  const [saindo, definirSaindo] = useState(false);

  async function sair() {
    definirSaindo(true);
    definirErro(false);
    try {
      const resposta = await fetch('/api/admin/sessao', {method: 'DELETE'});
      if (!resposta.ok) throw new Error();
      window.location.replace('/admin/entrar');
    } catch {
      definirErro(true);
      definirSaindo(false);
    }
  }

  return <div className="admin-sair"><button className="secundario" type="button" disabled={saindo} onClick={sair}>{saindo ? 'Saindo…' : 'Sair'} <span aria-hidden="true">↪</span></button>{erro && <p role="alert">Tente sair novamente.</p>}</div>;
}
