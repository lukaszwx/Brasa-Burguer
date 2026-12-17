import type {Metadata} from 'next';
import './globals.css';
import {origemSite} from '../lib/site';
export const dynamic = 'force-dynamic';
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover'};
export const metadata:Metadata={title:'Brasa Burger | Cardápio digital',description:'Hambúrgueres artesanais e personalização do pedido pelo WhatsApp.',robots:{index:false,follow:true},openGraph:{type:'website',locale:'pt_BR',siteName:'Brasa Burger',title:'Brasa Burger | Cardápio digital',description:'Escolha seu hambúrguer artesanal e personalize seu pedido.',images:[{url:origemSite+'/cardapio/assets/classico.jpg',alt:'Hambúrguer artesanal em pão brioche'}]},twitter:{card:'summary_large_image',images:[origemSite+'/cardapio/assets/classico.jpg']},icons:{icon:'/favicon.svg'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><head><link rel="stylesheet" href="/cardapio/site.css"/></head><body><div role="note" style={{background:"#ffcc00",color:"#171717",fontWeight:800,textAlign:"center",padding:"7px 12px",fontSize:13}}>LABORATÓRIO LOCAL — DADOS FICTÍCIOS · NÃO É PRODUÇÃO</div>{children}<script src="/cardapio/site.js" defer/><script src="/cardapio/animacoes.js" defer/></body></html>}
