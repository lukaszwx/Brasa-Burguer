export type PedidoPreparado={avaliar?:string;url:string;criadoEm:number;total:number;quantidade:number};
export function validarPedidoPreparado(dados:unknown,agora=Date.now()):PedidoPreparado|null{
 if(!dados||typeof dados!=='object')return null;const pedido=dados as PedidoPreparado;
 if(typeof pedido.url!=='string'||pedido.url.length>100000||!Number.isFinite(pedido.criadoEm)||agora-pedido.criadoEm>30*60*1000||pedido.criadoEm>agora||!Number.isInteger(pedido.total)||pedido.total<0||!Number.isInteger(pedido.quantidade)||pedido.quantidade<1)return null;
 try{const url=new URL(pedido.url);if(url.protocol!=='https:'||url.hostname!=='wa.me'||url.port||url.username||url.password||!/^\/55\d{10,11}$/.test(url.pathname))return null}catch{return null}
 return pedido;
}
