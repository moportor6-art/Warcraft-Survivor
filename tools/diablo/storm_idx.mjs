// Extrae por índice con StormLib (nombres "File00000012.xxx"): sirve para MPQ sin lista de nombres y con wav comprimidos (huffman/ADPCM)
import { FS, MPQ } from '/home/claude/pw/node_modules/@wowserhq/stormjs/dist/index.mjs';
import fs from 'fs'; import path from 'path';
const [src, out] = process.argv.slice(2);
FS.mkdir('/m'); FS.mount(FS.filesystems.NODEFS, { root: path.dirname(path.resolve(src)) }, '/m');
const m = await MPQ.open('/m/' + path.basename(src), 'r');
fs.mkdirSync(out, { recursive: true });
let ok = 0, mal = 0;
for (let i = 0; i < 6000; i++) {
  for (const ext of ['xxx']) {
    const n = 'File' + String(i).padStart(8, '0') + '.' + ext;
    try { if (!m.hasFile(n)) continue; const f = m.openFile(n); const d = Buffer.from(f.read()); f.close(); fs.writeFileSync(path.join(out, String(i).padStart(4, '0') + '.' + (d.subarray(0, 4).toString('latin1') === 'RIFF' ? 'wav' : 'bin')), d); ok++; } catch (e) { mal++; }
  }
}
console.log('ok', ok, 'mal', mal);
