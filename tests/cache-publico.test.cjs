const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');

function carregar(arquivo,dependencias={}) {
  const codigo=ts.transpileModule(readFileSync(arquivo,'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS},
  }).outputText;
  const contexto={exports:{},Response,Request,URL,require:nome=>dependencias[nome]};
  vm.runInNewContext(codigo,contexto);
  return contexto.exports;
}

const cache=carregar('lib/cache-publico.ts');
const base='https://brasa.example.test/api/catalogo';
const dados={produtos:[{id:'agua'}]};
const rota=ler=>carregar('app/api/catalogo/route.ts',{
  '../../../lib/catalogo':{carregarCatalogo:ler},
  '../../../lib/cache-publico':cache,
});

(async()=>{
  const catalogo=rota(async()=>dados);
  const publico=await catalogo.GET(new Request(base));
  assert.equal(publico.status,200);
  assert.match(publico.headers.get('Vercel-CDN-Cache-Control'),/s-maxage=20.*stale-if-error=300/);
  assert.deepEqual(await publico.json(),dados);
  const direto=await catalogo.GET(new Request(base+'?atualizar=1'));
  assert.equal(direto.headers.get('Cache-Control'),'no-store');
  assert(!direto.headers.has('Vercel-CDN-Cache-Control'));
  const indisponivel=await rota(async()=>{throw new Error('Banco indisponível')}).GET(new Request(base));
  assert.equal(indisponivel.status,503);
  assert.equal(indisponivel.headers.get('Cache-Control'),'no-store');
  assert(!indisponivel.headers.has('Vercel-CDN-Cache-Control'));
})().catch(erro=>{console.error(erro);process.exitCode=1});
