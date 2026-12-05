"""Campamentos, edificios y lugares de los mapas originales de Warcraft III → js/eventos-datos.js
Lee las unidades que hacer_mapas.cjs dejó en MAPAS_META[mapa].unidades ([id, jugador, x, y, ed]) y los nombres
en español de las UnitStrings. El juego convierte esto en campamentos de criaturas que duermen hasta que te acercas,
edificios enemigos que se pueden destruir (las torres disparan), tiendas, fuentes, minas y misiones secundarias.
uso: python3 tools/eventos_mapa.py <War3.w3mod> <www>
"""
import json, re, glob, os, sys
from collections import Counter

DATOS, WWW = sys.argv[1:3]
src = open(os.path.join(WWW, 'js/mapas-datos.js'), encoding='utf-8').read()
M = json.loads(re.sub(r'^[^{]*', '', src).rstrip().rstrip(';'))

# jugadores enemigos de cada mapa (el resto de jugadores son aliados o no juegan); 24 = criaturas hostiles
HOST = {'lordaeron': [8, 24], 'stratholme': [3, 5, 6, 24], 'vallefresno': [7, 11, 24], 'rasganorte': [2, 3, 4, 6, 24],
        'hyjal': [2, 6, 7, 8, 24], 'baldios': [11, 24], 'templo': [24], 'costa_naga': [3, 4, 5, 6, 7, 24],
        'dalaran': [1, 3, 4, 5, 24], 'montana_dragon': [12, 24], 'terrallende': [1, 4, 7, 24]}

nom = {}
for f in glob.glob(os.path.join(DATOS, '_Locales/esES.w3mod/Units/*UnitStrings.txt')):
    cur = None
    for l in open(f, encoding='utf-8', errors='ignore'):
        l = l.strip(); m = re.match(r'^\[(\w{4})\]', l)
        if m: cur = m.group(1); continue
        if cur and l.startswith('Name=') and cur not in nom: nom[cur] = l[5:].split(',')[0].strip('"').replace('|n', ' ')

# id → [tipo base de EN, look, grupo (para "mata N …"), jefe del campamento?]
C = {}
def c(ids, en, look, grupo, elite=()):
    for i in ids.split(): C[i] = [en, look, grupo, 1 if i in elite else 0]
