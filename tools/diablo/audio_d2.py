"""Audio de Santuario (Diablo II): música de los actos y muertes/golpes de monstruos → assets/audio + js/diablo-audio-datos.js
uso: python3 tools/diablo/audio_d2.py <www> <carpeta_volcados (music, sfx, exp)>
"""
import glob, json, os, subprocess, sys
WWW, D = sys.argv[1:3]
AU = os.path.join(WWW, 'assets/audio')

def ogg(src, dst, q='3', mono=False):
    p = os.path.join(AU, dst)
    if os.path.exists(p): return dst
    os.makedirs(os.path.dirname(p), exist_ok=True)
    a = ['ffmpeg', '-v', 'error', '-y', '-i', src] + (['-ac', '1'] if mono else []) + ['-c:a', 'libvorbis', '-q:a', q, p]
    subprocess.run(a, check=True); return dst

MUS = {
    'menu_d2': ['act1/tristram'],
    'cementerio': ['act1/wild', 'act1/caves'], 'torre': ['act1/crypt', 'act1/caves'], 'catacumbas': ['act1/monastery', 'act1/crypt'],
    'alcantarillas': ['act2/sewer', 'act2/harem'], 'tumba': ['act2/tombs', 'act2/lair'],
    'jefe_d2': ['act1/denofevilaction'], 'jefe_catacumbas': ['act1/andarielaction'], 'jefe_tumba': ['act2/horadricaction'],
    'jefe_alcantarillas': ['act2/taintedsunaction'],
    # (0.15) actos III–V
    'travincal': ['act3/kurast', 'act3/jungle'], 'durance': ['act3/kurastsewer', 'act3/spider'], 'llanuras': ['act4/mesa'],
    'santuario_caos': ['act4/diablo', 'act4/mesa'], 'cumbre': ['x:act5/siege', 'x:act5/icecaves'], 'piedra': ['x:act5/baal', 'x:act5/xtemple'],
    'jefe_travincal': ['act3/orbaction'], 'jefe_durance': ['act3/mefdeathaction'], 'jefe_llanuras': ['act4/izualaction'],
    'jefe_santuario_caos': ['x:act4/diabloaction'], 'jefe_cumbre': ['x:act5/shenkmusic'], 'jefe_piedra': ['x:act5/baalmusic'],
    'victoria_d2': ['act1/bloodravenresolution', 'act2/radamentresolution'], 'derrota_d2': ['act1/town1'],
}
musica = {}
for k, l in MUS.items():
    musica[k] = [ogg(os.path.join(D, 'xmusic/data/global/music', f[2:] + '.wav') if f.startswith('x:') else os.path.join(D, 'music/data/global/music', f + '.wav'),
                     'musica/d2/' + f.replace('x:', '').replace('/', '_') + '.ogg', '4') for f in l]

def sfx(car, pat):
    r = []
    for raiz in ('sfx', 'exp'):
        r += sorted(glob.glob(os.path.join(D, raiz, 'data/global/sfx/monster', car, pat)))
    return r
