# Voces en español, muertes y efectos de StarCraft → assets/audio/sc/*.ogg ; escribe /home/claude/sctools/audio_sc.json
import sys, os, json, subprocess
sys.path.insert(0,os.path.dirname(__file__))
import scdat as S, iscript as I
from sprite_sc import U, IM, SP, F
import looks_sc as L
WWW='/home/claude/warcraft-survivor/app/src/main/assets/www'
SAL=os.path.join(WWW,'assets/audio/sc')
sf=S.sfx(); T=S.tbl(S.leer('arr/sfxdata.tbl'))
def nombre(i):
    a=sf('arch',i) if i else None
    return T[a-1] if a else None
hechos={}
def ogg(i):
    n=nombre(i)
    if not n: return None
    if n in hechos: return hechos[n]
    src=S.ruta('sound/'+n)
    if not src: return None
    rel='sc/'+n.replace('\\','_').lower().replace('.wav','.ogg')
    dst=os.path.join(WWW,'assets/audio',rel)
    os.makedirs(os.path.dirname(dst),exist_ok=True)
    if not os.path.exists(dst):
        r=subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-c:a','libopus','-b:a','40k','-ac','1',dst])
        if r.returncode: return None
    hechos[n]=rel; return rel
def rango(a,b): return [x for x in (ogg(i) for i in range(a,b+1)) if x] if a and b and b>=a else []
# quién habla por quién (héroes sin voces propias)
VOZ_UNIDAD={'aldaris':67,'stukov':100,'stukov_inf':100,'mengsk':27,'dugalle':102,'raszagal':98,'kukulza':43,'torrasque':39,'cazador_asesino':38,
            'el_devorador':37,'yggdrasill':42,'matriarca':45,'mojo':70,'gantrithor':72,'warbringer':83,'danimoth':71,'norad':12,'hyperion':12,'gui_montag':32,
            'alan_schezar':3,'tom_kazansky':8,'tassadar_arconte':68,'fenix_dragon':78,'duran_plagado':104}
def eventos_snd(im,anims):
    out=[]
    cab=I.cabecera(IM('iscript',im))
    for n in anims:
        if n not in cab: continue
        _,ev,_=I.simular(cab[n])
        for nm,a,_ in ev:
            if nm=='playsnd': out.append(a[0])
            elif nm=='playsndrand': out+=a[0]
            elif nm=='playsndbtwn': out+=list(range(a[0],a[1]+1))
            elif nm=='attackmelee': out+=a[0]
    return out
voces={};muertes={};ataques={}
for look,spec in L.LOOKS.items():
    if spec.get('fx'): continue
    uid=VOZ_UNIDAD.get(look,spec.get('u'))
    if uid is None: continue
    v={}
    if uid<106:
        r=U('snd_ready',uid)
        if r: v['listo']=rango(r,r)
        v['si']=rango(U('snd_yes0',uid),U('snd_yes1',uid))
        v['enfado']=rango(U('snd_piss0',uid),U('snd_piss1',uid))
    v['que']=rango(U('snd_what0',uid),U('snd_what1',uid))
    v={k:x for k,x in v.items() if x}
    if v and not look.startswith(('z_','t_','p_')): voces[look]=v
    im=spec.get('im') or SP('image',F('sprite',U('flingy',spec['u'])))
    m=[x for x in (ogg(i) for i in eventos_snd(im,['Death'])) if x]
    if not m:   # la muerte la dibuja otra imagen
        cab=I.cabecera(IM('iscript',im))
        if 'Death' in cab:
            for nm,a,_ in I.simular(cab['Death'])[1]:
                if nm in('imgol','sprol','lowsprul'):
                    im2=a[0] if nm=='imgol' else SP('image',a[0])
                    m=[x for x in (ogg(i) for i in eventos_snd(im2,['Init','Death'])) if x]
                    if m: break
    if m: muertes[look]=m
    at=[x for x in (ogg(i) for i in eventos_snd(im,['GndAttkInit','AirAttkInit','GndAttkRpt','CastSpell'])) if x]
    if at: ataques[look]=sorted(set(at))
json.dump({'voces':voces,'muertes':muertes,'ataques':ataques},open('/home/claude/sctools/audio_sc.json','w'),indent=0)
print(len(voces),len(muertes),len(ataques),len(hechos))
