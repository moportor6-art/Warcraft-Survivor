// Hornea los mapas de Warcraft III (terreno, decorado y edificios) en losetas webp + rejilla de paso.
// uso: node hacer_mapas.cjs <carpeta www> [id ...]
const { chromium } = require('/home/claude/pw/node_modules/playwright');
const fs = require('fs'), path = require('path'); const srv = require('./servidor.cjs');
const WWW = process.argv[2], SOLO = process.argv.slice(3).filter(a => a !== '--rejilla'), SOLO_REJ = process.argv.includes('--rejilla');
const MAPAS = { lordaeron: 'Campaign/Human01.w3m', stratholme: 'Campaign/Human06.w3m', vallefresno: 'Campaign/Orc07.w3m', rasganorte: 'Campaign/Human09.w3m', hyjal: 'Campaign/NightElf07.w3m',
  // 0.5: más mapas de campaña y de enfrentamiento
  baldios: 'Campaign/Orc02.w3m', templo: 'Maps/(4)LostTemple.w3m', costa_naga: 'Campaign/FrozenThrone/NightElfX01.w3x',
  dalaran: 'Campaign/Undead07.w3m', montana_dragon: 'Maps/(4)DragonMountain.w3m', terrallende: 'Campaign/FrozenThrone/HumanX04.w3x' };
const K = 0.45, T = 512;
srv(8768, async () => {
  const metaF = path.join(WWW, 'js/mapas-datos.js');
  let META = {};
  try { META = JSON.parse(fs.readFileSync(metaF, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch (e) { /* nuevo */ }
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
  for (const id of (SOLO.length ? SOLO : Object.keys(MAPAS))) {
    const t0 = Date.now();
    const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
    p.on('pageerror', e => console.log('[err]', e.message));
    await p.goto('http://127.0.0.1:8768/pag/mapa.html'); await p.waitForFunction(() => window.listo);
    const info = await p.evaluate(u => abrir(u), '/w3/' + MAPAS[id]);
    const r = await p.evaluate(([k, t, s]) => hornear(k, t, s), [K, T, SOLO_REJ]);
    const dir = path.join(WWW, 'assets/mapas', id);
    if (!SOLO_REJ) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
    let kb = 0;
    r.losetas.forEach((d, n) => { const i = n % r.meta.nx, j = (n / r.meta.nx) | 0; const buf = Buffer.from(d.split(',')[1], 'base64'); kb += buf.length / 1024; fs.writeFileSync(path.join(dir, i + '_' + j + '.webp'), buf); });
    if (r.imgsObj) { r.imgsObj.forEach((d, n) => { const buf = Buffer.from(d.split(',')[1], 'base64'); kb += buf.length / 1024; fs.writeFileSync(path.join(dir, 'o' + n + '.webp'), buf); }); }
    if (SOLO_REJ && META[id] && META[id].objetos) r.meta.objetos = META[id].objetos;
    META[id] = Object.assign({ fuente: MAPAS[id] }, r.meta);
    fs.writeFileSync(metaF, '// Generado por tools/hacer_mapas.cjs: mapas de Warcraft III horneados (losetas + rejilla de paso)\nconst MAPAS_META = ' + JSON.stringify(META) + ';\n');
    console.log('✓', id, MAPAS[id], r.meta.nx + 'x' + r.meta.ny, 'losetas', Math.round(kb) + ' KB', 'rejilla', r.meta.gw + 'x' + r.meta.gh, 'doodads', info.doodads, JSON.stringify(r.meta.estad), 'objetos', r.meta.objetos ? r.meta.objetos.tipos.length + ' tipos/' + r.meta.objetos.pos.length / 4 : '-', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    await p.close();
  }
  await b.close(); process.exit(0);
});
