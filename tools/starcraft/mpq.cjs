// Lector MPQ para StarCraft usando el parser de mdx-m3-viewer
const fs=require('fs');
const MpqArchive=require('/home/claude/pw/node_modules/mdx-m3-viewer/dist/cjs/parsers/mpq').default.Archive;
const D='/home/claude/sc_raw/Starcraft + Expansion Brood War (En español)/';
function abrir(n){const a=new MpqArchive();a.load(new Uint8Array(fs.readFileSync(D+n)),true);return a;}
module.exports={abrir,D};
if(require.main===module){
 for(const n of ['StarDat.mpq','BrooDat.mpq','Patch_Rt.mpq','StarCraft.mpq']){
  const a=abrir(n);
  console.log(n,'hash',a.hashTable.entries.length,'block',a.blockTable.entries.length);
  for(const f of ['(listfile)','arr\\units.dat','arr\\images.tbl','rez\\stat_txt.tbl']){
   try{const x=a.get(f);console.log('  ',f,x?x.bytes().length:'-')}catch(e){console.log('  ',f,'ERR',e.message)}
  }
 }
}
