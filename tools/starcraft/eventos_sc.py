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
# héroes enemigos de cada misión: (look, nombre)
HEROES = {'mar_sara': [('cazador_asesino', 'el Cazador Asesino')], 'antiga': [('duke', 'el General Edmund Duke')], 'tarsonis': [('tassadar', 'Tassadar')],
          'char': [('duke', 'el General Edmund Duke')], 'aiur': [('sc_fenix', 'Fénix')], 'shakuras': [('reina_espadas', 'Kerrigan, la Reina de Espadas')],
          'braxis': [('alan_schezar', 'Alan Schezar')], 'korhal': [('mengsk', 'el Emperador Mengsk')], 'supermente': [('kukulza', 'Kukulza')],
          'jacobs': [('tom_kazansky', 'Tom Kazansky')], 'omega': [('dugalle', 'el Almirante DuGalle'), ('artanis', 'Artanis')]}
S_ = {}
for id_, r in MISIONES:
    s, _ = cargar(f'/home/claude/scdata/Patch_Rt/campaign/{r}/staredit/scenario.chk')
    own = s.get('OWNR', b'\x06' * 12)
    u = s.get('UNIT', b''); us = []
    for i in range(0, len(u) - 35, 36):
        sr, x, y, uid, rel, vf, vp, ow = struct.unpack_from('<IHHHHHHB', u, i); us.append((uid, x, y, ow))
    humanos = [i for i in range(8) if own[i] == 6] or [0]
    humano = max(humanos, key=lambda h: sum(1 for x in us if x[3] == h))
    # bandos (FORC): los jugadores del mismo bando que el humano son aliados y no se vuelven enemigos
    forc = s.get('FORC', b'')
    bando = list(forc[:8]) if len(forc) >= 8 else list(range(8))
    aliados = {i for i in range(8) if bando[i] == bando[humano]} if len(forc) >= 8 else {humano}
    # alianzas por disparadores (Set Alliance Status ejecutado por el humano)
    t = s.get('TRIG', b'')
    for i in range(0, len(t) - 2399, 2400):
        tr = t[i:i + 2400]; pl = tr[2372:2399]
        if not (pl[humano] or pl[17] or pl[26]): continue   # el humano, "todos los jugadores" o su bando
        for a_ in range(64):
            _, _, _, _, jug, _, est, at, _, _ = struct.unpack_from('<IIIIIIHBBB', tr, 320 + a_ * 32)
            if at == 57 and est in (1, 2) and jug < 8: aliados.add(jug)
    # solo los jugadores de la computadora (OWNR 5) que no son aliados; los rescatables (3) y neutrales (7) no atacan
    enemigos = [(uid, x, y, ow) for uid, x, y, ow in us if ow < 8 and own[ow] == 5 and ow not in aliados]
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
    from collections import Counter
    gr = Counter(x[2] for c in sal for x in c['u'])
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
    # héroe enemigo en su base (la campaña los mete con eventos; aquí esperan en el centro de sus edificios)
    H = HEROES.get(id_)
    if H:
        base = [(x, y) for uid, x, y, ow in enemigos if U('flags', uid) & 1] or [(c['x'], c['y']) for c in sal] or [(x, y) for uid, x, y, ow in enemigos]
        if base:
            # el centro del grupo de edificios más grande
            mejor = max(base, key=lambda b: sum(1 for o in base if (o[0] - b[0]) ** 2 + (o[1] - b[1]) ** 2 < 500 ** 2))
            for n, (look, nom) in enumerate(H):
                escolta = gr.most_common(1)[0][0] if gr else None
                tipo = next((x[0] for c in sal for x in c['u'] if x[2] == escolta), None)
                u_ = [['heroe', look, nom, 2, 0, 0]] + ([[tipo, tipo, escolta, 0, dx, dy] for dx, dy in ((-50, 30), (50, 30), (0, 60))] if tipo else [])
                sal.append({'x': mejor[0] + n * 140, 'y': mejor[1] + 80, 'u': u_})
    # aliados de la misión (bando del humano, rescatables y aliados por disparadores): se unen a ti al encontrarlos
    amigos = [(uid, x, y) for uid, x, y, ow in us if ow < 8 and ow != humano and (ow in aliados or own[ow] == 3) and uid in UID and not (U('flags', uid) & 1)]
    ali = []
    for uid, x, y in amigos:
        g = next((a for a in ali if (a['x'] - x) ** 2 + (a['y'] - y) ** 2 < 300 ** 2 and len(a['u']) < 5), None)
        if g: g['u'].append(UID[uid])
        else: ali.append({'x': x, 'y': y, 'u': [UID[uid]]})
    S_[id_] = {'aliados': ali[:8], 'camp': sal, 'edif': edif, 'lug': lug, 'grupos': gr.most_common()}
    print(id_, len(ali), 'grupos aliados |', len(sal), 'campamentos', sum(len(c['u']) for c in sal), 'unidades |', len(edif), 'edificios |', Counter(l[0] for l in lug).most_common(), '|', gr.most_common(2))
open(os.path.join(WWW, 'js/eventos-sc-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/starcraft/eventos_sc.py: campamentos, edificios y lugares de los mapas de StarCraft\nObject.assign(EVENTOS_MAPA, ' + json.dumps(S_, ensure_ascii=False, separators=(',', ':')) + ');\n')
