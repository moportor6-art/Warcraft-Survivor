"""Música, efectos y voces originales de Warcraft III para el juego.
Busca los archivos en los datos extraídos (casc.py), los pasa a .ogg (Opus) y escribe js/audio-datos.js.
uso: python3 tools/audio.py <datos War3.w3mod> <carpeta www> <tools/render/hacer_sprites.cjs>
"""
import json, os, re, subprocess, sys

DATOS, WWW, LISTA_JS = sys.argv[1:4]
SAL = os.path.join(WWW, 'assets/audio')

# ── índice de archivos (sin distinguir mayúsculas); las voces se prefieren en español ──
indice, rutas = {}, {}
for d, _, fs in os.walk(DATOS):
    for f in fs:
        p = os.path.join(d, f); rel = os.path.relpath(p, DATOS).replace(os.sep, '/')
        rutas[rel.lower()] = p
        k = f.lower()
        es = '_locales/eses' in rel.lower()
        otro = '_locales/' in rel.lower() and not es
        if otro: continue
        if k not in indice or es: indice[k] = p

def buscar(nombre):
    p = indice.get(nombre.lower())
    if not p: print('  falta', nombre)
    return p

def ogg(src, dst, musica=False):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.exists(dst): return True
    args = ['ffmpeg', '-v', 'error', '-y', '-i', src, '-c:a', 'libopus']
    args += (['-b:a', '72k', '-ac', '2'] if musica else ['-b:a', '40k', '-ac', '1'])
    r = subprocess.run(args + [dst])
    return r.returncode == 0

