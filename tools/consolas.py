# (0.21) Consolas originales de StarCraft Remastered (HD2/game/consoles/<raza>). (0.23) Las de Warcraft III se retiraron.
import sys
from PIL import Image
SCR = '/home/claude/scrdata/HD2/game/consoles/'; OUT = sys.argv[1]
for r in ['terran', 'protoss', 'zerg']:
    for p in ['left', 'center', 'right']:
        Image.open(f'{SCR}{r}/console_{p}.DDS').convert('RGBA').save(f'{OUT}/sc_{r}_{p}.webp', quality=90)
    Image.open(f'{SCR}{r}/pbrempt.DDS').convert('RGBA').save(f'{OUT}/sc_{r}_barra0.webp')
    Image.open(f'{SCR}{r}/pbrfull.DDS').convert('RGBA').save(f'{OUT}/sc_{r}_barra1.webp')
