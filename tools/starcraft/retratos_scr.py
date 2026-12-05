# Retratos animados HD del Remastered (HD2/portrait/*.webm, 224×240) → assets/cine/sc/<id>.webp en rejilla (16 columnas)
# primero los cuadros "quieto" (fid00) y luego "hablando" (tlk00..02). Escribe /home/claude/sctools/retratos_sc.json
import sys, os, json, subprocess, glob, tempfile
from PIL import Image
R = sys.argv[1]; WWW = sys.argv[2]
SAL = os.path.join(WWW, 'assets/cine/sc'); os.makedirs(SAL, exist_ok=True)
CARPETA = sys.argv[3] if len(sys.argv) > 3 else 'HD2/portrait'   # 'Carbot/portrait' para la skin Cartooned
SUF = sys.argv[4] if len(sys.argv) > 4 else ''
POR = {d.lower(): os.path.join(R, CARPETA, d) for d in os.listdir(os.path.join(R, CARPETA))}
RET = {'raynor': 'ujim', 'kerrigan': 'ukerr', 'reina_espadas': 'uikerr', 'sc_fenix': 'ufenzeal', 'fenix_dragon': 'ufendrag', 'tassadar': 'utassadar', 'tassadar_arconte': 'parchon',
 'zeratul': 'uzeratul', 'aldaris': 'ptemplar', 'artanis': 'partanis', 'raszagal': 'praz', 'stukov': 'talex', 'stukov_inf': 'talex', 'duran': 'tsam', 'duran_plagado': 'tsam',
 'duke': 'uduke', 'mengsk': 'umengsk', 'dugalle': 'tdugal', 'cazador_asesino': 'zhydra', 'torrasque': 'zultra', 'kukulza': 'zmutalid', 'zasz': 'uzasz', 'daggoth': 'udagg',
 'consejero_t': 'tadvisor', 'consejero_z': 'zadvisor', 'consejero_p': 'padvisor', 'supermente': 'zadvisor',
 # unidades jugables
 'sc_marine': 'tmarine', 'sc_murcielago': 'tfirebat', 'sc_medico': 'tmedic', 'sc_buitre': 'tvulture', 'sc_fantasma': 'tghost', 'sc_goliat': 'tgoliath',
 'sc_zergling': 'zzergl', 'sc_hidralisco': 'zhydra', 'sc_ultralisco': 'zultra', 'sc_mutalisco': 'zmutalid', 'sc_merodeador': 'zlurker', 'sc_plaga': 'zinfestt',
 'sc_fanatico': 'pzealot', 'sc_dragon': 'pdragoon', 'sc_alto_templario': 'ptemplar', 'sc_tetrico': 'udtemplar', 'sc_arconte': 'parchon', 'sc_corsario': 'pcorsair',
 'raynor_buitre': 'ujim', 'duke_asedio': 'uduke',
 'sc_tanque': 'ttank', 'sc_tanque_asedio': 'ttank', 'sc_espectro': 'tphoenix', 'sc_valkiria': 'tbomber', 'sc_crucero': 'tbattlec', 'sc_nave_ciencia': 'tvessel',
 'sc_reina': 'zqueen', 'sc_guardian': 'zguard', 'sc_devorador': 'zdevour', 'sc_profanador': 'zdefiler', 'sc_explorador': 'pscout', 'sc_atracador': 'ptrilo',
 'sc_portanaves': 'pcarrier', 'sc_arbitro': 'parbiter', 'sc_arconte_oscuro': 'pdarchon'}
def cuadros(p):
    d = tempfile.mkdtemp()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-c:v', 'libvpx-vp9', '-i', p, os.path.join(d, 'f%03d.png')])
    if not glob.glob(d + '/*.png'): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, os.path.join(d, 'f%03d.png')])
    return [Image.open(f).convert('RGB') for f in sorted(glob.glob(d + '/*.png'))]
def buscar(c, pat):
    d = POR.get(c.lower())
    if not d: return None
    g = [f for f in os.listdir(d) if f.lower().endswith(pat)]
    return os.path.join(d, sorted(g)[0]) if g else None
meta = {}; COL = 16
for k, c in RET.items():
    f0 = buscar(c, 'fid00.webm')
    if not f0: print('falta', k, c); continue
    fid = cuadros(f0); tlk = []
    for n in range(3):
        t = buscar(c, 'tlk0%d.webm' % n)
        if t: tlk += cuadros(t)
    todo = fid + tlk
    if not fid: print('no se lee', k, f0); continue
    w, h = todo[0].size
    filas = (len(todo) + COL - 1) // COL
    hoja = Image.new('RGB', (w * min(COL, len(todo)), h * filas))
    for i, f in enumerate(todo): hoja.paste(f, ((i % COL) * w, (i // COL) * h))
    hoja.save(os.path.join(SAL, k + SUF + '.webp'), quality=82, method=4)
    meta[k + SUF] = {'w': w, 'h': h, 'f': len(fid), 't': len(tlk), 'c': COL, 'hd': 1}
fp = '/home/claude/sctools/retratos_sc' + SUF + '.json'
json.dump(meta, open(fp, 'w'))
print(len(meta), 'retratos HD')
