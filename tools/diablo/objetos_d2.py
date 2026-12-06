"""Objetos de Diablo II (0.16): bases de equipo, pociones por niveles y hechizos (talismanes) con sus afijos reales.
Lee armor/weapons/misc/magicprefix/magicsuffix/belts.txt, nombres en español (tbl) e iconos de inventario (DC6).
uso: python3 tools/diablo/objetos_d2.py <www> <raíz1,raíz2> <d2dc6> <strings.json>
"""
import csv, glob, json, os, re, shutil, subprocess, sys
from PIL import Image
WWW, RAIZ, DC6, STR = sys.argv[1:5]
RAICES = RAIZ.split(',')
T = json.load(open(STR, encoding='utf-8'))
def buscar(rel):
    for r in RAICES:
        p = os.path.join(r, rel)
        if os.path.exists(p): return p
    return None
def tabla(n):
    return [{(k or '').replace('\xef\xbb\xbf', '').strip(): v for k, v in r.items()} for r in csv.DictReader(open(buscar('data/global/excel/' + n), encoding='latin1'), delimiter='\t')]
def nombre(k, genero='ms'):
    s = T.get(k)
    if s is None: return None
    if s.startswith('['):   # «[fs]…[ms]…» → la forma del género pedido
        m = dict(re.findall(r'\[(\w\w)\]([^\[]*)', s)); s = m.get(genero) or next(iter(m.values()))
    return re.sub(r'^(el|la|los|las) ', '', s.strip())
def genero(k):
    s = T.get(k, ''); m = re.match(r'\[(\w\w)\]', s); return m.group(1) if m else 'ms'
def mayus(s): return s[:1].upper() + s[1:]
PAL = buscar('data/global/palette/units/pal.dat') or buscar('data/global/palette/act1/pal.dat')
SAL_ICO = os.path.join(WWW, 'assets/ui/d2/obj'); os.makedirs(SAL_ICO, exist_ok=True)
def icono(inv):
    inv = inv.lower() if inv else inv
    dst = os.path.join(SAL_ICO, inv + '.webp')
    if os.path.exists(dst): return inv
    src = buscar('data/global/items/' + inv + '.dc6')
    if not src: return None
    tmp = '/tmp/_ico'; shutil.rmtree(tmp, ignore_errors=True)
    r = subprocess.run([DC6, src, PAL, tmp], capture_output=True)
    if r.returncode: return None
    Image.open(os.path.join(tmp, '000.png')).save(dst, 'WEBP', lossless=True); return inv
num = lambda v, d=0: int(v) if v and re.fullmatch(r'-?\d+', v.strip()) else d

# ─── bases de equipo ───
RANURA = {'helm': 'cabeza', 'phlm': 'cabeza', 'pelt': 'cabeza', 'circ': 'cabeza', 'tors': 'cuerpo', 'glov': 'guantes', 'boot': 'botas', 'belt': 'cinto',
          'shie': 'escudo', 'ashd': 'escudo', 'head': 'escudo'}
CLASE_TIPO = {'phlm': 'd2_barbaro', 'pelt': 'd2_druida', 'ashd': 'd2_paladin', 'head': 'd2_nigromante', 'abow': 'd2_amazona', 'aspe': 'd2_amazona', 'ajav': 'd2_amazona',
              'h2h': 'd2_asesina', 'h2h2': 'd2_asesina', 'orb': 'd2_hechicera'}
