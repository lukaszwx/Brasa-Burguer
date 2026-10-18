(()=>{
 if(location.pathname.startsWith('/admin'))return;
 const preferencia=matchMedia('(prefers-reduced-motion: reduce)');
 if(preferencia.matches)return;
 const roteiro=document.createElement('script');roteiro.src='/cardapio/gsap.min.js';roteiro.onload=()=>{
 const animar=seletor=>{if(preferencia.matches||!window.gsap)return;const alvos=document.querySelectorAll(seletor);if(alvos.length)gsap.fromTo(alvos,{y:10,opacity:.85},{y:0,opacity:1,duration:.28,stagger:.025,clearProps:'transform,opacity',overwrite:true})};
 const contexto=gsap.matchMedia();contexto.add('(prefers-reduced-motion: no-preference)',()=>{animar('.hero>div,.introducao-publica,.cart,.conteudo-erro');const produtos=document.getElementById('products');let temporizador;if(produtos){const observar=new MutationObserver(()=>{clearTimeout(temporizador);temporizador=setTimeout(()=>animar('#products .card'),30)});observar.observe(produtos,{childList:true});animar('#products .card');return()=>{observar.disconnect();clearTimeout(temporizador)}}});
 };document.head.appendChild(roteiro);
})();
