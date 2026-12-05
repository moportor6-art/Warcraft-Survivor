"""Campamentos, edificios y lugares de los mapas de StarCraft → js/eventos-sc-datos.js (mismo formato que eventos-datos.js)
Las unidades del jugador humano se quitan; las de los demás jugadores (enemigos) duermen hasta que te acercas,
sus edificios se destruyen (cañones de fotones, búnkeres, colonias hundidas y torretas disparan), los minerales son minas,
los géiseres de vespeno recargan como fuentes y las balizas son Círculos de Poder.
uso: python3 tools/starcraft/eventos_sc.py <www>
"""
import sys, os, re, struct, json
sys.path.insert(0, os.path.dirname(__file__))
import scdat as S, looks_sc as L
from chk import cargar
from mapas_sc import MISIONES
WWW = sys.argv[1]
U = S.units()
NOM = S.tbl(S.leer('rez/stat_txt.tbl'))
EN = set(re.findall(r"^  ([tzp]_[a-z_]+):", open(os.path.join(WWW, 'js/datos-sc.js'), encoding='utf-8').read(), re.M))
UID = {}
for k, sp in L.LOOKS.items():
    if k in EN and 'u' in sp and sp['u'] not in UID: UID[sp['u']] = k
PLURAL = {'z_zergling': 'zerglings', 'z_hidra': 'hidraliscos', 'z_ultra': 'ultraliscos', 'z_cria': 'crías', 'z_muta': 'mutaliscos', 'z_guardian': 'guardianes', 'z_reina': 'reinas',
          'z_corruptor': 'corruptores', 'z_plaga': 'plagas', 'z_merodeador': 'merodeadores', 'z_devorador': 'devoradores', 't_marine': 'soldados', 't_murcielago': 'murciélagos de fuego',
          't_medico': 'médicos', 't_fantasma': 'fantasmas', 't_buitre': 'buitres', 't_goliat': 'goliats', 't_tanque': 'tanques', 't_espectro': 'espectros', 't_valkiria': 'valquirias',
          't_crucero': 'cruceros', 'p_fanatico': 'fanáticos', 'p_dragon': 'dragones', 'p_templario': 'templarios', 'p_tetrico': 'templarios tétricos', 'p_arconte': 'arcontes',
          'p_explorador': 'exploradores', 'p_reaver': 'atracadores', 'p_corsario': 'corsarios', 'p_sonda': 'sondas', 'p_arbitro': 'árbitros'}
TORRE = {124, 125, 144, 146, 162}
MINERAL = {176, 177, 178}; GEISER = {188}; BALIZA = set(range(195, 202))
def nombre(uid):
    n = NOM[uid] if uid < len(NOM) else str(uid)
    return n.split('\x00')[0].split('\x01')[0].strip()
def raza_edif(uid):   # para elegir tropas: t/z/p
    return 't' if uid < 130 or 106 <= uid <= 130 else 'z' if uid < 154 else 'p'
S_ = {}
for id_, r in MISIONES:
    s, _ = cargar(f'/home/claude/scdata/Patch_Rt/campaign/{r}/staredit/scenario.chk')
    own = s.get('OWNR', b'\x06' * 12)
    u = s.get('UNIT', b''); us = []
    for i in range(0, len(u) - 35, 36):
        sr, x, y, uid, rel, vf, vp, ow = struct.unpack_from('<IHHHHHHB', u, i); us.append((uid, x, y, ow))
    humanos = [i for i in range(8) if own[i] == 6] or [0]
    humano = max(humanos, key=lambda h: sum(1 for x in us if x[3] == h))
    enemigos = [(uid, x, y, ow) for uid, x, y, ow in us if ow != humano and ow < 8]
    criaturas = [e for e in enemigos if e[0] in UID and not (U('flags', e[0]) & 1)]
    camps = []
    for e in criaturas:
        g = next((c for c in camps if any((e[1] - v[1]) ** 2 + (e[2] - v[2]) ** 2 < 260 ** 2 for v in c)), None)
        (g.append(e) if g else camps.append([e]))
    sal = []
    for c in camps:
        for k in range(0, len(c), 8):
            cp = c[k:k + 8]
            x = sum(e[1] for e in cp) / len(cp); y = sum(e[2] for e in cp) / len(cp)
            sal.append({'x': round(x), 'y': round(y), 'u': [[UID[e[0]], UID[e[0]], PLURAL.get(UID[e[0]], UID[e[0]]), 0, round(e[1] - x), round(e[2] - y)] for e in cp]})
    # el más fuerte de cada campamento grande hace de jefe
    for c in sal:
        if len(c['u']) >= 4: c['u'][0][3] = 1
    edif = []
    for uid, x, y, ow in enemigos:
        if not (U('flags', uid) & 1) or uid in MINERAL | GEISER | BALIZA or uid >= 200: continue
        edif.append([str(uid), nombre(uid), 1 if uid in TORRE else 0, x, y])
    lug = []
    for uid, x, y, ow in us:
        if uid in MINERAL: lug.append(['mina', 'Campo de minerales', x, y])
        elif uid in GEISER: lug.append(['fuente_mana', 'Géiser de vespeno', x, y])
        elif uid in BALIZA: lug.append(['circulo', 'Baliza', x, y])
    # muchos campos de minerales juntos: una mina por grupo
    minas = []
    for l in lug:
        if l[0] == 'mina' and any((l[2] - m[2]) ** 2 + (l[3] - m[3]) ** 2 < 200 ** 2 for m in minas): continue
        if l[0] == 'mina': minas.append(l)
    lug = [l for l in lug if l[0] != 'mina'] + minas
    from collections import Counter
    gr = Counter(x[2] for c in sal for x in c['u'])
    S_[id_] = {'camp': sal, 'edif': edif, 'lug': lug, 'grupos': gr.most_common()}
    print(id_, len(sal), 'campamentos', sum(len(c['u']) for c in sal), 'unidades |', len(edif), 'edificios |', Counter(l[0] for l in lug).most_common(), '|', gr.most_common(2))
open(os.path.join(WWW, 'js/eventos-sc-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/starcraft/eventos_sc.py: campamentos, edificios y lugares de los mapas de StarCraft\nObject.assign(EVENTOS_MAPA, ' + json.dumps(S_, ensure_ascii=False, separators=(',', ':')) + ');\n')
