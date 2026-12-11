const demonstracao=new URLSearchParams(location.search).get('demonstracao')==='ingredientes';
const chaveItens=demonstracao?'brasa-demo-itens':'brasa-itens',chaveFavoritos=demonstracao?'brasa-demo-favoritos':'brasa-favorites';
const elemento=id=>document.getElementById(id);
const dinheiro=centavos=>(centavos/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const escapar=valor=>String(valor).replace(/[&<>"']/g,caractere=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[caractere]));
const icone=nome=>`<svg class="icon" aria-hidden="true"><use href="#i-${nome}"></use></svg>`;
const armazenamento={ler:chave=>{try{return JSON.parse(localStorage.getItem(chave))}catch{return null}},salvar:(chave,valor)=>{try{localStorage.setItem(chave,JSON.stringify(valor))}catch{}}};
let catalogo=null,filtro='Todos',itens=armazenamento.ler(chaveItens)||[],favoritos=new Set((armazenamento.ler(chaveFavoritos)||[]).map(String)),rascunho=null,chaveEdicao=null,temporizador,finalizando=false,atendimentoAberto=true;
if(!Array.isArray(itens))itens=[];
itens=itens.filter(item=>item&&typeof item.produtoId==='string'&&Number.isInteger(item.quantidade)&&item.quantidade>0&&item.quantidade<=99&&Array.isArray(item.removidos)&&item.opcoes&&typeof item.opcoes==='object'&&typeof item.observacao==='string').slice(0,100);
function avisar(texto){elemento('toast').textContent=texto;elemento('toast').style.display='block';clearTimeout(temporizador);temporizador=setTimeout(()=>elemento('toast').style.display='none',2500)}
function gruposProduto(id){return catalogo.grupos.filter(grupo=>catalogo.vinculos.some(vinculo=>vinculo.produtoId===id&&vinculo.grupoId===grupo.id))}
function avaliarItem(item){
 const produto=catalogo.produtos.find(produto=>produto.id===item.produtoId);if(!produto)return {valido:false,erro:'Produto removido',produto:null,preco:0};
 let preco=produto.precoCentavos;const ingredientes=catalogo.ingredientes.filter(i=>i.produtoId===produto.id);for(const ingrediente of ingredientes){const incluida=ingrediente.incluida??1,quantidade=item.quantidadesIngredientes?.[ingrediente.id]??(item.removidos.includes(ingrediente.id)?0:incluida);if(!Number.isInteger(quantidade)||quantidade<0||quantidade>(ingrediente.maxima??1))return {valido:false,erro:'Quantidade de ingrediente mudou. Edite o item.',produto,preco};if(ingrediente.disponivel===false&&quantidade>0)return {valido:false,erro:ingrediente.nome+' está indisponível. Remova do pedido.',produto,preco};preco+=Math.max(0,quantidade-incluida)*(ingrediente.precoExtraCentavos??0)};const grupos=gruposProduto(produto.id);let erro=produto.disponibilidade==='ativo'?'':'Produto esgotado';
 if(Object.keys(item.quantidadesIngredientes||{}).some(id=>!ingredientes.some(i=>i.id===id)))erro='Um ingrediente mudou. Edite o item.';for(const id of item.removidos)if(!catalogo.ingredientes.some(i=>i.produtoId===produto.id&&i.id===id))erro='Um ingrediente mudou. Edite o item.';
 for(const [id,quantidade] of Object.entries(item.opcoes)){const opcao=grupos.flatMap(grupo=>grupo.opcoes).find(opcao=>opcao.id===id);if(!opcao||!opcao.disponivel||!Number.isInteger(quantidade)||quantidade<1||quantidade>opcao.limite){erro='Um adicional mudou. Edite o item.';continue}preco+=opcao.precoCentavos*quantidade}
 for(const grupo of grupos){const total=grupo.opcoes.reduce((soma,opcao)=>soma+(item.opcoes[opcao.id]||0),0);if(total<grupo.minimo||total>grupo.maximo)erro=`Revise ${grupo.nome}.`}
 return {valido:!erro,erro,produto,preco};
}
function desenharProdutos(){
 document.querySelector('.filters').innerHTML=['Todos',...catalogo.categorias.map(c=>c.nome),'Favoritos'].map(categoria=>`<button class="filter ${filtro===categoria?'active':''}" data-categoria="${escapar(categoria)}" aria-pressed="${filtro===categoria}">${escapar(categoria)}</button>`).join('');
 const produtos=catalogo.produtos.filter(produto=>filtro==='Todos'||(filtro==='Favoritos'?favoritos.has(produto.id):catalogo.categorias.find(c=>c.id===produto.categoriaId)?.nome===filtro));
 elemento('products').innerHTML=produtos.map(produto=>`<article class="card"><div class="art"><img src="${escapar(produto.imagem||'/cardapio/assets/classico.jpg')}" alt="${escapar(produto.nome)}" loading="lazy">${produto.disponibilidade==='esgotado'?'<span class="label">ESGOTADO</span>':produto.destaque?'<span class="label">DESTAQUE</span>':''}<button type="button" class="favorite ${favoritos.has(produto.id)?'selected':''}" data-favorito="${produto.id}" aria-pressed="${favoritos.has(produto.id)}" aria-label="${favoritos.has(produto.id)?'Remover dos':'Adicionar aos'} favoritos: ${escapar(produto.nome)}">${icone('heart')}</button></div><div class="card-content"><h3>${escapar(produto.nome)}</h3><p>${escapar(produto.descricao)}</p><div class="card-bottom"><span class="price">${dinheiro(produto.precoCentavos)}</span><button class="add" data-produto="${produto.id}" aria-label="Personalizar ${escapar(produto.nome)}" ${produto.disponibilidade!=='ativo'?'disabled':''}>${icone('plus')}</button></div></div></article>`).join('')||`<div class="favoritos-vazio">${icone('heart')}<h3>${filtro==='Favoritos'?'Seus favoritos ficam aqui':'Nenhum produto disponível'}</h3><p>${filtro==='Favoritos'?'Toque no coração para salvar um produto.':'O cardápio está sendo preparado.'}</p></div>`;
 elemento('quantidade-produtos').textContent=catalogo.produtos.length+' opções';
}
function desenharCarrinho(){
 if(!catalogo)return;
 const avaliacoes=itens.map(avaliarItem);const subtotal=avaliacoes.reduce((soma,avaliacao,indice)=>soma+avaliacao.preco*itens[indice].quantidade,0),taxa=elemento('delivery').value==='entrega'?catalogo.configuracao.taxaEntregaCentavos:0;
 const quantidadeMobile=itens.reduce((soma,item)=>soma+item.quantidade,0);elemento('quantidade-carrinho-mobile').textContent=quantidadeMobile+(quantidadeMobile===1?' item':' itens');elemento('total-carrinho-mobile').textContent=dinheiro(subtotal+taxa);
 elemento('count').textContent=itens.reduce((soma,item)=>soma+item.quantidade,0);elemento('subtotal').textContent=dinheiro(subtotal);elemento('taxa-entrega').textContent=dinheiro(taxa);elemento('total').textContent=dinheiro(subtotal+taxa);
 elemento('checkout').disabled=!itens.length||avaliacoes.some(a=>!a.valido)||!atendimentoAberto||finalizando||demonstracao;
 elemento('items').innerHTML=itens.map((item,indice)=>{const avaliacao=avaliacoes[indice];const removidos=catalogo.ingredientes.filter(i=>item.removidos.includes(i.id)).map(i=>'Sem '+i.nome);const extrasIngredientes=catalogo.ingredientes.filter(i=>i.produtoId===item.produtoId&&(item.quantidadesIngredientes?.[i.id]??0)>(i.incluida??1)).map(i=>`+ ${(item.quantidadesIngredientes[i.id]-(i.incluida??1))}x ${i.nome}`);const extras=catalogo.grupos.flatMap(g=>g.opcoes).filter(o=>item.opcoes[o.id]).map(o=>`+ ${item.opcoes[o.id]}x ${o.nome}`);return `<div class="item"><div class="item-top"><strong>${escapar(avaliacao.produto?.nome||item.nomeAnterior||'Produto removido')}</strong><span>${dinheiro(avaliacao.preco*item.quantidade)}</span></div><div class="detalhes-item">${[...removidos,...catalogo.ingredientes.filter(i=>i.produtoId===item.produtoId&&item.quantidadesIngredientes?.[i.id]>0&&item.quantidadesIngredientes[i.id]<(i.incluida??1)).map(i=>item.quantidadesIngredientes[i.id]+'x '+i.nome),...extrasIngredientes,...extras,item.observacao].filter(Boolean).map(escapar).join('<br>')}</div>${avaliacao.erro?`<p class="aviso-carrinho">${escapar(avaliacao.erro)}</p>`:''}<button class="editar-item" data-editar="${indice}" ${!avaliacao.produto?'disabled':''}><svg class="icon" aria-hidden="true"><path d="m16 3 5 5M4 20l4-1L20 7a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></svg> Editar pedido</button><div class="qty"><button data-quantidade="${indice}" data-valor="-1" aria-label="Diminuir quantidade">${icone('minus')}</button><span>${item.quantidade}</span><button data-quantidade="${indice}" data-valor="1" aria-label="Aumentar quantidade">${icone('plus')}</button><button style="width:auto;padding:0 7px;margin-left:auto" data-remover="${indice}">Remover</button></div></div>`}).join('')||`<div class="empty">${icone('cart')}<p>Seu carrinho está esperando.<br>Escolha um produto para começar.</p></div>`;
 elemento('aviso-minimo').textContent=catalogo.configuracao.pedidoMinimoCentavos?`Pedido mínimo: ${dinheiro(catalogo.configuracao.pedidoMinimoCentavos)}.`:'';
 armazenamento.salvar(chaveItens,itens);
 return {subtotal,taxa,total:subtotal+taxa,precos:avaliacoes.map(a=>a.preco)};
}
function abrirPersonalizacao(produtoId,indice=null){
 const produto=catalogo.produtos.find(p=>p.id===produtoId);if(!produto)return;
 chaveEdicao=indice;rascunho=indice===null?{produtoId,quantidade:1,removidos:[],quantidadesIngredientes:{},opcoes:{},observacao:''}:structuredClone(itens[indice]);
 const grupos=gruposProduto(produtoId);const atuais=catalogo.ingredientes.filter(i=>i.produtoId===produtoId);rascunho.quantidadesIngredientes=Object.fromEntries(atuais.map(i=>[i.id,Math.min(i.maxima??1,rascunho.quantidadesIngredientes?.[i.id]??(rascunho.removidos.includes(i.id)?0:(i.disponivel===false?0:(i.incluida??1))))]));rascunho.removidos=rascunho.removidos.filter(id=>catalogo.ingredientes.some(i=>i.produtoId===produtoId&&i.id===id));rascunho.opcoes=Object.fromEntries(Object.entries(rascunho.opcoes).filter(([id,q])=>grupos.some(g=>g.opcoes.some(o=>o.id===id&&o.disponivel&&q<=o.limite))));
 elemento('titulo-personalizacao').textContent=produto.nome;elemento('quantidade-item').value=rascunho.quantidade;elemento('erro-personalizacao').textContent='';
 const ingredientes=catalogo.ingredientes.filter(i=>i.produtoId===produtoId);
 elemento('conteudo-personalizacao').innerHTML=`<img class="foto-modal" src="${escapar(produto.imagem||'/cardapio/assets/classico.jpg')}" alt="${escapar(produto.nome)}"><p>${escapar(produto.descricao)}</p>${ingredientes.length?`<fieldset class="grupo-cliente"><legend>Adicionais · do seu jeito</legend><p>Retire o que não quiser. Extras são cobrados por unidade.</p>${ingredientes.map((i,indice)=>`<div class="ingrediente-cliente"><div class="miniatura-ingrediente">${imagemIngrediente(i,indice)}</div><div class="texto-ingrediente"><strong>${escapar(i.nome)}</strong><small class="${i.disponivel===false?'estoque-indisponivel':''}">${i.disponivel===false?'Indisponível · ':'Disponível · '}${(i.precoExtraCentavos??0)>0?'Extra + '+dinheiro(i.precoExtraCentavos):(i.maxima??1)>(i.incluida??1)?'Extra sem custo':'Incluído'}${(i.incluida??1)>0?' · '+(i.incluida??1)+' incluído(s)':''}</small></div>${controleQuantidade('ingrediente',i.id,rascunho.quantidadesIngredientes[i.id],i.disponivel===false?0:(i.maxima??1))}</div>`).join('')}</fieldset>`:''}${grupos.map(grupo=>`<fieldset class="grupo-cliente"><legend>${escapar(grupo.nome)}</legend><p>${grupo.minimo?'Obrigatório · mínimo '+grupo.minimo:'Opcional'} · máximo ${grupo.maximo} unidade(s)</p>${grupo.opcoes.map((opcao,indice)=>`<div class="ingrediente-cliente"><div class="miniatura-ingrediente">${imagemIngrediente(opcao,indice+ingredientes.length)}</div><div class="texto-ingrediente"><strong>${escapar(opcao.nome)}</strong><small>${opcao.disponivel?(opcao.precoCentavos?'+ '+dinheiro(opcao.precoCentavos):'Sem custo adicional'):'Indisponível'}</small></div>${controleQuantidade('opcao',opcao.id,rascunho.opcoes[opcao.id]||0,Math.min(grupo.maximo,opcao.limite),!opcao.disponivel)}</div>`).join('')}</fieldset>`).join('')}<label for="observacao-item">Observações do item</label><textarea class="observacao-item" id="observacao-item" maxlength="500" placeholder="Ex.: molho separado">${escapar(rascunho.observacao)}</textarea>`;
 atualizarPrecoModal();ajustarAlturaPersonalizacao();elemento('personalizar').showModal();
}
function atualizarPrecoModal(){if(!rascunho)return;const avaliacao=avaliarItem(rascunho);const quantidade=Number(elemento('quantidade-item').value);elemento('adicionar-personalizado').textContent=(chaveEdicao===null?'Adicionar ao carrinho':'Salvar alterações')+' · '+dinheiro(avaliacao.preco*(Number.isInteger(quantidade)&&quantidade>0?quantidade:1));}
function assinatura(item){return JSON.stringify([item.produtoId,[...item.removidos].sort(),Object.entries(item.quantidadesIngredientes||{}).sort(([a],[b])=>a.localeCompare(b)),Object.entries(item.opcoes).sort(([a],[b])=>a.localeCompare(b)),item.observacao.trim()])}
function aplicarConfiguracao(){
 const config=catalogo.configuracao;if(demonstracao)document.querySelectorAll('a[href="/carrinho"]').forEach(link=>link.href='/carrinho?demonstracao=ingredientes');document.title=(location.pathname==='/carrinho'?'Seu carrinho':'Cardápio digital')+' | '+config.nome;document.querySelectorAll('.brand').forEach(marca=>{marca.textContent=config.nome;if(config.logo){const imagem=document.createElement('img');imagem.src=config.logo;imagem.alt=config.nome;imagem.className='logo-marca';marca.prepend(imagem)}});
 const atual=elemento('delivery').value;elemento('delivery').innerHTML=(config.retirada?'<option value="retirada">Retirada no balcão</option>':'')+(config.entrega?'<option value="entrega">Entrega</option>':'');if([...elemento('delivery').options].some(o=>o.value===atual))elemento('delivery').value=atual;
 atualizarPagamento();atualizarRecebimento();atendimentoAberto=verificarHorario(config);elemento('estado-negocio').textContent=atendimentoAberto?'Atendimento disponível · personalize seu pedido e finalize pelo WhatsApp.':'Fora do horário de atendimento · você pode explorar e montar seu carrinho.';
}
function verificarHorario(config){if(!config.horarios.length)return true;const partes=new Intl.DateTimeFormat('en-US',{timeZone:config.fusoHorario,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const pegar=tipo=>partes.find(p=>p.type===tipo)?.value||'';const dia=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(pegar('weekday')),minutos=Number(pegar('hour'))*60+Number(pegar('minute'));const converter=h=>Number(h.slice(0,2))*60+Number(h.slice(3));return config.horarios.some(h=>{const inicio=converter(h.inicio),fim=converter(h.fim);return inicio<fim?h.dia===dia&&minutos>=inicio&&minutos<fim:(h.dia===dia&&minutos>=inicio)||((h.dia+1)%7===dia&&minutos<fim)})}
function atualizarPagamento(){
 const metodos={mercado_pago:'Pagar online',pix_manual:'Combinar Pix pelo WhatsApp',cartao_presencial:'Cartão',dinheiro:'Dinheiro'};
 const online=catalogo?.pagamentoOnline===true&&!demonstracao;
 const meios=(catalogo?.configuracao.meiosPagamento||[]).filter(meio=>Object.hasOwn(metodos,meio)&&meio!=='mercado_pago'&&(!online||meio!=='pix_manual'));
 if(online)meios.unshift('mercado_pago');
 const campo=elemento('payment-method'),anterior=campo.value;
 campo.replaceChildren();
 if(meios.length>1)campo.add(new Option('Selecione',''));
 for(const meio of meios)campo.add(new Option(metodos[meio],meio));
 if(meios.includes(anterior))campo.value=anterior;
 elemento('payment-wrap').hidden=!meios.length;
 campo.disabled=!meios.length;
 campo.required=Boolean(meios.length);
 atualizarDetalhePagamento();
}
function atualizarDetalhePagamento(){
 const metodo=elemento('payment-method').value,entrega=elemento('delivery').value==='entrega';
 const dinheiro=metodo==='dinheiro';
 elemento('change-wrap').hidden=!dinheiro;
 elemento('change-amount').disabled=!dinheiro;
 elemento('payment-help').textContent=metodo==='mercado_pago'?'Pagamento no Mercado Pago · ambiente de teste.':metodo==='pix_manual'?'Combine o Pix com o restaurante no WhatsApp.':metodo==='cartao_presencial'?(entrega?'Pague na maquininha ao receber.':'Pague na maquininha ao retirar.'):'';
}
function atualizarRecebimento(){const entrega=elemento('delivery').value==='entrega';elemento('address-wrap').hidden=!entrega;elemento('address').required=entrega;atualizarDetalhePagamento();desenharCarrinho()}
async function carregarCatalogo(){
 try{const resposta=await fetch(demonstracao?'/cardapio/demonstracao.json':'/api/catalogo',{cache:'no-store'});if(!resposta.ok)throw new Error();catalogo=await resposta.json();
 if(!demonstracao&&!armazenamento.ler(chaveItens)){const antigo=armazenamento.ler('brasa-cart')||{};itens=Object.entries(antigo).filter(([id,q])=>catalogo.produtos.some(p=>p.id===id)&&Number.isInteger(q)&&q>0&&q<=99).map(([id,q])=>({produtoId:id,quantidade:q,removidos:[],opcoes:{},observacao:''}))}
 let mudou=false;for(const item of itens){const avaliacao=avaliarItem(item);if(item.precoAnterior!==undefined&&avaliacao.preco!==item.precoAnterior)mudou=true;item.precoAnterior=avaliacao.preco;if(avaliacao.produto)item.nomeAnterior=avaliacao.produto.nome;}
 aplicarConfiguracao();desenharProdutos();desenharCarrinho();if(demonstracao&&location.pathname!=='/carrinho'){elemento('estado-negocio').textContent='Demonstração interativa · 13 imagens e quantidades configuráveis · pedidos desativados.';if(!elemento('personalizar').open)abrirPersonalizacao('demo-1')}if(mudou)elemento('status').textContent='Alguns preços mudaram. Confira os valores atualizados antes de finalizar.';
 }catch{elemento('products').innerHTML='<div class="erro-catalogo" role="status"><img src="/cardapio/assets/hamburguer-erro.png" alt="Hambúrguer com as camadas fora de ordem"><h3>Algo saiu do ponto.</h3><p>Não conseguimos carregar o cardápio agora. Seu carrinho continua salvo.</p><button class="filter" id="tentar-carregar">Tentar novamente</button></div>';elemento('checkout').disabled=true;}
}
document.addEventListener('click',evento=>{
 const ajuste=evento.target.closest('[data-ajuste]');if(ajuste&&rascunho){const id=ajuste.dataset.id,passo=Number(ajuste.dataset.passo);if(ajuste.dataset.ajuste==='ingrediente'){const ingrediente=catalogo.ingredientes.find(i=>i.id===id),atual=rascunho.quantidadesIngredientes[id]??(ingrediente.incluida??1),nova=Math.max(0,Math.min(ingrediente.disponivel===false?0:(ingrediente.maxima??1),atual+passo));rascunho.quantidadesIngredientes[id]=nova;rascunho.removidos=rascunho.removidos.filter(i=>i!==id);if(nova===0&&(ingrediente.incluida??1)>0)rascunho.removidos.push(id);atualizarControle(ajuste,nova,ingrediente.disponivel===false?0:(ingrediente.maxima??1))}else{const grupo=gruposProduto(rascunho.produtoId).find(g=>g.opcoes.some(o=>o.id===id));const opcao=grupo.opcoes.find(o=>o.id===id);let nova=Math.max(0,Math.min(opcao.limite,grupo.maximo,(rascunho.opcoes[id]||0)+passo));if(passo>0){if(grupo.maximo===1){for(const o of grupo.opcoes){delete rascunho.opcoes[o.id];const controle=document.querySelector('[data-controle="'+o.id+'"]');if(controle)atualizarControle(controle,0,Math.min(o.limite,grupo.maximo),!o.disponivel)}}else{const total=grupo.opcoes.reduce((s,o)=>s+(rascunho.opcoes[o.id]||0),0);if(total>=grupo.maximo){elemento('erro-personalizacao').textContent='Máximo de '+grupo.maximo+' unidade(s) em '+grupo.nome;return}}}if(nova)rascunho.opcoes[id]=nova;else delete rascunho.opcoes[id];atualizarControle(ajuste,nova,Math.min(opcao.limite,grupo.maximo),!opcao.disponivel)}elemento('erro-personalizacao').textContent='';atualizarPrecoModal()}const categoria=evento.target.closest('[data-categoria]');if(categoria){filtro=categoria.dataset.categoria;desenharProdutos()}
 const favorito=evento.target.closest('[data-favorito]');if(favorito){const id=favorito.dataset.favorito;favoritos.has(id)?favoritos.delete(id):favoritos.add(id);armazenamento.salvar(chaveFavoritos,[...favoritos]);desenharProdutos();document.querySelector(`[data-favorito="${id}"]`)?.focus()}
 const produto=evento.target.closest('[data-produto]');if(produto)abrirPersonalizacao(produto.dataset.produto);
 const editar=evento.target.closest('[data-editar]');if(editar)abrirPersonalizacao(itens[Number(editar.dataset.editar)].produtoId,Number(editar.dataset.editar));
 const quantidade=evento.target.closest('[data-quantidade]');if(quantidade){const indice=Number(quantidade.dataset.quantidade);itens[indice].quantidade=Math.min(99,itens[indice].quantidade+Number(quantidade.dataset.valor));if(itens[indice].quantidade<=0)itens.splice(indice,1);desenharCarrinho()}
 const remover=evento.target.closest('[data-remover]');if(remover){itens.splice(Number(remover.dataset.remover),1);desenharCarrinho()}
 if(evento.target.closest('#tentar-carregar'))carregarCatalogo();
});
elemento('conteudo-personalizacao').addEventListener('change',evento=>{
 const campo=evento.target;if(campo.dataset.ingrediente){const id=campo.dataset.ingrediente;rascunho.removidos=campo.checked?[...rascunho.removidos,id]:rascunho.removidos.filter(i=>i!==id)}
 if(campo.dataset.opcao){const id=campo.dataset.opcao;if(campo.type==='radio'||campo.type==='checkbox'){if(campo.checked){const grupo=catalogo.grupos.find(g=>g.id===campo.dataset.grupo);for(const opcao of grupo.opcoes){delete rascunho.opcoes[opcao.id];const outro=elemento('conteudo-personalizacao').querySelector(`[data-opcao="${opcao.id}"]`);if(outro)outro.checked=opcao.id===id}rascunho.opcoes[id]=1}else delete rascunho.opcoes[id]}else{const quantidade=Number(campo.value);if(quantidade>0)rascunho.opcoes[id]=quantidade;else delete rascunho.opcoes[id]}}
 atualizarPrecoModal();
});
elemento('quantidade-item').addEventListener('input',atualizarPrecoModal);elemento('fechar-modal').onclick=()=>elemento('personalizar').close();
elemento('form-personalizacao').addEventListener('submit',evento=>{evento.preventDefault();rascunho.quantidade=Number(elemento('quantidade-item').value);rascunho.observacao=elemento('observacao-item').value.trim();const avaliacao=avaliarItem(rascunho);if(!avaliacao.valido){elemento('erro-personalizacao').textContent=avaliacao.erro;return}if(!Number.isInteger(rascunho.quantidade)||rascunho.quantidade<1||rascunho.quantidade>99)return;
 rascunho.precoAnterior=avaliacao.preco;rascunho.nomeAnterior=avaliacao.produto.nome;
 const igual=itens.findIndex((item,indice)=>indice!==chaveEdicao&&assinatura(item)===assinatura(rascunho));if(igual!==-1&&itens[igual].quantidade+rascunho.quantidade>99){elemento('erro-personalizacao').textContent='O limite é 99 unidades por personalização.';return}
 if(igual!==-1){itens[igual].quantidade+=rascunho.quantidade;if(chaveEdicao!==null)itens.splice(chaveEdicao,1)}else if(chaveEdicao!==null)itens[chaveEdicao]=rascunho;else itens.push(rascunho);
 armazenamento.salvar(chaveItens,itens);desenharCarrinho();elemento('personalizar').close();window.dispatchEvent(new CustomEvent('brasa-evento',{detail:{nome:chaveEdicao===null?'add_to_cart':'edit_cart'}}));avisar('Carrinho atualizado');
});
elemento('payment-method').addEventListener('change',atualizarDetalhePagamento);
elemento('delivery').addEventListener('change',atualizarRecebimento);
elemento('order').addEventListener('submit',async evento=>{
 evento.preventDefault();if(finalizando||!catalogo||!itens.length||demonstracao)return;
 try{if(sessionStorage.getItem('brasa-pagamento-online')){location.assign('/pagamento');return}}catch{}
 const resumo=desenharCarrinho();
 const meioPagamento=elemento('payment-method').value;
 const campoTroco=elemento('change-amount');
 const trocoParaCentavos=meioPagamento==='dinheiro'&&campoTroco.value?Math.round(campoTroco.valueAsNumber*100):null;
 if(trocoParaCentavos!==null&&trocoParaCentavos<resumo.total){elemento('status').textContent='O valor para troco deve cobrir o total.';campoTroco.focus();return}
 finalizando=true;desenharCarrinho();elemento('status').textContent='Validando seu pedido…';
 try{
 const pedidoAtual={itens,recebimento:elemento('delivery').value,nome:elemento('name').value,endereco:elemento('address').value,observacao:elemento('notes').value,meioPagamento,trocoParaCentavos,totalExibido:resumo.total,precosExibidos:resumo.precos};
 const corpo=JSON.stringify(pedidoAtual);
 const assinaturaEnvio=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(corpo)))).map(byte=>byte.toString(16).padStart(2,'0')).join('');
 let tentativa=armazenamento.ler('brasa-tentativa-pedido');
 if(!tentativa||tentativa.assinatura!==assinaturaEnvio)tentativa={assinatura:assinaturaEnvio,chave:crypto.randomUUID()};
 armazenamento.salvar('brasa-tentativa-pedido',tentativa);
 const resposta=await fetch('/api/pedido',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...JSON.parse(corpo),chave:tentativa.chave})});const resultado=await resposta.json();if(!resposta.ok){if(resposta.status===409)await carregarCatalogo();throw new Error(resultado.erro)}
 if(meioPagamento==='mercado_pago'){
  const dados={id:resultado.id,acesso:resultado.acesso};
  try{sessionStorage.setItem('brasa-pagamento-online',JSON.stringify(dados))}
  catch{throw new Error('Permita o armazenamento desta aba para continuar o pagamento online.')}
  try{
   const cobranca=await fetch('/api/pagamento',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...dados,acao:'iniciar'})});
   const checkout=await cobranca.json();
   if(cobranca.ok&&checkout.url){location.assign(checkout.url);return}
  }catch{}
  location.assign('/pagamento');return;
 }
 try{localStorage.removeItem('brasa-tentativa-pedido')}catch{}
 window.dispatchEvent(new CustomEvent('brasa-evento',{detail:{nome:'begin_checkout',valor:resumo.total/100}}));
 try{sessionStorage.setItem('brasa-pedido-preparado',JSON.stringify({url:resultado.url,criadoEm:Date.now(),total:resumo.total,quantidade:itens.reduce((soma,item)=>soma+item.quantidade,0)}));location.assign('/obrigado')}catch{elemento('status').innerHTML='Pedido preparado. <button type="button" id="abrir-whatsapp">Enviar pedido no WhatsApp</button>';elemento('abrir-whatsapp').onclick=()=>window.open(resultado.url,'_blank','noopener,noreferrer')}

 }catch(erro){elemento('status').textContent=erro.message||'Não foi possível finalizar. Tente novamente.'}finally{finalizando=false;desenharCarrinho()}
});
const imagensPorNome={alface:'alface',cheddar:'cheddar-fatia','cheddar em fatia':'cheddar-fatia',carne:'carne','carne extra':'carne','carne bovina':'carne',cebola:'cebola-roxa','cebola roxa':'cebola-roxa',tomate:'tomate',bacon:'bacon',picles:'picles',ovo:'ovo','ovo frito':'ovo',maionese:'maionese',ketchup:'ketchup',mostarda:'mostarda',barbecue:'barbecue','cheddar cremoso':'cheddar-cremoso'};
function miniaturaOtimizada(imagem){const nome=String(imagem).match(/^\/cardapio\/ingredientes\/(alface|cheddar-fatia|carne|cebola-roxa|tomate|bacon|picles|ovo|maionese|ketchup|mostarda|barbecue|cheddar-cremoso)(?:\.png|-v1-(?:96|192)\.webp)$/)?.[1];return nome?'/cardapio/ingredientes/'+nome+'-v1-':null}
function imagemIngrediente(ingrediente,indice=0){const arquivo=imagensPorNome[ingrediente.nome.toLowerCase().trim()],imagem=ingrediente.imagem||(arquivo?'/cardapio/ingredientes/'+arquivo+'.png':'');if(!imagem)return icone('flame');const base=miniaturaOtimizada(imagem);return `<img src="${escapar(base?base+'96.webp':imagem)}" ${base?`srcset="${base}96.webp 96w, ${base}192.webp 192w" sizes="(max-width:700px) 48px, 58px"`:''} width="58" height="58" alt="${escapar(ingrediente.nome)}" loading="${indice<4?'eager':'lazy'}" decoding="async">`}
const imagensAntecipadas=new Set();
function anteciparAdicionais(evento){const alvo=evento.target.closest('[data-produto],[data-editar]');if(!alvo||!catalogo||globalThis.navigator?.connection?.saveData||/^(slow-)?2g$/.test(globalThis.navigator?.connection?.effectiveType||''))return;const id=alvo.dataset.produto||itens[Number(alvo.dataset.editar)]?.produtoId;for(const ingrediente of catalogo.ingredientes.filter(i=>i.produtoId===id).slice(0,4)){const base=miniaturaOtimizada(ingrediente.imagem);if(!base||imagensAntecipadas.has(base))continue;imagensAntecipadas.add(base);const imagem=new Image();imagem.decoding='async';imagem.fetchPriority='low';imagem.sizes='(max-width:700px) 48px, 58px';imagem.srcset=base+'96.webp 96w, '+base+'192.webp 192w';imagem.src=base+'96.webp'}}
for(const tipo of ['pointerover','pointerdown','focusin'])document.addEventListener(tipo,anteciparAdicionais);

