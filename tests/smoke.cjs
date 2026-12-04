// Prueba automática del juego (sin internet): menú → preparar → partida con cada personaje,
// todas sus habilidades al máximo, definitiva, destinos, cofres, jefes de cada mapa y final.
// Falla (y GitHub no publica la APK) si hay errores de JS, archivos que faltan o peticiones a internet.
// uso: node tests/smoke.cjs [carpeta www] [carpeta de capturas]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.resolve(process.argv[2] || 'app/src/main/assets/www'), SHOTS = process.argv[3] || '';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', md: 'text/plain' };
const fail = [];
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WWW, p);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { fail.push('falta ' + p); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', main);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const exe = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find(p => fs.existsSync(p));
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => fail.push('JS: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') fail.push('consola: ' + m.text()); });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : (fail.push('internet: ' + r.request().url()), r.abort())));
  const shot = async n => SHOTS && (fs.mkdirSync(SHOTS, { recursive: true }), await page.screenshot({ path: path.join(SHOTS, n + '.png') }));
  await page.goto(base); await sleep(800); await shot('1-menu');
  await page.click('#btn-jugar'); await sleep(300);
  if (!(await page.evaluate(() => document.getElementById('preparar').style.display === 'flex'))) fail.push('no abrió Preparar');
  await shot('2-preparar');
  await page.click('#prep-jugar'); await sleep(1500);
  if (!(await page.evaluate(() => G && G.pj === 'soldado' && G.en.length > 0))) fail.push('no empezó la partida');
  await shot('3-partida');
  // cada personaje: todas sus habilidades al máximo + objetos, contra una horda, 2.5 s; luego la definitiva
  const ids = await page.evaluate(() => Object.keys(PJ));
  for (const id of ids) {
    const r = await page.evaluate(async id => {
      document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
      nuevaPartida(id, 0, 'normal'); UI.pantalla(null);
      const p = G.p, d = PJ[id];
      for (const k of d.kit) { const h = p.habs.find(h => h.id === k); if (h) h.lvl = 5; else p.habs.push({ id: k, lvl: 5, t: 0.1 }); }
      if (d.ult) p.ult = { id: d.ult, lvl: 3, carga: 1 };
      p.objs = { garras: 3, orbe_fuego: 2, cuerno: 3 }; recalcular();
      p.vida = p.vidaMax = 99999;
      for (let i = 0; i < 40; i++) generarEnemigo(null, p.x + (Math.random() - 0.5) * 300, p.y + (Math.random() - 0.5) * 240);
      G.colaSubidas = 0;
      await new Promise(r => setTimeout(r, 2500));
      const k1 = G.kills;
      G.modal = null; G.pausa = false;
      if (p.ult) { p.ult.carga = 1; lanzarUlt(); }
      await new Promise(r => setTimeout(r, 1200));
      return { kills: k1, kills2: G.kills, cargaUsada: !p.ult || p.ult.carga < 1 || H[p.ult.id].t === 'reencarnar' };
    }, id);
    if (!r.kills) fail.push(id + ': no derrotó a nadie con su kit');
    if (!r.cargaUsada) fail.push(id + ': la definitiva no se lanzó');
  }
  await shot('4-kit');
  // destinos: cada opción de cada héroe (y su etapa 2)
  const dest = await page.evaluate(async () => {
    const out = []; AJ.cine = false;   // aquí se prueban los cambios; las cinemáticas, más abajo
    for (const [id, d] of Object.entries(PJ)) {
      if (!d.destino) continue;
      for (const op of d.destino.opciones) {
        nuevaPartida(id, 0, 'normal'); UI.pantalla(null);
        G.p.vida = G.p.vidaMax = 99999; G.p.nivel = 10;
        aplicarDestino(op);
        if (d.destino.etapa2 && d.destino.etapa2.de === op.id) { G.p.nivel = 20; revisarDestino(); }
        for (let i = 0; i < 25; i++) generarEnemigo(null, G.p.x + (Math.random() - 0.5) * 300, G.p.y + (Math.random() - 0.5) * 240);
        // todas las opciones de subida deben ser válidas
        for (let i = 0; i < 12; i++) { const ops = opcionesSubida(); if (!ops.length) out.push(id + ': sin opciones'); aplicarOpcion(ops[0]); }
        G.p.vida = G.p.vidaMax = 99999;
        await new Promise(r => setTimeout(r, 900));
        out.push(id + '/' + op.id + ':' + G.p.look + ':' + (G.p.etapa));
      }
    }
    AJ.cine = true;
    return out;
  });
  if (dest.length < 10) fail.push('destinos incompletos: ' + dest);
  // cinemáticas: cada escena se juega entera (sin sonido, a paso rápido) sin errores, con sus modelos y audios
  const cines = await page.evaluate(async () => {
    const out = [], sfx = AJ.sfx; AJ.sfx = false;
    for (const id of Object.keys(ESCENAS)) {
      const s = ESCENAS[id], base = s.de ? ESCENAS[s.de] : s;
      for (const a of Object.values(base.actores || {})) if (a.look && !SPRITES_META[a.look]) out.push(id + ': sin modelo ' + a.look);
      for (const p of s.pasos) {
        if (p.voz && !(await fetch('assets/audio/cine/' + p.voz + '.ogg')).ok) out.push(id + ': falta ' + p.voz);
        for (const ac of [...(p.hacer || []), ...(p.en || []).flatMap(e => e.slice(1))]) if (ac[0] === 'look' && !SPRITES_META[ac[2]]) out.push(id + ': sin modelo ' + ac[2]);
      }
      const pj = Object.keys(PJ).find(k => { const d = PJ[k].destino; return d && (d.cine === id || d.cine === s.de || (d.etapa2 && d.etapa2.cine === id)); });
      nuevaPartida(pj, 3, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 99999;
      let fin = false; CINE.reproducir(id, () => { fin = true; });
      for (let i = 0; i < 6000 && !fin; i++) { CINE.actualizar(0.05); if (i % 25 === 0) CINE.dibujar(); }
      if (!fin) out.push(id + ': no terminó');
      if (G.modal) out.push(id + ': quedó la partida en pausa');
    }
    AJ.sfx = sfx;
    return out;
  });
  if (cines.length) fail.push('cinemáticas: ' + cines.join(' · '));
  const nCines = await page.evaluate(() => Object.keys(ESCENAS).length);
  // al llegar a nivel 10 con Arthas: cinemática de Frostmourne y luego la ventana de destino
  const ventana = await page.evaluate(async () => {
    nuevaPartida('arthas', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 99999;
    G.p.nivel = 9; G.p.xp = 0; ganarXp(G.p.xpSig + 1); G.colaSubidas = 0;
    await new Promise(r => setTimeout(r, 1500));
    const cine = CINE.escena === 'arthas' && document.getElementById('cine').classList.contains('ver');
    CINE.saltar();
    await new Promise(r => setTimeout(r, 300));
    return cine && document.getElementById('destino').style.display === 'flex' && document.querySelectorAll('#destino-ops .carta').length === 2;
  });
  if (!ventana) fail.push('no apareció la cinemática o la ventana de destino de Arthas');
  await shot('5-destino');
  await page.evaluate(() => document.querySelectorAll('#destino-ops .carta')[1].click());
  await sleep(1200);
  await shot('5b-cinematica');
  if (!(await page.evaluate(() => CINE.escena === 'arthas_muerte'))) fail.push('no empezó la cinemática de Frostmourne');
  await page.evaluate(() => CINE.saltar());
  await sleep(300);
  if (!(await page.evaluate(() => G.p.destino === 'muerte' && G.p.look === 'arthas_dk' && !G.modal))) fail.push('Arthas no se volvió Caballero de la Muerte');
  // subida de nivel con ventana de cartas
  const sub = await page.evaluate(async () => { G.colaSubidas = 1; await new Promise(r => setTimeout(r, 300)); const n = document.querySelectorAll('#cartas .carta').length; document.querySelector('#cartas .carta').click(); return n; });
  if (sub < 3) fail.push('la subida de nivel no mostró 3 cartas');
  await shot('6-dk');
  // jefes de todos los mapas y cofre
  const jefes = await page.evaluate(async () => {
    const out = [];
    for (let m = 0; m < MAPAS.length; m++) {
      nuevaPartida('muradin', m, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 999999;
      for (const [, id] of MAPAS[m].jefes) {
        const e = generarJefe(id); e.patT = 0;
        for (let i = 0; i < 4; i++) { e.patT = 0; await new Promise(r => setTimeout(r, 250)); }
        e.vida = 1; golpear(e, 10, { crit: false });
        out.push(id + ':' + (e.vida <= 0));
      }
      G.modal = null; G.pausa = false;
    }
    return out;
  });
  if (jefes.some(j => j.endsWith('false'))) fail.push('jefes: ' + jefes);
  // la Legión: vencer a Mannoroth, Archimonde y Kil'jaeden (jefe secreto de Hyjal al minuto 20) los desbloquea
  const legion = await page.evaluate(async () => {
    for (const id of ['mannoroth_j', 'archimonde_j', 'kiljaeden_j']) delete PERFIL.pjs[id];
    const out = [];
    nuevaPartida('muradin', MAPAS.findIndex(m => m.id === 'hyjal'), 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e7;
    G.extra = true; G.gano = true; G.t = 20 * 60 + 1; for (const [m, id] of G.mapa.jefes) G.jefesVistos[id + m] = true;
    await new Promise(r => setTimeout(r, 400));
    const kj = G.en.find(e => e.jefe === 'kiljaeden');
    out.push('kj:' + !!kj);
    if (kj) { kj.vida = 1; golpear(kj, 1e9, { crit: false }); }
    for (const id of ['mannoroth', 'archimonde']) { const e = generarJefe(id); e.vida = 1; golpear(e, 1e9, { crit: false }); }
    G.modal = null; G.pausa = false;
    out.push(['mannoroth_j', 'archimonde_j', 'kiljaeden_j'].map(pjDesbloqueado).join(','));
    return out.join(' ');
  });
  if (legion !== 'kj:true true,true,true') fail.push('legión: ' + legion);
  // Fase 2: maleficio (rana) y polimorfia (oveja) de verdad, ovejas que explotan, dificultad y Sheep Tag
  const f2 = await page.evaluate(async () => {
    const out = [];
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('rokhan', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e6;
    const e = generarEnemigo('ogro', G.p.x + 60, G.p.y);
    golpear(e, 1, { poli: 'rana', dur: 2 }); out.push('rana:' + (e.poli > 0 && e.poliF === 'rana'));
    const x0 = e.x; await new Promise(r => setTimeout(r, 600)); out.push('deambula:' + (e.x !== x0 || e.poli > 0));
    G.ovejas.push({ critter: true, x: G.p.x + 100, y: G.p.y, r: 10, ang: 0, toques: 0, t: 0, quieta: 0 });
    const ov = G.ovejas[G.ovejas.length - 1]; for (let i = 0; i < 7; i++) tocarOveja(ov);
    out.push('bum:' + !!ov.bum);
    PERFIL.dif = 'mitico'; nuevaPartida('soldado', 0, 'normal'); UI.pantalla(null); out.push('mitico:' + (G.difM > 2)); PERFIL.dif = 'normal';
    nuevaPartida('soldado', 0, 'sheeptag'); UI.pantalla(null);
    out.push('oveja:' + (G.p.look === 'oveja' && G.p.vidaMax === 3));
    G.p.ult.carga = 1; lanzarUlt(); out.push('granja:' + G.granjas.length);
    await new Promise(r => setTimeout(r, 1500));
    out.push('lobos:' + (G.en.length > 0));
    G.p.inmune = 0; danarJugador(5); out.push('vidas:' + G.p.vida);
    G.t = SHEEPTAG.duracion + 1; await new Promise(r => setTimeout(r, 400)); out.push('gana:' + (G.fin && G.gano));
    return out.join(' ');
  });
  if (f2 !== 'rana:true deambula:true bum:true mitico:true oveja:true granja:1 lobos:true vidas:2 gana:true') fail.push('fase 2: ' + f2);
  await shot('7b-sheeptag');
  // Fase 3: rejilla proyectada y objetos de cada mapa, íconos, efectos, proyectiles y órbitas originales
  const f3 = await page.evaluate(async () => {
    const out = [];
    for (const m of MAPAS) { const M = MAPAS_META[m.id]; if (!M || !M.proyectada) out.push(m.id + ': rejilla sin proyectar'); if (!M || !M.objetos || !M.objetos.pos.length) out.push(m.id + ': sin objetos'); }
    for (const t of [FX_MISIL, FX_AREA, FX_NOVA, FX_ORBITA]) for (const v of Object.values(t)) { const id = Array.isArray(v) ? v[0] : v; if (!SPRITES_META[id]) out.push('sin sprite ' + id); }
    for (const k of Object.keys(H)) if (!ICONOS.hab[k]) out.push('sin ícono ' + k);
    for (const f of [ICO.archivo('hab', 'ventisca'), ICO.archivo('obj', 'botas'), 'assets/ui/borde_menu.png', 'assets/fuentes/FRIZQT__.TTF']) if (!(await fetch(f)).ok) out.push('falta ' + f);
    nuevaPartida('muradin', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e6;
    for (let i = 0; i < 10; i++) generarEnemigo(null, G.p.x + (Math.random() - 0.5) * 200, G.p.y + (Math.random() - 0.5) * 150);
    usar({ id: 'atronar', lvl: 1 }); if (!G.fx.some(f => f.tipo === 'spr' && f.look === 'fx_atronar')) out.push('atronar sin efecto');
    const vis = MAPA.objetos(G.cam.x - 600, G.cam.y - 400, 1200, 800, []); if (!vis.length) out.push('no se ven objetos del mapa');
    return out;
  });
  if (f3.length) fail.push('fase 3: ' + f3.slice(0, 12).join(' · '));
  await sleep(600);
  await shot('7-jefe');
  // el jefe final termina la partida con victoria
  const vic = await page.evaluate(async () => {
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('soldado', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 99999;
    const e = generarJefe('hogger'); e.vida = 1; golpear(e, 10, { crit: false });
    G.modal = null; G.pausa = false;
    await new Promise(r => setTimeout(r, 3200));
    const ventana = document.getElementById('victoria').style.display === 'flex';
    document.getElementById('vic-fin').click();
    await new Promise(r => setTimeout(r, 200));
    return ventana && G.fin && document.getElementById('fin').style.display === 'flex' && PERFIL.ganados.lordaeron && mapaDesbloqueado(1);
  });
  if (!vic) fail.push('ganar al jefe final no dio la victoria ni abrió el siguiente mapa');
  // seguir luchando → la Oveja Rancia al minuto 30; vencerla desbloquea a la Oveja
  const ov = await page.evaluate(async () => {
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('muradin', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e7;
    G.gano = true; G.extra = true; G.t = MINUTO_OVEJA * 60 + 1; for (const [m, id] of G.mapa.jefes) G.jefesVistos[id + m] = true;
    await new Promise(r => setTimeout(r, 400));
    const o = G.en.find(e => e.oveja);
    if (!o) return 'no apareció';
    o.def = 0;
    for (const pt of ['balido', 'explosion', 'embestida', 'invocar']) { o.pat = [pt]; o.patT = 0; await new Promise(r => setTimeout(r, 300)); }
    golpear(o, o.vidaMax * 0.5, { crit: false }); await new Promise(r => setTimeout(r, 200));
    golpear(o, o.vidaMax * 0.3, { crit: false }); await new Promise(r => setTimeout(r, 200));
    const furia = o.furia;
    o.vida = 1; golpear(o, 1e9, { crit: false });
    for (let i = 0; i < 30 && !G.fin; i++) { G.colaSubidas = 0; if (G.modal === 'subida' || G.modal === 'cofre') { document.getElementById(G.modal).style.display = 'none'; G.pausa = false; G.modal = null; } await new Promise(r => setTimeout(r, 250)); }
    return [furia, PERFIL.pjs.oveja === true, G.fin].join(',');
  });
  if (ov !== 'true,true,true') fail.push('oveja rancia: ' + ov);
  // la Oveja como personaje: kit, definitiva (polimorfia) y destino
  const ovj = await page.evaluate(async () => {
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('oveja', 2, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e6;
    for (const k of PJ.oveja.kit) if (!G.p.habs.find(h => h.id === k)) G.p.habs.push({ id: k, lvl: 3, t: 0.1 });
    for (let i = 0; i < 30; i++) generarEnemigo(null, G.p.x + (Math.random() - 0.5) * 300, G.p.y + (Math.random() - 0.5) * 200);
    await new Promise(r => setTimeout(r, 1500));
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none')); G.pausa = false; G.modal = null; G.colaSubidas = 0;
    for (let i = 0; i < 10; i++) generarEnemigo(null, G.p.x + (Math.random() - 0.5) * 200, G.p.y + (Math.random() - 0.5) * 150);
    G.p.ult = { id: 'polimorfia', lvl: 1, carga: 1 }; lanzarUlt();
    const poli = G.en.filter(e => e.poli > 0).length;
    G.p.nivel = 10; revisarDestino();
    return [poli > 0, G.p.crece > 1.4, G.kills > 0].join(',');
  });
  if (ovj !== 'true,true,true') fail.push('personaje oveja: ' + ovj);
  await shot('8-victoria');
  // derrota + altar + opciones
  const otras = await page.evaluate(async () => {
    UI.menu(); document.getElementById('btn-altar').click(); await new Promise(r => setTimeout(r, 100));
    const a = document.querySelectorAll('.mejora').length;
    document.getElementById('altar-volver').click(); document.getElementById('btn-opciones').click(); await new Promise(r => setTimeout(r, 100));
    const o = document.getElementById('opciones').style.display === 'flex';
    document.getElementById('op-volver').click();
    nuevaPartida('jaina', 1, 'infinito'); UI.pantalla(null);
    G.t = DURACION + 400; await new Promise(r => setTimeout(r, 500));
    G.p.vida = 1; G.p.inmune = 0; G.p.st.eva = 0; danarJugador(9999);
    await new Promise(r => setTimeout(r, 200));
    return [a, o, G.fin];
  });
  if (otras[0] !== Object.keys(await page.evaluate(() => MEJORAS)).length || !otras[1] || !otras[2]) fail.push('altar/opciones/derrota: ' + otras);
  await shot('9-fin');
  // rendimiento: horda grande 4 s
  const fps = await page.evaluate(async () => {
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('illidan', 3, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 999999; G.t = 700;
    for (let i = 0; i < 280; i++) generarEnemigo();
    let n = 0; const t0 = performance.now();
    await new Promise(r => { const f = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
    return Math.round(n / 4);
  });
  console.log('FPS con horda (navegador de prueba, sin GPU):', fps);
  await shot('10-horda');
  await b.close(); srv.close();
  if (fail.length) { console.error('FALLÓ:\n' + [...new Set(fail)].join('\n')); process.exit(1); }
  console.log('OK: menú, preparar, ' + ids.length + ' personajes, destinos (' + dest.length + '), cinemáticas (' + nCines + '), jefes (' + jefes.length + '), victoria, derrota, altar y opciones.');
}
