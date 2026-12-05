// Vuelca un MPQ con su (listfile) a una carpeta (rutas reales, en minúsculas)
import { FS, MPQ } from '/home/claude/pw/node_modules/@wowserhq/stormjs/dist/index.mjs';
import fs from 'fs'; import path from 'path';
const [src, out] = process.argv.slice(2);
FS.mkdir('/m'); FS.mount(FS.filesystems.NODEFS, { root: path.dirname(path.resolve(src)) }, '/m');
const m = await MPQ.open('/m/' + path.basename(src), 'r');
const f0 = m.openFile('(listfile)'); const lst = Buffer.from(f0.read()).toString('latin1').split(/\r?\n/).filter(Boolean); f0.close();
let ok = 0, mal = 0;
for (const n of lst) {
  try { const f = m.openFile(n); const d = Buffer.from(f.read()); f.close(); const p = path.join(out, ...n.toLowerCase().split('\\')); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); ok++; } catch (e) { mal++; }
}
console.log(src, 'ok', ok, 'mal', mal);