# ── música ──
MUSICA = {
    'menu': ['War3XMainScreen.mp3'],
    'lordaeron': ['Human1.mp3', 'Human2.mp3', 'Human3.mp3'],
    'stratholme': ['ArthasTheme.mp3', 'Tension.mp3', 'Human3.mp3'],
    'vallefresno': ['Orc1.mp3', 'Orc2.mp3', 'OrcTheme.mp3'],
    'rasganorte': ['LichKingTheme.mp3', 'Undead1.mp3', 'Undead2.mp3', 'Undead3.mp3'],
    'hyjal': ['NightElf1.mp3', 'NightElf2.mp3', 'NightElf3.mp3'],
    'baldios': ['Orc2.mp3', 'Orc3.mp3', 'OrcX1.mp3'], 'templo': ['Comradeship.mp3', 'Human2.mp3', 'SadMystery.mp3'],
    'costa_naga': ['NagaTheme.mp3', 'DarkAgents.mp3'], 'dalaran': ['HumanX1.mp3', 'ArthasTheme.mp3', 'Undead2.mp3'],
    'montana_dragon': ['Doom.mp3', 'War2IntroMusic.mp3', 'OrcTheme.mp3'], 'terrallende': ['IllidansTheme.mp3', 'UndeadX1.mp3', 'DarkAgents.mp3'],
    'jefe': ['Doom.mp3', 'TragicConfrontation.mp3'],
    'oveja': ['PursuitTheme.mp3'],
    'victoria': ['HeroicVictory.mp3'],
    'derrota': ['HumanDefeat.mp3'],
}
# ── efectos ──
SFX = {
    'corte': ['MetalMediumSliceFlesh1.wav', 'MetalMediumSliceFlesh2.wav', 'MetalMediumSliceFlesh3.wav'],
    'golpe': ['MetalHeavyBashFlesh1.wav', 'MetalHeavyBashFlesh2.wav', 'MetalHeavyBashFlesh3.wav'],
    'tajo_hacha': ['MetalHeavyChopFlesh1.wav', 'MetalHeavyChopFlesh2.wav', 'MetalHeavyChopFlesh3.wav'],
    'garra': ['MetalLightSliceFlesh1.wav', 'MetalLightSliceFlesh2.wav'],
    'flecha': ['ArrowAttack1.wav'], 'bala': ['RiflemanAttack2.wav'], 'arcano': ['SorceressMissileLaunch1.wav', 'SorceressMissileLaunch2.wav'],
    'bola_fuego': ['FireBallMissileLaunch3.wav'], 'escarcha': ['FrostBoltLaunch1.wav'], 'flecha_fria': ['ColdArrow1.wav', 'ColdArrow2.wav'],
    'rayo': ['FarseerMissileLaunch.wav'], 'lanza': ['HeadHunterMissileLaunch.wav'], 'vudu': ['HeroShadowhunterMissileLaunch1.wav'],
    'caos': ['HeroDemonMissileLaunch1.wav', 'HeroDemonMissileLaunch2.wav'], 'natural': ['KeeperOfTheGroveMissileLaunch1.wav'],
    'oscuro': ['BansheeMissileLaunch1.wav', 'BansheeMissileLaunch2.wav'], 'hacha_lanzada': ['AxeMissileLaunch1.wav'], 'veneno': ['PoisonArrowHit1.wav'],
    'flecha_fuego': ['FlamingArrow1.wav', 'FlamingArrow2.wav'], 'lunar': ['HuntressMissileLaunch.wav'], 'llave': ['PocketFactoryLaunch.wav'],
    'luz': ['HolyBolt.wav'], 'escudo_divino': ['DivineShield.wav'], 'resurreccion': ['ResurrectTarget.wav'], 'martillo': ['StormBoltLaunch.wav'],
    'atronar': ['ThunderclapCaster.wav'], 'avatar': ['BattleRoar.wav'], 'ventisca': ['BlizzardTarget1.wav', 'BlizzardTarget2.wav', 'BlizzardTarget3.wav'],
    'elemental': ['SummonWaterElementalCaster.wav'], 'teletransporte': ['MassTeleportTarget.wav'], 'llamas': ['FlameStrikeBirth1.wav'],
    'destierro': ['BanishCaster.wav'], 'sifon': ['SiphonMana.wav'], 'espiral': ['DeathCoilMissileLaunch1.wav'], 'pacto': ['DeathPactTargetBirth1.wav'],
    'animar': ['RaiseSkeleton.wav'], 'relampago': ['LightningBolt.wav'], 'lobos': ['FeralSpiritTarget1.wav'], 'terremoto': ['EarthquakeRock.wav'],
    'onda_choque': ['Shockwave.wav'], 'reencarnacion': ['Reincarnation.wav'], 'ola_curativa': ['HealingWave.wav'], 'maleficio': ['PolymorphTarget1.wav'],
    'guardia_serp': ['SentryWard.wav'], 'gran_vudu': ['BigBadVoodooSpellBirth1.wav'], 'imagen': ['MirrorImage.wav'], 'viento_veloz': ['WindWalk.wav'],
    'torbellino': ['BladeMasterWhirlwind.wav'], 'rabia': ['BerzerkerCaster.wav'], 'nova_escarcha': ['FrostNovaTarget1.wav'], 'ritual': ['DarkRitualTarget1.wav'],
    'descomposicion': ['DeathAndDecayTarget1.wav'], 'enjambre': ['CarrionSwarmLaunch1.wav'], 'sueno': ['SleepBirth1.wav'], 'infernal': ['DarkSummoningTarget1.wav'],
    'empalar': ['ImpaleLaunch1.wav'], 'langostas': ['LocustSwarmLoop.wav'], 'silencio': ['Silence1.wav'], 'encanto': ['CharmTarget1.wav'],
    'quemadura_mana': ['ManaDrainTarget1.wav'], 'inmolacion': ['ImmolationTarget1.wav'], 'metamorfosis': ['SpiritWalkerMorph.wav'], 'estrellas': ['StarfallCaster1.wav'],
    'raices': ['EntanglingRootsTarget1.wav'], 'naturaleza': ['ForceOfNatureBirth1.wav'], 'tranquilidad': ['Tranquility.wav'], 'abanico': ['FanOfKnivesMissileHit1.wav'],
    'sombra': ['ShadowStrikeBirth1.wav'], 'parpadeo': ['BlinkBirth1.wav'], 'fusion': ['ShadowMeld1.wav'], 'portal': ['ShimmeringPortalBirth.wav'],
    'tornado': ['TornadoLoop.wav'], 'nube_ebria': ['StrongDrinkTarget1.wav'], 'aliento': ['BreathOfFire1.wav'], 'pandas': ['PandarenUltimate.wav'],
    'estampida': ['StampedeCaster1.wav'], 'lluvia_fuego': ['RainOfFireTarget1.wav', 'RainOfFireTarget2.wav'], 'aullido': ['HowlOfTerror.wav'],
    'cohetes': ['MortarImpact.wav'], 'fabrica': ['PocketFactoryBirth.wav'], 'robo': ['SpiritWalkerMorph.wav'], 'quemar_alma': ['SoulBurn1.wav'],
    'volcan': ['VolcanicRockLaunch1.wav'], 'acido': ['AlchemistAcidBurnMissileDeath1.wav'], 'niebla': ['HealTarget.wav'], 'furia_quimica': ['BloodlustTarget.wav'],
    'transmutar': ['AlchemistTransmuteDeath1.wav'], 'granada': ['FragBombs.wav'], 'maldicion': ['CurseTarget1.wav'], 'abolir': ['DispelMagicTarget.wav'],
    'defensa': ['DefendCaster.wav'], 'polimorfia': ['PolymorphTarget1.wav'], 'lava': ['LavaSpawnBirth1.wav'],
    'oveja': ['Sheep1.wav', 'Sheep2.wav', 'Sheep3.wav', 'SheepWhat1.wav', 'SheepWhat2.wav'], 'oveja_muere': ['SheepDeath.wav'],
    # interfaz
    'nivel': ['Levelupcaster.wav'], 'oro': ['ReceiveGold.wav'], 'objeto': ['PickUpItem.wav'], 'cofre': ['ItemReceived.wav'], 'clic': ['MouseClick1.wav'],
    'destino': ['QuestNew.wav'], 'secreto': ['SecretFound.wav'], 'aviso': ['Warning.wav'], 'mision': ['QuestCompleted.wav'], 'pausa': ['GamePause.wav'],
}
# habilidad → efecto
HAB = {
    'espadazo': 'corte', 'hachazo': 'tajo_hacha', 'garras': 'garra', 'martillo_luz': 'golpe', 'frostmourne': 'corte', 'martillo_enano': 'golpe', 'espada_orca': 'corte',
    'totem': 'golpe', 'garras_terror': 'garra', 'pinzas': 'tajo_hacha', 'gujas': 'corte', 'umbra': 'corte', 'baston': 'golpe', 'hachas_rexxar': 'tajo_hacha',
    'hendidura': 'tajo_hacha', 'punetazo_ogro': 'golpe', 'cabezazo': 'golpe',
    'fusil': 'bala', 'lanza_troll': 'lanza', 'rayo_oscuro': 'oscuro', 'flecha': 'flecha', 'lanza_veneno': 'veneno', 'arcano': 'arcano', 'bola_fuego': 'bola_fuego',
    'rayo': 'rayo', 'lanza_vudu': 'vudu', 'rayo_escarcha': 'escarcha', 'flecha_forestal': 'flecha', 'flecha_penetrante': 'flecha_fuego', 'bola_caos': 'caos',
    'flecha_lunar': 'lunar', 'ataque_natural': 'natural', 'golpe_sombra': 'sombra', 'flecha_naga': 'flecha_fria', 'flecha_bifurcada': 'flecha_fria', 'llave': 'llave',
    'bola_lava': 'bola_fuego', 'bomba_acido': 'acido', 'espiral_muerte': 'espiral', 'martillo_justicia': 'martillo', 'martillo_tormenta': 'martillo',
    'golpe_escudo': 'defensa', 'granada': 'granada', 'levantar_muertos': 'animar', 'maldicion': 'maldicion', 'rabia_berserker': 'rabia', 'fusion_sombria': 'fusion',
    'abolir_magia': 'abolir', 'luz_sagrada': 'luz', 'nova_sagrada': 'luz', 'escudo_divino': 'escudo_divino', 'resurreccion': 'resurreccion', 'pacto_muerte': 'pacto',
    'animar_muertos': 'animar', 'ventisca': 'ventisca', 'elemental_agua': 'elemental', 'tele_masivo': 'teletransporte', 'atronar': 'atronar', 'avatar': 'avatar',
    'ataque_llamas': 'llamas', 'llamas_viles': 'llamas', 'destierro': 'destierro', 'sifon': 'sifon', 'fenix': 'llamas', 'imagen_reflejada': 'imagen',
    'viento_veloz': 'viento_veloz', 'torbellino': 'torbellino', 'torbellino_llamas': 'torbellino', 'grito_libertad': 'avatar', 'cadena_relampagos': 'relampago',
    'espiritu_lobo': 'lobos', 'terremoto': 'terremoto', 'onda_choque': 'onda_choque', 'pisoton': 'atronar', 'reencarnacion': 'reencarnacion', 'ola_curativa': 'ola_curativa',
    'maleficio': 'maleficio', 'guardias_serpiente': 'guardia_serp', 'gran_vudu': 'gran_vudu', 'nova_escarcha': 'nova_escarcha', 'ritual_oscuro': 'ritual',
    'muerte_descomposicion': 'descomposicion', 'enjambre_carronero': 'enjambre', 'sueno': 'sueno', 'infernal': 'infernal', 'empalar': 'empalar', 'escarabajos': 'animar',
    'langostas': 'langostas', 'lamento': 'silencio', 'silencio': 'silencio', 'encanto': 'encanto', 'quemadura_mana': 'quemadura_mana', 'metamorfosis': 'metamorfosis',
    'buho': 'lunar', 'lluvia_estrellas': 'estrellas', 'raices': 'raices', 'fuerza_naturaleza': 'naturaleza', 'tranquilidad': 'tranquilidad', 'abanico': 'abanico',
    'parpadeo': 'parpadeo', 'venganza': 'portal', 'tornado': 'tornado', 'nube_ebria': 'nube_ebria', 'aliento_fuego': 'aliento', 'division': 'pandas', 'oso': 'lobos',
    'puercoespin': 'lobos', 'halcon': 'lobos', 'estampida': 'estampida', 'lluvia_fuego': 'lluvia_fuego', 'aullido_terror': 'aullido', 'portal_condenatorio': 'portal',
    'cohetes': 'cohetes', 'fabrica': 'fabrica', 'robo_goblin': 'robo', 'quemar_alma': 'quemar_alma', 'engendro_lava': 'lava', 'volcan': 'volcan', 'niebla_curativa': 'niebla',
    'furia_quimica': 'furia_quimica', 'transmutar': 'transmutar', 'balido': 'oveja', 'rebano': 'oveja', 'polimorfia': 'polimorfia',
    # 0.4: unidades nuevas, héroes de campaña y la Legión
    'espada_caballero': 'corte', 'carga_caballero': 'avatar', 'rayo_sagrado': 'luz', 'sanar': 'ola_curativa', 'misil_hechicera': 'arcano',
    'ralentizar': 'maldicion', 'polimorfia_h': 'polimorfia', 'martillo_grifo': 'martillo', 'espada_incursor': 'corte', 'red': 'raices',
    'rayo_chaman': 'rayo', 'ansia_sangre': 'furia_quimica', 'golpe_tauren': 'golpe', 'lanza_wyvern': 'lanza', 'cuchilla_abom': 'tajo_hacha',
    'rayo_banshee': 'oscuro', 'maldicion_banshee': 'maldicion', 'concha_antimagia': 'abolir', 'telarana_disparo': 'veneno', 'telarana': 'raices',
    'enterrarse': 'terremoto', 'garra_gargola': 'garra', 'forma_piedra': 'metamorfosis', 'guja_lunar': 'lunar', 'zarpazo': 'garra',
    'rejuvenecer': 'tranquilidad', 'forma_oso': 'metamorfosis', 'rayo_talon': 'natural', 'ciclon': 'tornado', 'fuego_feerico': 'abolir',
    'forma_cuervo_d': 'metamorfosis', 'puno_gigante': 'golpe', 'mofa': 'atronar', 'martillo_uther': 'golpe', 'lanza_garithos': 'corte',
    'carga_garithos': 'avatar', 'grito_garithos': 'avatar', 'refuerzos': 'portal', 'ojo_arcano': 'arcano', 'explosion_arcana': 'teletransporte',
    'forma_cuervo': 'metamorfosis', 'portal_oscuro': 'portal', 'explosion_vil': 'llamas', 'hoja_akama': 'corte', 'paso_sombrio': 'viento_veloz',
    'abanico_sombras': 'abanico', 'espiritus_ashtongue': 'animar', 'arco_shandris': 'flecha', 'flecha_buscadora': 'flecha_fuego',
    'lluvia_flechas': 'flecha', 'fuego_vil_kj': 'caos', 'nova_sombria': 'silencio', 'legion_ardiente': 'infernal', 'tridente': 'tajo_hacha',
    'golpe_destructor': 'onda_choque', 'furia_destructor': 'avatar', 'garra_profanador': 'garra', 'dedo_muerte': 'espiral', 'tormenta_fuego': 'lluvia_fuego',
}

