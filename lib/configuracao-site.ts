import {cache} from 'react';
import {unstable_cache} from 'next/cache';
import {carregarConfiguracao as lerConfiguracao} from './provedores/catalogo';
import {configuracaoPadrao} from './tipos';

export const carregarConfiguracao=cache(unstable_cache(
  lerConfiguracao,
  ['brasa-configuracao-publica-v1',process.env.FIREBASE_PROJECT_ID||'sem-projeto'],
  {revalidate:60},
));

export const carregarConfiguracaoDaPagina=cache(async()=>{
  try {
    return await carregarConfiguracao();
  } catch {
    return {...configuracaoPadrao};
  }
});