# look → (carpeta, patrón de muerte)
MUERTES = {
    'd2_zombi': ('zombie', 'death*.wav'), 'd2_esq_arquero': ('skeleton', 'death*.wav'), 'd2_caido': ('fallen', 'death*.wav'),
    'd2_chaman': ('fallenshaman', 'death*.wav'), 'd2_fantasma': ('wraith', 'death*.wav'), 'd2_acechador': ('corrupt', 'die*.wav'),
    'd2_cuervo_sangre': ('bloodraven', 'death.wav'), 'd2_murcielago': ('batdemon', 'death*.wav'), 'd2_andariel': ('andariel', 'death.wav'),
    'd2_espinoso': ('spikefiend', 'death*.wav'), 'd2_momia': ('mummy', 'death*.wav'), 'd2_desenvolvedor': ('greatermummy', 'death*.wav'),
    'd2_radament': ('greatermummy', 'death*.wav'), 'd2_vibora': ('serpentdemon', 'death*.wav'), 'd2_escarabajo': ('beetle', 'death*.wav'),
    'd2_saltador': ('leaper', 'death*.wav'), 'd2_duriel': ('duriel', 'death*.wav'), 'd2_condesa': ('countess', 'death.wav'),
    # (0.15)
    'd2_fetiche': ('pygmy', 'death*.wav'), 'd2_zelote': ('zakarumzealot', 'death*.wav'), 'd2_hierofante': ('zakarumpriest', 'death*.wav'),
    'd2_consejero': ('zakarumhighpriest', 'death*.wav'), 'd2_senor_sangre': ('vampire', 'death*.wav'), 'd2_mefisto': ('mephisto', 'death.wav'),
    'd2_caballero': ('undeadhorror', 'death*.wav'), 'd2_senor_veneno': ('megademon', 'death*.wav'), 'd2_izual': ('izual', 'death.wav'),
    'd2_diablo': ('diablo', 'death.wav'), 'd2_escupidor': ('regurgitator', 'death*.wav'), 'd2_horror': ('frozenhorror', 'death*.wav'),
    'd2_sucubo': ('succubus', 'death*.wav'), 'd2_esbirro': ('minion', 'death*.wav'), 'd2_horda': ('reanimatedhorde', 'death*.wav'),
    'd2_bestia': ('siegebeast', 'death*.wav'), 'd2_supervisor': ('overseer', 'death*.wav'), 'd2_esbirro_baal': ('baalminion', 'death*.wav'),
    'd2_baal': ('baal', 'death.wav'),
}
muertes = {}
for look, (car, pat) in MUERTES.items():
    fs = sfx(car, pat)[:4]
    if fs: muertes[look] = [ogg(f, 'sfx/d2/' + car + '_' + os.path.basename(f)[:-4] + '.ogg', '3', True) for f in fs]
    else: print('sin sonido', look, car)
# gritos de los jefes al aparecer (la categoría «grito» de AUDIO.voz) y ataques
VOCES = {'d2_andariel': ('andariel', 'attack*.wav'), 'd2_duriel': ('duriel', 'attack*.wav'), 'd2_condesa': ('countess', 'attack*.wav'),
         'd2_radament': ('greatermummy', 'attack*.wav'), 'd2_cuervo_sangre': ('bloodraven', 'raiseundead.wav')}
voces = {}
for look, (car, pat) in VOCES.items():
    fs = sfx(car, pat)[:3]
    if fs: voces[look] = {'grito': [ogg(f, 'sfx/d2/' + car + '_' + os.path.basename(f)[:-4] + '.ogg', '3', True) for f in fs]}
# (0.18) saludos y despedidas de los mercaderes (voz en español)
SP = os.path.join(D, 'speech/data/local/sfx'); XT = os.path.join(D, 'xtalk/data/local/sfx')
MERC = {'d2_gheed': (SP + '/act1/gheed', 'ghe', ['hello', 'greetings', 'letsdeal', 'whatchaneed', 'mayihelpyou'], ['goodbye', 'farewell']),
        'd2_elzix': (SP + '/act2/elzix', 'elz', ['hello', 'greetings', 'whatchaneed', 'whatchapleasure'], ['goodbye', 'farewell', 'comeagain']),
        'd2_alkor': (SP + '/act3/alkor', 'alk', ['hello', 'greetings', 'whatcanidoforyou', 'whatdoyouneed'], ['goodbye', 'farewell', 'yesyesgoodbye']),
        'd2_jamella': (SP + '/act4/jamella/young', 'jam', ['hello', 'greetings', 'whatcanidoforyou', 'whatdoyouneed', 'welcome'], ['goodbye', 'farewell']),
        'd2_anya': (XT + '/act5/anya', 'any', ['hello', 'hellowarrior', 'canihelpyou', 'whatareneeds'], [])}
for look, (car, pre, hola, adios) in MERC.items():
    v = {}
    for cat, l in (('si', hola), ('listo', adios)):
        fs = [os.path.join(car, pre + '_' + n + '.wav') for n in l]
        fs = [f for f in fs if os.path.exists(f)]
        if fs: v[cat] = [ogg(f, 'voces/d2/' + os.path.basename(f)[:-4] + '.ogg', '4', True) for f in fs]
    if v: voces[look] = v
open(os.path.join(WWW, 'js/diablo-audio-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/diablo/audio_d2.py: música y sonidos originales de Diablo II\n'
    'Object.assign(AUDIO_META.musica, ' + json.dumps(musica, separators=(',', ':')) + ');\n'
    'Object.assign(AUDIO_META.muertes, ' + json.dumps(muertes, separators=(',', ':')) + ');\n'
    'Object.assign(AUDIO_META.voces, ' + json.dumps(voces, separators=(',', ':')) + ');\n')
print('música', len(musica), 'muertes', len(muertes), 'voces', len(voces))
