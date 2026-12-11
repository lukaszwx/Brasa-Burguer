'use client';
import Recebimento from './recebimento';
import type {PagamentoManual,PagamentoOnline} from '../../lib/pagamentos';
import {useCallback,useEffect,useRef,useState} from 'react';
import {transicoes} from '../../lib/estados-pedido';
type Registro={id:string;pagamento?:PagamentoManual|Pick<PagamentoOnline,'fluxo'|'meio'|'estado'|'trocoParaCentavos'>|null;nome:string;estado:string;resumo:string;endereco:string;observacao:string;recebimento:string;token:string|null;criado_em:number;nota:number;comentario:string;resposta:string;motivo:string};
const rotulosOnline:Record<string,string>={pendente:'Aguardando aprovação online',recebido:'Pagamento confirmado pelo Mercado Pago',encerrado:'Cobrança encerrada',em_revisao:'Conferir pagamento no provedor',estornado:'Pagamento devolvido'};
const rotulos:Record<string,string>={preparado:'Preparado no site',confirmado:'Confirmado',preparando:'Em preparo',entregue:'Entregue',cancelado:'Cancelado'};
export default function Atendimento({secao}:{secao:string}){const [registros,definirRegistros]=useState<Registro[]>([]),[mensagem,definirMensagem]=useState(''),[ocupado,definirOcupado]=useState(false),[carregando,definirCarregando]=useState(true);const rota='/api/admin/'+secao;
 const [historico, definirHistorico] = useState(false);
 const [temMais, definirTemMais] = useState(false);
 const ultimaConsulta = useRef(0);
 const consultaEmAndamento = useRef(false);
 const carregar = useCallback(async (antes?:number, ultimo='', silencioso=false, signal?:AbortSignal) => {
  if (silencioso && consultaEmAndamento.current) return;
  const consulta = ++ultimaConsulta.current;
  consultaEmAndamento.current = true;
  if (!silencioso) definirMensagem('');
  try {
   const busca = antes ? '?' + new URLSearchParams({antes:String(antes),ultimo}) : '';
   const resposta = await fetch(rota + busca, {cache:'no-store',signal});
   if (consulta !== ultimaConsulta.current || signal?.aborted) return;
   if (resposta.status === 401 || resposta.status === 403) {
    definirRegistros([]);
    definirTemMais(false);
    throw new Error('A sessão perdeu acesso ao painel. Entre novamente.');
   }
   if (!resposta.ok) throw new Error('Não foi possível atualizar a lista.');
   const dados = await resposta.json() as Registro[];
   if (consulta !== ultimaConsulta.current || signal?.aborted) return;
   definirRegistros(atual => antes ? [...atual, ...dados] : dados);
   definirTemMais(dados.length === 50);
   if (!antes && !silencioso) definirHistorico(false);
   if (antes) definirHistorico(true);
  } catch (erro) {
   if (consulta === ultimaConsulta.current && !signal?.aborted) {
    definirMensagem(erro instanceof Error ? erro.message : 'Falha ao carregar.');
   }
  } finally {
   if (consulta === ultimaConsulta.current) {
    consultaEmAndamento.current = false;
    if (!signal?.aborted) definirCarregando(false);
   }
  }
 },[rota]);

 useEffect(() => {
  const consulta = new AbortController();
  void carregar(undefined,'',false,consulta.signal);
  return () => consulta.abort();
 },[carregar]);

 useEffect(() => {
  if (secao !== 'pedidos' || historico || ocupado) return;
  const consulta = new AbortController();
  const timer = window.setInterval(() => {
   if (document.visibilityState === 'visible') void carregar(undefined,'',true,consulta.signal);
  },10000);
  return () => {
   clearInterval(timer);
   consulta.abort();
  };
 },[carregar,historico,ocupado,secao]);
 async function salvar(dados:object){definirOcupado(true);try{const resposta=await fetch(rota,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)});const resultado=await resposta.json() as {erro?:string};if(!resposta.ok)throw new Error(resultado.erro);await carregar();definirMensagem('Atualização salva.')}catch(erro){definirMensagem(erro instanceof Error?erro.message:'Falha ao atualizar.')}finally{definirOcupado(false)}}
 return <section className="caixa"><h2>{secao==='pedidos'?'Atendimento dos pedidos':'Avaliações dos clientes'}</h2><p className="muted">{secao==='pedidos'?'Preparado no site ainda não significa recebido no WhatsApp. Confirme o pedido depois de falar com o cliente.':'Publique avaliações reais, inclusive críticas. Oculte somente conteúdo inadequado, indicando o motivo.'}</p><button className="secundario" disabled={ocupado} onClick={()=>carregar()}>Atualizar lista</button>{secao==='pedidos'&&<p className="muted">{historico?'A atualização automática pausa enquanto você consulta o histórico.':'Pedidos recentes atualizados a cada 10 segundos.'}</p>}{mensagem&&<p role="status">{mensagem}</p>}{carregando&&<p>Carregando…</p>}{!carregando&&!registros.length&&<p>Nenhum registro por enquanto.</p>}{registros.map(registro=>secao==='pedidos'?<article className="registro-atendimento" key={registro.id}><header><h3>Pedido #{registro.id.slice(0,8)}</h3><span>{rotulos[registro.estado]}</span></header><p>{new Date(registro.criado_em).toLocaleString('pt-BR')} · {registro.recebimento}</p><strong>{registro.nome||'Dados pessoais removidos'}</strong>{registro.endereco&&<p>{registro.endereco}</p>}{registro.observacao&&<p>Observação: {registro.observacao}</p>}<Resumo texto={registro.resumo}/>{registro.pagamento?.fluxo==='manual'&&<Recebimento pagamento={registro.pagamento} recebimento={registro.recebimento} estado={registro.estado} total={JSON.parse(registro.resumo).total} ocupado={ocupado} confirmar={(valorCentavos,referencia)=>salvar({id:registro.id,acao:'confirmar_recebimento',valorCentavos,referencia})}/>}{registro.pagamento?.fluxo==='online'&&<section className="opcao-admin" aria-label="Pagamento online">
 <strong>Mercado Pago · teste</strong>
 <p>{registro.pagamento.estado==='recebido'&&registro.estado==='cancelado'?'Pedido cancelado com pagamento registrado. Confira a devolução no provedor.':rotulosOnline[registro.pagamento.estado]}</p>
 <button type="button" className="secundario" disabled={ocupado} onClick={()=>salvar({id:registro.id,acao:'consultar_pagamento_online'})}>Consultar pagamento</button>
 </section>}<div className="acoes-atendimento">{(transicoes[registro.estado]||[]).map(estado=><button className="secundario" disabled={ocupado||(estado==='preparando'&&registro.pagamento?.fluxo==='online'&&registro.pagamento.estado!=='recebido')||(estado==='entregue'&&Boolean(registro.pagamento)&&registro.pagamento?.estado!=='recebido')} key={estado} onClick={()=>{if(estado==='cancelado'&&!window.confirm('Cancelar este pedido?'))return;salvar({id:registro.id,estado})}}>{rotulos[estado]}</button>)}{registro.estado==='entregue'&&registro.token&&<button className="primario" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+'/avaliar#'+registro.token);definirMensagem('Link de avaliação copiado. Envie ao cliente na conversa do pedido.')}catch{definirMensagem('Não foi possível copiar. Use o link abaixo.')}}}>Copiar link de avaliação</button>}{registro.estado==='entregue'&&registro.token&&<a href={'/avaliar#'+registro.token} target="_blank" rel="noreferrer">Abrir avaliação</a>}{['entregue','cancelado'].includes(registro.estado)&&registro.nome&&<button className="secundario" disabled={ocupado} onClick={()=>{if(window.confirm('Remover nome, endereço e observações deste pedido? Esta ação não pode ser desfeita.'))salvar({id:registro.id,apagarDados:true})}}>Remover dados pessoais</button>}</div></article>:<form className="registro-atendimento formulario" key={registro.id} onSubmit={evento=>{evento.preventDefault();const dados=new FormData(evento.currentTarget);salvar({id:registro.id,estado:dados.get('estado'),motivo:dados.get('motivo'),resposta:dados.get('resposta')})}}><h3>{registro.nome} · {registro.nota}/5</h3><p>{registro.comentario||'Sem comentário.'}</p><p className="muted">{new Date(registro.criado_em).toLocaleDateString('pt-BR')} · Pedido concluído</p><label>Publicação<select name="estado" defaultValue={registro.estado}><option value="pendente">Pendente</option><option value="publicada">Publicada</option><option value="oculta">Oculta</option></select></label><label>Motivo, se ocultar<select name="motivo" defaultValue={registro.motivo}><option value="">Selecione</option>{['Dados pessoais','Ofensa ou ameaça','Spam ou conteúdo sem relação com o pedido'].map(motivo=><option key={motivo}>{motivo}</option>)}</select></label><label>Resposta pública<textarea name="resposta" maxLength={1000} defaultValue={registro.resposta}/></label><button className="primario" disabled={ocupado}>Salvar avaliação</button></form>)}{temMais&&registros.length>0&&<button className="secundario" onClick={()=>carregar(registros[registros.length-1].criado_em,registros[registros.length-1].id)}>Carregar registros anteriores</button>}</section>
}
function Resumo({texto}:{texto:string}){const dados=JSON.parse(texto) as {total:number;linhas:{quantidade:number;nome:string;observacao:string;removidos:string[];adicionais:{nome:string;quantidade:number}[];ingredientesReduzidos:{nome:string;quantidade:number}[]}[]};return <><ul>{dados.linhas.map((linha,indice)=><li key={indice}>{linha.quantidade}x {linha.nome}{[...linha.removidos.map(nome=>'Sem '+nome),...linha.adicionais.map(item=>'+'+item.quantidade+'x '+item.nome),...linha.ingredientesReduzidos.map(item=>item.quantidade+'x '+item.nome),linha.observacao].filter(Boolean).map((texto,i)=><small style={{display:'block'}} key={i}>{texto}</small>)}</li>)}</ul><strong>Total: {(dados.total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong></>}