c('ncea ncer ncim ncen ncks', 'centauro', 'centauro', 'centauros'); c('ncnk', 'centauro', 'khan', 'centauros', ('ncnk',))
c('nhar nhrr', 'arpia', 'arpia', 'arpías'); c('nhrh', 'arpia_bruja', 'arpia_bruja', 'arpías'); c('nhrq', 'arpia_bruja', 'reina_arpia', 'arpías', ('nhrq',))
c('nmrl nmrm', 'murloc', 'murloc', 'murlocs'); c('nmcf nmrv nnmg', 'murgul', 'murgul', "mur'gul")
c('nltl nthl', 'draco_presa', 'draco_presa', 'lagartos de trueno')
c('nban nbrg nenf', 'bandido', 'bandido', 'bandidos')
c('ngna', 'gnoll_arq', 'gnoll_arq', 'gnolls'); c('ngno ngnb ngns ngnw', 'gnoll', 'gnoll', 'gnolls'); c('ngnv', 'gnoll', 'gnoll', 'gnolls', ('ngnv',))
c('nggr', 'golem_roca', 'golem_granito', 'gólems', ('nggr',)); c('ngst', 'golem_roca', 'golem_roca', 'gólems'); c('nsgg nwrg', 'golem_hierro', 'golem_hierro', 'gólems')
c('nfsh nfsp', 'troll_sacerdote', 'troll_sacerdote', 'trols'); c('nftb nftr nftt', 'troll_bosque', 'troll_bosque', 'trols'); c('nftk', 'troll_oscuro', 'troll_oscuro', 'trols', ('nftk',))
c('ndtr', 'troll_oscuro', 'troll_oscuro', 'trols'); c('ndtp', 'troll_sacerdote', 'troll_oscuro_sac', 'trols')
c('nith nitp', 'troll_sacerdote', 'troll_hielo', 'trols de hielo'); c('nitr nits', 'troll_bosque', 'troll_hielo', 'trols de hielo'); c('nitw', 'troll_oscuro', 'troll_hielo', 'trols de hielo', ('nitw',))
c('nkob nkot', 'kobold', 'kobold', 'kobolds'); c('nkol', 'kobold', 'kobold', 'kobolds', ('nkol',))
c('nfrb nfrl', 'furbolg', 'furbolg', 'furbolgs'); c('nfre nfrg', 'furbolg', 'furbolg', 'furbolgs', ('nfre', 'nfrg'))
c('nhfp nhhr', 'necromante_en', 'acolito', 'herejes')
c('nnwl nnwr nspd', 'nerubiano', 'nerubiano', 'nerubianos'); c('nnws', 'nerubiano', 'rey_nerub', 'nerubianos', ('nnws',)); c('nspr nssp', 'arana', 'arana_cripta', 'arañas')
c('nogm nogr nomg', 'ogro', 'ogro', 'ogros'); c('nogl', 'ogro', 'jefe_ogro', 'ogros', ('nogl',))
c('nowb nowk', 'osolechuza', 'osolechuza', 'osolechuzas')
c('nrdk', 'dragonet_rojo', 'dragonet_rojo', 'dragones'); c('nrdr', 'dracoide', 'dracoide', 'dragones'); c('nrwm', 'dragon_verde', 'dragon_rojo', 'dragones', ('nrwm',))
c('nrvd nrvf nrvs', 'esqueleto', 'revenant', 'espectros')
c('nrzb nrzm nrzt', 'jabaespin', 'jabaespin', 'jabaespines'); c('nrzg', 'jabaespin', 'jefe_jabaespin', 'jabaespines', ('nrzg',))
c('nskf uske', 'esqueleto', 'esqueleto', 'esqueletos'); c('nskm', 'gnoll_arq', 'arquero_esq', 'esqueletos'); c('nskg', 'esqueleto', 'esqueleto', 'esqueletos', ('nskg',))
c('nslf nslm', 'limo', 'limo', 'limos'); c('nsln', 'limo', 'limo', 'limos', ('nsln',))
c('nsll nslr nslv nsnp', 'draco_presa', 'hidra', 'hidras')
c('nsty nsts', 'satiro', 'satiro', 'sátiros'); c('nsth', 'satiro_br', 'satiro_br', 'sátiros')
c('nwen nwns', 'wendigo', 'wendigo', 'wendigos'); c('nwnr', 'wendigo', 'wendigo_rey', 'wendigos', ('nwnr',))
c('nwwf nwwg', 'lobo_escarcha', 'lobo_escarcha', 'lobos'); c('nwwd', 'lobo_escarcha', 'lobo_escarcha', 'lobos', ('nwwd',))
c('nnsw', 'naga_sirena', 'naga_sirena', 'nagas'); c('nmyr', 'naga_mirmidon', 'naga_mirmidon', 'nagas')
# ejércitos de los jugadores enemigos
c('hfoo', 'bandido', 'soldado', 'soldados'); c('hrif', 'gnoll_arq', 'fusilero', 'soldados'); c('hkni', 'ogro', 'caballero', 'soldados')
c('hmpr', 'troll_sacerdote', 'sacerdote', 'soldados'); c('hsor', 'satiro_br', 'hechicera', 'soldados'); c('hgry', 'gargola', 'jinete_grifo', 'soldados')
c('hwat hwt2', 'elemental_mar', 'el_agua', 'elementales')
c('ugho', 'necro_en', 'necrofago', 'no-muertos'); c('uabo', 'abominacion', 'abominacion', 'no-muertos'); c('ugar', 'gargola', 'gargola', 'no-muertos')
c('ucry', 'nerubiano', 'demonio_cripta', 'no-muertos'); c('unec uaco', 'necromante_en', 'necromante', 'no-muertos'); c('ufro', 'wyrm', 'wyrm', 'no-muertos', ('ufro',))
c('esen', 'cazador_vil', 'cazadora', 'elfos de la noche'); c('earc', 'gnoll_arq', 'arquera', 'elfos de la noche'); c('edry', 'satiro_br', 'driada', 'elfos de la noche')
# héroes enemigos: jefes de campamento con su sprite
HEROE = {'Hamg': 'jaina', 'Hant': 'antonidas', 'Umal': 'tichondrius', 'Udre': 'tichondrius', 'Ulic': 'kelthuzad', 'Npld': 'azgalor', 'Ewrd': 'maiev'}
HEROE_N = {'Hamg': 'un Archimago del Kirin Tor', 'Hant': 'Antonidas', 'Umal': "Mal'Ganis", 'Udre': 'Anetheron', 'Ulic': "Kel'Thuzad", 'Npld': 'Azgalor', 'Ewrd': 'la Guardiana'}
TORRE = set('hgtw hctw hatw hwtw owtw uzg1 etrp ndgt ntt1'.split())
EDIF_ENEMIGO = re.compile(r'^(h(altr|arm|ars|bar|bla|cas|gra|hou|kee|lum|tow|vlt)|halt|u(aod|bon|grv|nec_|np2|sap|sep|slh|tod|zig|zg1|ugol)|e(aoe|aom|aow|ate|den|dob|mow|toe|trp)|nnad|nnfm|nnsg)')
GUARIDA = {'ncnt': 'centauros', 'nct1': 'centauros', 'nct2': 'centauros', 'nhns': 'arpías', 'nmh0': 'murlocs', 'nmh1': 'murlocs', 'nfh0': 'trols', 'nfh1': 'trols',
           'nth0': 'trols de hielo', 'nth1': 'trols de hielo', 'nfr1': 'furbolgs', 'nfr2': 'furbolgs', 'ngnh': 'gnolls', 'nnzg': 'nerubianos'}
