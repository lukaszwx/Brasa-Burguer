const test = require('node:test');
const assert = require('node:assert/strict');
const {isIP} = require('node:net');
const {avaliarLimites, extrairOrigemCliente, lerJsonLimitado, lerFormularioLimitado, ErroCorpo} = require('../lib/seguranca-core.ts');
const req = (body, tipo='application/json', extras={}) => new Request('https://brasa.example/teste',{method:'POST',body,headers:{'Content-Type':tipo,...extras}});

test('limite curto bloqueia a 13ª tentativa, mantém contador e libera a janela seguinte',()=>{
  let contador;
  for(let i=0;i<12;i++) {const r=avaliarLimites(contador,1000,'pedido');assert(r.permitido);contador=r.contadores;}
  const bloqueado=avaliarLimites(contador,1000,'pedido');assert.equal(bloqueado.permitido,false);assert.equal(bloqueado.retryAfter,59);
  assert.equal(avaliarLimites(contador,60_000,'pedido').permitido,true);
});

test('limite por hora impede contornar o controle trocando de minuto',()=>{
  let contador;
  for(let minuto=0;minuto<5;minuto++)for(let i=0;i<12;i++){
    const r=avaliarLimites(contador,minuto*60_000,'pedido');assert(r.permitido);contador=r.contadores;
  }
  const r=avaliarLimites(contador,5*60_000,'pedido');assert.equal(r.permitido,false);assert.equal(r.retryAfter,55*60);
  assert.equal(avaliarLimites(contador,3_600_000,'pedido').permitido,true);
});

test('limites de recuperação e login são separados',()=>{
  let contador;
  for(let i=0;i<5;i++){const r=avaliarLimites(contador,0,'recuperacao');assert(r.permitido);contador=r.contadores;}
  assert.equal(avaliarLimites(contador,1,'recuperacao').permitido,false);
  assert.equal(avaliarLimites(undefined,1,'login').permitido,true);
});

test('JSON aceito somente quando objeto, tipo e codificação são válidos',async()=>{
  assert.deepEqual(await lerJsonLimitado(req('{"nome":"Lucas"}'),64),{nome:'Lucas'});
  for(const invalido of ['null','[]','"texto"','{']) await assert.rejects(()=>lerJsonLimitado(req(invalido),64), e=>e instanceof ErroCorpo&&e.status===400);
  await assert.rejects(()=>lerJsonLimitado(req('{}','text/plain'),64),e=>e.status===415);
  await assert.rejects(()=>lerJsonLimitado(req(new Uint8Array([0xff])),64),e=>e.status===400);
});

test('limita tamanho real mesmo sem Content-Length e rejeita tamanho declarado excessivo',async()=>{
  await assert.rejects(()=>lerJsonLimitado(req('{"campo":"'+ 'x'.repeat(80)+'"}'),32),e=>e.status===413);
  await assert.rejects(()=>lerJsonLimitado(req('{}','application/json',{'Content-Length':'900'}),32),e=>e.status===413);
  const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(16));c.enqueue(new Uint8Array(18));c.close();}});
  await assert.rejects(()=>lerJsonLimitado(new Request('https://brasa.example',{method:'POST',headers:{'content-type':'application/json'},body:stream,duplex:'half'}),32),e=>e.status===413);
});

test('formulário de login continua funcionando e respeita limites',async()=>{
  const form=new FormData();form.append('email','teste@example.test');form.append('senha','apenas-teste');
  const r=new Request('https://brasa.example',{method:'POST',body:form});
  const recebido=await lerFormularioLimitado(r,8192);assert.equal(recebido.get('email'),'teste@example.test');
  await assert.rejects(()=>lerFormularioLimitado(req('a='.concat('x'.repeat(100)),'application/x-www-form-urlencoded'),32),e=>e.status===413);
});

test('extrai origem confiável de x-real-ip ou do último IP válido em x-forwarded-for',()=>{
  assert.equal(extrairOrigemCliente(new Headers({'x-real-ip':'203.0.113.10','x-forwarded-for':'198.51.100.1, 203.0.113.99'}),isIP),'203.0.113.10');
  assert.equal(extrairOrigemCliente(new Headers({'x-forwarded-for':'203.0.113.20'}),isIP),'203.0.113.20');
  assert.equal(extrairOrigemCliente(new Headers({'x-forwarded-for':'2001:db8::1'}),isIP),'2001:db8::1');
  assert.equal(extrairOrigemCliente(new Headers({'x-forwarded-for':'198.51.100.1, 203.0.113.30'}),isIP),'203.0.113.30');
  assert.equal(extrairOrigemCliente(new Headers({'x-real-ip':'invalido','x-forwarded-for':'198.51.100.1, 203.0.113.40 '}),isIP),'203.0.113.40');
  assert.equal(extrairOrigemCliente(new Headers({'x-forwarded-for':'198.51.100.1, invalido'}),isIP),'origem-desconhecida');
  assert.equal(extrairOrigemCliente(new Headers(),isIP),'origem-desconhecida');
});

