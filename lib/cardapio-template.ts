import 'server-only';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export function carregarTemplateCardapio() {
  return extrairTemplateCardapio(readFileSync(join(process.cwd(), 'public', 'cardapio', 'index.html'), 'utf8'));
}

export function extrairTemplateCardapio(html: string) {
  return {
    estilos: html.match(/<style>([\s\S]*?)<\/style>/)?.[1] || '',
    conteudo: html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/)?.[1]?.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '') || '',
  };
}
