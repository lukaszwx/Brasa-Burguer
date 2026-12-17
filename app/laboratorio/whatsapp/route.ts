import {assertAmbienteLaboratorio} from '../../../lib/laboratorio';
export async function GET(requisicao:Request) {
  try {assertAmbienteLaboratorio();} catch {return new Response('Laboratório indisponível.',{status:503});}
  const texto=new URL(requisicao.url).searchParams.get('text')||'';
  return new Response('SIMULAÇÃO DE WHATSAPP — NENHUMA MENSAGEM FOI ENVIADA.\n\n'+texto.slice(0,100000),{
    headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},
  });
}