SIN_ARMA = {'tpot'}   # pociones arrojadizas
BELTS = [num(r['numboxes']) // 4 for r in tabla('belts.txt') if r['name'] and r['name'] != 'Expansion']
BASES = {}
for r in tabla('armor.txt'):
    if r['spawnable'] != '1' or r['type'] not in RANURA: continue
    k = r['code']; n = nombre(k, genero(k)); ic = icono(r['invfile'])
    if not n or not ic: continue
    b = {'n': mayus(n), 'g': genero(k), 'slot': RANURA[r['type']], 'w': num(r['invwidth']), 'h': num(r['invheight']), 'ico': ic, 'lvl': num(r['level']),
         'req': [num(r['reqstr']), 0], 'ac': [num(r['minac']), num(r['maxac'])], 'tipo': r['type'], 'huecos': num(r.get('gemsockets'))}
    if num(r['block']): b['bloq'] = num(r['block'])
    if r['type'] == 'belt': b['filas'] = BELTS[num(r['belt'])] if num(r['belt']) < len(BELTS) else 2
    if r['type'] in CLASE_TIPO: b['clase'] = CLASE_TIPO[r['type']]
    BASES[k] = b
for r in tabla('weapons.txt'):
    if r['spawnable'] != '1' or r['type'] in SIN_ARMA or not r['code']: continue
    k = r['code']; n = nombre(k, genero(k)); ic = icono(r['invfile'])
    if not n or not ic: continue
    dos = r['2handed'] == '1' and r['1or2handed'] != '1'
    mn, mx = (num(r['2handmindam']), num(r['2handmaxdam'])) if dos else (num(r['mindam']), num(r['maxdam']))
    if not mx: mn, mx = num(r['minmisdam']), num(r['maxmisdam'])
    b = {'n': mayus(n), 'g': genero(k), 'slot': 'arma', 'w': num(r['invwidth']), 'h': num(r['invheight']), 'ico': ic, 'lvl': num(r['level']),
         'req': [num(r['reqstr']), num(r['reqdex'])], 'dano': [mn, mx], 'tipo': r['type'], 'huecos': num(r.get('gemsockets'))}
    if dos: b['dosManos'] = 1
    if r['type'] in CLASE_TIPO: b['clase'] = CLASE_TIPO[r['type']]
    BASES[k] = b

# ─── pociones (5 niveles de vida y de maná, rejuvenecimiento y total) ───
POC = {}
for r in tabla('misc.txt'):
    k = r['code']
    if not re.fullmatch(r'hp[1-5]|mp[1-5]|rvs|rvl', k): continue
    ic = icono(r['invfile'])
    POC[k] = {'n': mayus(nombre(k)), 'ico': ic, 't': 'vida' if k[0] == 'h' else 'mana' if k[0] == 'm' else 'rejuv', 'niv': int(k[2]) if k[:2] in ('hp', 'mp') else (6 if k == 'rvs' else 7)}

# ─── hechizos (talismanes): base, iconos y afijos ───
HECH = {}
for k, tipo, extra in (('cm1', 'scha', ['invch1', 'invch4', 'invch7']), ('cm2', 'mcha', ['invch2', 'invch5', 'invch8']), ('cm3', 'lcha', ['invch3', 'invch6', 'invch9'])):
    r = next(x for x in tabla('misc.txt') if x['code'] == k)
    icos = [i for i in (icono(x) for x in extra) if i] or [icono(r['invfile'])]
    HECH[k] = {'n': mayus(re.sub(r'^(el|la) ', '', nombre(k))), 'g': genero(k), 'w': 1, 'h': num(r['invheight']), 'tipo': tipo, 'icos': icos, 'lvl': num(r['level'])}
MODS = {'ac', 'dmg-min', 'dmg-max', 'att', 'mag%', 'gold%', 'mana', 'res-all', 'res-cold', 'res-fire', 'res-ltng', 'res-pois', 'skilltab', 'dex', 'str', 'hp', 'balance1', 'balance2', 'balance3', 'move1', 'move2', 'move3'}
AFI = []
for f, pre in (('magicprefix.txt', 1), ('magicsuffix.txt', 0)):
    for r in tabla(f):
        it = [r.get('itype%d' % i, '') for i in range(1, 8)]
        tipos = [t for t in it if t in ('scha', 'mcha', 'lcha')]
        if r['spawnable'] != '1' or not tipos: continue
        mods = []
        for i in (1, 2):
            c = r['mod%dcode' % i]
            if not c: continue
            if c not in MODS: mods = None; break
            mods.append([c, num(r['mod%dparam' % i]), num(r['mod%dmin' % i]), num(r['mod%dmax' % i])])
        if not mods: continue
        nm = T.get(r['Name'])
        if nm is None: continue
        for t in tipos: AFI.append({'pre': pre, 'n': nm, 'lvl': num(r['level']), 'tipo': t, 'mods': mods})
# ─── (0.17) anillos y amuletos, tipos, afijos mágicos y raros, únicos y conjuntos ───
for k, slot, icos in (('rin', 'anillo', ['invrin1', 'invrin2', 'invrin3', 'invrin4', 'invrin5']), ('amu', 'amuleto', ['invamu1', 'invamu2', 'invamu3'])):
    ics = [i for i in (icono(x) for x in icos) if i]
    BASES[k] = {'n': mayus(nombre(k)), 'g': genero(k), 'slot': slot, 'w': 1, 'h': 1, 'ico': ics[0], 'icos': ics, 'lvl': 1, 'req': [0, 0], 'tipo': 'ring' if k == 'rin' else 'amul', 'soloMagico': 1}
ITIPOS = {}
for r in tabla('itemtypes.txt'):
    if r['Code']: ITIPOS[r['Code']] = [e for e in (r['Equiv1'], r['Equiv2']) if e]
def cadena(t, vis=None):
    vis = vis or set()
    if t in vis: return vis
    vis.add(t)
    for e in ITIPOS.get(t, []): cadena(e, vis)
    return vis
for k, b in BASES.items(): b['tipos'] = sorted(cadena(b['tipo']))
def mods_de(r, pares):
    m = []
    for c, pa, mn, mx in pares:
        c = (r.get(c) or '').strip()
        if c: m.append([c, (r.get(pa) or '').strip(), num(r.get(mn)), num(r.get(mx))])
    return m
AFM = []
for f, pre in (('magicprefix.txt', 1), ('magicsuffix.txt', 0)):
    for r in tabla(f):
        if r['spawnable'] != '1' or not r['Name']: continue
        it = [r.get('itype%d' % i, '') for i in range(1, 8)]; et = [r.get('etype%d' % i, '') for i in range(1, 6)]
        it = [t for t in it if t]; et = [t for t in et if t]
        if not it or all(t in ('scha', 'mcha', 'lcha') for t in it): continue
        nm = T.get(r['Name']); 
        if nm is None: continue
        m = mods_de(r, [('mod%dcode' % i, 'mod%dparam' % i, 'mod%dmin' % i, 'mod%dmax' % i) for i in (1, 2, 3)])
        if not m: continue
        AFM.append({'pre': pre, 'n': nm, 'lvl': num(r['level']), 'max': num(r.get('maxlevel')), 'it': it, 'et': et, 'g': num(r.get('group')), 'f': max(1, num(r.get('frequency'), 1)), 'm': m,
                    'cl': r.get('classspecific', '') or ''})
RAROS = {'pre': [], 'suf': []}
for f, k in (('rareprefix.txt', 'pre'), ('raresuffix.txt', 'suf')):
    for r in tabla(f):
        if r['name'] and T.get(r['name']): RAROS[k].append({'n': T[r['name']], 'it': [r.get('itype%d' % i) for i in range(1, 8) if r.get('itype%d' % i)]})
UNICOS = []
for r in tabla('uniqueitems.txt'):
    if r.get('completed') != '1' or not r.get('code') or r['code'] not in BASES: continue
    m = mods_de(r, [('ItemMod%dCode' % i, 'ItemMod%dParam' % i, 'ItemMod%dMin' % i, 'ItemMod%dMax' % i) for i in range(1, 11)])
    UNICOS.append({'n': mayus(T.get(r['name']) or r['name']), 'code': r['code'], 'lvl': num(r['Level']), 'req': num(r['LevelReq']), 'm': m})
CONJ = []
for r in tabla('setitems.txt'):
    if not r['Name'] or r['Name'] == 'Expansion' or not num(r.get('NumItems')): continue
    st = {'n': mayus(T.get(r['Name']) or r['Name']), 'piezas': [],
          'parcial': mods_de(r, [('PCode%d' % i, 'PParam%d' % i, 'PMin%d' % i, 'PMax%d' % i) for i in range(1, 9)]),
          'total': mods_de(r, [('FCode%d' % i, 'FParam%d' % i, 'FMin%d' % i, 'FMax%d' % i) for i in range(1, 9)])}
    for i in range(1, num(r['NumItems']) + 1):
        code = r.get('Item%d' % i)
        if not code or code not in BASES: continue
        nm = r.get('Item%d Suffix' % i) or ''
        st['piezas'].append({'n': mayus(T.get(nm) or nm), 'code': code, 'req': num(r.get('Item%d Lvlreq' % i) or r.get('Item%d LvlReq' % i)),
            'm': mods_de(r, [('I%dCode%d' % (i, j), 'I%dParam%d' % (i, j), 'I%dMin%d' % (i, j), 'I%dMax%d' % (i, j)) for j in (1, 2)]),
            'extra': mods_de(r, [('I%dCode%s' % (i, j), 'I%dParam%s' % (i, j), 'I%dMin%s' % (i, j), 'I%dMax%s' % (i, j)) for j in 'ABCDE'])})
    st['lvl'] = num(r['level'])
    if st['piezas']: CONJ.append(st)
# ─── (0.19) gemas y runas (engarzables), palabras rúnicas y el Cubo Horádrico ───
MISC = {r['code']: r for r in tabla('misc.txt')}
ENG = {}
for r in tabla('gems.txt'):
    k = r.get('code')
    if not k or k not in MISC: continue
    ic = icono(MISC[k]['invfile'])
    if not ic: continue
    pr = lambda pre: mods_de(r, [(pre + 'Mod%dCode' % i, pre + 'Mod%dParam' % i, pre + 'Mod%dMin' % i, pre + 'Mod%dMax' % i) for i in (1, 2, 3)])
    nm = nombre(k) or r['name']
    ENG[k] = {'n': mayus(nm), 'ico': ic, 'lvl': num(MISC[k]['level']), 'arma': pr('weapon'), 'yelmo': pr('helm'), 'escudo': pr('shield'), 'runa': 1 if re.fullmatch(r'r\d\d', k) else 0}
PALABRAS = []
for r in tabla('runes.txt'):
    runas = [r.get('Rune%d' % i) for i in range(1, 7) if r.get('Rune%d' % i)]
    if not runas or not r.get('T1Code1') or any(x not in ENG for x in runas): continue
    PALABRAS.append({'n': mayus(T.get(r['Name']) or r['Rune Name']), 'it': [r.get('itype%d' % i) for i in range(1, 7) if r.get('itype%d' % i)], 'et': [r.get('etype%d' % i) for i in range(1, 4) if r.get('etype%d' % i)],
                     'r': runas, 'm': mods_de(r, [('T1Code%d' % i, 'T1Param%d' % i, 'T1Min%d' % i, 'T1Max%d' % i) for i in range(1, 8)])})
CUBO = {'n': mayus(nombre('box')), 'ico': icono(MISC['box']['invfile']) if 'box' in MISC else None}
open(os.path.join(WWW, 'js/diablo-objetos-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/diablo/objetos_d2.py: objetos de Diablo II (bases, pociones, hechizos y sus afijos)\n'
    'const D2_BASES = ' + json.dumps(BASES, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_POCIONES = ' + json.dumps(POC, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_HECHIZOS = ' + json.dumps(HECH, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_AFIJOS = ' + json.dumps(AFI, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_AFIJOS_M = ' + json.dumps(AFM, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_RAROS = ' + json.dumps(RAROS, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_UNICOS = ' + json.dumps(UNICOS, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_CONJUNTOS = ' + json.dumps(CONJ, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_ENGARCES = ' + json.dumps(ENG, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_PALABRAS = ' + json.dumps(PALABRAS, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'const D2_CUBO = ' + json.dumps(CUBO, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('engarces', len(ENG), 'palabras', len(PALABRAS), 'cubo', CUBO)
print('magicos', len(AFM), 'raros', len(RAROS['pre']), len(RAROS['suf']), 'unicos', len(UNICOS), 'conjuntos', len(CONJ), sum(len(c['piezas']) for c in CONJ))
print('bases', len(BASES), 'pociones', len(POC), 'hechizos', len(HECH), 'afijos', len(AFI), 'iconos', len(os.listdir(SAL_ICO)))
