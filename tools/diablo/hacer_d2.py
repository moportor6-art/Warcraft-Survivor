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
    # (0.14) enemigos y jefes de Santuario, actos I y II
    'd2_zombi':       dict(tipo='monsters', tok='ZM', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'})),
    'd2_esqueleto':   dict(tipo='monsters', tok='SK', arma='1HS', capas='RH=AXE,SH=BUC', anims=MON()),
    'd2_esq_arquero': dict(tipo='monsters', tok='SK', arma='BOW', capas='', anims=MON()),
    'd2_caido':       dict(tipo='monsters', tok='FA', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'})),
    'd2_chaman':      dict(tipo='monsters', tok='FS', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'})),
    'd2_fantasma':    dict(tipo='monsters', tok='WR', arma='HTH', capas='', anims=MON(**{'Spell': 'SC'})),
    'd2_acechador':   dict(tipo='monsters', tok='CR', arma='1HS', capas='', anims=MON()),
    'd2_cuervo_sangre': dict(tipo='monsters', tok='CR', arma='BOW', capas='', anims=MON(**{'Walk': 'RN'})),
    'd2_murcielago':  dict(tipo='monsters', tok='BT', arma='HTH', capas='', anims=MON()),
    'd2_andariel':    dict(tipo='monsters', tok='AN', arma='HTH', capas='', anims=MON(**{'Spell': 'SC'})),
    'd2_espinoso':    dict(tipo='monsters', tok='SI', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'}), pal='act2'),
    'd2_momia':       dict(tipo='monsters', tok='MM', arma='HTH', capas='', anims=MON(), pal='act2'),
    'd2_desenvolvedor': dict(tipo='monsters', tok='GY', arma='HTH', capas='', anims=MON(), pal='act2'),
    'd2_radament':    dict(tipo='monsters', tok='RD', arma='HTH', capas='', anims=MON(**{'Spell': 'SC'}), pal='act2'),
    'd2_vibora':      dict(tipo='monsters', tok='SD', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'}), pal='act2'),
    'd2_escarabajo':  dict(tipo='monsters', tok='SC', arma='HTH', capas='', anims=MON(), pal='act2'),
    'd2_saltador':    dict(tipo='monsters', tok='SL', arma='HTH', capas='', anims=MON(), pal='act2'),
    'd2_duriel':      dict(tipo='monsters', tok='DU', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'}), pal='act2'),
    # (0.14) personajes de las misiones (solo de pie, para el panel de diálogo)
    'd2_kashya': dict(tipo='monsters', tok='RC', arma='HTH', capas='', anims={'Stand': 'NU'}),
    'd2_akara':  dict(tipo='monsters', tok='PS', arma='HTH', capas='', anims={'Stand': 'NU'}),
    'd2_cain':   dict(tipo='monsters', tok='DC', arma='HTH', capas='', anims={'Stand': 'NU'}),
    'd2_atma':   dict(tipo='monsters', tok='AS', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act2'),
    'd2_jerhyn': dict(tipo='monsters', tok='JE', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act2'),
    'd2_ormus':  dict(tipo='monsters', tok='OR', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act3'),
    'd2_anya':   dict(tipo='monsters', tok='XS', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act5'),
    'd2_gheed':   dict(tipo='monsters', tok='GH', arma='HTH', capas='', anims={'Stand': 'NU'}),
    'd2_elzix':   dict(tipo='monsters', tok='EL', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act2'),
    'd2_alkor':   dict(tipo='monsters', tok='AL', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act3'),
    'd2_jamella': dict(tipo='monsters', tok='JA', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act4'),
    # (0.19) templos (santuarios) de cada acto: quieto, al activarse y ya usado
    'd2_templo1': dict(tipo='objects', tok='SF', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'OP', 'Death': 'ON'}),
    'd2_templo2': dict(tipo='objects', tok='ZS', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'OP', 'Death': 'ON'}, pal='act2'),
    'd2_templo3': dict(tipo='objects', tok='JS', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'OP', 'Death': 'ON'}, pal='act3'),
    'd2_templo4': dict(tipo='objects', tok='IX', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'OP', 'Death': 'ON'}, pal='act4'),
    'd2_tyrael': dict(tipo='monsters', tok='TY', arma='HTH', capas='', anims={'Stand': 'NU'}, pal='act2'),
    # (0.15) actos III–V
    'd2_fetiche':     dict(tipo='monsters', tok='FE', arma='1HS', capas='RH=FBL', anims=MON(**{'Death': ('DT', 'HTH', '')}), pal='act3'),
    'd2_zelote':      dict(tipo='monsters', tok='ZZ', arma='HTH', capas='', anims=MON(), pal='act3'),
    'd2_hierofante':  dict(tipo='monsters', tok='ZP', arma='HTH', capas='', anims=MON(**{'Spell': 'S1'}), pal='act3'),
    'd2_consejero':   dict(tipo='monsters', tok='HP', arma='HTH', capas='', anims=MON(**{'Spell': 'S1'}), pal='act3'),
    'd2_senor_sangre':dict(tipo='monsters', tok='VA', arma='HTH', capas='', anims=MON(), pal='act3'),
    'd2_mefisto':     dict(tipo='monsters', tok='MP', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2'}), pal='act3'),
    'd2_caballero':   dict(tipo='monsters', tok='UM', arma='HTH', capas='', anims=MON(**{'Spell': 'S1'}), pal='act4'),
    'd2_senor_veneno':dict(tipo='monsters', tok='DM', arma='HTH', capas='', anims=MON(**{'Spell': 'S1'}), pal='act4'),
    'd2_izual':       dict(tipo='monsters', tok='22', arma='HTH', capas='', anims=MON(**{'Spell': 'SC'}), pal='act4'),
    'd2_diablo':      dict(tipo='monsters', tok='DI', arma='HTH', capas='', anims=MON(**{'Attack - 2': 'A2', 'Spell': 'S1'}), pal='act4'),
    'd2_escupidor':   dict(tipo='monsters', tok='CS', arma='HTH', capas='', anims=MON(), pal='act4'),
    'd2_horror':      dict(tipo='monsters', tok='F0', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_sucubo':      dict(tipo='monsters', tok='0B', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_esbirro':     dict(tipo='monsters', tok='XX', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_horda':       dict(tipo='monsters', tok='RE', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_bestia':      dict(tipo='monsters', tok='OX', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_supervisor':  dict(tipo='monsters', tok='OS', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_nihlathak':   dict(tipo='monsters', tok='XU', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_talic':       dict(tipo='monsters', tok='0D', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_madawc':      dict(tipo='monsters', tok='0F', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_korlic':      dict(tipo='monsters', tok='0E', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_baal':        dict(tipo='monsters', tok='42', arma='HTH', capas='', anims=MON(**{'Spell': 'S1'}), pal='act5'),
    'd2_esbirro_baal':dict(tipo='monsters', tok='43', arma='HTH', capas='', anims=MON(), pal='act5'),
    'd2_centinela':  dict(tipo='monsters', tok='LG', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'S1', 'Death': 'DT'}),
    'd2_estela':     dict(tipo='monsters', tok='E9', arma='HTH', capas='', anims={'Stand': 'NU', 'Attack - 1': 'A1', 'Death': 'DT'}),
}
# (0.17) brillo del arma: las 7 clases con solo las capas del arma (mano derecha e izquierda), mismos cuadros y origen
for _c in ['d2_amazona', 'd2_hechicera', 'd2_nigromante', 'd2_paladin', 'd2_barbaro', 'd2_druida', 'd2_asesina']:
    LOOKS[_c + '_arma'] = dict(LOOKS[_c], solo='RH,LH')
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
        r = subprocess.run([BIN, '-raiz', RAIZ, '-tipo', L['tipo'], '-tok', L['tok'], '-modo', modo, '-arma', arma, '-capas', capas, '-pal', L.get('pal', 'act1'), '-dirs', '8', '-sal', tmp] + (['-solo', L['solo']] if L.get('solo') else []), capture_output=True, text=True)
        if r.returncode:
            print('  ', look, nombre, 'NO:', r.stderr.strip()[:120]); continue
        j = json.loads(r.stdout.strip().splitlines()[-1])
        f = 'a%d.webp' % i
        im = Image.open(tmp); n = j['n']
        if im.width > 16383:   # demasiados fotogramas para un WebP: uno de cada k (misma duración)
            k = -(-im.width // 16383); sel = list(range(0, n, k)); im2 = Image.new(im.mode, (len(sel) * j['w'], im.height))
            for c, q in enumerate(sel): im2.paste(im.crop((q * j['w'], 0, (q + 1) * j['w'], im.height)), (c * j['w'], 0))
            im, n = im2, len(sel)
        im.save(os.path.join(d, f), 'WEBP', lossless=True, quality=100, method=4)
        fps = 25 * (j['vel'] / 256 if j['vel'] else 1)
        m['anims'][nombre] = {'f': f, 'w': j['w'], 'h': j['h'], 'ox': j['ox'], 'oy': j['oy'], 'n': n, 'dur': round(j['n'] / fps * 1000)}
        if r.stderr.strip(): print('  ', look, nombre, r.stderr.strip().replace('\n', ' | ')[:160])
    META[look] = m
    print(look, list(m['anims']))
open(SAL, 'w', encoding='utf-8').write('// Generado por tools/diablo/hacer_d2.py: sprites de Diablo II (8 direcciones, vuelta completa)\nObject.assign(SPRITES_META, ' + json.dumps(META, separators=(',', ':')) + ');\n')
