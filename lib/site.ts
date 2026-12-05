import type {Metadata} from 'next';
import type {Configuracao} from './tipos';
export const origemSite=(typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SITE_URL : undefined)?.replace(/\/$/,'') || 'https://brasa-burger.vercel.app';
export const faqPadrao=[
 {pergunta:'Como faço meu pedido?',resposta:'Escolha um produto, personalize com os botões de mais e menos e adicione ao carrinho. Depois, revise o pedido e continue no WhatsApp. O restaurante confirma disponibilidade, pagamento e prazo.'},
 {pergunta:'Posso adicionar ou retirar itens?',resposta:'Sim. Abra a personalização ou toque em Editar pedido no carrinho. Os adicionais mostram o preço por unidade. Retirar itens da receita não reduz o preço do produto.'},
 {pergunta:'Preciso criar uma conta de cliente?',resposta:'Não é necessário criar um cadastro de cliente no cardápio. Seu carrinho e seus favoritos ficam salvos neste navegador.'},
 {pergunta:'Qual é o prazo para receber?',resposta:'Quando o restaurante informa uma estimativa, ela aparece no cardápio e no carrinho. O prazo definitivo é confirmado no WhatsApp e pode variar com a demanda e o endereço.'},
 {pergunta:'Como funciona o pagamento?',resposta:'As formas de pagamento são combinadas com o restaurante pelo WhatsApp. Este site não coleta dados de cartão nem processa pagamentos.'},
 {pergunta:'Meu pedido já está confirmado ao finalizar?',resposta:'Ainda não. Finalizar prepara a mensagem do pedido. Você precisa enviá-la no WhatsApp e aguardar a confirmação do restaurante.'}
];
export function metadadosPagina(config:Configuracao,caminho:string,titulo:string,descricao:string,privada=false):Metadata{
 const imagem=config.imagemSocial||'/cardapio/assets/classico.jpg',nome=config.nome||'Brasa Burger';
 return {title:titulo+' | '+nome,description:descricao,metadataBase:new URL(origemSite),alternates:{canonical:caminho},robots:{index:!privada&&config.indexacaoAtiva===true,follow:!privada},openGraph:{type:'website',locale:'pt_BR',siteName:nome,title:titulo+' | '+nome,description:descricao,url:origemSite+caminho,images:[{url:origemSite+imagem,alt:'Hambúrguer artesanal de '+nome}]},twitter:{card:'summary_large_image',title:titulo+' | '+nome,description:descricao,images:[origemSite+imagem]}};
}
export function dadosNegocio(config:Configuracao){
 if(!config.endereco?.trim()||!config.cidade?.trim()||!config.estado?.trim())return null;
 const dias=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 return {'@context':'https://schema.org','@type':'Restaurant','@id':origemSite+'/#restaurante',name:config.nome,url:origemSite,menu:origemSite+'/',image:origemSite+(config.imagemSocial||'/cardapio/assets/classico.jpg'),servesCuisine:'Hambúrgueres',...(config.whatsapp?{telephone:'+'+config.whatsapp}:{}),address:{'@type':'PostalAddress',streetAddress:config.endereco,addressLocality:config.cidade,addressRegion:config.estado,addressCountry:'BR',...(config.cep?{postalCode:config.cep}:{})},...(config.horarios.length?{openingHoursSpecification:config.horarios.map(h=>({'@type':'OpeningHoursSpecification',dayOfWeek:'https://schema.org/'+dias[h.dia],opens:h.inicio,closes:h.fim}))}:{})};
}
export function dadosBreadcrumbs(itens:{nome:string;caminho:string}[]){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:itens.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.nome,item:origemSite+item.caminho}))}}
export function jsonSeguro(dados:unknown){return JSON.stringify(dados).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026')}
export function enderecoCompleto(config:Configuracao){return [config.endereco,config.cidade,config.estado,config.cep].filter(Boolean).join(', ')}
export function prazoEstimado(config:Configuracao,tipo:'retirada'|'entrega'){
 const minimo=tipo==='retirada'?config.prazoRetiradaMin:config.prazoEntregaMin,maximo=tipo==='retirada'?config.prazoRetiradaMax:config.prazoEntregaMax;
 return minimo&&maximo?`${minimo===maximo?minimo:minimo+'–'+maximo} minutos`:'';
}
