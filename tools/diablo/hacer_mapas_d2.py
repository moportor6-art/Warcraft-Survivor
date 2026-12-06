"""Mapas de Diablo II (Santuario) → assets/mapas/<id>/i_j.webp + js/diablo-mapas-datos.js (MAPAS_META)
Cada mapa se hornea con d2mapa (DS1 + DT1 originales, vista isométrica) y se corta en losetas de 512.
Van como los mapas de StarCraft: plano en píxeles del mapa (sc: 1), con rejilla de paso de 8 px.
uso: python3 tools/diablo/hacer_mapas_d2.py <www> <raíz1,raíz2> <d2mapa> [ids…]
"""
import base64, json, os, subprocess, sys
from collections import deque
from PIL import Image

WWW, RAIZ, BIN = sys.argv[1:4]
SOLO = sys.argv[4:]
S = 'act2/sewer/'
ALCANTARILLA = ';'.join(S + f for f in ['sewse2.ds1@0,0', 'sewsew2.ds1@13,0', 'sewsw2.ds1@26,0', 'sewnse2.ds1@0,13', 'sewnsew2.ds1@13,13',
                                        'sewnsw2.ds1@26,13', 'sewne2.ds1@0,26', 'sewnrad.ds1@13,26', 'sewnw2.ds1@26,26'])
# id: (DS1, acto, baldosa de inicio aproximada, baldosa del jefe)
MAPAS = {
    'cementerio':   ('act1/graveyard/gravey.ds1', 1, (3, 30), (12, 16)),
    'torre':        ('act1/crypt/cryptcountess1.ds1', 1, (3, 16), (26, 16)),
    'catacumbas':   ('act1/catacomb/andy3.ds1', 1, (4, 28), (18, 6)),
    'alcantarillas': (ALCANTARILLA, 2, (32, 4), (19, 32)),
    'tumba':        ('act2/tomb/duriel.ds1', 2, (8, 44), (18, 14)),
    # (0.15) actos III–V: inicio/jefe None = el punto de entrada del propio DS1
    'travincal':    ('act3/travincal/travn.ds1@0,0;act3/travincal/travs.ds1@0,32', 3, None, None),
    'durance':      ('act3/travincal/mephcomp.ds1', 3, None, None),
    'llanuras':     ('act4/mesa/mid24x24_0.ds1@0,0;act4/mesa/mid08x08izual.ds1@24,8', 4, None, None),
    'santuario_caos': ('act4/diab/wingn1.ds1@24,0;act4/diab/wingw1.ds1@0,24;act4/diab/heart.ds1@24,24;act4/diab/winge1.ds1@48,24;act4/diab/entry1.ds1@24,48', 4, None, None),
    'cumbre':       ('expansion/mountaintop/mtntop.ds1', 5, None, None),
    'piedra':       ('expansion/baallair/wstone01.ds1', 5, None, None),
}
G = 1.3   # px del juego por px del mapa (los sprites de Diablo II se ven a 1.3)
T = 512

def js_cargar(p):
    if not os.path.exists(p): return {}
    s = open(p, encoding='utf-8').read(); i = s.index('{'); return json.loads(s[i:s.rindex('}') + 1])
SAL = os.path.join(WWW, 'js/diablo-mapas-datos.js')
META = js_cargar(SAL)
for mid, (ds1, acto, ini, jefe) in MAPAS.items():
    if SOLO and mid not in SOLO: continue
    r = subprocess.run([BIN, '-raiz', RAIZ, '-ds1', ds1, '-acto', str(acto), '-cel', '8', '-sal', '/tmp/_d2m.png', '-rej', '/tmp/_d2m.bin'], capture_output=True, text=True)
    if r.returncode: print('✗', mid, r.stderr[:200]); continue
    j = json.loads(r.stdout.strip().splitlines()[-1])
    im = Image.open('/tmp/_d2m.png').convert('RGBA')
    w, h, gw, gh, cel = j['w'], j['h'], j['gw'], j['gh'], j['cel']
    rej = bytearray(open('/tmp/_d2m.bin', 'rb').read())
    # componente principal (para el inicio y el jefe) y celdas sueltas cerradas
    lab = [-1] * (gw * gh); tam = []
    for s0 in range(gw * gh):
        if rej[s0] or lab[s0] >= 0: continue
        q = deque([s0]); lab[s0] = len(tam); n = 0
        while q:
            c = q.popleft(); n += 1; x, y = c % gw, c // gw
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < gw and 0 <= ny < gh and not rej[ny * gw + nx] and lab[ny * gw + nx] < 0:
                    lab[ny * gw + nx] = lab[s0]; q.append(ny * gw + nx)
        tam.append(n)
    prin = max(range(len(tam)), key=lambda i: tam[i])
    def punto(tx, ty=None):   # baldosa (o px del mapa si ty es None) → celda libre de la componente principal más cercana
        if ty is None: px, py = tx
        else: px, py = j['ox'] + (tx - ty) * 80, j['oy'] + (tx + ty) * 40 + 40
        gx, gy = int(px // cel), int(py // cel)
        mejor, md = None, 1e18
        for c in range(gw * gh):
            if lab[c] != prin: continue
            d = (c % gw - gx) ** 2 + (c // gw - gy) ** 2
            if d < md: md, mejor = d, c
        return [mejor % gw * cel + cel // 2, mejor // gw * cel + cel // 2]
    # losetas
    d = os.path.join(WWW, 'assets/mapas', mid); os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
    nx, ny = (w + T - 1) // T, (h + T - 1) // T
    fondo = Image.new('RGBA', (nx * T, ny * T), (0, 0, 0, 255)); fondo.paste(im, (0, 0), im)
    kb = 0
    for i in range(nx):
        for k in range(ny):
            t = fondo.crop((i * T, k * T, (i + 1) * T, (k + 1) * T)).convert('RGB')
            p = os.path.join(d, '%d_%d.webp' % (i, k)); t.save(p, 'WEBP', quality=88, method=4); kb += os.path.getsize(p) / 1024
    bits = bytearray((gw * gh + 7) // 8)
    for i in range(gw * gh):
        if rej[i]: bits[i >> 3] |= 1 << (i & 7)
    META[mid] = {'sc': 1, 'd2': 1, 'g': G, 'fuente': ds1.split(';')[0], 'tileset': 'd2_acto%d' % acto, 'k': 1, 'hd': 1, 'T': T, 'nx': nx, 'ny': ny,
                 'W': w, 'H': h, 'ancho': w, 'alto': h, 'gw': gw, 'gh': gh, 'cel': cel, 'inicio': punto(*ini) if ini else punto(j['inicio']), 'jefe': punto(*jefe) if jefe else punto(j['inicio']),
                 'proyectada': 1, 'rejilla': base64.b64encode(bytes(bits)).decode()}
    print('✓', mid, '%dx%d px' % (w, h), '%dx%d losetas' % (nx, ny), '%d KB' % kb, 'libres', tam[prin], 'inicio', META[mid]['inicio'], 'jefe', META[mid]['jefe'])
open(SAL, 'w', encoding='utf-8').write('// Generado por tools/diablo/hacer_mapas_d2.py: mapas de Santuario (Diablo II) horneados\nObject.assign(MAPAS_META, ' + json.dumps(META, separators=(',', ':')) + ');\n')
