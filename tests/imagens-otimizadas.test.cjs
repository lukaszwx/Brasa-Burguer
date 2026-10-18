const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const pasta='public/cardapio/ingredientes',originais=fs.readdirSync(pasta).filter(nome=>nome.endsWith('.png'));
assert.equal(originais.length,13);let antes=0,depois=0;
for(const original of originais){antes+=fs.statSync(path.join(pasta,original)).size;for(const tamanho of [96,192]){const arquivo=path.join(pasta,original.replace('.png',`-v1-${tamanho}.webp`));assert(fs.existsSync(arquivo));assert(fs.statSync(arquivo).size<20000);if(tamanho===192)depois+=fs.statSync(arquivo).size;}}
assert(depois<antes*.02);
execFileSync('python',['-c',`from PIL import Image
from pathlib import Path
for arquivo in Path('public/cardapio/ingredientes').glob('*-v1-*.webp'):
 with Image.open(arquivo) as imagem:
  tamanho=int(arquivo.stem.rsplit('-',1)[1]);assert imagem.size==(tamanho,tamanho)
  assert imagem.mode=='RGBA';assert imagem.getchannel('A').getextrema()[0]==0
`]);
console.log(`OK: 26 miniaturas com transparência; 13 arquivos de 192 px somam ${depois} bytes, contra ${antes} bytes originais.`);
