import 'server-only';
import {v2 as cloudinary} from 'cloudinary';

const chaveValida = /^([a-f0-9-]{36})\.(jpg|png|webp)$/;

export function urlImagem(chave: string) {
  const nome = process.env.CLOUDINARY_CLOUD_NAME;
  if (!nome || !/^[a-z0-9_-]+$/i.test(nome) || !chaveValida.test(chave)) return null;
  return `https://res.cloudinary.com/${nome}/image/upload/brasa-burger/${chave}`;
}

export async function salvarImagem(chave: string, bytes: Uint8Array) {
  const url = urlImagem(chave);
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!url || !apiKey || !apiSecret) throw new Error('Armazenamento indisponível.');
  const [, id, formato] = chaveValida.exec(chave)!;
  await new Promise<void>((resolve, reject) => {
    cloudinary.uploader.upload_stream({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: apiKey,
      api_secret: apiSecret,
      resource_type: 'image',
      public_id: 'brasa-burger/' + id,
      format: formato,
      overwrite: false,
    }, (erro, resultado) => {
      if (erro || !resultado) reject(new Error('Falha no upload.'));
      else resolve();
    }).end(Buffer.from(bytes));
  });
}

export async function imagemExiste(chave: string) {
  const url = urlImagem(chave);
  if (!url) return false;
  const resposta = await fetch(url, {method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000)});
  return resposta.ok;
}
