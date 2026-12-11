export const semCache = {'Cache-Control':'no-store'};

export function cabecalhosCachePublico(segundos:number) {
  return {
    'Cache-Control':'public, max-age=0, must-revalidate',
    'Vercel-CDN-Cache-Control':`public, s-maxage=${segundos}, stale-while-revalidate=30, stale-if-error=300`,
  };
}
