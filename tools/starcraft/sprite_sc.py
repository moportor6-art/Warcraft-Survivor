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
_grp={}
def grp(im):
    if im not in _grp:
        _grp[im]=S.grp(S.leer('unit/'+ITBL[IM('grp',im)-1]))
    return _grp[im]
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
    if f<len(fr):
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
        tmp=Image.new('RGBA',can.size,(0,0,0,0));tmp.paste(s,(cx-sw//2+sombra[1],cy-sh//2+sombra[2]))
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
    M=300
    celdas=[];x0=y0=10**9;x1=y1=-10**9
    for d in filas:
        fila=[]
        for capas in capas_por_cuadro:
            can=Image.new('RGBA',(M,M),(0,0,0,0))
            for k,(im,f,dx,dy,gira) in enumerate(capas):
                fr=f+(d if (d is not None and gira) else 0)
                ddx,ddy=dx,dy
                if callable(dx): ddx,ddy=dx(fr)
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
    fn=f'a{k}.webp'; out.save(os.path.join(salida,fn),lossless=True,quality=100,method=6)
    dur=max(1,sum(ticks))*TICK
    m={'f':fn,'w':fw,'h':fh,'ox':-x0,'oy':-y0+ancla,'n':n,'dur':int(dur)}
    if d1: m['d1']=1
    return m
