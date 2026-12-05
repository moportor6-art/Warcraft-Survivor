// Vuelca los archivos conocidos de los MPQ de StarCraft a /home/claude/scdata/<mpq>/<ruta>
import {abrir,ORDEN,leer,tbl} from './storm.mjs';
import fs from 'fs'; import path from 'path';
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {abrir:abrirMdx}=require('./mpq.cjs');const MDX={};let fallos=0,storm=0;
const OUT='/home/claude/scdata';
const nombres=new Set();
const base=['arr\\units.dat','arr\\flingy.dat','arr\\sprites.dat','arr\\images.dat','arr\\images.tbl','arr\\weapons.dat','arr\\upgrades.dat','arr\\techdata.dat','arr\\sfxdata.dat','arr\\sfxdata.tbl','arr\\portdata.dat','arr\\portdata.tbl','arr\\mapdata.dat','arr\\mapdata.tbl','arr\\orders.dat','scripts\\iscript.bin','rez\\stat_txt.tbl','game\\tunit.pcx','game\\tminimap.pcx','game\\tselect.pcx','game\\icons.grp','unit\\cmdbtns\\cmdicons.grp','unit\\cmdbtns\\ticon.pcx','game\\tfontgam.pcx','font\\font16.fnt','font\\font10.fnt','font\\font14.fnt','font\\font8.fnt','font\\font16x.fnt','font\\font32.fnt','font\\font50.fnt'];
for(const ts of ['badlands','platform','install','ashworld','jungle','desert','ice','twilight'])for(const e of ['cv5','vf4','vx4','vr4','wpe','vx4ex','grp','dddata.bin'])nombres.add('tileset\\'+ts+'.'+e);
for(const ts of ['badlands','platform','install','ashworld','jungle','desert','ice','twilight'])for(const e of ['ofire.pcx','gfire.pcx','bfire.pcx','bexpl.pcx','trans50.pcx','red.pcx','green.pcx','dark.pcx','shift.pcx'])nombres.add('tileset\\'+ts+'\\'+e);
base.forEach(n=>nombres.add(n));
for(const t of ['arr\\images.tbl']){const b=await leer(t);for(const s of tbl(b)) if(s) nombres.add('unit\\'+s);}
{const b=await leer('arr\\sfxdata.tbl');for(const s of tbl(b)) if(s) nombres.add('sound\\'+s);}
// portdata.tbl no se descifra bien; los retratos se buscan aparte
const extra=fs.existsSync('nombres.txt')?fs.readFileSync('nombres.txt','latin1').split(/\r?\n/).filter(Boolean):[];
extra.forEach(n=>nombres.add(n));
// listfile del parche
{const m=await abrir('Patch_Rt.mpq');const f=m.openFile('(listfile)');const t=Buffer.from(f.read()).toString('latin1');f.close();t.split(/\r?\n/).filter(Boolean).forEach(n=>nombres.add(n));}
let tot=0;const por={};
for(const n of ORDEN){const m=await abrir(n);por[n]=0;
 for(const nm of nombres){ if(!m.hasFile(nm))continue; try{if(!MDX[n])MDX[n]=abrirMdx(n);let d=null;try{const g=MDX[n].get(nm);if(g)d=g.bytes();}catch(e){fallos++;}
  if(!d){const f=m.openFile(nm);d=f.read();f.close();storm++;}
  const p=path.join(OUT,n.replace('.mpq',''),...nm.split('\\'));fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,Buffer.from(d));por[n]++;tot++;}catch(e){console.log('ERR',n,nm,e.message)} } }
console.log(tot,por,'storm',storm,'mdxfallos',fallos);
