"""Audio y objetos de las cinemáticas de destino (diálogos originales en español de Warcraft III).
Busca los diálogos de campaña, voces de unidades y trozos de las películas en los datos extraídos con casc.py,
los pasa a .ogg (Opus) en assets/audio/cine/ y saca el ícono del Cráneo de Gul'dan.
uso: python3 tools/cinematicas.py <datos War3.w3mod> <carpeta www>
Nota: en la instalación 1.31 en español, las frases de Arthas del capítulo Human09 vienen en inglés;
por eso la escena de Frostmourne usa las voces en español del Arthas caballero de la muerte.
"""
import os, subprocess, sys

DATOS, WWW = sys.argv[1:3]
SAL = os.path.join(WWW, 'assets/audio/cine')
ES = os.path.join(DATOS, '_Locales/esES.w3mod')

indice = {}
for d, _, fs in os.walk(ES):
    for f in fs: indice.setdefault(f.lower(), os.path.join(d, f))

DIALOGOS = [
    # Arthas · Frostmourne (Human09) y voces de unidad
    'H09Arthas14', 'H09Muradin15', 'H09Muradin17', 'ArthasPissed2', 'EvilArthasPissed1', 'EvilArthasYes2',
    # Grom · la sangre de Mannoroth (Orc05)
    'O05WitchDoctor22', 'O05Grom23', 'O05WarsongOrc24', 'O05Grom25', 'O05Grom26',
    'O05Mannoroth39', 'O05Grom40', 'O05Mannoroth41', 'O05Grom42', 'O05Mannoroth43',
    # Illidan · el Cráneo de Gul'dan (NightElf06)
    'N06Illidan15', 'N06Illidan16', 'N06Illidan17', 'N06Furion23', 'N06Illidan24', 'N06Tyrande25', 'N06Furion27', 'N06Illidan28',
    # Kael'thas · el pacto con Illidan (Human05x interludio)
    'A05Illidan49', 'A05Kael50', 'A05Illidan51', 'A05Kael52', 'A05Illidan53',
    # Kel'Thuzad · el Pozo del Sol (Undead05)
    'U05AArthas30', 'U05AKelThuzad31',
    # Sylvanas · la caída de Quel'Thalas (Undead05) y su libertad (Undead01x interludio)
    'U04AArthas19', 'U04ASylvanas20', 'U04ASylvanas21', 'U04AArthas22', 'U04ASylvanas23', 'L01Sylvanas48', 'L01Sylvanas56',
    # Medivh · el Último Guardián (interludio de NightElf06)
    'N06Medivh38', 'N06Medivh39', 'N06Medivh40', 'N06Medivh42',
]
# trozos de diálogos: (salida, archivo, desde, hasta)
TROZOS = [
    ('T01Medivh63_a', 'T01Medivh63', 0, 9.8),   # Medivh: «¿Humano? Dejé atrás mi humanidad... ahora soy algo diferente»
]
# trozos de las películas: (salida, película, desde, hasta) en segundos
PELICULAS = [
    ('OrcEd_c', 'OrcEd', 38.0, 50.5),     # Mannoroth: «Su sangre es mía...»
    ('OrcEd_a', 'OrcEd', 106.0, 126.3),   # Mannoroth: «El chico creía...» · Grom: «¡Noooo!»
    ('OrcEd_b', 'OrcEd', 179.8, 213.0),   # Grom: «Thrall... me he liberado» · Thrall
    ('OutroX_a', 'OutroX', 59.8, 69.2),   # el Rey Exánime: «¡Devolved la espada! ¡Completad el círculo!»
    ('OutroX_b', 'OutroX', 118.6, 124.2), # «¡Ahora somos uno solo!»
]

os.makedirs(SAL, exist_ok=True)
falta = 0
def conv(src, dst, extra=()):
    if os.path.exists(dst): return
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', *extra, '-i', src, '-c:a', 'libopus', '-b:a', '40k', '-ac', '1', dst])
    if r.returncode: print('  error', src)
for n in DIALOGOS:
    src = indice.get(n.lower() + '.mp3') or indice.get(n.lower() + '.wav')
    if not src: print('  falta', n); falta += 1; continue
    conv(src, os.path.join(SAL, n + '.ogg'))
for n, peli, a, b in PELICULAS:
    src = indice.get(peli.lower() + '.mp3')
    if not src: print('  falta', peli); falta += 1; continue
    conv(src, os.path.join(SAL, n + '.ogg'), ('-ss', str(a), '-to', str(b)))

for n, f, a, b in TROZOS:
    src = indice.get(f.lower() + '.mp3')
    if not src: print('  falta', f); falta += 1; continue
    conv(src, os.path.join(SAL, n + '.ogg'), ('-ss', str(a), '-to', str(b)))

# Medivh poseído por Sargeras: sus sprites teñidos de vil (oscuro y verde)
try:
    from PIL import Image
    import json, re as _re
    SPR = os.path.join(WWW, 'assets/sprites')
    if os.path.isdir(os.path.join(SPR, 'medivh')):
        os.makedirs(os.path.join(SPR, 'medivh_vil'), exist_ok=True)
        for f in os.listdir(os.path.join(SPR, 'medivh')):
            im = Image.open(os.path.join(SPR, 'medivh', f)).convert('RGBA')
            r, g, b_, a_ = im.split()
            r = r.point(lambda v: int(v * 0.45)); b_ = b_.point(lambda v: int(v * 0.4)); g = g.point(lambda v: min(255, int(v * 0.85 + 38)))
            Image.merge('RGBA', (r, g, b_, a_)).save(os.path.join(SPR, 'medivh_vil', f), quality=80)
        mf = os.path.join(WWW, 'js/sprites-datos.js'); t = open(mf, encoding='utf-8').read()
        meta = json.loads(_re.sub(r'^[^{]*', '', t, count=1).rstrip().rstrip(';'))
        meta['medivh_vil'] = meta['medivh']
        open(mf, 'w', encoding='utf-8').write(t[:t.index('const SPRITES_META')] + 'const SPRITES_META = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
except Exception as e:
    print('  medivh_vil:', e); falta += 1

# ícono del Cráneo de Gul'dan (objeto de la escena de Illidan)
try:
    from PIL import Image
    im = Image.open(os.path.join(DATOS, 'ReplaceableTextures/CommandButtons/BTNGuldanSkull.blp')).convert('RGBA')
    os.makedirs(os.path.join(WWW, 'assets/cine'), exist_ok=True)
    im.save(os.path.join(WWW, 'assets/cine/craneo.webp'), quality=90)
except Exception as e:
    print('  cráneo:', e); falta += 1
tam = sum(os.path.getsize(os.path.join(SAL, f)) for f in os.listdir(SAL))
print('cinemáticas:', len(os.listdir(SAL)), 'audios', round(tam / 1024), 'KB', '· faltan', falta)
