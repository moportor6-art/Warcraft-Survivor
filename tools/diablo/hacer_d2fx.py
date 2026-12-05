"""Proyectiles, auras y efectos de Diablo II → assets/sprites/<look>/a0.webp + js/diablo-fx-datos.js (SPRITES_META)
Cada DCC suelto se pasa con d2fx (mismas filas que d2sprite: S, SE, E, NE, N, NW, W, SW).
La mezcla sale de missiles.txt / overlay.txt (Trans ≠ 0 → aditiva: el juego los dibuja con 'lighter', como el original)
y la velocidad de AnimSpeed / AnimRate (16 = 25 cuadros por segundo).
uso: python3 tools/diablo/hacer_d2fx.py <www> <raíz1,raíz2,…> <d2fx> [looks,…]
"""
import json, os, subprocess, sys
from PIL import Image

WWW, RAIZ, BIN = sys.argv[1:4]
RAICES = RAIZ.split(',')
# look: (carpeta, archivo, direcciones)  ·  direcciones 1 = efecto que no gira
FX = {
    # ── proyectiles ──
    'm2_flecha': ('missiles', 'arrow', 16), 'm2_flecha_fuego': ('missiles', 'firearrow', 16), 'm2_flecha_hielo': ('missiles', 'icearrow', 16),
    'm2_jabalina': ('missiles', 'javelin', 16), 'm2_jabalina_rayo': ('missiles', 'lightningjavelin', 16), 'm2_pilum': ('missiles', 'pilum', 16),
    'm2_bola_fuego': ('missiles', 'fireball', 16), 'm2_rayo': ('missiles', 'lightningbolt', 16), 'm2_carga': ('missiles', 'chargedbolt', 1),
    'm2_lanza_hueso': ('missiles', 'bonespear', 16), 'm2_espiritu_hueso': ('missiles', 'bonespirit', 16), 'm2_orbe': ('missiles', 'iceorb', 1),
    'm2_martillo': ('missiles', 'blessedhammer', 1), 'm2_rayo_sagrado': ('missiles', 'holyboltmissile', 16), 'm2_meteoro': ('missiles', 'meteor', 1),
    'm2_tornado': ('missiles', 'expansion/tornado', 1), 'm2_daga': ('missiles', 'missiledagger', 16), 'm2_veneno': ('missiles', 'poisonnova', 16),
    'm2_hielo': ('missiles', 'icebolt', 16), 'm2_centinela': ('missiles', 'expansion/deathsentrymissile', 16), 'm2_estrella': ('missiles', 'expansion/throwingstarmissile', 16),
    'm2_roca': ('missiles', 'expansion/armageddon_rock', 1), 'm2_lava': ('missiles', 'expansion/volcano_rock', 1), 'm2_nube_veneno': ('missiles', 'poisonsmokepuff', 1),
    # ── explosiones y efectos de área ──
    'fx2_fuego_expl': ('overlays', 'fireexplode', 1), 'fx2_flecha_expl': ('missiles', 'firearrowexplode2', 1), 'fx2_hielo_expl': ('missiles', 'iceorbexplode', 1),
    'fx2_congelar': ('missiles', 'freezeexplodecenter', 1), 'fx2_nova': ('missiles', 'electricnova', 16), 'fx2_nova_hielo': ('missiles', 'frostnova', 16),
    'fx2_nova_veneno': ('missiles', 'poisonnova', 16), 'fx2_ventisca': ('missiles', 'icestormfallvar01', 1), 'fx2_ventisca_imp': ('missiles', 'icestormimpactvar01', 1),
    'fx2_meteoro': ('missiles', 'meteorlavaburst2', 1), 'fx2_fuego_suelo': ('missiles', 'groundfiremedium', 1), 'fx2_fuego_grande': ('missiles', 'groundfirebig', 1),
    'fx2_cadaver': ('missiles', 'corpseexplodeguts', 1), 'fx2_teleport': ('overlays', 'teleport', 1), 'fx2_grito': ('missiles', 'warcryshockwave', 1),
    'fx2_fisura': ('missiles', 'expansion/eruption_crack', 1), 'fx2_volcan': ('missiles', 'expansion/volcano_fire', 1), 'fx2_armagedon': ('missiles', 'expansion/armageddon_fire', 1),
    'fx2_rayo_cielo': ('missiles', 'lightningstrike', 1), 'fx2_estatico': ('missiles', 'expansion/shockfield', 1), 'fx2_onda': ('missiles', 'expansion/shockwave', 16),
    'fx2_maldicion': ('missiles', 'cursecast', 1), 'fx2_zona_maldita': ('missiles', 'cursearea', 1), 'fx2_huracan': ('missiles', 'expansion/hurricane_swoosh', 1),
    'fx2_chispa': ('missiles', 'explosionspark', 1), 'fx2_golpe_rayo': ('overlays', 'shockhitsm', 1), 'fx2_golpe_fuego': ('overlays', 'firehit', 1),
    'fx2_golpe_hielo': ('overlays', 'sricehit', 1), 'fx2_sagrado_golpe': ('overlays', 'holyshockhit', 1), 'fx2_fenix': ('overlays', 'expansion/tiger_strike_a', 1),
    'fx2_puno_fuego': ('overlays', 'expansion/fire_overlay_a', 1), 'fx2_trueno': ('overlays', 'expansion/cobra_strike_a', 1), 'fx2_revivir': ('overlays', 'brraisedeadfront', 1),
    'fx2_aparecer': ('overlays', 'expansion/shadowappear', 1), 'fx2_valquiria': ('overlays', 'valkarieemerge', 1), 'fx2_morph': ('overlays', 'expansion/druidmorph', 1),
    'fx2_lanzar_fuego': ('overlays', 'firecast_for_sorceress', 1), 'fx2_lanzar_rayo': ('overlays', 'lightningcast', 1), 'fx2_lanzar_hielo': ('overlays', 'icecastnew01', 1),
    'fx2_nivel': ('overlays', 'shrineexperience', 1),
    # ── auras y estados (encima del personaje) ──
    'au_poder': ('overlays', 'auramightfront', 1), 'au_santo_choque': ('overlays', 'holyshock_front', 1), 'au_conviccion': ('overlays', 'conviction', 1),
    'au_fanatismo': ('overlays', 'fanatacism_front', 1), 'au_concentracion': ('overlays', 'concentration_front', 1), 'au_meditacion': ('overlays', 'meditation', 1),
    'au_vigor': ('overlays', 'stamina_front', 1), 'au_salvacion': ('overlays', 'auraresistallfront', 1), 'au_resist_fuego': ('overlays', 'auraresistfirefront', 1),
    'au_resist_rayo': ('overlays', 'auraresistlightningback', 1), 'au_resist_frio': ('overlays', 'auraresistcoldback', 1), 'au_oracion': ('overlays', 'auraprayerfront', 1),
    'es_ordenes': ('overlays', 'battleorders', 1), 'es_grito': ('overlays', 'battlecry', 1), 'es_aullido': ('overlays', 'shout', 1), 'es_berserk': ('overlays', 'berserkoverlay', 1),
    'es_frenesi': ('overlays', 'frenzy', 1), 'es_armadura_gel': ('overlays', 'frozenarmor', 1), 'es_escudo_energia': ('overlays', 'manashieldball', 1), 'es_hueso': ('overlays', 'boneshieldfront', 1),
    'es_calidez': ('overlays', 'warmth', 1), 'es_desvanecer': ('overlays', 'expansion/fade', 1), 'es_rafaga': ('overlays', 'expansion/quickness', 1),
    'es_ciclon': ('overlays', 'expansion/cyclonearmorafront', 1), 'es_roble': ('overlays', 'expansion/oak_sage_aura', 1), 'es_lobo': ('overlays', 'expansion/heart_of_wolverine', 1),
    'es_furia': ('overlays', 'expansion/feral_rage_a_front', 1), 'es_maestro': ('overlays', 'expansion/cloakofshadows', 1), 'es_escudo_bendito': ('overlays', 'auradefiancefront', 1),
    'es_carga': ('overlays', 'charge', 1), 'es_encantar': ('overlays', 'fireenchant', 1), 'es_aturdido': ('overlays', 'stun', 1),
    'mal_amplificar': ('overlays', 'curseamplifydamageeffect', 1), 'mal_decrepitud': ('overlays', 'cursedecrepifyeffect', 1), 'mal_debilitar': ('overlays', 'curseweakeneffect', 1),
    'mal_doncella': ('overlays', 'curseironmaideneffect', 1),
}
if len(sys.argv) > 4: FX = {k: v for k, v in FX.items() if k in sys.argv[4].split(',')}

