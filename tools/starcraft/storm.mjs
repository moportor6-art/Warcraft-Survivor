import { FS, MPQ } from '/home/claude/pw/node_modules/@wowserhq/stormjs/dist/index.mjs';
const RAIZ='/home/claude/sc_raw/Starcraft + Expansion Brood War (En español)';
let montado=false;const abiertos={};
export async function abrir(n){ if(!montado){FS.mkdir('/sc');FS.mount(FS.filesystems.NODEFS,{root:RAIZ},'/sc');montado=true;}
  if(!abiertos[n])abiertos[n]=await MPQ.open('/sc/'+n,'r'); return abiertos[n]; }
export const ORDEN=['Patch_Rt.mpq','BrooDat.mpq','StarDat.mpq','StarCraft.mpq'];
export async function leer(nombre,cual){ for(const n of ORDEN){ if(cual&&n!==cual)continue; const m=await abrir(n);
  if(!m.hasFile(nombre))continue; const f=m.openFile(nombre); const d=f.read(); f.close(); return Buffer.from(d);} return null;}
export function tbl(buf){const n=buf.readUInt16LE(0);const r=[];for(let i=0;i<n;i++){const o=buf.readUInt16LE(2+i*2);let e=o;while(e<buf.length&&buf[e])e++;r.push(buf.slice(o,e).toString('latin1'));}return r;}
