# Renderiza unidades de StarCraft a hojas de sprites del formato de ARTE (filas = direcciones)
import sys, os, json, math, struct
from PIL import Image, ImageEnhance
import scdat as S, iscript as I
U=S.units();F=S.flingy();SP=S.sprites();IM=S.images()
ITBL=S.tbl(S.leer('arr/images.tbl'))
PAL=S.wpe('jungle')
_,_,TU,_=S.pcx(S.leer('game/tunit.pcx'))
COLORES=['rojo','azul','turquesa','morado','naranja','cafe','blanco','amarillo']
TICK=42  # ms por cuadro de juego en velocidad "Más rápida"
# ── StarCraft Remastered: SC_HD=<carpeta de datos> usa los .anim HD (×4 del original) en vez de los GRP ──
HD=os.environ.get('SC_HD'); SKIN=os.environ.get('SC_SKIN','')   # SKIN='Carbot' → versión caricatura
ESC=2 if HD else 1   # HD2: texturas a la mitad del HD (×2 del original)
import io as _io
_grp={}
def _anim_hd(im, prof=0, skin=None):
    if skin is None: skin=SKIN
    """cuadros de un .anim del Remastered, llevados a ×ESC del original (HD2: texturas a la mitad; Carbot: su propia escala)"""
    if skin: f=os.path.join(HD,'anim',skin,'main_%03d.anim'%im)
    else: f=os.path.join(HD,'HD2/anim','main_%03d.anim'%im)
    if not os.path.exists(f):   # el Remastered reutiliza la animación de otra imagen (images.rel)
        rel=os.path.join(HD,'images.rel')
        if prof<3 and os.path.exists(rel):
            t,ref=struct.unpack_from('<Ii',open(rel,'rb').read(),im*8)
            if ref>=0 and ref!=im: return _anim_hd(ref,prof+1,skin)
        return _anim_hd(im,prof+1,'') if skin else None   # sin versión Cartooned: la HD normal
    d=open(f,'rb').read()
    nl=struct.unpack_from('<H',d,8)[0]
    p=12+320
    fc,ref,gw,gh,fo=struct.unpack_from('<HHHHI',d,p)
    if fc==0:   # entrada que remite a otra imagen
        return _anim_hd(ref,prof+1,skin) if prof<3 and ref!=0xFFFF else None
    tex=[struct.unpack_from('<IIHH',d,p+12+12*k) for k in range(nl)]
    def textura(k):
        o,sz,w,h=tex[k]
        if not sz: return None
        return Image.open(_io.BytesIO(d[o:o+sz])).convert('RGBA')
    dif=textura(0)
    if dif is None: return None
    tc=textura(2) if nl>2 else None
    crudos=[struct.unpack_from('<HHhhHHI',d,fo+16*i) for i in range(fc)]
    r=max(1,round(max(c[0]+c[4] for c in crudos)/dif.width))   # coordenadas / textura (HD2 = 2)
    sw=S.grp(S.leer('unit/'+ITBL[IM('grp',im)-1]))[0]
    t=sw*ESC/gw            # coordenadas → ×ESC del original
    fr=[]
    for tx,ty,xo,yo,w,h,_ in crudos:
        caja=(tx//r,ty//r,(tx+w)//r,(ty+h)//r)
        W2,H2=max(1,round(w*t)),max(1,round(h*t))
        rgba=np.array(dif.crop(caja).resize((W2,H2),Image.LANCZOS))
        m=np.array(tc.crop(caja).resize((W2,H2),Image.LANCZOS))[...,0] if tc is not None else None
        fr.append((round(xo*t),round(yo*t),W2,H2,rgba,m,'hd'))
    return (round(gw*t),round(gh*t),fr)
def grp(im):
    if im not in _grp:
        g=_anim_hd(im) if HD else None
        if g is None:
            g=S.grp(S.leer('unit/'+ITBL[IM('grp',im)-1]))
            if HD:   # sin versión HD: el original agrandado
                g=_sd_a_hd(g)
        _grp[im]=g
    return _grp[im]
def _sd_a_hd(g):
    W,H,fr=g; out=[]
    for f in fr:
        xo,yo,w,h,img,m=f
        out.append((xo*ESC,yo*ESC,w*ESC,h*ESC,('sd',w,h,img,m),None,'sdhd'))
    return (W*ESC,H*ESC,out)
def lo(idx):
    """lee un archivo .lo? (desplazamientos por cuadro) por índice de images.tbl"""
    if not idx: return None
    b=S.leer('unit/'+ITBL[idx-1])
    if not b: return None
    n,cap=struct.unpack_from('<II',b,0)
    out=[]
    for f in range(n):
        o=struct.unpack_from('<I',b,8+4*f)[0]
        out.append([struct.unpack_from('<bb',b,o+2*k) for k in range(cap)])
    return out
def paleta(color):
    p=list(PAL)
    if color is not None:
        k=COLORES.index(color) if isinstance(color,str) else color
        for j in range(8): p[8+j]=PAL[TU[0][k*8+j]]
    return p
import numpy as np
_cache={}
def capa_rgba(im,f,pal,clave):
    """frame f de la imagen como RGBA (PIL) del tamaño W×H del GRP; se guarda en caché"""
    k=(im,f,clave)
    if k in _cache: return _cache[k]
    W,H,fr=grp(im)
    out=np.zeros((H,W,4),np.uint8)
    if f<len(fr) and len(fr[f])==7:   # cuadro HD (o SD agrandado)
        xo,yo,w,h,img,m,tipo=fr[f]
        if tipo=='sdhd':
            _,sw,sh,sidx,smsk=img
            idx=np.frombuffer(bytes(sidx),np.uint8).reshape(sh,sw); msk=np.frombuffer(bytes(smsk),np.uint8).reshape(sh,sw).astype(bool)
            rgb=np.array(pal,np.uint8)[idx]; a=np.where(msk,255,0).astype(np.uint8)
            px=np.dstack([rgb,a]); rgba=np.array(Image.fromarray(px,'RGBA').resize((w,h),Image.NEAREST)); m=None
        else: rgba=img.copy()
        dib=IM('dibujo',im)
        if m is not None:   # color del jugador: la máscara tiñe el difuso
            tc=np.array(pal[8+3],np.float32); mk=(m.astype(np.float32)/255)[...,None]
            lum=rgba[...,:3].astype(np.float32).max(axis=2,keepdims=True)
            rgba[...,:3]=np.clip(rgba[...,:3]*(1-mk)+lum*tc/255*1.25*mk,0,255).astype(np.uint8)
        if dib==10: rgba[...,:3]=0; rgba[...,3]=(rgba[...,3].astype(np.int32)*110//255).astype(np.uint8)
        elif dib==9:
            lum=rgba[...,:3].max(axis=2).astype(np.int32); rgba[...,3]=np.minimum(rgba[...,3],np.minimum(255,lum*13//10)).astype(np.uint8)
        x0,y0=max(0,xo),max(0,yo); x1,y1=min(W,xo+w),min(H,yo+h)
        if x1>x0 and y1>y0: out[y0:y1,x0:x1]=rgba[y0-yo:y1-yo,x0-xo:x1-xo]
    elif f<len(fr):
        xo,yo,w,h,img,m=fr[f]
        idx=np.frombuffer(bytes(img),np.uint8).reshape(h,w); msk=np.frombuffer(bytes(m),np.uint8).reshape(h,w).astype(bool)
        P=np.array(pal,np.uint8)
        rgb=P[idx]
        dib=IM('dibujo',im)
        a=np.where(msk,255,0).astype(np.uint8)
        if dib==10: rgb[:]=0; a=np.where(msk,110,0).astype(np.uint8)
        elif dib==9:
            lum=rgb.max(axis=2).astype(np.int32)
            a=np.where(msk&(lum>=20),np.minimum(255,lum*13//10),0).astype(np.uint8)
        out[yo:yo+h,xo:xo+w,:3]=rgb; out[yo:yo+h,xo:xo+w,3]=a
    r=Image.fromarray(out,'RGBA'); _cache[k]=r; return r
def cuadro(im,f,pal,sombra=None,can=None,cx=None,cy=None):
    """Dibuja el frame f de la imagen im sobre 'can' con su centro en (cx,cy). Devuelve el lienzo."""
    W,H,fr=grp(im)
    if can is None: can=Image.new('RGBA',(W,H),(0,0,0,0)); cx,cy=W//2,H//2
    clave=id(pal) if not isinstance(pal,tuple) else pal
    clave=tuple(map(tuple,pal[8:16]))
    if sombra is not None:
        sw,sh,_=grp(sombra[0])
        s=capa_rgba(sombra[0],f,pal,clave)
        tmp=Image.new('RGBA',can.size,(0,0,0,0));tmp.paste(s,(cx-sw//2+sombra[1]*ESC,cy-sh//2+sombra[2]*ESC))
        # la sombra no oscurece lo ya dibujado
        can.alpha_composite(Image.composite(Image.new('RGBA',can.size,(0,0,0,0)),tmp,can.getchannel('A').point(lambda v:255 if v else 0)))
    c=capa_rgba(im,f,pal,clave)
    can.alpha_composite(c,(cx-W//2,cy-H//2)) if (cx-W//2>=0 and cy-H//2>=0) else can.paste(c,(cx-W//2,cy-H//2),c)
    return can
def sombra_de(im):
    cab=I.cabecera(IM('iscript',im))
    if 'Init' not in cab: return None
    _,ev,_=I.simular(cab['Init'])
    for n,a,_ in ev:
        if n=='imgul' and IM('dibujo',a[0])==10: return (a[0],a[1],a[2])
    return None
DIRS9=[16,14,12,10,8,6,4,2,0]
def render_anim(capas_por_cuadro, giros, d1, pal, sombra_im=None, tinte=None):
    """capas_por_cuadro: lista (por cuadro) de listas de capas (im, frame, dx, dy, girar). Devuelve (filas de lienzos, bbox)"""
    filas=DIRS9 if (giros and not d1) else [None]
    M=300 if ESC==1 else 220*ESC
    celdas=[];x0=y0=10**9;x1=y1=-10**9
    for d in filas:
        fila=[]
        for capas in capas_por_cuadro:
            can=Image.new('RGBA',(M,M),(0,0,0,0))
            for k,(im,f,dx,dy,gira) in enumerate(capas):
                fr=f+(d if (d is not None and gira) else 0)
                ddx,ddy=dx,dy
                if callable(dx): ddx,ddy=dx(fr)
                ddx,ddy=ddx*ESC,(ddy or 0)*ESC
                sb=sombra_de(im) if k==0 and sombra_im is not False else None
                cuadro(im,fr,pal,sb,can,M//2+ddx,M//2+ddy)
            if tinte: can=teñir(can,tinte)
            bb=can.getbbox()
            if bb: x0=min(x0,bb[0]-M//2);y0=min(y0,bb[1]-M//2);x1=max(x1,bb[2]-M//2);y1=max(y1,bb[3]-M//2)
            fila.append(can)
        celdas.append(fila)
    return celdas,(x0,y0,x1,y1),M
def teñir(can,t):
    r0,g0,b0,f=t
    a=np.array(can).astype(np.float32); l=(a[...,0]*0.3+a[...,1]*0.59+a[...,2]*0.11)[...,None]
    m=(a[...,3:4]>0)&(a[...,3:4]!=110)
    nuevo=np.clip(a[...,:3]*(1-f)+l*np.array([r0,g0,b0])/255*f*1.4,0,255)
    a[...,:3]=np.where(m,nuevo,a[...,:3]); return Image.fromarray(a.astype(np.uint8),'RGBA')
def _teñir_viejo(can,t):
    r0,g0,b0,f=t
    px=can.load()
    for y in range(can.height):
        for x in range(can.width):
            r,g,b,a=px[x,y]
            if a>0 and a!=110:
                l=(r*0.3+g*0.59+b*0.11)
                px[x,y]=(int(r*(1-f)+l*r0/255*f*1.4),int(g*(1-f)+l*g0/255*f*1.4),int(b*(1-f)+l*b0/255*f*1.4),a) if True else 0
                px[x,y]=tuple(min(255,v) for v in px[x,y][:3])+(a,)
    return can
def guardar_hoja(salida,k,nombre,celdas,bb,M,ticks,ancla,d1):
    x0,y0,x1,y1=bb
    fw=x1-x0;fh=y1-y0;n=len(celdas[0])
    out=Image.new('RGBA',(fw*n,fh*len(celdas)),(0,0,0,0))
    for r,fila in enumerate(celdas):
        for c,can in enumerate(fila):
            out.paste(can.crop((M//2+x0,M//2+y0,M//2+x1,M//2+y1)),(c*fw,r*fh))
    fn=f'a{k}.webp'
    red=1
    if red>1:
        fw2,fh2=fw//red,fh//red
        out2=Image.new('RGBA',(fw2*n,fh2*len(celdas)),(0,0,0,0))
        for r in range(len(celdas)):
            for c in range(n): out2.paste(out.crop((c*fw,r*fh,c*fw+fw2*red,r*fh+fh2*red)).resize((fw2,fh2),Image.LANCZOS),(c*fw2,r*fh2))
        out=out2
    out.save(os.path.join(salida,fn),quality=90,method=3) if ESC>1 else out.save(os.path.join(salida,fn),lossless=True,quality=100,method=6)
    dur=max(1,sum(ticks))*TICK
    m={'f':fn,'w':fw//red,'h':fh//red,'ox':-x0//red,'oy':(-y0+ancla*ESC)//red,'n':n,'dur':int(dur)}
    if d1: m['d1']=1
    return m
