// Adaptador local do laboratório: nenhuma chave ou chamada ao Cloudinary real.
import 'server-only';
import {mkdir, readFile, writeFile, stat} from 'node:fs/promises';
import {join} from 'node:path';
import {assertAmbienteLaboratorio} from '../laboratorio';

const chaveValida = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)$/;
function caminho(chave: string) {
  assertAmbienteLaboratorio();
  return chaveValida.test(chave) ? join(process.cwd(), '.brasa-lab', 'imagens', chave) : null;
}
export function urlImagem(chave: string) {return caminho(chave) ? '/api/imagens/' + chave : null;}
export async function salvarImagem(chave: string, bytes: Uint8Array) {
  const arquivo = caminho(chave);
  if (!arquivo || bytes.byteLength > 4*1024*1024) throw new Error('Imagem inválida.');
  await mkdir(join(process.cwd(), '.brasa-lab', 'imagens'), {recursive:true});
  await writeFile(arquivo, bytes, {flag:'wx'});
}
export async function imagemExiste(chave: string) {
  const arquivo = caminho(chave);
  if (!arquivo) return false;
  try {return (await stat(arquivo)).isFile();} catch {return false;}
}
export async function lerImagemLocal(chave: string) {
  const arquivo = caminho(chave);
  if (!arquivo) return null;
  try {
    const bytes = await readFile(arquivo);
    const tipo = chave.endsWith('.webp') ? 'image/webp' : chave.endsWith('.png') ? 'image/png' : 'image/jpeg';
    return {bytes:new Uint8Array(bytes),tipo};
  } catch {return null;}
}
