"""Íconos de habilidades y arte del HUD de Diablo II → assets/iconos/D2_*.webp, assets/ui/d2/*.webp, js/diablo-iconos.js
- Cada clase tiene sus íconos en ui/spells/<xx>skillicon.dc6: dos cuadros por habilidad, en el orden de skills.txt.
- El panel: ctrlpnl7 (ángel, piezas centrales, demonio), hlthmana (globos), overlap (vidrio), level (botón), pociones del cinturón.
uso: python3 tools/diablo/ui_d2.py <www> <raíz1,raíz2,…> <d2dc6>
"""
import os, re, subprocess, sys, json, glob, shutil
from PIL import Image

WWW, RAIZ, DC6 = sys.argv[1:4]
RAICES = RAIZ.split(',')
def buscar(rel):
    for r in RAICES:
        p = os.path.join(r, rel)
        if os.path.exists(p): return p
PAL = buscar('data/global/palette/act1/pal.dat')
TMP = '/tmp/_ui_d2'
def cuadros(rel, pal=None):
    d = os.path.join(TMP, rel.replace('/', '_'))
    if not os.path.isdir(d):
        subprocess.run([DC6, buscar(rel), pal or PAL, d], check=True, capture_output=True)
    return [Image.open(f).convert('RGBA') for f in sorted(glob.glob(d + '/*.png'))]
def guardar(im, rel):
    p = os.path.join(WWW, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', lossless=True, quality=100, method=4)

# ── íconos de habilidades ──
ICOF = {'ama': 'am', 'sor': 'so', 'nec': 'ne', 'pal': 'pa', 'bar': 'ba', 'dru': 'dr', 'ass': 'as'}
CLASE = {'d2_amazona': 'ama', 'd2_hechicera': 'sor', 'd2_nigromante': 'nec', 'd2_paladin': 'pal', 'd2_barbaro': 'bar', 'd2_druida': 'dru', 'd2_asesina': 'ass'}
orden = {}
for l in open(buscar('data/global/excel/skills.txt'), encoding='latin1').read().splitlines()[1:]:
    c = l.split('\t')
    if len(c) > 2 and c[2] in ICOF: orden.setdefault(c[2], []).append(c[0])
src = open(os.path.join(WWW, 'js/diablo-clases.js'), encoding='utf-8').read()
var = dict(re.findall(r"const (\w+) = '(d2_\w+)';", src))
mapa = {}
for cv, ar, fila, hid, n, d2n in re.findall(r"S\((\w+), (\d), (\d), '(\w+)', '([^']*)', '([^']*)'", src):
    cls = CLASE[var[cv]]
    i = orden[cls].index(d2n)
    fr = cuadros('data/global/ui/spells/%sskillicon.dc6' % ICOF[cls])
    guardar(fr[i * 2], 'assets/iconos/D2_%s.webp' % hid)
    mapa[hid] = 'D2_' + hid
open(os.path.join(WWW, 'js/diablo-iconos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/diablo/ui_d2.py: íconos originales de las habilidades de Diablo II\nObject.assign(ICONOS.hab, ' + json.dumps(mapa, separators=(',', ':')) + ');\n')
print(len(mapa), 'íconos')

# ── panel ──
c = cuadros('data/global/ui/panel/ctrlpnl7.dc6')
guardar(c[0], 'assets/ui/d2/angel.webp'); guardar(c[4], 'assets/ui/d2/demonio.webp')
centro = [c[1], c[2], c[3], c[5]]
w = sum(i.width for i in centro); h = max(i.height for i in centro)
pan = Image.new('RGBA', (w, h)); x = 0
for i in centro: pan.paste(i, (x, h - i.height)); x += i.width
guardar(pan, 'assets/ui/d2/panel.webp')
g = cuadros('data/global/ui/panel/hlthmana.dc6')
guardar(g[0], 'assets/ui/d2/globo_vida.webp'); guardar(g[1], 'assets/ui/d2/globo_mana.webp')
v = cuadros('data/global/ui/panel/overlap.dc6')
guardar(v[0], 'assets/ui/d2/vidrio_izq.webp'); guardar(v[1], 'assets/ui/d2/vidrio_der.webp')
guardar(cuadros('data/global/ui/panel/level.dc6')[0], 'assets/ui/d2/nivel.webp')
# pociones (ícono del inventario)
UNI = buscar('data/global/palette/units/pal.dat')
for n in ['invhp3', 'invmp3', 'invvps']:
    guardar(cuadros('data/global/items/%s.dc6' % n, PAL)[0], 'assets/ui/d2/%s.webp' % n)
# minipanel (botones de personaje, inventario, árbol, menú) y correr/caminar
mp = cuadros('data/global/ui/panel/minipanelbtn.dc6')
for n, i in [('mp_personaje', 0), ('mp_inventario', 2), ('mp_arbol', 4), ('mp_menu', 12)]: guardar(mp[i], 'assets/ui/d2/%s.webp' % n)
rb = cuadros('data/global/ui/panel/runbutton.dc6')
guardar(rb[0], 'assets/ui/d2/caminar.webp'); guardar(rb[2], 'assets/ui/d2/correr.webp')
print('panel listo')
