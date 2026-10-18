export const metadata={title:'Administração do cardápio | Brasa Burger',description:'Painel restrito de produtos, personalizações e configurações do estabelecimento.',robots:{index:false,follow:false}};
import {requireChatGPTUser,chatGPTSignOutPath} from '../chatgpt-auth';
import {verificarAdministrador} from '../../lib/autorizacao';
import Painel from './painel';
export const dynamic='force-dynamic';
export default async function Administracao(){await requireChatGPTUser('/admin');const administrador=await verificarAdministrador();if(!administrador)return <main className="acesso"><h1>Acesso restrito</h1><p>Esta conta não está autorizada a administrar o cardápio.</p><a href="/">Voltar ao cardápio</a></main>;return <><header className="cabecalho-admin"><a href="/">BRASA BURGER</a><span>Administração</span><a href={chatGPTSignOutPath('/')} target="_top">Sair</a></header><Painel/></>}
