# (0.21) Consolas originales: Warcraft III (UI/Console/<Raza>/<Raza>UITile01-04, BLP1 paletado) y StarCraft Remastered (HD2/game/consoles/<raza>)
import sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from blp import abrir
from PIL import Image
WC3 = '/home/claude/wc3data/War3.w3mod/UI/Console/'; SCR = '/home/claude/scrdata/HD2/game/consoles/'; OUT = sys.argv[1]
for r, n in [('Human', 'humano'), ('Orc', 'orco'), ('Undead', 'nomuerto'), ('NightElf', 'elfo')]:
    ts = [abrir(f'{WC3}{r}/{r}UITile0{i}.blp') for i in range(1, 5)]
    o = Image.new('RGBA', (1600, 512)); x = 0
    for t in ts: o.paste(t, (x, 0)); x += t.size[0]
    o.crop((0, 184, 1600, 512)).save(f'{OUT}/wc_{n}.webp', quality=90)
    o.crop((0, 0, 1600, 100)).save(f'{OUT}/wc_{n}_arriba.webp', quality=90)
for r in ['terran', 'protoss', 'zerg']:
    for p in ['left', 'center', 'right']:
        Image.open(f'{SCR}{r}/console_{p}.DDS').convert('RGBA').save(f'{OUT}/sc_{r}_{p}.webp', quality=90)
    Image.open(f'{SCR}{r}/pbrempt.DDS').convert('RGBA').save(f'{OUT}/sc_{r}_barra0.webp')
    Image.open(f'{SCR}{r}/pbrfull.DDS').convert('RGBA').save(f'{OUT}/sc_{r}_barra1.webp')
