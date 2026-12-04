"""Lector mínimo de almacenamiento CASC local (Warcraft III 1.31) escrito para este proyecto.
uso: python3 casc.py <carpeta del juego> listar > lista.txt
     python3 casc.py <carpeta del juego> sacar <salida> <patron_regex>
"""
import os, re, struct, sys, zlib

class Casc:
    def __init__(self, raiz):
        self.raiz = raiz
        datos = os.path.join(raiz, 'Data')
        info = open(os.path.join(raiz, '.build.info'), encoding='utf-8').read().splitlines()
        cab = [c.split('!')[0] for c in info[0].split('|')]
        fila = dict(zip(cab, info[1].split('|')))
        bk = fila['Build Key']
        cfg = open(os.path.join(datos, 'config', bk[:2], bk[2:4], bk), encoding='utf-8').read()
        self.cfg = {}
        for l in cfg.splitlines():
            if ' = ' in l:
                k, v = l.split(' = ', 1); self.cfg[k] = v.split()
        self.datos = datos
        self.idx = {}
        # índices locales: por cada cubeta, el de versión más alta
        cubetas = {}
        for f in os.listdir(os.path.join(datos, 'data')):
            if f.endswith('.idx'):
                b, v = int(f[:2], 16), int(f[2:10], 16)
                if b not in cubetas or v > cubetas[b][0]: cubetas[b] = (v, f)
        for _, f in cubetas.values():
            d = open(os.path.join(datos, 'data', f), 'rb').read()
            tam, = struct.unpack_from('<I', d, 0x20)
            for p in range(0x28, 0x28 + tam, 18):
                k = d[p:p + 9]
                hi = d[p + 9]; lo, = struct.unpack_from('>I', d, p + 10)
                arch = (hi << 2) | (lo >> 30); off = lo & 0x3FFFFFFF
                sz, = struct.unpack_from('<I', d, p + 14)
                if k not in self.idx: self.idx[k] = (arch, off, sz)
        self.archivos = {}
        self.encoding = self._leer_encoding(bytes.fromhex(self.cfg['encoding'][1]))

    def leer_ekey(self, ek):
        e = self.idx.get(ek[:9])
        if not e: return None
        arch, off, sz = e
        f = self.archivos.get(arch)
        if not f: f = self.archivos[arch] = open(os.path.join(self.datos, 'data', 'data.%03d' % arch), 'rb')
        f.seek(off + 0x1E)
        return blte(f.read(sz - 0x1E))

    def _leer_encoding(self, ek):
        d = self.leer_ekey(ek)
        assert d[:2] == b'EN'
        ck, ekl = d[3], d[4]
        cpag, = struct.unpack_from('>H', d, 5)
        npag, = struct.unpack_from('>I', d, 9)
        espec, = struct.unpack_from('>I', d, 18)
        p = 22 + espec + npag * 32
        m = {}
        for i in range(npag):
            q, fin = p + i * cpag * 1024, p + (i + 1) * cpag * 1024
            while q + 6 + ck <= fin:
                n = d[q]
                if n == 0: break
                c = d[q + 6:q + 6 + ck]
                m[c] = d[q + 6 + ck:q + 6 + ck + ekl]
                q += 6 + ck + ekl * n
        return m

    def leer_ckey(self, ck):
        ek = self.encoding.get(ck)
        return self.leer_ekey(ek) if ek else None


def blte(d):
    assert d[:4] == b'BLTE', d[:4]
    h, = struct.unpack_from('>I', d, 4)
    out = []
    if h == 0:
        return trozo(d[8:])
    n = int.from_bytes(d[9:12], 'big')
    p, q = 12, h
    for _ in range(n):
        cs, ds = struct.unpack_from('>II', d, p); p += 24
        out.append(trozo(d[q:q + cs])); q += cs
    return b''.join(out)


def trozo(c):
    m = c[:1]
    if m == b'N': return c[1:]
    if m == b'Z': return zlib.decompress(c[1:])
    if m == b'E': return b''   # cifrado: no hay clave, se salta
    raise ValueError('modo BLTE desconocido %r' % m)


if __name__ == '__main__':
    c = Casc(sys.argv[1])
    raiz = c.leer_ckey(bytes.fromhex(c.cfg['root'][0]))
    if sys.argv[2] == 'raiz':
        sys.stdout.buffer.write(raiz[:3000]); sys.exit()
    lineas = raiz.decode('utf-8', 'replace').splitlines()
    ent = []
    for l in lineas:
        partes = l.split('|')
        if len(partes) >= 2 and re.fullmatch(r'[0-9a-f]{32}', partes[1]): ent.append((partes[0], partes[1]))
    if sys.argv[2] == 'listar':
        for n, _ in ent: print(n)
    elif sys.argv[2] == 'sacar':
        sal, pat = sys.argv[3], re.compile(sys.argv[4], re.I)
        ok = mal = 0
        for n, k in ent:
            if not pat.search(n): continue
            d = c.leer_ckey(bytes.fromhex(k))
            if d is None: mal += 1; continue
            r = os.path.join(sal, n.replace(':', '/').replace('\\', '/'))
            os.makedirs(os.path.dirname(r), exist_ok=True)
            open(r, 'wb').write(d); ok += 1
        print('sacados', ok, 'faltan', mal)