meta = {'musica': {}, 'sfx': {}, 'hab': HAB, 'voces': {}, 'muertes': {}}
print('música…')
for k, l in MUSICA.items():
    out = []
    for n in l:
        p = buscar(n)
        if p and ogg(p, os.path.join(SAL, 'musica', n[:-4] + '.ogg'), True): out.append('musica/' + n[:-4] + '.ogg')
    meta['musica'][k] = out
print('efectos…')
for k, l in SFX.items():
    out = []
    for n in l:
        p = buscar(n)
        if p and ogg(p, os.path.join(SAL, 'sfx', n[:-4] + '.ogg')): out.append('sfx/' + n[:-4] + '.ogg')
    meta['sfx'][k] = out
# ── voces y muertes por personaje/enemigo (carpeta del modelo) ──
print('voces…')
src = open(LISTA_JS, encoding='utf-8').read()
for id_, ruta in re.findall(r"(\w+): \['([^']+\.mdx)'", src):
    carpeta = os.path.dirname(ruta).lower()
    voz = {}
    cands = sorted(r for r in rutas if r.endswith('.wav') and (os.path.dirname(r) == carpeta or os.path.dirname(r) == '_locales/eses.w3mod/' + carpeta))
    for r in cands:
        b = os.path.basename(r)
        cat = ('listo' if 'ready' in b else 'ataque' if 'yesattack' in b else 'grito' if 'warcry' in b else 'muerte' if 'death' in b and 'what' not in b else
               'que' if 'what' in b else 'si' if re.search(r'yes\d', b) else 'enfado' if 'pissed' in b else None)
        if not cat: continue
        lim = {'listo': 1, 'ataque': 3, 'grito': 1, 'muerte': 1, 'que': 2, 'si': 2, 'enfado': 3}[cat]
        voz.setdefault(cat, [])
        if len(voz[cat]) >= lim: continue
        dst = os.path.join(SAL, 'voces', id_, os.path.basename(r)[:-4] + '.ogg')
        if ogg(rutas[r], dst): voz[cat].append('voces/' + id_ + '/' + os.path.basename(dst))
    if voz.get('muerte'): meta['muertes'][id_] = voz.pop('muerte')
    if voz: meta['voces'][id_] = voz
open(os.path.join(WWW, 'js/audio-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/audio.py: música, efectos y voces originales de Warcraft III (Opus)\nconst AUDIO_META = ' + json.dumps(meta, ensure_ascii=False) + ';\n')
tam = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(SAL) for f in fs)
print('listo:', len(meta['musica']), 'pistas de música,', len(meta['sfx']), 'efectos,', len(meta['voces']), 'personajes con voz,', len(meta['muertes']), 'muertes ·', round(tam / 1e6, 1), 'MB')
