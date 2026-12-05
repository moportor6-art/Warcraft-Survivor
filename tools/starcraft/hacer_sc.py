import sys, os, json
sys.path.insert(0,os.path.dirname(__file__))
import scdat as S, iscript as I
import sprite_sc as SS
from sprite_sc import U,F,SP,IM
SAL=os.environ.get('SC_SAL','/home/claude/warcraft-survivor/app/src/main/assets/www/assets/sprites')
def img_de(uid): return SP('image',F('sprite',U('flingy',uid)))
def frames(im,nombre):
    cab=I.cabecera(IM('iscript',im))
    if nombre not in cab: return [],[]
    c,ev,_=I.simular(cab[nombre]); return c,ev
def construir(spec):
    uid=spec.get('u'); im=spec.get('im') or img_de(uid)
    giros_main=bool(IM('giros',im)); aire=spec.get('aire',False)
    # el Arconte: la energía no gira pero el ser de dentro (overlay) sí → la hoja tiene direcciones
    giros=giros_main or any(IM('giros',o) for o in spec.get('over',[]))
    sub=spec.get('sub')   # unidad torreta
    sub_im=img_de(sub) if sub is not None else None
    lol=SS.lo(IM('ol_esp',im)) if sub_im else None
    def off(fr):
        if not lol or fr>=len(lol): return (0,0)
        return lol[fr][0]
    over=[(o,[x[0] for x in frames(o,'Init')[0]] or [0]) for o in spec.get('over',[])]
    def capas(f,i,d1=False):
        l=[(im,f,0,0,giros_main and not d1)]
        if sub_im is not None and not d1:
            l.append((sub_im,0,(lambda fr,f=f: off(fr)),None,True))
        for o,fs in over: l.append((o,fs[i%len(fs)],0,0,bool(IM('giros',o))))
        return l
    A={}
    if spec.get('fx'):
        c=frames(im,spec.get('isc','Init'))[0]
        if not c: c=[(0,2,0,0)]
        c=[x for x in c if x[0] < len(SS.grp(im)[2]) or giros]
        A['Stand']=([[(im,x[0],0,0,giros)] for x in c],[max(1,x[1]) for x in c],not giros)
        return im,giros,A
    nombres=spec.get('anims') or {}
    def pon(nombre_juego,isc_list,d1=False,filtra=True):
        for n in isc_list:
            c,ev=frames(im,n)
            if filtra: c=[x for x in c if x[1]>0] or c
            if c and (len(c)>1 or nombre_juego=='Stand'):
                A[nombre_juego]=([capas(x[0],i,d1) for i,x in enumerate(c)],[x[1] for x in c],d1); return True
        return False
    pon('Stand',nombres.get('Stand',['Init','Built','WalkingToIdle']))
    if 'Stand' in A and all(len(x)==0 for x in A['Stand'][0]): A.pop('Stand')
    pon('Walk',nombres.get('Walk',['Walking']))
    pon('Attack',nombres.get('Attack',(['AirAttkInit','GndAttkInit'] if aire else ['GndAttkInit','AirAttkInit'])))
    pon('Spell',nombres.get('Spell',['CastSpell']))
    # muerte
    c,ev=frames(im,'Death')
    if c: A['Death']=([[(im,x[0],0,0,False)] for x in c],[x[1] for x in c],True)
    else:
        for n,a,_ in ev:
            if n in ('imgol','sprol','lowsprul','highsprol'):
                im2=a[0] if n=='imgol' else SP('image',a[0])
                c2=frames(im2,'Init')[0]
                if c2:
                    A['Death']=([[(im2,x[0],0,0,False)] for x in c2],[x[1] for x in c2],True);break
    if 'Stand' not in A and 'Walk' in A: A['Stand']=([A['Walk'][0][0]],[60],False)
    for q in spec.get('quitar',()): A.pop(q,None)
    return im,giros,A
def hacer(id_,spec):
    im,giros,A=construir(spec)
    sal=os.path.join(SAL,id_); os.makedirs(sal,exist_ok=True)
    for f in os.listdir(sal): os.remove(os.path.join(sal,f))
    pal=SS.paleta(spec.get('color','azul'))
    ancla=spec.get('ancla')
    if ancla is None:
        uid=spec.get('u')
        ancla=(U('dims',uid)[3]//2) if uid is not None else 0
    meta={}; filas9=False
    for k,(n,(caps,ticks,d1)) in enumerate(A.items()):
        celdas,bb,M=SS.render_anim(caps,giros,d1,pal,tinte=spec.get('tinte'))
        if bb[2]<=bb[0]: continue
        meta[n]=SS.guardar_hoja(sal,k,n,celdas,bb,M,ticks,ancla,d1)
        if not d1 and len(celdas)>1: filas9=True
    out={'dirs':9 if giros else 1,'px':1,'esc':spec.get('esc',3),'anims':meta}
    if SS.ESC>1: out.pop('px'); out['esc']=spec.get('esc',3)/SS.ESC; out['hd']=1   # Remastered: ×2 del original, suavizado
    out['dirs']=9 if (giros or filas9) else 1   # el arconte: la imagen base no gira pero su cuerpo sí
    return out
