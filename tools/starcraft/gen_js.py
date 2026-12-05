# Junta todo lo generado de StarCraft en js/starcraft-datos.js
import sys,os,json,subprocess
sys.path.insert(0,os.path.dirname(__file__))
import scdat as S
WWW='/home/claude/warcraft-survivor/app/src/main/assets/www'
B='/home/claude/sctools/'
# Remastered (0.10): sprites, mapas y retratos HD; skins Cartooned (Carbot)
def j(n, alt=None):
    for f in (n, alt):
        if f and os.path.exists(B + f): return json.load(open(B + f))
    return {}
spr=j('sprites_sc_hd.json','sprites_sc.json'); spr.update(j('sprites_carbot.json'))
mapas=j('mapas_sc_hd.json','mapas_sc.json'); ico=json.load(open(B+'iconos_sc.json'))
aud=json.load(open(B+'audio_sc.json')); ret=json.load(open(B+'retratos_sc.json')); ret.update(j('retratos_sc_cb.json'))
sf=S.sfx(); T=S.tbl(S.leer('arr/sfxdata.tbl'))
def ogg(i):
    a=sf('arch',i); n=T[a-1] if a else None
    if not n: return None
    src=S.ruta('sound/'+n)
    if not src: return None
    rel='sc/'+n.replace('\\','_').lower().replace('.wav','.ogg'); dst=os.path.join(WWW,'assets/audio',rel)
    if not os.path.exists(dst):
        os.makedirs(os.path.dirname(dst),exist_ok=True)
        if subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-c:a','libopus','-b:a','40k','-ac','1',dst]).returncode: return None
    return rel
SFX_HAB={'gauss':[69],'gauss_raynor':[69],'estimulantes':[278,279],'lanzallamas':[314,315],'bengala':[1016],'curar_medico':[1018],'rayo_medico':[1016],'granada_frag':[106],
 'minas_arana':[354,355],'c10':[98],'camuflaje':[273],'bloqueo':[240],'nuclear':[84],'canones_gemelos':[70],'hellfire':[81],'canon_arclite':[68],'modo_asedio':[96],
 'laseres_ats':[73],'matriz':[349],'yamato':[178,179],'onda_psi':[350],'garras_kerrigan':[112],'tormenta_psi':[620,621],'enjambre_reina':[922,923],'infestar':[813],
 'espinas_aguja':[59],'kaiser':[891,892,893],'glave':[113],'puas_subterraneas':[1108,1109],'explosion_infestada':[7],'ensnare':[924],'enjambre_tetrico':[922],
 'cuchillas_psi':[662,663],'carga_fanatico':[665],'disruptor':[99],'rayo_psionico':[89],'alucinacion':[618,619],'retroalimentacion':[1061],'cuchillas_warp':[111],
 'sombra_tetrica':[550],'onda_arconte':[100],'canon_neutrones':[1060],'red_disruptora':[1059],'fotones':[86],'antimateria':[80],'golpe_psi':[100],'sacrificio':[7],
 'energia_tetrica':[1061],'campo_estasis':[548],'juicio':[620],'flota':[615],'flota_protoss':[615],'control_mental':[1062],'traicion':[1062],'vortice':[1063],
 'furia_khala':[665],'bombardeo':[85],'garras_zergling':[786],'explosion':[7,8]}
sfx={};hab={}
for h,ids in SFX_HAB.items():
    l=[x for x in (ogg(i) for i in ids) if x]
    if l: sfx['sc_'+h]=l; hab[h]='sc_'+h
# música original del Remastered (tools/starcraft/audio_scr.py la copia a assets/audio/musica/sc)
MUS={"menu_sc": ["musica/sc/title.ogg"], "mar_sara": ["musica/sc/terran1.ogg", "musica/sc/terran2.ogg"], "antiga": ["musica/sc/terran2.ogg", "musica/sc/terran3.ogg"], "tarsonis": ["musica/sc/terran3.ogg", "musica/sc/terran4.ogg"], "char": ["musica/sc/zerg1.ogg", "musica/sc/zerg2.ogg"], "aiur": ["musica/sc/protoss1.ogg", "musica/sc/protoss2.ogg"], "shakuras": ["musica/sc/protoss3.ogg", "musica/sc/protoss2.ogg"], "braxis": ["musica/sc/zerg3.ogg", "musica/sc/terran4.ogg"], "korhal": ["musica/sc/terran4.ogg", "musica/sc/radiofreezerg.ogg"], "supermente": ["musica/sc/zerg4.ogg", "musica/sc/protoss4.ogg"], "jefe_sc": ["musica/sc/protoss4.ogg", "musica/sc/zerg4.ogg", "musica/sc/zerg3.ogg"], "victoria_sc_t": ["musica/sc/tvict.ogg"], "victoria_sc_z": ["musica/sc/zvict.ogg"], "victoria_sc_p": ["musica/sc/pvict.ogg"], "derrota_sc_t": ["musica/sc/tdefeat.ogg"], "derrota_sc_z": ["musica/sc/zdefeat.ogg"], "derrota_sc_p": ["musica/sc/pdefeat.ogg"]}
for k,v in list(spr.items()): v.pop('dirs1',None)
# mapas sin la vista previa
salida='// Generado por tools/starcraft/gen_js.py: sprites, mapas, íconos, voces y retratos originales de StarCraft: Brood War\n'
salida+='Object.assign(SPRITES_META, '+json.dumps(spr,separators=(',',':'))+');\n'
salida+='Object.assign(MAPAS_META, '+json.dumps(mapas,separators=(',',':'))+');\n'
salida+='Object.assign(ICONOS.hab, '+json.dumps(ico['hab'],separators=(',',':'))+'); Object.assign(ICONOS.otros, '+json.dumps(ico['otros'],separators=(',',':'))+');\n'
salida+='Object.assign(AUDIO_META.voces, '+json.dumps(aud['voces'],separators=(',',':'),ensure_ascii=False)+');\n'
salida+='Object.assign(AUDIO_META.muertes, '+json.dumps(aud['muertes'],separators=(',',':'))+');\n'
salida+='Object.assign(AUDIO_META.sfx, '+json.dumps(sfx,separators=(',',':'))+'); Object.assign(AUDIO_META.hab, '+json.dumps(hab,separators=(',',':'))+');\n'
salida+='Object.assign(AUDIO_META.musica, '+json.dumps(MUS,separators=(',',':'))+');\n'
salida+='const RETRATOS_SC = '+json.dumps(ret,separators=(',',':'))+';\n'
open(os.path.join(WWW,'js/starcraft-datos.js'),'w').write(salida)
print(len(salida)//1024,'KB', len(sfx))
