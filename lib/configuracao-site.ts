import {env} from 'cloudflare:workers';
import {configuracaoPadrao,type Configuracao} from './tipos';
export async function carregarConfiguracao():Promise<Configuracao>{
 if(!env.DB)return {...configuracaoPadrao};
 const registro=await env.DB.prepare("SELECT dados FROM configuracoes WHERE id='negocio'").first<{dados:string}>();
 return {...configuracaoPadrao,...(registro?JSON.parse(registro.dados):{})};
}
