import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../app/chatgpt-auth';
export async function verificarAdministrador() {
 const usuario = await getChatGPTUser();
 if (!usuario || !env.DB) return null;
 const administrador = await env.DB.prepare('SELECT id FROM administradores WHERE id = ?').bind(usuario.userId).first();
 if (administrador) return usuario;
 // O primeiro acesso autorizado fixa a identidade do administrador no banco.
 const emailInicial = (env as unknown as {ADMIN_EMAIL_INICIAL?:string}).ADMIN_EMAIL_INICIAL;
 if (!emailInicial || usuario.email.toLowerCase() !== emailInicial.toLowerCase()) return null;
 await env.DB.prepare('INSERT INTO administradores (id,email) SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM administradores)').bind(usuario.userId,usuario.email).run();
 const registrado = await env.DB.prepare('SELECT id FROM administradores WHERE id = ?').bind(usuario.userId).first();
 return registrado ? usuario : null;
}
export function mesmaOrigem(requisicao: Request) {return requisicao.headers.get('origin') === new URL(requisicao.url).origin;}
