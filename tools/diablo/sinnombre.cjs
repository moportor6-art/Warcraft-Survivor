// Extrae los archivos de un MPQ sin conocer sus nombres: recupera la clave de cada archivo cifrado
// a partir de la tabla de sectores (el primer valor se conoce), descifra y descomprime.
// uso: node sinnombre.cjs <archivo.mpq> <carpeta salida>
const fs = require('fs'), path = require('path');
const M = '/home/claude/pw/node_modules/mdx-m3-viewer/dist/cjs/parsers/mpq/';
const A = require(M + 'archive').default;
const File = require(M + 'file').default;
const [src, out] = process.argv.slice(2);
const a = new A(); const raw = new Uint8Array(fs.readFileSync(src)); a.load(raw, true);
const c = a.c, T = c.cryptTable;
fs.mkdirSync(out, { recursive: true });
const ext = b => {
  const s = Buffer.from(b.subarray(0, 4)).toString('latin1');
  if (s === 'RIFF') return 'wav'; if (s === 'MPQ\x1a') return 'mpq'; if (b[0] === 0x4d && b[1] === 0x5a) return 'exe';
  if (b[0] === 0x74) return 'dcc'; if (s === 'BIK' + String.fromCharCode(b[3])) return 'bik'; if (b[0] === 0x0a && b[1] === 5) return 'pcx';
  if (b[0] === 0x2a || b[0] === 0x2b) return 'txt?'; return 'bin';
};
let ok = 0, mal = 0; const tipos = {};
a.blockTable.entries.forEach((blk, idx) => {
  if (!(blk.flags & 0x80000000) || !blk.normalSize) return;
  const data = raw.slice(a.headerOffset + blk.offset, a.headerOffset + blk.offset + blk.compressedSize);
  const n = Math.ceil(blk.normalSize / a.sectorSize), P0 = (n + 1) * 4;
  let key = null;
  if (blk.flags & 0x10000) {
    const dv = new DataView(data.buffer); const E0 = dv.getUint32(0, true);
    for (let i = 0; i < 256 && key === null; i++) {
      const k = (((E0 ^ P0) >>> 0) - 0xEEEEEEEE - T[0x400 + i]) >>> 0;
      if ((k & 0xff) !== i) continue;
      const t = c.decryptBlock(new Uint32Array(data.buffer.slice(0, 8)), k);
      if (t[0] === P0 && t[1] > P0 && t[1] <= blk.compressedSize) key = (k + 1) >>> 0;
    }
    if (key === null) { mal++; return; }
  }
  try {
    const f = Object.create(File.prototype);
    Object.assign(f, { archive: a, c, block: blk, rawBuffer: data, buffer: null, name: 'x', hash: null });
    // decodificar con nuestra clave
    c.computeFileKey = () => key || 0;
    f.decode();
    const b = f.buffer, e = ext(b);
    tipos[e] = (tipos[e] || 0) + 1;
    fs.writeFileSync(path.join(out, String(idx).padStart(4, '0') + '.' + e), b); ok++;
  } catch (e) { mal++; if (mal < 6) console.log(idx, e.message); }
});
console.log('ok', ok, 'mal', mal, tipos);
