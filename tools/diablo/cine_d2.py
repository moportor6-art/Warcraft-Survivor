"""Diálogos de misión de Diablo II (voz y texto originales en español) → assets/audio/cine/d2 + js/diablo-cine-datos.js
uso: python3 tools/diablo/cine_d2.py <www> <volcado speech> <strings.json (tbl en español)>
"""
import json, os, re, subprocess, sys
WWW, SP, STR = sys.argv[1:4]
T = json.load(open(STR, encoding='utf-8'))
S = os.path.join(SP, 'data/local/sfx')
# id: (quien, look, carpeta/archivo, clave del texto)
DIAL = {
    'cementerio_ini': ('Kashya', 'd2_kashya', 'act1/kashya/kas_act1_q2_init', 'A1Q2InitKashya'),
    'cementerio_fin': ('Kashya', 'd2_kashya', 'act1/kashya/kas_act1_q2_successful', 'A1Q2SuccessfulKashya'),
    'torre_ini': ('El tomo mohoso', '', 'act1/narrator/nar_act1_q5_questtome', 'A1Q5InitQuestTome'),
    'torre_fin': ('Akara', 'd2_akara', 'act1/akara/aka_act1_q5_successful', 'A1Q5SuccessfulAkara'),
    'catacumbas_ini': ('Deckard Caín', 'd2_cain', 'act1/cain/cain_act1_q6_init', 'A1Q6InitCain'),
    'catacumbas_fin': ('Deckard Caín', 'd2_cain', 'act1/cain/cain_act1_q6_successful', 'A1Q6SuccessfulCain'),
    'alcantarillas_ini': ('Atma', 'd2_atma', 'act2/atma/atm_act2_q1_init', 'A2Q1InitAtma'),
    'alcantarillas_fin': ('Atma', 'd2_atma', 'act2/atma/atm_act2_q1_successful', 'A2Q1SuccessfulAtma'),
    'tumba_ini': ('Jerhyn', 'd2_jerhyn', 'act2/jerhyn/jer_act2_q6_init', 'A2Q6InitJerhyn'),
    'tumba_fin': ('Tyrael', 'd2_tyrael', 'act2/tyreal/tyr_act2_intro', 'TyraelGossip1'),
}
# burlas de los jefes al aparecer (voz en español, sin texto en el original)
BURLAS = {'d2_cuervo_sangre': 'act1/monster/bloodraventaunt', 'd2_condesa': 'act1/monster/countesstaunt', 'd2_andariel': 'act1/monster/andarieltaunt',
          'd2_radament': 'act2/monster/radamenttaunt', 'd2_duriel': 'act2/monster/durieltaunt'}
OUT = os.path.join(WWW, 'assets/audio/cine/d2'); os.makedirs(OUT, exist_ok=True)
def ogg(src, nombre):
    p = os.path.join(OUT, nombre + '.ogg')
    if not os.path.exists(p): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-c:a', 'libvorbis', '-q:a', '4', p], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout)
    return round(d, 1)
def texto(k):
    s = T[k]; ls = s.split('\n')
    if ls and re.fullmatch(r'\s*\d+\s*', ls[0]): ls = ls[1:]
    par, act = [], []
    for l in ls:
        if l.strip(): act.append(l.strip())
        elif act: par.append(' '.join(act)); act = []
    if act: par.append(' '.join(act))
    return [re.sub(r'\s+', ' ', p) for p in par]
D = {}
for id_, (quien, look, f, k) in DIAL.items():
    nombre = os.path.basename(f)
    D[id_] = {'n': quien, 'look': look, 'voz': 'd2/' + nombre, 'dur': ogg(os.path.join(S, f + '.wav'), nombre), 't': texto(k)}
B = {}
for look, f in BURLAS.items():
    B[look] = []
    for i in range(1, 4):
        src = os.path.join(S, f + '%d.wav' % i)
        if os.path.exists(src): ogg(src, os.path.basename(f) + str(i)); B[look].append('cine/d2/' + os.path.basename(f) + str(i) + '.ogg')
open(os.path.join(WWW, 'js/diablo-cine-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/diablo/cine_d2.py: diálogos de misión y burlas de los jefes de Diablo II (voz y texto en español)\n'
    'const D2_DIALOGOS = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'Object.assign(AUDIO_META.voces, ' + json.dumps({k: {'grito': v} for k, v in B.items()}, separators=(',', ':')) + ');\n')
for k, v in D.items(): print(k, v['dur'], 's', len(' '.join(v['t'])), 'letras')
