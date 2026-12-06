import struct
from PIL import Image
def abrir(f):
    d=open(f,'rb').read()
    if d[:4]==b'BLP1':
        comp,ab,w,h=struct.unpack('<IIII',d[4:20])
        offs=struct.unpack('<16I',d[28:92]); 
        if comp==1:
            pal=d[156:156+1024]; o=offs[0]; n=w*h
            idx=d[o:o+n]; al=d[o+n:o+n+n] if ab==8 else None
            rgb=bytearray(n*4)
            for i,c in enumerate(idx):
                b,g,r=pal[c*4],pal[c*4+1],pal[c*4+2]
                rgb[i*4]=r;rgb[i*4+1]=g;rgb[i*4+2]=b;rgb[i*4+3]=al[i] if al else 255
            return Image.frombytes('RGBA',(w,h),bytes(rgb))
    im=Image.open(f); im.load(); return im.convert('RGBA')
