"""Sprites de Diablo II → assets/sprites/<look>/aN.webp + js/diablo-datos.js (SPRITES_META)
Compone cada animación (COF + capas DCC) con d2sprite (Go, formatos de OpenDiablo2) en 8 direcciones
(filas S, SE, E, NE, N, NW, W, SW: vuelta completa, sin espejo).
uso: python3 tools/diablo/hacer_d2.py <www> <raíz1,raíz2,…> <d2sprite>
"""
import json, os, subprocess, sys
from PIL import Image

WWW, RAIZ, BIN = sys.argv[1:4]
STD = {'Stand': 'NU', 'Walk': 'WL', 'Attack - 1': 'A1', 'Attack - 2': 'A2', 'Spell': 'SC'}
DT = {'Death': ('DT', 'HTH')}
MON = lambda **k: dict({'Stand': 'NU', 'Walk': 'WL', 'Attack - 1': 'A1', 'Death': 'DT'}, **k)
LOOKS = {
    # las 7 clases
    'd2_amazona':   dict(tipo='chars', tok='AM', arma='BOW', capas='HD=LIT,LH=SBW', anims=dict(STD, **DT, **{'Throw': ('TH', '1HT', 'HD=LIT,RH=JAV')})),
    'd2_hechicera': dict(tipo='chars', tok='SO', arma='STF', capas='HD=LIT,RH=SST', anims=dict(STD, **DT, **{'Spell': ('SC', 'HTH')})),
    'd2_nigromante':dict(tipo='chars', tok='NE', arma='1HS', capas='HD=LIT,RH=WND', anims=dict(STD, **DT)),
    'd2_paladin':   dict(tipo='chars', tok='PA', arma='1HS', capas='HD=LIT,RH=SCM,SH=KIT', anims=dict(STD, **DT)),
    'd2_barbaro':   dict(tipo='chars', tok='BA', arma='1HS', capas='HD=LIT,RH=AXE', anims=dict(STD, **DT, **{'Spell Throw': 'TH'})),
    'd2_asesina':   dict(tipo='chars', tok='AI', arma='HT2', capas='HD=LIT,TR=MED,LG=MED,RA=MED,LA=MED,S1=MED,S2=MED,RH=KTR,LH=KTR', anims=dict(STD, **{'Death': ('DT', 'HTH', 'HD=LIT')}, **{'Attack - 3': 'KK'})),
    'd2_druida':    dict(tipo='chars', tok='DZ', arma='1HS', capas='HD=LIT,RH=CLB', anims=dict(STD, **DT)),
    # formas del Druida
    'd2_hombrelobo': dict(tipo='monsters', tok='40', arma='HTH', capas='', anims=dict(STD, **{'Walk': 'RN', 'Death': 'DT'})),
    'd2_hombreoso':  dict(tipo='monsters', tok='TG', arma='HTH', capas='', anims=dict(STD, **{'Death': 'DT'})),
    # invocaciones
    'd2_esqueleto':  dict(tipo='monsters', tok='SK', arma='1HS', capas='', anims=MON(**{'Attack - 2': 'A2'})),
    'd2_mago_esq':   dict(tipo='monsters', tok='SK', arma='HTH', capas='', anims=MON(**{'Attack - 1': 'S1'})),
    'd2_golem_barro':dict(tipo='monsters', tok='G1', arma='HTH', capas='', anims=MON()),
    'd2_golem_sangre':dict(tipo='monsters', tok='G2', arma='HTH', capas='', anims=MON()),
    'd2_golem_fuego':dict(tipo='monsters', tok='G3', arma='HTH', capas='', anims=MON()),
    'd2_golem_hierro':dict(tipo='monsters', tok='G4', arma='HTH', capas='', anims=MON()),
    'd2_valquiria':  dict(tipo='monsters', tok='VK', arma='HTH', capas='', anims=MON(Walk='RN')),
    'd2_lobo':       dict(tipo='monsters', tok='WF', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'})),
    'd2_grizzly':    dict(tipo='monsters', tok='B7', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'})),
    'd2_cuervo':     dict(tipo='monsters', tok='HK', arma='HTH', capas='', anims=MON()),
    'd2_roble':      dict(tipo='monsters', tok='XW', arma='HTH', capas='', anims={'Stand': 'NU', 'Death': 'DT'}),
    'd2_corazon':    dict(tipo='monsters', tok='X3', arma='HTH', capas='', anims={'Stand': 'NU', 'Death': 'DT'}),
    'd2_hidra':      dict(tipo='monsters', tok='HX', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'A1', 'Death': 'DT'}),
    'd2_centinela':  dict(tipo='monsters', tok='LG', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'S1', 'Death': 'DT'}),
    'd2_estela':     dict(tipo='monsters', tok='E9', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'A1', 'Death': 'DT'}),
}
if len(sys.argv) > 4: LOOKS = {k: v for k, v in LOOKS.items() if k in sys.argv[4].split(',')}

def js_cargar(p):
    if not os.path.exists(p): return {}
    s = open(p, encoding='utf-8').read(); i = s.index('{'); return json.loads(s[i:s.rindex('}') + 1])
SAL = os.path.join(WWW, 'js/diablo-datos.js')
META = js_cargar(SAL)
for look, L in LOOKS.items():
    d = os.path.join(WWW, 'assets/sprites', look); os.makedirs(d, exist_ok=True)
    m = {'dirs': 8, 'vuelta': 1, 'esc': 1, 'anims': {}}
    for i, (nombre, modo) in enumerate(L['anims'].items()):
        arma, capas = L['arma'], L['capas']
        if isinstance(modo, tuple): modo, arma, capas = (modo + (capas,))[:3]
        tmp = '/tmp/_d2.png'
        r = subprocess.run([BIN, '-raiz', RAIZ, '-tipo', L['tipo'], '-tok', L['tok'], '-modo', modo, '-arma', arma, '-capas', capas, '-pal', 'act1', '-dirs', '8', '-sal', tmp], capture_output=True, text=True)
        if r.returncode:
            print('  ', look, nombre, 'NO:', r.stderr.strip()[:120]); continue
        j = json.loads(r.stdout.strip().splitlines()[-1])
        f = 'a%d.webp' % i
        Image.open(tmp).save(os.path.join(d, f), 'WEBP', lossless=True, quality=100, method=4)
        fps = 25 * (j['vel'] / 256 if j['vel'] else 1)
        m['anims'][nombre] = {'f': f, 'w': j['w'], 'h': j['h'], 'ox': j['ox'], 'oy': j['oy'], 'n': j['n'], 'dur': round(j['n'] / fps * 1000)}
        if r.stderr.strip(): print('  ', look, nombre, r.stderr.strip().replace('\n', ' | ')[:160])
    META[look] = m
    print(look, list(m['anims']))
open(SAL, 'w', encoding='utf-8').write('// Generado por tools/diablo/hacer_d2.py: sprites de Diablo II (8 direcciones, vuelta completa)\nObject.assign(SPRITES_META, ' + json.dumps(META, separators=(',', ':')) + ');\n')
