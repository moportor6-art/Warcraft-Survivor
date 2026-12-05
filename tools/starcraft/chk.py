import struct
def secciones(b):
    s={};i=0
    while i+8<=len(b):
        n=b[i:i+4].decode('latin1');l=struct.unpack('<i',b[i+4:i+8])[0];i+=8
        if l<0: continue
        d=b[i:i+l]
        if n in s and n in('MTXM',): s[n]=s[n][:0]+d if False else bytes(s[n][:len(d)])+b'' if False else d  # posteriores sobrescriben
        else: s[n]=d if n not in s else (s[n] if n in('STR ',) else d)
        i+=l
    return s
def strs(d):
    n=struct.unpack('<H',d[:2])[0];r=[]
    for k in range(n):
        o=struct.unpack('<H',d[2+2*k:4+2*k])[0];e=d.find(b'\0',o)
        r.append(d[o:e].decode('latin1') if o<len(d) else '')
    return r
def cargar(p):
    b=open(p,'rb').read();s=secciones(b)
    S=strs(s['STR ']) if 'STR ' in s else []
    return s,S