# edificios neutrales que se usan
LUGAR = {'ngme': 'mercado', 'nmrk': 'mercado', 'ngad': 'laboratorio', 'nfoh': 'fuente_vida', 'nmoo': 'fuente_mana', 'nfnp': 'fuente_poder',
         'ngol': 'mina', 'nmer': 'mercenarios', 'nmr7': 'mercenarios', 'nmre': 'mercenarios', 'ntav': 'taberna', 'ncop': 'circulo', 'ncp3': 'circulo',
         'nten': 'tienda_campana', 'eilw': 'prisioneros', 'nwc1': 'jaula', 'nfrm': 'reliquia', 'nbsm': 'reliquia', 'ngob': 'obelisco', 'nmgv': 'boveda'}

def mismo(a, b, r): return (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2 < r * r

S = {}
for mp, host in HOST.items():
    us = M[mp].get('unidades', [])
    criaturas = [u for u in us if u[1] in host and (u[0] in C or u[0] in HEROE)]
    # campamentos: grupos de criaturas a menos de ~550 unidades unas de otras
    camps = []
    for u in criaturas:
        g = next((cp for cp in camps if any(mismo(u, v, 550) for v in cp)), None)
        (g.append(u) if g else camps.append([u]))
    # unir grupos que quedaron tocándose
    cambio = True
    while cambio:
        cambio = False
        for i in range(len(camps)):
            for j in range(i + 1, len(camps)):
                if any(mismo(a, b, 550) for a in camps[i] for b in camps[j]):
                    camps[i] += camps.pop(j); cambio = True; break
            if cambio: break
    sal_c = []
    for cp in camps:
        if len(cp) > 14:   # ejércitos enormes (Dalaran, Hyjal): se parten en escuadras
            for k in range(0, len(cp), 8): sal_c.append(cp[k:k + 8])
        else: sal_c.append(cp)
    campamentos = []
    for cp in sal_c:
        x = sum(u[2] for u in cp) / len(cp); y = sum(u[3] for u in cp) / len(cp)
        lista = []
        for u in cp:
            if u[0] in HEROE: lista.append(['heroe', HEROE[u[0]], HEROE_N.get(u[0], nom.get(u[0], u[0])), 2, u[2] - x, u[3] - y])
            else: e = C[u[0]]; lista.append([e[0], e[1], e[2], e[3], u[2] - x, u[3] - y])
        campamentos.append({'x': round(x), 'y': round(y, 1), 'u': [[a, b, cc, d, round(ex), round(ey, 1)] for a, b, cc, d, ex, ey in lista]})
    edificios = []
    for u in us:
        i, p = u[0], u[1]
        if p in host and p != 24 and (i in TORRE or EDIF_ENEMIGO.match(i)):
            edificios.append([i, nom.get(i, i), 1 if i in TORRE else 0, u[2], u[3]])
        elif i in GUARIDA:
            edificios.append([i, nom.get(i, i), 2, u[2], u[3], GUARIDA[i]])
    lugares = [[LUGAR[u[0]], nom.get(u[0], u[0]), u[2], u[3]] for u in us if u[0] in LUGAR]
    grupos = Counter(x[2] for cp in campamentos for x in cp['u'] if x[0] != 'heroe')
    S[mp] = {'camp': campamentos, 'edif': edificios, 'lug': lugares, 'grupos': grupos.most_common()}
    print(mp, len(campamentos), 'campamentos', sum(len(c['u']) for c in campamentos), 'criaturas |', len(edificios), 'edificios |', Counter(l[0] for l in lugares).most_common(), '|', grupos.most_common(3))

open(os.path.join(WWW, 'js/eventos-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/eventos_mapa.py: campamentos, edificios y lugares de los mapas de Warcraft III\nconst EVENTOS_MAPA = ' + json.dumps(S, ensure_ascii=False, separators=(',', ':')) + ';\n')
