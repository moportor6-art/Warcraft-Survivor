import struct
import scdat as S
NANIM={0:2,1:2,2:4,12:14,13:14,14:16,15:16,20:22,21:22,23:24,24:26,26:28,27:28,28:28,29:28}
ANIMS=['Init','Death','GndAttkInit','AirAttkInit','Unused1','GndAttkRpt','AirAttkRpt','CastSpell','GndAttkToIdle','AirAttkToIdle','Unused2','Walking','WalkingToIdle','SpecialState1','SpecialState2','AlmostBuilt','Built','Landing','LiftOff','IsWorking','WorkingToIdle','WarpIn','Unused3','StarEditInit','Disable','Burrow','UnBurrow','Enable']
# argumentos por opcode: B u8, b s8, H u16, R (lista u8 n + n*u16)
OPS={0:'H',1:'H',2:'b',3:'b',4:'bb',5:'B',6:'BB',7:'H',8:'Hbb',9:'Hbb',0xA:'H',0xB:'H',0xC:'',0xD:'HBB',0xE:'bb',0xF:'Hbb',0x10:'Hbb',0x11:'Hbb',0x12:'H',0x13:'Hbb',0x14:'Hbb',0x15:'HB',0x16:'',0x17:'B',0x18:'H',0x19:'R',0x1A:'HH',0x1B:'',0x1C:'R',0x1D:'',0x1E:'BH',0x1F:'B',0x20:'B',0x21:'',0x22:'B',0x23:'B',0x24:'B',0x25:'B',0x26:'',0x27:'',0x28:'B',0x29:'B',0x2A:'',0x2B:'B',0x2C:'B',0x2D:'',0x2E:'',0x2F:'',0x30:'',0x31:'B',0x32:'',0x33:'',0x34:'B',0x35:'H',0x36:'',0x37:'H',0x38:'B',0x39:'H',0x3A:'HH',0x3B:'HHH',0x3C:'HHH',0x3D:'BB',0x3E:'',0x3F:'H',0x40:'H',0x41:'B',0x42:'Hbb',0x43:'',0x44:''}
NOMBRE={0:'playfram',1:'playframtile',2:'sethorpos',3:'setvertpos',4:'setpos',5:'wait',6:'waitrand',7:'goto',8:'imgol',9:'imgul',0xA:'imgolorig',0xB:'switchul',0xD:'imgoluselo',0xE:'imgulnextid',0xF:'sprol',0x10:'highsprol',0x11:'lowsprul',0x13:'spruluselo',0x14:'sprul',0x15:'sproluselo',0x16:'end',0x17:'setflipstate',0x18:'playsnd',0x19:'playsndrand',0x1A:'playsndbtwn',0x1B:'domissiledmg',0x1C:'attackmelee',0x1D:'followmaingraphic',0x1E:'randcondjmp',0x1F:'turnccwise',0x20:'turncwise',0x21:'turn1cwise',0x22:'turnrand',0x23:'setspawnframe',0x24:'sigorder',0x25:'attackwith',0x26:'attack',0x27:'castspell',0x28:'useweapon',0x29:'move',0x2A:'gotorepeatattk',0x2B:'engframe',0x2C:'engset',0x31:'attkshiftproj',0x34:'setfldirect',0x35:'call',0x36:'return',0x37:'setflspeed',0x39:'pwrupcondjmp',0x3A:'trgtrangecondjmp',0x3B:'trgtarccondjmp',0x3C:'curdirectcondjmp',0x3F:'liftoffcondjmp',0x40:'warpoverlay',0x41:'orderdone',0x42:'grdsprol',0x44:'dogrddamage'}
_B=None;_H=None
def cargar():
    global _B,_H
    if _B is None:
        _B=S.leer('scripts/iscript.bin');_H={}
        o=struct.unpack_from('<H',_B,0)[0]
        while True:
            i,off=struct.unpack_from('<HH',_B,o);o+=4
            if i==0xFFFF: break
            _H[i]=off
    return _B,_H
def cabecera(isc):
    b,H=cargar();off=H[isc]
    assert b[off:off+4]==b'SCPE';t=b[off+4];n=NANIM.get(t,2)
    return {ANIMS[k]:struct.unpack_from('<H',b,off+8+2*k)[0] for k in range(n) if struct.unpack_from('<H',b,off+8+2*k)[0]}
def instr(p):
    b,_=cargar();op=b[p];p+=1;a=[]
    for c in OPS.get(op,''):
        if c=='B': a.append(b[p]);p+=1
        elif c=='b': a.append(struct.unpack_from('<b',b,p)[0]);p+=1
        elif c=='H': a.append(struct.unpack_from('<H',b,p)[0]);p+=2
        elif c=='R':
            n=b[p];p+=1;a.append([struct.unpack_from('<H',b,p+2*k)[0] for k in range(n)]);p+=2*n
    return op,a,p
def simular(p,maxpasos=400):
    """Recorre una animación en línea recta. Devuelve lista de cuadros [(frame,ticks,dx,dy)] y eventos."""
    vis=set();cuad=[];ev=[];pila=[];dx=dy=0;pend=None;bucle=False
    for _ in range(maxpasos):
        if p in vis and not pila: bucle=True;break
        vis.add(p);op,a,q=instr(p)
        if op in (0,1):
            cuad.append([a[0],0,dx,dy])
        elif op==5:
            if cuad: cuad[-1][1]+=a[0]
        elif op==6:
            if cuad: cuad[-1][1]+=(a[0]+a[1])/2
        elif op==2: dx=a[0]
        elif op==3: dy=a[0]
        elif op==4: dx,dy=a
        elif op==7:
            if a[0] in vis: bucle=True;break
            q=a[0]
        elif op==0x35: pila.append(q);q=a[0]
        elif op==0x36:
            if not pila: break
            q=pila.pop()
        elif op in (0x16,0x2A,0x30): break
        else: ev.append((NOMBRE.get(op,hex(op)),a,len(cuad)))
        p=q
    return cuad,ev,bucle
def volcar(isc):
    for n,off in cabecera(isc).items():
        c,e,bu=simular(off);print(' ',n,'loop' if bu else '',[(f,t) for f,t,_,_ in c][:24],e[:8])
