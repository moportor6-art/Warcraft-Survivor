# Hornea mapas de campaña de StarCraft: suelo en losetas, rejilla de paso (minilosetas de 8 px),
# objetos (edificios, minerales, doodads) recortados para dibujarlos ordenados con los personajes.
import sys, os, struct, json, base64, math
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import scdat as S
from chk import cargar
import sprite_sc as SS
TS=['badlands','platform','install','ashworld','jungle','desert','ice','twilight']
WWW='/home/claude/warcraft-survivor/app/src/main/assets/www'
G=1.5   # px del juego por px de StarCraft
T=512
def tileset(ts):
    cv5=S.leer(f'tileset/{ts}.cv5');vx4=S.leer(f'tileset/{ts}.vx4');vr4=S.leer(f'tileset/{ts}.vr4');vf4=S.leer(f'tileset/{ts}.vf4')
    pal=S.wpe(ts)
    return cv5,vx4,vr4,vf4,pal
def megaimg(m,vx4,vr4,pal,cache):
    if m in cache: return cache[m]
    im=Image.new('RGB',(32,32));px=im.load()
    for k in range(16):
        w=struct.unpack_from('<H',vx4,m*32+k*2)[0];vr=w>>1;fl=w&1
        bx=(k%4)*8;by=(k//4)*8;o=vr*64
        for y in range(8):
            for x in range(8):
                c=vr4[o+y*8+(7-x if fl else x)];px[bx+x,by+y]=pal[c]
    cache[m]=im;return im
E=SS.ESC   # 2 con el Remastered (losetas y objetos HD)
_hdts={}
def megahd(ts,m):
    """loseta HD del Remastered (HD2/TileSet/<ts>.dds.vr4: una imagen de 64×64 por megaloseta)"""
    if ts not in _hdts:
        import io
        nombre={'ashworld':'AshWorld','jungle':'Jungle','desert':'Desert','ice':'Ice','twilight':'Twilight'}.get(ts,ts)
        d=open(os.path.join(SS.HD,'HD2/TileSet',nombre+'.dds.vr4'),'rb').read()
        n=struct.unpack_from('<H',d,4)[0];p=8;fr=[]
        for i in range(n):
            _,w,h,sz=struct.unpack_from('<IHHI',d,p);fr.append((p+12,sz));p+=12+sz
        _hdts[ts]=(d,fr,{},io)
    d,fr,cache,io=_hdts[ts]
    if m not in cache:
        if m>=len(fr): return None
        o,sz=fr[m]; cache[m]=Image.open(io.BytesIO(d[o:o+sz])).convert('RGB').resize((32*E,32*E),Image.LANCZOS)
    return cache[m]
def hornear(id_,ruta,nombre,salida_objs=True):
    s,STR=cargar(ruta)
    W,H=struct.unpack('<HH',s['DIM '][:4]);ts=TS[struct.unpack('<H',s['ERA '][:2])[0]&7]
    cv5,vx4,vr4,vf4,pal=tileset(ts)
    SS.PAL[:]=pal; SS._cache.clear()   # unidades con la paleta del tileset (como en el juego)
    mt=s['MTXM'];tiles=struct.unpack('<%dH'%(len(mt)//2),mt)[:W*H]
    suelo=Image.new('RGB',(W*32*E,H*32*E));cache={}
    gw,gh=W*4,H*4;rej=bytearray(gw*gh)
    for ty in range(H):
        for tx in range(W):
            v=tiles[ty*W+tx];g=v>>4;i=v&15
            o=g*52+20+i*2
            m=struct.unpack_from('<H',cv5,o)[0] if o+2<=len(cv5) else 0
            mh=megahd(ts,m) if E>1 else None
            suelo.paste(mh if mh is not None else (megaimg(m,vx4,vr4,pal,cache).resize((32*E,32*E),Image.NEAREST) if E>1 else megaimg(m,vx4,vr4,pal,cache)),(tx*32*E,ty*32*E))
            for k in range(16):
                f=struct.unpack_from('<H',vf4,m*32+k*2)[0]
                if not (f&1): rej[(ty*4+k//4)*gw+tx*4+k%4]=1
    # dueño humano y punto de inicio
    own=s.get('OWNR',b'\x06'*12)
    u=s.get('UNIT',b'');unids=[]
    for i in range(0,len(u)-35,36):
        sr,x,y,uid,rel,vf,vp,ow=struct.unpack_from('<IHHHHHHB',u,i);unids.append((uid,x,y,ow))
    humanos=[i for i in range(8) if own[i]==6] or [0]
    humano=max(humanos,key=lambda h: sum(1 for x in unids if x[3]==h))
    inicio=None
    for uid,x,y,ow in unids:
        if uid==214 and ow==humano: inicio=(x,y)
    if not inicio:
        pts=[(x,y) for uid,x,y,ow in unids if ow==humano]
        if pts: inicio=(sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts))
        else: inicio=(W*16,H*16)
    # objetos: doodads (THG2) y edificios/minerales colocados
    objs=[];tipos={};imgs=[]
    def tipo_de(clave,fn):
        if clave in tipos: return tipos[clave]
        r=fn()
        if r is None: tipos[clave]=None;return None
        tipos[clave]=len(imgs);imgs.append(r);return tipos[clave]
    def img_sprite(im,color=None,frame=0,ancla_abajo=0):
        W2,H2,fr=SS.grp(im)
        if frame>=len(fr): frame=0
        pal2=SS.paleta(color)
        can=SS.cuadro(im,frame,pal2,SS.sombra_de(im))
        bb=can.getbbox()
        if not bb: return None
        c=can.crop(bb)
        return (c, W2//2-bb[0], H2//2-bb[1])   # imagen, ancla x, ancla y (centro del sprite)
    t2=s.get('THG2',b'')
    for i in range(0,len(t2)-9,10):
        sid,x,y,ow,_,fl=struct.unpack_from('<HHHBBH',t2,i)
        if not (fl&0x1000): continue
        try: im=SS.SP('image',sid)
        except Exception: continue
        if im is None: continue
        k=tipo_de(('s',im),lambda im=im: img_sprite(im))
        if k is not None: objs.append((k,x,y))
    COL=['rojo','azul','turquesa','morado','naranja','cafe','blanco','amarillo']
    for uid,x,y,ow in unids:
        if uid<106 and uid not in (): continue
        if uid in (214,):continue
        if uid>=228: continue
        im=SS.SP('image',SS.F('sprite',SS.U('flingy',uid)))
        if im is None: continue
        color=COL[ow%8] if ow<8 else None
        k=tipo_de(('u',uid,color),lambda im=im,color=color: img_sprite(im,color))
        if k is None: continue
        objs.append((k,x,y))
        # huella sólida (caja de colocación)
        bw,bh=SS.U('caja',uid)
        if bw and bh:
            x0=int((x-bw/2)//8);x1=int((x+bw/2-1)//8);y0=int((y-bh/2)//8);y1=int((y+bh/2-1)//8)
            for yy in range(max(0,y0),min(gh,y1+1)):
                for xx in range(max(0,x0),min(gw,x1+1)): rej[yy*gw+xx]=1
    # bordes del mapa sólidos
    for x in range(gw): rej[x]=rej[(gh-1)*gw+x]=1
    for y in range(gh): rej[y*gw]=rej[y*gw+gw-1]=1
    # punto de inicio: el claro más cercano a la posición inicial (el centro de mando la tapa) en la zona principal
    comp=[-1]*(gw*gh);mejor=-1;mejorN=0;cid=0
    from collections import deque
    for s0 in range(gw*gh):
        if rej[s0] or comp[s0]>=0: continue
        q=deque([s0]);comp[s0]=cid;n=0
        while q:
            c=q.popleft();n+=1;x,y=c%gw,c//gw
            for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if 0<=nx<gw and 0<=ny<gh:
                    k=ny*gw+nx
                    if not rej[k] and comp[k]<0: comp[k]=cid;q.append(k)
        if n>mejorN: mejorN=n;mejor=cid
        cid+=1
    def claro(cx,cy,r=3):
        for yy in range(cy-r,cy+r+1):
            for xx in range(cx-r,cx+r+1):
                if not(0<=xx<gw and 0<=yy<gh) or rej[yy*gw+xx] or comp[yy*gw+xx]!=mejor: return False
        return True
    sx,sy=int(inicio[0]//8),int(inicio[1]//8);best=None;bd=1e9
    for yy in range(gh):
        for xx in range(gw):
            d2=(xx-sx)**2+(yy-sy+6)**2   # mejor un poco por debajo (delante) del edificio
            if d2<bd and claro(xx,yy): bd=d2;best=(xx,yy)
    if best: inicio=(best[0]*8+4,best[1]*8+4)
    # salida
    d=os.path.join(WWW,'assets/mapas',id_);os.makedirs(d,exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d,f))
    nx=math.ceil(W*32*E/T);ny=math.ceil(H*32*E/T)
    for j in range(ny):
        for i in range(nx):
            suelo.crop((i*T,j*T,min(W*32*E,(i+1)*T),min(H*32*E,(j+1)*T))).save(os.path.join(d,f'{i}_{j}.webp'),quality=88,method=6)
    tl=[]
    for k,(c,ax,ay) in enumerate(imgs):
        c.save(os.path.join(d,f'o{k}.webp'),lossless=True,method=6)
        tl.append([c.width,c.height,ax,ay])
    pos=[]
    for k,x,y in objs: pos+= [k,x,y,1/E]
    bits=bytearray((gw*gh+7)//8)
    for i,v in enumerate(rej):
        if v: bits[i>>3]|=1<<(i&7)
    meta={'sc':1,'g':G,'fuente':ruta.split('campaign/')[1],'tileset':ts,'k':E,'hd':1 if E>1 else 0,'T':T,'nx':nx,'ny':ny,'W':W*32,'H':H*32,'ancho':W*32,'alto':H*32,'gw':gw,'gh':gh,'cel':8,'inicio':list(inicio),'proyectada':1,
          'rejilla':base64.b64encode(bytes(bits)).decode(),'objetos':{'tipos':tl,'pos':pos},'nombreOriginal':nombre}
    # vista previa
    pv=suelo.copy()
    for k,x,y in objs:
        c,ax,ay=imgs[k];pv.paste(c,(int(x*E-ax),int(y*E-ay)),c)
    pv.thumbnail((1024,1024));pv.save(f'/tmp/prev_{id_}.png')
    return meta
MISIONES=[
 ('mar_sara','terran/terran01'),('antiga','terran/terran05'),('tarsonis','terran/terran11'),('char','zerg/zerg04'),
 ('aiur','zerg/zerg09'),('shakuras','expprotoss/protoss02'),('braxis','expterran/terran01'),('korhal','expterran/terran04'),('supermente','protoss/protoss10'),('jacobs','terran/terran04'),('omega','expzerg/zerg10')]
if __name__=='__main__':
    sel=sys.argv[1:]
    out={}
    fp=os.environ.get('SC_JSON_MAPAS','/home/claude/sctools/mapas_sc.json')
    if os.path.exists(fp): out=json.load(open(fp))
    for id_,r in MISIONES:
        if sel and id_ not in sel: continue
        m=hornear(id_,f'/home/claude/scdata/Patch_Rt/campaign/{r}/staredit/scenario.chk',r)
        out[id_]=m;print(id_,m['tileset'],m['W'],m['H'],len(m['objetos']['tipos']),len(m['objetos']['pos'])//4)
    json.dump(out,open(fp,'w'))