def tabla(rel, col_nom, col_trans, col_vel):
    for r in RAICES:
        p = os.path.join(r, rel)
        if os.path.exists(p):
            out = {}
            for i, l in enumerate(open(p, encoding='latin1')):
                c = l.rstrip('\r\n').split('\t')
                if i == 0 or len(c) <= max(col_nom, col_trans, col_vel) or not c[col_nom]: continue
                out.setdefault(c[col_nom].lower(), (c[col_trans], c[col_vel]))
            return out
    return {}
MIS = tabla('data/global/excel/missiles.txt', 15, 40, 17)
OVL = tabla('data/global/excel/overlay.txt', 1, 17, 15)
def buscar(rel):
    for r in RAICES:
        p = os.path.join(r, rel)
        if os.path.exists(p): return p
PAL = buscar('data/global/palette/units/pal.dat')

def js_cargar(p):
    if not os.path.exists(p): return {}
    s = open(p, encoding='utf-8').read(); i = s.index('{'); return json.loads(s[i:s.rindex('}') + 1])
SAL = os.path.join(WWW, 'js/diablo-fx-datos.js')
META = js_cargar(SAL)
for look, (carp, arch, nd) in FX.items():
    src = buscar('data/global/%s/%s.dcc' % (carp, arch))
    if not src: print('  falta', look, arch); continue
    tmp = '/tmp/_d2fx.png'
    r = subprocess.run([BIN, '-dcc', src, '-pal', PAL, '-dirs', str(nd), '-sal', tmp], capture_output=True, text=True)
    if r.returncode: print('  ', look, 'NO:', r.stderr.strip()[:120]); continue
    j = json.loads(r.stdout.strip().splitlines()[-1])
    nombre = os.path.basename(arch).lower()
    trans, vel = (MIS if carp == 'missiles' else OVL).get(nombre, ('1', '16'))
    try: fps = 25 * int(vel) / 16
    except ValueError: fps = 25
    fps = max(8, min(50, fps or 25))
    d = os.path.join(WWW, 'assets/sprites', look); os.makedirs(d, exist_ok=True)
    Image.open(tmp).save(os.path.join(d, 'a0.webp'), 'WEBP', lossless=True, quality=100, method=4)
    m = {'dirs': j['dirs'], 'esc': 1, 'anims': {'Stand': {'f': 'a0.webp', 'w': j['w'], 'h': j['h'], 'ox': j['ox'], 'oy': j['oy'], 'n': j['n'], 'dur': round(j['n'] / fps * 1000)}}}
    if j['dirs'] > 1: m['vuelta'] = 1
    if trans not in ('0', ''): m['luz'] = 1
    META[look] = m
    print(look, j['dirs'], 'dirs', j['n'], 'cuadros', 'aditivo' if m.get('luz') else 'normal')
open(SAL, 'w', encoding='utf-8').write('// Generado por tools/diablo/hacer_d2fx.py: proyectiles, auras y efectos de Diablo II\nObject.assign(SPRITES_META, ' + json.dumps(META, separators=(',', ':')) + ');\n')