function controleQuantidade(tipo,id,quantidade,maxima,desativado=false){return `<div class="controle-ingrediente" data-controle="${id}"><button type="button" data-ajuste="${tipo}" data-id="${id}" data-passo="-1" aria-label="Diminuir quantidade" ${quantidade<=0||desativado?'disabled':''}>${icone('minus')}</button><span aria-live="polite">${quantidade}</span><button type="button" data-ajuste="${tipo}" data-id="${id}" data-passo="1" aria-label="Aumentar quantidade" ${quantidade>=maxima||desativado?'disabled':''}>${icone('plus')}</button></div>`}
function atualizarControle(alvo,quantidade,maxima,desativado=false){const controle=alvo.closest('[data-controle]');controle.querySelector('span').textContent=quantidade;controle.querySelector('[data-passo="-1"]').disabled=quantidade<=0||desativado;controle.querySelector('[data-passo="1"]').disabled=quantidade>=maxima||desativado}
try{elemento('payment-resume').hidden=!sessionStorage.getItem('brasa-pagamento-online')}catch{}
carregarCatalogo();

function irParaCarrinho(){location.assign('/carrinho'+(demonstracao?'?demonstracao=ingredientes':''))}
elemento('abrir-carrinho').addEventListener('click',irParaCarrinho);

function ajustarAlturaPersonalizacao(){if(!globalThis.visualViewport)return;const modal=elemento('personalizar');modal.style.setProperty('--altura-visual',Math.floor(globalThis.visualViewport.height)+'px')}
globalThis.visualViewport?.addEventListener('resize',ajustarAlturaPersonalizacao);
