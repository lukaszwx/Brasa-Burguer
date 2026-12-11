'use client';

import Link from 'next/link';
import {useCallback,useEffect,useState} from 'react';
import type {EstadoOnline} from '../../lib/pagamentos';

type Acesso={id:string;acesso:string};
type Estado={estado:EstadoOnline;cancelado:boolean;total:number};

const chave='brasa-pagamento-online';
const rotulos:Record<EstadoOnline,string>={
  pendente:'Aguardando pagamento',
  recebido:'Pagamento confirmado',
  encerrado:'Cobrança encerrada',
  em_revisao:'Pagamento em revisão',
  estornado:'Pagamento devolvido',
};

export default function Acompanhamento() {
  const [acesso,definirAcesso]=useState<Acesso|null>(null);
  const [estado,definirEstado]=useState<Estado|null>(null);
  const [erro,definirErro]=useState('');
  const [carregando,definirCarregando]=useState(true);
  const [abrindo,definirAbrindo]=useState(false);

  const consultar=useCallback(async(dados:Acesso,signal?:AbortSignal)=>{
    try {
      const resposta=await fetch('/api/pagamento',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados),signal,
      });
      if(!resposta.ok)throw new Error();
      definirEstado(await resposta.json() as Estado);
      definirErro('');
    } catch {
      if(!signal?.aborted)definirErro('Não foi possível consultar agora. Tente novamente.');
    } finally {
      if(!signal?.aborted)definirCarregando(false);
    }
  },[]);

  useEffect(()=>{
    try {
      const dados=JSON.parse(sessionStorage.getItem(chave)||'null') as Acesso|null;
      if(!dados?.id||!dados.acesso){definirCarregando(false);return;}
      definirAcesso(dados);
      const controle=new AbortController();
      let timer:number;
      async function buscar(){
        if(!controle.signal.aborted && document.visibilityState==='visible') await consultar(dados!,controle.signal);
        if(!controle.signal.aborted)timer=window.setTimeout(buscar,8000);
      }
      void buscar();
      return ()=>{clearTimeout(timer);controle.abort();};
    } catch {
      definirCarregando(false);
    }
  },[consultar]);

  async function abrirCheckout(){
    if(!acesso||abrindo)return;
    definirAbrindo(true);
    try {
      const resposta=await fetch('/api/pagamento',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...acesso,acao:'iniciar'}),
      });
      const dados=await resposta.json() as {url?:string;erro?:string};
      if(!resposta.ok||!dados.url)throw new Error(dados.erro||'Não foi possível abrir a cobrança.');
      window.location.assign(dados.url);
    } catch (falha) {
      definirErro(falha instanceof Error?falha.message:'Tente novamente no mesmo pedido.');
      definirAbrindo(false);
    }
  }

  if(!acesso&&!carregando)return <><h1>Pagamento do pedido</h1><p>Abra nesta mesma aba em que você iniciou o pedido.</p><Link href="/">Voltar ao cardápio</Link></>;
  const podeNovo=estado&&['recebido','estornado','encerrado'].includes(estado.estado);

  return <>
    <h1>{estado?.cancelado?'Pedido cancelado':estado?rotulos[estado.estado]:'Pagamento do pedido'}</h1>
    {acesso&&<p>Pedido #{acesso.id.slice(0,8)}{estado&&<> · {(estado.total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</>}</p>}
    {carregando&&<p role="status">Consultando pagamento…</p>}
    {estado?.cancelado&&estado.estado==='recebido'&&<p>Há um pagamento registrado para este pedido cancelado. Fale com o restaurante para verificar a devolução.</p>}
    {estado?.estado==='pendente'&&!estado.cancelado&&<>
      <p>Se você já pagou, aguarde a confirmação nesta tela.</p>
      <button type="button" className="primario" onClick={abrirCheckout} disabled={abrindo}>{abrindo?'Abrindo…':'Abrir Mercado Pago'}</button>
    </>}
    {erro&&<p role="alert">{erro}</p>}
    {acesso&&estado?.estado==='pendente'&&<button type="button" className="secundario" onClick={()=>consultar(acesso)}>Atualizar status</button>}
    {podeNovo&&<Link href="/" onClick={()=>{try{sessionStorage.removeItem(chave)}catch{}}}>Voltar ao cardápio</Link>}
  </>;
}
