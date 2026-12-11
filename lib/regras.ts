import {meioManualValido} from './pagamentos';
import {configuracaoPadrao,type Configuracao,type Grupo,type Catalogo,type ItemPedido} from './tipos';
export function validarConfiguracao(dados:unknown):Configuracao{
 if(!dados||typeof dados!=='object')throw new Error('Configuração inválida.');const config=dados as Configuracao;
 if(config.meiosPagamento!==undefined&&(!Array.isArray(config.meiosPagamento)||config.meiosPagamento.length>3||
    !config.meiosPagamento.every(meioManualValido)||new Set(config.meiosPagamento).size!==config.meiosPagamento.length)){
  throw new Error('Formas de pagamento inválidas.');
 }
 if(typeof config.nome!=='string'||!config.nome.trim()||config.nome.length>100)throw new Error('Nome do negócio inválido.');
 if(typeof config.whatsapp!=='string'||(config.whatsapp!==''&&!/^55\d{10,11}$/.test(config.whatsapp)))throw new Error('Informe o WhatsApp com 55, DDD e número.');
 if(typeof config.logo!=='string'||(config.logo&&!/^\/api\/imagens\/[a-zA-Z0-9.-]+$/.test(config.logo)))throw new Error('Logo inválida.');
 if(typeof config.retirada!=='boolean'||typeof config.entrega!=='boolean'||(!config.retirada&&!config.entrega))throw new Error('Habilite retirada ou entrega.');
 for(const valor of [config.taxaEntregaCentavos,config.pedidoMinimoCentavos])if(!Number.isInteger(valor)||valor<0||valor>10000000)throw new Error('Valor inválido.');
 try{new Intl.DateTimeFormat('pt-BR',{timeZone:config.fusoHorario})}catch{throw new Error('Fuso horário inválido.')}
 if(!Array.isArray(config.horarios)||config.horarios.length>28)throw new Error('Horários inválidos.');
 const formato=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
 for(const horario of config.horarios)if(!Number.isInteger(horario.dia)||horario.dia<0||horario.dia>6||!formato.test(horario.inicio)||!formato.test(horario.fim)||horario.inicio===horario.fim)throw new Error('Informe dias e horários válidos.');

 for(const [campo,limite] of [['endereco',220],['cidade',100],['estado',2],['cep',9],['emailContato',160],['googleAnalyticsId',30],['imagemSocial',200]] as const){const valor=config[campo];if(valor!==undefined&&(typeof valor!=='string'||valor.length>limite))throw new Error('Dados públicos inválidos.');}
 if(config.estado&&!/^[A-Z]{2}$/.test(config.estado))throw new Error('Informe a sigla do estado.');
 if(config.cep&&!/^\d{5}-?\d{3}$/.test(config.cep))throw new Error('CEP inválido.');
 if(config.emailContato&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.emailContato))throw new Error('E-mail inválido.');
 if(config.googleAnalyticsId&&!/^G-[A-Z0-9]{4,20}$/.test(config.googleAnalyticsId))throw new Error('Informe um ID de medição GA4 no formato G-XXXXXXXXXX.');
 if(config.indexacaoAtiva!==undefined&&typeof config.indexacaoAtiva!=='boolean')throw new Error('Indexação inválida.');
 if(config.imagemSocial&&!/^\/(?:api\/imagens\/[a-zA-Z0-9.-]+|cardapio\/assets\/[a-z-]+\.(?:jpg|png))$/.test(config.imagemSocial))throw new Error('Imagem social inválida.');
 for(const [minimo,maximo] of [[config.prazoRetiradaMin??0,config.prazoRetiradaMax??0],[config.prazoEntregaMin??0,config.prazoEntregaMax??0]])if(!Number.isInteger(minimo)||!Number.isInteger(maximo)||minimo<0||maximo<minimo||maximo>240||(minimo===0&&maximo!==0))throw new Error('Informe prazos entre 1 e 240 minutos, ou zero para não exibir.');
 if(config.avaliacoes!==undefined){if(!Array.isArray(config.avaliacoes)||config.avaliacoes.length>12)throw new Error('Limite de 12 avaliações.');for(const avaliacao of config.avaliacoes){if(typeof avaliacao.autor!=='string'||!avaliacao.autor.trim()||avaliacao.autor.length>80||typeof avaliacao.texto!=='string'||!avaliacao.texto.trim()||avaliacao.texto.length>1000||!Number.isInteger(avaliacao.nota)||avaliacao.nota<1||avaliacao.nota>5||typeof avaliacao.fonteUrl!=='string'||avaliacao.fonteUrl.length>500||!/^https:\/\//.test(avaliacao.fonteUrl)||!/^\d{4}-\d{2}-\d{2}$/.test(avaliacao.data)||(Number.isNaN(Date.parse(avaliacao.data))||new Date(avaliacao.data).toISOString().slice(0,10)!==avaliacao.data)||avaliacao.autorizada!==true)throw new Error('Use avaliações reais com nome, nota, data, fonte HTTPS e autorização de publicação.');try{const fonte=new URL(avaliacao.fonteUrl);if(fonte.protocol!=='https:'||fonte.username||fonte.password)throw new Error()}catch{throw new Error('Fonte da avaliação inválida.')}}}
 return {...configuracaoPadrao,...config,nome:config.nome.trim()};
}
export function validarGrupo(dados:unknown):Grupo{
 if(!dados||typeof dados!=='object')throw new Error('Grupo inválido.');const grupo=dados as Grupo;
 if(typeof grupo.nome!=='string'||!grupo.nome.trim()||grupo.nome.length>80)throw new Error('Nome do grupo inválido.');
 if(!Number.isInteger(grupo.minimo)||!Number.isInteger(grupo.maximo)||grupo.minimo<0||grupo.maximo<1||grupo.maximo>30||grupo.minimo>grupo.maximo)throw new Error('Limites do grupo inválidos.');
 if(!Array.isArray(grupo.opcoes)||grupo.opcoes.length<1||grupo.opcoes.length>30)throw new Error('Cadastre entre 1 e 30 opções.');
 const ids=new Set<string>();let capacidade=0;
 for(const opcao of grupo.opcoes){if(typeof opcao.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(opcao.id)||ids.has(opcao.id))throw new Error('Identificador de opção inválido.');ids.add(opcao.id);if(typeof opcao.nome!=='string'||!opcao.nome.trim()||opcao.nome.length>80||!Number.isInteger(opcao.precoCentavos)||opcao.precoCentavos<0||opcao.precoCentavos>10000000||!Number.isInteger(opcao.limite)||opcao.limite<1||opcao.limite>30||typeof opcao.disponivel!=='boolean')throw new Error('Opção inválida.');if(opcao.disponivel)capacidade+=opcao.limite;}
 if(capacidade<grupo.minimo)throw new Error('As opções disponíveis não atendem ao mínimo obrigatório.');
 return grupo;
}
export function estaAberto(config:Configuracao,agora=new Date()){
 if(!config.horarios.length)return true;
 const partes=new Intl.DateTimeFormat('en-US',{timeZone:config.fusoHorario,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(agora);
 const pegar=(tipo:string)=>partes.find(p=>p.type===tipo)?.value||'';const dia=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(pegar('weekday'));const minutos=Number(pegar('hour'))*60+Number(pegar('minute'));const converter=(hora:string)=>Number(hora.slice(0,2))*60+Number(hora.slice(3));
 return config.horarios.some(h=>{const inicio=converter(h.inicio),fim=converter(h.fim);return inicio<fim?h.dia===dia&&minutos>=inicio&&minutos<fim:(h.dia===dia&&minutos>=inicio)||((h.dia+1)%7===dia&&minutos<fim)});
}
export function calcularPedido(catalogo:Catalogo,itens:ItemPedido[],recebimento:string){
 if(!Array.isArray(itens)||!itens.length||itens.length>100)throw new Error('Carrinho inválido.');
 const linhas=itens.map(item=>{
 const produto=catalogo.produtos.find(p=>p.id===item.produtoId);if(!produto||produto.disponibilidade!=='ativo')throw new Error('Um produto não está mais disponível. Revise o carrinho.');
 if(!Number.isInteger(item.quantidade)||item.quantidade<1||item.quantidade>99)throw new Error('Quantidade inválida.');
 if(!Array.isArray(item.removidos)||item.removidos.length>150||new Set(item.removidos).size!==item.removidos.length)throw new Error('Ingredientes inválidos.');
 const ingredientes=catalogo.ingredientes.filter(i=>i.produtoId===produto.id);if(item.removidos.some(id=>!ingredientes.some(i=>i.id===id)))throw new Error('Um ingrediente mudou. Edite o item.');const nomesRemovidos:string[]=[];let valorIngredientes=0;const extrasIngredientes:{nome:string;quantidade:number;precoCentavos:number}[]=[];const quantidades=item.quantidadesIngredientes||{};if(typeof quantidades!=='object'||Array.isArray(quantidades)||Object.keys(quantidades).some(id=>!ingredientes.some(i=>i.id===id)))throw new Error('Quantidades de ingredientes inválidas.');for(const ingrediente of ingredientes){const incluida=ingrediente.incluida??1,maxima=ingrediente.maxima??1,quantidade=quantidades[ingrediente.id]??(item.removidos.includes(ingrediente.id)?0:incluida);if(!Number.isInteger(quantidade)||quantidade<0||quantidade>maxima)throw new Error('Quantidade de ingrediente inválida.');if(ingrediente.disponivel===false&&quantidade>0)throw new Error(ingrediente.nome+' está indisponível. Remova do pedido.');if(quantidade===0&&incluida>0&&!nomesRemovidos.includes(ingrediente.nome))nomesRemovidos.push(ingrediente.nome);const extras=Math.max(0,quantidade-incluida);if(extras){const preco=ingrediente.precoExtraCentavos??0;valorIngredientes+=extras*preco;extrasIngredientes.push({nome:ingrediente.nome,quantidade:extras,precoCentavos:preco})}};
 if(!item.opcoes||typeof item.opcoes!=='object'||Array.isArray(item.opcoes)||Object.keys(item.opcoes).length>100)throw new Error('Opções inválidas.');
 const grupos=catalogo.grupos.filter(g=>catalogo.vinculos.some(v=>v.produtoId===produto.id&&v.grupoId===g.id));const adicionais:{nome:string;quantidade:number;precoCentavos:number}[]=[];let precoUnitario=produto.precoCentavos+valorIngredientes;adicionais.push(...extrasIngredientes);
 for(const [id,quantidade] of Object.entries(item.opcoes)){const opcao=grupos.flatMap(g=>g.opcoes).find(o=>o.id===id);if(!opcao||!opcao.disponivel||!Number.isInteger(quantidade)||quantidade<1||quantidade>opcao.limite)throw new Error('Um adicional mudou ou está indisponível. Edite o item.');precoUnitario+=opcao.precoCentavos*quantidade;adicionais.push({nome:opcao.nome,quantidade,precoCentavos:opcao.precoCentavos})}
 for(const grupo of grupos){const total=grupo.opcoes.reduce((s,o)=>s+(item.opcoes[o.id]||0),0);if(total<grupo.minimo||total>grupo.maximo)throw new Error(`Revise as escolhas de ${grupo.nome}.`)}
 if(typeof item.observacao!=='string'||item.observacao.length>500)throw new Error('Observação inválida.');
 return {produtoId:produto.id,nome:produto.nome,quantidade:item.quantidade,precoUnitario,precoTotal:precoUnitario*item.quantidade,removidos:nomesRemovidos,ingredientesReduzidos:ingredientes.filter(i=>{const quantidade=quantidades[i.id];return quantidade!==undefined&&quantidade>0&&quantidade<(i.incluida??1)}).map(i=>({nome:i.nome,quantidade:quantidades[i.id]})),adicionais,observacao:item.observacao.trim()};
 });
 const config=catalogo.configuracao;if(!['retirada','entrega'].includes(recebimento)||(recebimento==='entrega'&&!config.entrega)||(recebimento==='retirada'&&!config.retirada))throw new Error('Forma de recebimento indisponível.');
 const subtotal=linhas.reduce((s,i)=>s+i.precoTotal,0),taxa=recebimento==='entrega'?config.taxaEntregaCentavos:0;
 return {linhas,subtotal,taxa,total:subtotal+taxa};
}
