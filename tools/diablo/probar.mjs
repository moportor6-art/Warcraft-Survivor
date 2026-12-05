// prueba nombres en un MPQ: node probar.mjs <mpq> <lista.txt> <salida>
import { FS, MPQ } from '/home/claude/pw/node_modules/@wowserhq/stormjs/dist/index.mjs';
import fs from 'fs'; import path from 'path';
const [src, lista, out] = process.argv.slice(2);
FS.mkdir('/m'); FS.mount(FS.filesystems.NODEFS, { root: path.dirname(path.resolve(src)) }, '/m');
const m = await MPQ.open('/m/' + path.basename(src), 'r');
let ok = 0;
for (const n of fs.readFileSync(lista, 'latin1').split(/\r?\n/).filter(Boolean)) {
  if (!m.hasFile(n)) continue;
  const p = path.join(out, ...n.toLowerCase().split('\\'));
  if (fs.existsSync(p)) continue;
  try { const f = m.openFile(n); const d = Buffer.from(f.read()); f.close(); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); ok++; } catch (e) {}
}
console.log('encontrados', ok);
