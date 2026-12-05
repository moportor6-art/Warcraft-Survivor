# Lectura de datos de StarCraft: dat, tbl, grp, pcx, wpe, iscript
import struct, os, glob
RAIZ='/home/claude/scdata'
ORDEN=['Patch_Rt','BrooDat','StarDat','StarCraft']
_idx=None
def _indice():
    global _idx
    if _idx is None:
        _idx={}
        for a in reversed(ORDEN):
            for p in glob.glob(f'{RAIZ}/{a}/**/*',recursive=True):
                if os.path.isfile(p): _idx[(a,os.path.relpath(p,f'{RAIZ}/{a}').lower())]=p
    return _idx
def ruta(nombre,solo=None):
    n=nombre.replace('\\','/').lower(); ix=_indice()
    for a in ORDEN:
        if solo and a!=solo: continue
        if (a,n) in ix: return ix[(a,n)]
    return None
def leer(nombre,solo=None):
    p=ruta(nombre,solo); return open(p,'rb').read() if p else None
def tbl(b):
    n=struct.unpack_from('<H',b,0)[0]; r=[]
    for i in range(n):
        o=struct.unpack_from('<H',b,2+2*i)[0]; e=b.find(b'\0',o); r.append(b[o:e if e>=0 else len(b)].decode('latin1'))
    return r
class Dat:
    def __init__(s,b,campos):
        s.c={};o=0
        for nombre,fmt,n,ini in campos:
            sz=struct.calcsize('<'+fmt); s.c[nombre]=(ini,[struct.unpack_from('<'+fmt,b,o+i*sz) for i in range(n)]); o+=sz*n
        s.tam=o
    def __call__(s,campo,i):
        ini,v=s.c[campo]; j=i-ini
        if j<0 or j>=len(v): return None
        x=v[j]; return x[0] if len(x)==1 else x
def units():
    U=228;b=leer('arr/units.dat')
    C=[('flingy','B',U,0),('sub1','H',U,0),('sub2','H',U,0),('infest','H',96,106),('constr','I',U,0),('dir','B',U,0),('escudo_on','B',U,0),('escudo','H',U,0),('vida','I',U,0),('elev','B',U,0),('unk','B',U,0),('rango','B',U,0),('aicomp','B',U,0),('aihum','B',U,0),('aiidle','B',U,0),('aiatk','B',U,0),('aiatkmov','B',U,0),('arma_t','B',U,0),('max_t','B',U,0),('arma_a','B',U,0),('max_a','B',U,0),('aiint','B',U,0),('flags','I',U,0),('adq','B',U,0),('vista','B',U,0),('mejora_arm','B',U,0),('tam','B',U,0),('armadura','B',U,0),('clic','B',U,0),('snd_ready','H',106,0),('snd_what0','H',U,0),('snd_what1','H',U,0),('snd_piss0','H',106,0),('snd_piss1','H',106,0),('snd_yes0','H',106,0),('snd_yes1','H',106,0),('caja','HH',U,0),('addon','HH',96,106),('dims','HHHH',U,0),('retrato','H',U,0),('min','H',U,0),('gas','H',U,0),('tiempo','H',U,0),('req','H',U,0),('grupo','B',U,0),('sum_da','B',U,0),('sum_req','B',U,0),('esp_req','B',U,0),('esp_da','B',U,0),('pts_c','H',U,0),('pts_d','H',U,0),('nombre','H',U,0),('bw','B',U,0),('disp','H',U,0)]
    d=Dat(b,C); assert d.tam==len(b),(d.tam,len(b)); return d
def flingy():
    F=209;b=leer('arr/flingy.dat');d=Dat(b,[('sprite','H',F,0),('vel','I',F,0),('acel','H',F,0),('halt','I',F,0),('giro','B',F,0),('x','B',F,0),('mov','B',F,0)]);assert d.tam==len(b);return d
def sprites():
    S=517;b=leer('arr/sprites.dat');d=Dat(b,[('image','H',S,0),('barra','B',387,130),('unk','B',S,0),('vis','B',S,0),('circ','B',387,130),('circy','B',387,130)]);assert d.tam==len(b),(d.tam,len(b));return d
def images():
    I=999;b=leer('arr/images.dat');d=Dat(b,[('grp','I',I,0),('giros','B',I,0),('clic','B',I,0),('full','B',I,0),('cloak','B',I,0),('dibujo','B',I,0),('remap','B',I,0),('iscript','I',I,0),('ol_esc','I',I,0),('ol_atk','I',I,0),('ol_dan','I',I,0),('ol_esp','I',I,0),('ol_pol','I',I,0),('ol_desp','I',I,0)]);assert d.tam==len(b);return d
def weapons():
    W=130;b=leer('arr/weapons.dat');d=Dat(b,[('nombre','H',W,0),('flingy','I',W,0),('x','B',W,0),('obj','H',W,0),('rmin','I',W,0),('rmax','I',W,0),('mejora','B',W,0),('tipo','B',W,0),('comport','B',W,0),('quitar','B',W,0),('expl','B',W,0),('spl1','H',W,0),('spl2','H',W,0),('spl3','H',W,0),('dano','H',W,0),('bono','H',W,0),('cd','B',W,0),('factor','B',W,0),('angulo','B',W,0),('giro','B',W,0),('fwd','B',W,0),('up','B',W,0),('err','H',W,0),('icono','H',W,0)]);assert d.tam==len(b),(d.tam,len(b));return d
def sfx():
    b=leer('arr/sfxdata.dat');n=1144
    d=Dat(b,[('arch','I',n,0),('unk1','B',n,0),('flags','B',n,0),('race','H',n,0),('vol','B',n,0)])
    return d
# ── Paletas ──
def wpe(ts='jungle'):
    b=leer(f'tileset/{ts}.wpe'); return [tuple(b[i*4:i*4+3]) for i in range(256)]
def pcx(b):
    x0,y0,x1,y1=struct.unpack_from('<4H',b,4);w=x1-x0+1;h=y1-y0+1;bpl=struct.unpack_from('<H',b,66)[0]
    out=bytearray();i=128
    while len(out)<bpl*h and i<len(b):
        c=b[i];i+=1
        if c>=0xC0: out+=bytes([b[i]])*(c&0x3F);i+=1
        else: out.append(c)
    px=[out[r*bpl:r*bpl+w] for r in range(h)]
    pal=None
    if len(b)>=769 and b[-769]==12: p=b[-768:];pal=[tuple(p[k*3:k*3+3]) for k in range(256)]
    return w,h,px,pal
# ── GRP ──
def grp(b):
    n,W,H=struct.unpack_from('<3H',b,0);fr=[]
    for k in range(n):
        xo,yo,w,h,off=struct.unpack_from('<4BI',b,6+k*8)
        img=bytearray(w*h);msk=bytearray(w*h)
        for y in range(h):
            p=off+struct.unpack_from('<H',b,off+2*y)[0];x=0
            while x<w:
                c=b[p];p+=1
                if c&0x80: x+=c&0x7F
                elif c&0x40:
                    v=b[p];p+=1;m=c&0x3F
                    for j in range(m):
                        if x+j<w: img[y*w+x+j]=v;msk[y*w+x+j]=1
                    x+=m
                else:
                    for j in range(c):
                        if x+j<w: img[y*w+x+j]=b[p+j];msk[y*w+x+j]=1
                    p+=c;x+=c
        fr.append((xo,yo,w,h,img,msk))
    return W,H,fr
