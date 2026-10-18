from pathlib import Path
from PIL import Image
pasta = Path(__file__).resolve().parents[1] / 'public/cardapio/ingredientes'
originais = list(pasta.glob('*.png'))
for arquivo in originais:
    with Image.open(arquivo) as original:
        for tamanho in (96, 192):
            imagem = original.convert('RGBA').resize((tamanho, tamanho), Image.Resampling.LANCZOS)
            imagem.save(pasta / f'{arquivo.stem}-v1-{tamanho}.webp', format='WEBP', quality=84, method=6)
antes = sum(arquivo.stat().st_size for arquivo in originais)
depois = sum((pasta / f'{arquivo.stem}-v1-192.webp').stat().st_size for arquivo in originais)
print(f'Originais: {antes:,} bytes; versões 192px: {depois:,} bytes; redução: {100 * (1 - depois / antes):.2f}%')
