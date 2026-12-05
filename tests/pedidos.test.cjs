const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const contexto={exports:{},Error};vm.createContext(contexto);vm.runInContext(ts.transpileModule(fs.readFileSync('lib/estados-pedido.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,contexto);
const {podeMudarEstado,validarAvaliacao}=contexto.exports;
assert(podeMudarEstado('preparado','confirmado'));assert(podeMudarEstado('preparando','entregue'));assert(!podeMudarEstado('preparado','entregue'));assert(!podeMudarEstado('entregue','preparado'));assert(!podeMudarEstado('cancelado','confirmado'));
assert.throws(()=>validarAvaliacao({nome:'Cliente',nota:5,comentario:''}),/Autorize/);assert.throws(()=>validarAvaliacao({nome:'Cliente',nota:6,comentario:'',autorizacao:true}),/nota/);
assert.equal(validarAvaliacao({nome:' Cliente ',nota:1,comentario:'Não gostei',autorizacao:true}).nota,1);
assert.throws(()=>validarAvaliacao({nome:'Nome <apelido>',nota:5,comentario:'',autorizacao:true}),/nome público/);
const {execFileSync}=require('node:child_process');execFileSync('python',['-c',`
import sqlite3,pathlib
banco=sqlite3.connect(':memory:');banco.execute('PRAGMA foreign_keys=ON')
for arquivo in sorted(pathlib.Path('drizzle').glob('*.sql')): banco.executescript(arquivo.read_text())
banco.execute("INSERT INTO pedidos(id,chave,resumo,nome,endereco,observacao,recebimento,token,criado_em) VALUES('p','k','{}','Cliente','','','retirada','t',1)")
assert banco.execute('SELECT estado FROM pedidos').fetchone()[0]=='preparado'
def avaliar():
 return banco.execute("INSERT OR IGNORE INTO avaliacoes_pedidos(id,pedido_id,nome,nota,comentario,criado_em) SELECT 'a','p','Cliente',1,'Não gostei',2 WHERE EXISTS(SELECT 1 FROM pedidos WHERE id='p' AND estado='entregue')").rowcount
assert avaliar()==0
banco.execute("UPDATE pedidos SET estado='entregue' WHERE id='p'")
assert avaliar()==1;assert avaliar()==0
assert banco.execute('SELECT estado,nota FROM avaliacoes_pedidos').fetchone()==('pendente',1)
banco.execute("UPDATE avaliacoes_pedidos SET estado='publicada',resposta='Vamos melhorar' WHERE id='a'")
banco.commit()
assert banco.execute('SELECT COUNT(*) FROM avaliacoes_pedidos').fetchone()[0]==1
`]);
console.log('OK: migrações em ordem, estados, consentimento, crítica válida, avaliação após entrega e unicidade por pedido.');
