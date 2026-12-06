# (0.21) Minimapa de cada mapa para la consola de Warcraft III / StarCraft: une las losetas reducidas en mini.webp
import os, re, sys
from PIL import Image
raiz = sys.argv[1]
for m in sorted(os.listdir(raiz)):
    d = os.path.join(raiz, m)
    if not os.path.isdir(d): continue
    ls = [f for f in os.listdir(d) if re.match(r'^\d+_\d+\.webp$', f)]
    if not ls: continue
    nx = max(int(f.split('_')[0]) for f in ls) + 1; ny = max(int(f.split('_')[1][:-5]) for f in ls) + 1
    t0 = Image.open(os.path.join(d, ls[0])); T = t0.size[0]
    k = 256 / max(nx, ny); s = max(1, round(k))
    W, H = nx * s * 1, ny * s
    c = max(4, int(256 / max(nx, ny)))
    o = Image.new('RGB', (nx * c, ny * c))
    for f in ls:
        i, j = int(f.split('_')[0]), int(f.split('_')[1][:-5])
        o.paste(Image.open(os.path.join(d, f)).convert('RGB').resize((c, c), Image.BILINEAR), (i * c, j * c))
    o.save(os.path.join(d, 'mini.webp'), quality=80)
    print(m, nx, ny, o.size)
