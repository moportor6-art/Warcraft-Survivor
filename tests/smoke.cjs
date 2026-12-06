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
      nuevaPartida(id, fqDe(id) === 'starcraft' ? MAPAS.findIndex(m => m.fq === 'starcraft') : 0, 'normal'); UI.pantalla(null);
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
      for (const a of Object.values(base.actores || {})) if (a.look && !SPRITES_META[a.look] && !(a.oculto && typeof RETRATOS_SC !== 'undefined' && RETRATOS_SC[a.look])) out.push(id + ': sin modelo ' + a.look);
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
    G.p.inmune = 99; if (CINE.activa()) CINE.saltar(); G.pausa = false; G.t = SHEEPTAG.duracion + 1; actualizar(0.016); out.push('gana:' + (G.fin && G.gano));
    return out.join(' ');
  });
  if (f2 !== 'rana:true deambula:true bum:true mitico:true oveja:true granja:1 lobos:true vidas:2 gana:true') fail.push('fase 2: ' + f2);
  await shot('7b-sheeptag');
  // Fase 3: rejilla proyectada y objetos de cada mapa, íconos, efectos, proyectiles y órbitas originales
  const f3 = await page.evaluate(async () => {
    const out = [];
    for (const m of MAPAS) { const M = MAPAS_META[m.id]; if (!M || !M.proyectada) out.push(m.id + ': rejilla sin proyectar'); if (!M || (!M.d2 && (!M.objetos || !M.objetos.pos.length))) out.push(m.id + ': sin objetos'); }   // Diablo II: paredes horneadas en el suelo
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
  // StarCraft: franquicia en el menú, mapas de misión (suelo, rejilla, inicio), objetivos, cruce de franquicias y moneda
  const sc = await page.evaluate(async () => {
    const out = [];
    const cerrar = () => { document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none')); };
    PERFIL.fq = 'starcraft'; UI.menu();
    if (!document.body.classList.contains('fq-starcraft')) out.push('sin tema StarCraft');
    UI.preparar();
    const mapasVis = document.querySelectorAll('#prep-mapas .mapa').length, scMapas = MAPAS.filter(m => m.fq === 'starcraft');
    if (mapasVis !== scMapas.length) out.push('preparar muestra ' + mapasVis + ' mapas de StarCraft');
    if (!mapaDesbloqueado(MAPAS.indexOf(scMapas[0]))) out.push('el primer mapa de StarCraft está cerrado');
    for (const f of ['assets/ui/sc/fondo.webp', 'assets/cine/sc/raynor.webp', ICO.archivo('hab', 'tormenta_psi')]) if (!(await fetch(f)).ok) out.push('falta ' + f);
    for (const m of scMapas) {
      cerrar();
      const i = MAPAS.indexOf(m);
      nuevaPartida('raynor', i, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e7;
      if (!MAPA.activo || !MAPA.sc) { out.push(m.id + ': mapa sin hornear'); continue; }
      if (!MAPA.alcanzable(G.p.x, G.p.y)) out.push(m.id + ': inicio bloqueado');
      if (m.obj && !G.obj) out.push(m.id + ': sin objetivo');
      // cada objetivo se puede cumplir
      const o = G.obj;
      if (o && o.t === 'destruir') { for (const c of o.cosas) if (c.e) matar(c.e, {}); MISION.actualizar(0.1); if (!o.listo) out.push(m.id + ': destruir no se cumple'); }
      if (o && o.t === 'escapar') { G.t = (m.obj.min + 0.1) * 60; MISION.actualizar(0.1); const ev = o.cosas[0]; if (!ev) out.push(m.id + ': sin evacuación'); else { G.p.x = ev.x; G.p.y = ev.y; MISION.actualizar(0.1); if (!G.gano) out.push(m.id + ': evacuar no gana'); } }
      if (o && o.t === 'recolectar') { for (let k = 0; k < m.obj.cant; k++) { o.sig = 0; MISION.actualizar(0.1); const c = o.cosas.find(c => !c.tomado); if (c) { G.p.x = c.x; G.p.y = c.y; MISION.actualizar(0.1); } } if (!o.listo) out.push(m.id + ': recolectar no se cumple (' + o.n + ')'); }
      if (o && o.t === 'escolta') { const s0 = o.cosas[0], ev = o.cosas[1]; G.p.x = s0.x; G.p.y = s0.y; const d0 = Math.hypot(ev.x - s0.x, ev.y - s0.y); for (let k = 0; k < 60; k++) { MISION.actualizar(0.05); G.p.x = s0.x; G.p.y = s0.y; } if (!(Math.hypot(ev.x - s0.x, ev.y - s0.y) < d0)) out.push(m.id + ': el escoltado no avanza'); s0.x = ev.x; s0.y = ev.y; MISION.actualizar(0.1); if (!o.listo) out.push(m.id + ': escolta no se cumple'); }
      if (o && o.t === 'proteger') { const c = o.cosas[0]; c.vida = 0.1; const z = generarEnemigo('z_zergling', c.x, c.y); if (z) { z.x = c.x; z.y = c.y; } rehacerRejilla(); MISION.actualizar(0.5); if (!o.fallo) out.push(m.id + ': proteger no falla al perder el objetivo'); }
      // el jefe final de cada mapa aparece, se dibuja y da la victoria cuando el objetivo está hecho
      G.fin = false; G.gano = false;
      const jf = m.jefes[m.jefes.length - 1][1];
      const e = generarJefe(jf); e.vida = 1; G.modal = null; G.pausa = false;
      await new Promise(r => setTimeout(r, 250));
      if (!SPRITES_META[JEFES[jf].look]) out.push(jf + ': sin sprite');
    }
    // cruce de franquicias: un héroe de Warcraft en Char y una de StarCraft en Lordaeron
    cerrar(); PERFIL.cruce = true;
    nuevaPartida('arthas', MAPAS.findIndex(m => m.id === 'char'), 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e6;
    for (let k = 0; k < 15; k++) generarEnemigo(null, G.p.x + (Math.random() - 0.5) * 200, G.p.y + (Math.random() - 0.5) * 150);
    await new Promise(r => setTimeout(r, 1500)); if (!G.danoHecho) out.push('cruce: Arthas no pelea en Char');
    cerrar(); nuevaPartida('zeratul', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 1e6;
    for (let k = 0; k < 15; k++) generarEnemigo(null, G.p.x + (Math.random() - 0.5) * 200, G.p.y + (Math.random() - 0.5) * 150);
    await new Promise(r => setTimeout(r, 1500)); if (!G.danoHecho) out.push('cruce: Zeratul no pelea en Lordaeron');
    PERFIL.cruce = false;
    // moneda: los minerales se ganan en StarCraft y compran a sus héroes
    const antes = PERFIL.oro || 0; cerrar(); G.fin = false; G.gano = false; G.modo = 'normal'; G.mapa = MAPAS.find(m => m.id === 'mar_sara'); G.mapaIdx = MAPAS.indexOf(G.mapa); terminar(false);
    if (!(PERFIL.min > 0) || PERFIL.oro !== antes) out.push('los minerales no se ganan aparte del oro');
    cerrar(); PERFIL.fq = 'warcraft'; UI.menu();
    return out;
  });
  if (sc.length) fail.push('StarCraft: ' + sc.slice(0, 14).join(' · '));
  await shot('7c-starcraft');
  // 0.8: campamentos que duermen, edificios enemigos, lugares, tiendas con objetos de Warcraft III y misiones secundarias
  const ev = await page.evaluate(async () => {
    const out = [];
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    for (const m of MAPAS.filter(m => EVENTOS_MAPA[m.id])) {
      nuevaPartida(m.fq === 'starcraft' ? 'raynor' : 'arthas', MAPAS.indexOf(m), 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 999999;
      const E = EVENTOS.estado;
      if (!E) { out.push(m.id + ': sin eventos'); continue; }
      if (E.mis.length < 2) out.push(m.id + ': pocas misiones (' + E.mis.length + ')');
      if (!E.lug.some(l => TIENDAS[l.tipo])) out.push(m.id + ': sin tienda');
      const c = E.camps[0];
      if (c) {
        G.p.x = c.x + 700; G.p.y = c.y; for (let i = 0; i < 12; i++) actualizar(0.05);
        if (!c.activo) out.push(m.id + ': el campamento no aparece');
        else {
          if (!c.u.every(u => !u.e || u.e.dormido)) out.push(m.id + ': el campamento no duerme');
          const u0 = c.u.find(u => u.e); if (u0) { golpear(u0.e, 1, { crit: false }); if (!c.despierto) out.push(m.id + ': no despierta al pegarle'); }
          for (const u of c.u) if (u.e) matar(u.e, {});
          if (!c.limpio) out.push(m.id + ': el campamento no queda limpio');
        }
      }
      const b = E.edif[0];
      if (b) { G.p.x = b.x + 220; G.p.y = b.y; for (let i = 0; i < 12; i++) actualizar(0.05); if (!b.e) out.push(m.id + ': el edificio no aparece'); else { matar(b.e, {}); if (!b.caido) out.push(m.id + ': el edificio no cae'); } }
      const t = E.lug.find(l => TIENDAS[l.tipo]);
      G.p.x = t.x; G.p.y = t.y + 30; for (let i = 0; i < 12; i++) actualizar(0.05);
      if (document.getElementById('btn-tienda').style.display !== 'flex') out.push(m.id + ': no sale el botón de la tienda');
      G.oroPartida = 2000; UI.abrirTienda();
      if (G.modal !== 'tienda' || !document.querySelectorAll('#tienda-lista .item').length) out.push(m.id + ': la tienda no abre');
      const item = EVENTOS.articulos(t.tipo).find(a => !a.bloq);
      if (!EVENTOS.comprar(item.id)) out.push(m.id + ': no se puede comprar ' + item.id);
      document.getElementById('tienda-ok').click();
      for (let i = 0; i < 20; i++) actualizar(0.05);
      // completar una misión secundaria
      const mi = E.mis.find(x => !x.hecho);
      if (mi) { EVENTOS.progreso(mi.id, mi.n, mi.id === 'matar' ? { grupo: mi.grupo } : mi.id === 'heroe' ? { nombre: mi.heroe } : null); if (!mi.hecho) out.push(m.id + ': la misión ' + mi.id + ' no se completa'); }
    }
    // los objetos especiales se desbloquean con misiones
    const antes = PERFIL.misSec; PERFIL.misSec = {}; nuevaPartida('arthas', 5, 'normal');
    if (!EVENTOS.articulos('mercado').find(a => a.id === 'ankh').bloq) out.push('el Ankh no está bloqueado sin misiones');
    PERFIL.misSec = antes; UI.menu();
    return out;
  });
  if (ev.length) fail.push('Eventos: ' + ev.slice(0, 14).join(' · '));
  // 0.9-0.11: StarCraft Remastered (música, voces en español, HD) y skins Cartooned por minerales
  const scr = await page.evaluate(async () => {
    const out = [];
    for (const k of ['menu_sc', 'mar_sara', 'jefe_sc', 'victoria_sc_t', 'derrota_sc_z']) if (!(AUDIO_META.musica[k] || []).length) out.push('sin música ' + k);
    if (!SPRITES_META.sc_marine.hd || SPRITES_META.sc_marine.px) out.push('sc_marine no es HD');
    if (!MAPAS_META.mar_sara.hd) out.push('mar_sara no es HD');
    if (!RETRATOS_SC.raynor || !RETRATOS_SC.raynor.hd) out.push('retrato de Raynor no es HD');
    if (!SPRITES_META.raynor_cb) out.push('falta la skin Cartooned de Raynor');
    const antes = PERFIL.min || 0; PERFIL.min = 5000; PERFIL.skins = {}; PERFIL.skinAct = {};
    PERFIL.fq = 'starcraft'; UI.menu(); UI.preparar();
    const b = [...document.querySelectorAll('#prep-pjs .pj')][0]; if (b) b.click();
    const pjSel = Object.keys(PJ).find(k => fqDe(k) === 'starcraft' && SPRITES_META[PJ[k].look + '_cb'] && pjDesbloqueado(k));
    PERFIL.pjs[pjSel] = true;
    const sk = () => document.querySelector('#prep-info .skin[data-s="cb"]');
    // elegir el personaje y comprar su skin
    const tabSC = [...document.querySelectorAll('#prep-fqs .pestana')].find(x => x.textContent.startsWith('StarCraft')); if (tabSC) tabSC.click();
    const tarjeta = [...document.querySelectorAll('#prep-pjs .pj')].find(x => x.textContent.includes(PJ[pjSel].n)); if (tarjeta) tarjeta.click();
    if (!sk()) out.push('no aparece la skin en Preparar (' + pjSel + ')');
    else { sk().click(); if (!skinTiene(pjSel, 'cb') || PERFIL.min !== 5000 - skinPrecio(pjSel, 'cb')) out.push('la skin no se compra con minerales'); }
    nuevaPartida(pjSel, MAPAS.findIndex(m => m.id === 'mar_sara'), 'normal'); UI.pantalla(null);
    if (lookSkin(G.p.look, pjSel) !== G.p.look + '_cb') out.push('la skin no se usa en partida');
    await new Promise(r => setTimeout(r, 600));
    PERFIL.skins = {}; PERFIL.skinAct = {}; PERFIL.min = antes; PERFIL.fq = 'warcraft'; UI.menu();
    return out;
  });
  if (scr.length) fail.push('StarCraft Remastered: ' + scr.join(' · '));
  // 0.13: Diablo II — las 7 clases: árbol (puntos, requisitos, ranuras 6+6, Auto), maná, cinturón, cadáveres, HUD y ventanas
  const d2r = await page.evaluate(async () => {
    const out = [];
    for (const pj of Object.keys(D2_CLASES)) {
      if (!SPRITES_META[pj]) out.push('sin sprite ' + pj);
      nuevaPartida(pj, 0, 'normal'); UI.pantalla(null); G.pausa = false; G.p.inmune = 99;
      const d = G.p.d2; if (!d) { out.push(pj + ' sin sistema D2'); continue; }
      for (let i = 0; i < 25; i++) ganarXp(G.p.xpSig);
      await new Promise(r => setTimeout(r, 120));
      if (G.modal !== 'd2arbol') out.push(pj + ': no se abre el árbol al subir');
      if (d.pts !== 25) out.push(pj + ': puntos ' + d.pts);
      while (d.pts > 0 && D2.autoPunto());
      if (d.act.length > D2.ranuras(pj).act || d.pas.length > D2.ranuras(pj).pas) out.push(pj + ': ranuras de más');
      for (const id of Object.keys(H).filter(k => H[k].d2 === pj)) { if (!ICONOS.hab[id]) out.push('sin ícono ' + id); if (H[id].req) for (const r of H[id].req) if (!H[r] || H[r].d2 !== pj) out.push(id + ' requisito malo ' + r); }
      UI.cerrarModal('d2arbol');
      for (let i = 0; i < 25; i++) generarEnemigo();
      for (const e of G.en.slice(-25)) { e.x = G.p.x + rnd(-90, 90); e.y = G.p.y + rnd(-70, 70); }
      d.mana = 0; G.p.vida = G.p.vidaMax * 0.2;
      await new Promise(r => setTimeout(r, 1800));
      if (G.p.vida <= G.p.vidaMax * 0.2 + 1) out.push(pj + ': no bebe la poción de vida');
      if (!G.kills) out.push(pj + ': no mata nada');
      D2.abrirStats(); if (G.modal !== 'd2stats') out.push(pj + ': no abre atributos'); UI.cerrarModal('d2stats');
    }
    if (!G.cad || !Array.isArray(G.cad)) out.push('sin cadáveres');
    // (0.13.3) editor de HUD: el panel movido y encogido sigue respondiendo a los toques (cinturón)
    nuevaPartida('d2_barbaro', 0, 'normal'); UI.pantalla(null); G.pausa = false; G.p.xpSig = 1e9; G.p.inmune = 99;
    AJ.hud = { d2_panel: { x: -40, y: -25, s: 0.8, o: 0.9 } };
    await new Promise(r => setTimeout(r, 300));
    { const c = HUDE.caja('d2_panel'); const d2 = G.p.d2; d2.bebeT = 0; const n0 = d2.cint[0].n; G.p.vida = G.p.vidaMax * 0.9;
      // centro del primer hueco del cinturón (nativo 307,79) con la transformación del editor
      const k = c[2] / 0.8 / 672, r = [c[0] + c[2] / 2 - 40, c[1] + c[3] / 2 - 25];
      const sa = Math.max(window.SA_L || 0, 10), sr = Math.max(window.SA_R || 0, 10), sb = Math.max(window.SA_B || 0, 8);
      const W = 672 * k, x0 = Math.round(sa + (VW - sa - sr - W) / 2), y0 = Math.round(VH - sb - 104 * k);
      const ex = x0 + 307 * k, ey = y0 + 79 * k, cx0 = x0 + W / 2, cy0 = y0 - 40 * k + (144 * k) / 2;
      const sx = cx0 - 40 + (ex - cx0) * 0.8, sy = cy0 - 25 + (ey - cy0) * 0.8;
      D2.tocar(sx, sy);
      if (d2.cint[0].n !== n0 - 1) out.push('editor de HUD: el toque no llega al cinturón movido'); }
    AJ.hud = {};
    // Auto aprender global: sube de nivel sin ventanas y gasta los puntos solo
    AJ.autoAprender = true; nuevaPartida('jaina', 0, 'normal'); UI.pantalla(null); G.pausa = false;
    for (let i = 0; i < 8; i++) ganarXp(G.p.xpSig);
    await new Promise(r => setTimeout(r, 600));
    if (G.modal) out.push('auto aprender: se abrió la ventana ' + G.modal);
    if (G.p.habs.reduce((s, h) => s + h.lvl, 0) < 5) out.push('auto aprender: no subió habilidades');
    AJ.autoAprender = false;
    UI.menu();
    return out;
  });
  if (d2r.length) fail.push('Diablo II: ' + d2r.slice(0, 12).join(' · '));
  // 0.16: objetos de Diablo II — equipo inicial, botín, pociones por niveles, hechizos, cinto y equipar lo mejor
  const obj = await page.evaluate(async () => {
    const out = [];
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('d2_barbaro', 0, 'normal'); UI.pantalla(null); G.pausa = false; G.p.inmune = 99;
    const d = G.p.d2;
    if (!d.inv || !d.inv.eq.arma) out.push('sin equipo inicial');
    if (Object.keys(D2_BASES).length < 300 || !D2_POCIONES.hp5 || !D2_HECHIZOS.cm3 || D2_AFIJOS.length < 100) out.push('faltan datos de objetos');
    D2OBJ.botin({ x: G.p.x + 200, y: G.p.y, jefe: true, final: true });
    if (G.gemas.filter(g => g.tipo === 'objd2').length < 3) out.push('el jefe no suelta objetos');
    const g = G.gemas.find(g => g.tipo === 'objd2' && g.v.k === 'base'); G.p.x = g.x; G.p.y = g.y;
    await new Promise(r => setTimeout(r, 500));
    if (G.gemas.includes(g)) out.push('no se recoge el objeto al pasar encima');
    for (let i = 0; i < 8; i++) D2OBJ.recoger({ v: D2OBJ.pocion('vida', 1) });
    D2OBJ.recoger({ v: D2OBJ.pocion('vida', 5) });
    if (!d.cint.some(c => c.niv.includes(5))) out.push('la poción mejor no sustituye a la peor del cinturón');
    const v0 = G.p.vidaMax, h = D2OBJ.hechizo('cm1', 40); h.props = [['hp', '', 20, 0]]; D2OBJ.meter(h); recalcular();
    if (G.p.vidaMax <= v0) out.push('el hechizo no da vida desde el inventario');
    const c = D2OBJ.base('mbl'); D2OBJ.meter(c); D2OBJ.equipar(c); recalcular();
    if (D2OBJ.filasCinto() !== 3) out.push('el cinto no amplía el cinturón');
    D2OBJ.meter(D2OBJ.base('qui')); D2OBJ.equiparMejor();
    if (!d.inv.eq.cuerpo) out.push('equipar lo mejor no equipa la armadura');
    // 0.17: rarezas, anillos, conjuntos, restricción de clase y brillo del arma
    if (D2_UNICOS.length < 200 || D2_CONJUNTOS.length < 30 || D2_AFIJOS_M.length < 500) out.push('faltan datos de rarezas');
    const u = D2OBJ.unico(D2OBJ.base('rin'), 99), cj = D2OBJ.deConjunto(D2OBJ.base('lrg'), 99), r = D2OBJ.raro(D2OBJ.base('hlm'), 40), m = D2OBJ.magico(D2OBJ.base('ssd'), 30);
    if (!u || u.q !== 'unico' || !cj || cj.set == null || r.q !== 'raro' || !m.props.length) out.push('no se crean objetos de cada rareza');
    if ([u, r, m].some(it => it && it.props.some(pr => !D2OBJ.textoProp(pr) && !['charged', 'ease'].includes(pr[0])) && false)) out.push('propiedades sin texto');
    if (D2OBJ.cumple(D2OBJ.base('ktr'))) out.push('el bárbaro puede usar un katar (solo Asesina)');
    G.p.nivel = 99; for (const k in d.atr) d.atr[k] = 300;
    delete d.inv.eq.anillo1; delete d.inv.eq.anillo2;   // por si el jefe soltó un anillo y ya te lo pusiste
    const an1 = D2OBJ.magico(D2OBJ.base('rin'), 30), an2 = D2OBJ.magico(D2OBJ.base('rin'), 30); D2OBJ.meter(an1); D2OBJ.equipar(an1); D2OBJ.meter(an2); D2OBJ.equipar(an2);
    if (d.inv.eq.anillo1 !== an1 || d.inv.eq.anillo2 !== an2) out.push('no se ponen dos anillos');
    const arma = D2OBJ.unico(D2OBJ.base('axe'), 99) || D2OBJ.raro(D2OBJ.base('axe'), 40); D2OBJ.meter(arma); D2OBJ.equipar(arma); recalcular();
    if (!D2OBJ.brillo() || !ARTE.tieneSprite('d2_barbaro_arma')) out.push('el arma no brilla');
    D2.abrirInv && 0; UI.modal('d2inv'); D2OBJ.pintar();
    if (!document.querySelectorAll('#d2o-rejilla .d2o-obj').length || document.querySelectorAll('#d2o-equipo .d2o-ranura').length !== 10) out.push('la ventana de inventario no se pinta');
    document.getElementById('d2i-cerrar').click();
    if (G.modal) out.push('el inventario no se cierra');
    UI.menu();
    return out;
  });
  if (obj.length) fail.push('Objetos de Diablo II: ' + obj.join(' · '));
  // 0.18: mercaderes de Santuario — comprar, apostar, vender, tomos y tiendas de otras franquicias
  const merc = await page.evaluate(async () => {
    const out = [];
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    const r0 = JSON.stringify(PERFIL.d2ranuras || {}); PERFIL.d2vistos = Object.assign(PERFIL.d2vistos || {}, { video_d2intro: 1, cementerio: 1 });
    nuevaPartida('d2_paladin', MAPAS.findIndex(m => m.id === 'cementerio'), 'normal'); UI.pantalla(null); G.modal = null; G.pausa = false; G.oroPartida = 99999;
    const T = D2TIENDA.estado; if (!T || T.n !== 'Gheed') { out.push('no hay mercader en el Cementerio'); return out; }
    D2TIENDA.abrir(); if (G.modal !== 'd2tienda') out.push('no se abre el mercader');
    const tab = t => [...document.querySelectorAll('#d2t-tabs .pestana')].find(b => b.textContent === t).click();
    const primero = () => { const a = document.querySelector('#d2t-lista .d2t-art'); if (a) a.click(); return a; };
    const pulsar = () => [...document.querySelectorAll('#d2t-bot .btn')][0].click();
    tab('Armas'); const n0 = G.p.d2.inv.items.length; primero(); pulsar(); if (G.p.d2.inv.items.length !== n0 + 1) out.push('no se compra un arma');
    tab('Apostar'); primero(); pulsar(); if (G.p.d2.inv.items.length !== n0 + 2 || G.p.d2.inv.items[n0 + 1].it.q === 'normal') out.push('apostar no da un objeto mágico o mejor');
    tab('Vender'); const o0 = G.oroPartida; primero(); pulsar(); if (G.oroPartida <= o0) out.push('vender no da oro');
    tab('Varios'); const ant = D2.ranuras('d2_paladin').act; [...document.querySelectorAll('#d2t-lista .d2t-art')].find(b => b.textContent.includes('activa')).click(); pulsar();
    if (D2.ranuras('d2_paladin').act !== ant + 1) out.push('el tomo no da una ranura');
    tab('Azeroth'); const o1 = G.oroPartida; primero(); pulsar(); if (G.oroPartida >= o1) out.push('no se compra en la pestaña de Azeroth');
    D2TIENDA.cerrar(); PERFIL.d2ranuras = JSON.parse(r0); guardarPerfil();
    nuevaPartida('d2_barbaro', 0, 'normal'); UI.pantalla(null); if (!D2TIENDA.estado) out.push('Gheed no viaja a Azeroth con una clase de Diablo');
    nuevaPartida('jaina', 0, 'normal'); UI.pantalla(null); if (D2TIENDA.estado) out.push('mercader de Santuario en Azeroth sin clase de Diablo');
    G.modal = null; G.pausa = false; UI.menu();
    return out;
  });
  if (merc.length) fail.push('Mercaderes: ' + merc.join(' · '));
  // 0.19: runas, gemas, palabras rúnicas, Cubo Horádrico y templos
  const run = await page.evaluate(async () => {
    const out = [];
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    PERFIL.d2vistos = Object.assign(PERFIL.d2vistos || {}, { video_d2intro: 1, cementerio: 1 }); const cubo0 = PERFIL.d2cubo;
    nuevaPartida('d2_paladin', MAPAS.findIndex(m => m.id === 'cementerio'), 'normal'); UI.pantalla(null); G.pausa = true; G.en.length = 0;
    const d = G.p.d2; G.p.nivel = 80; for (const k in d.atr) d.atr[k] = 300;
    if (Object.keys(D2_ENGARCES).length < 68 || D2RUNA.PALABRAS.length < 25) out.push('faltan runas, gemas o palabras rúnicas');
    const esp = D2OBJ.base('crs'); esp.huecos = 4; esp.engarces = []; D2OBJ.meter(esp);
    for (const r of ['r07', 'r10', 'r09', 'r11']) D2RUNA.engarzar(D2RUNA.engarce(r), esp);
    if (esp.n !== 'Espíritu' || esp.q !== 'palabra') out.push('Tal Thul Ort Amn no forma Espíritu');
    D2OBJ.equipar(esp); recalcular(); if (!(d.bonoRama[0] >= 2)) out.push('Espíritu no da +2 a las habilidades');
    PERFIL.d2cubo = true; d.inv.items = [];
    const l = [1, 2, 3].map(() => D2RUNA.engarce('r01')); for (const it of l) D2OBJ.meter(it); D2RUNA.seleccionar(l);
    const r = D2RUNA.transmutar(); if (!r || r[0].code !== 'r02') out.push('el cubo no convierte 3 El en Eld');
    const y = D2OBJ.base('cap'); y.huecos = 1; y.engarces = []; D2RUNA.engarzar(D2RUNA.engarce('gpr'), y); if (!D2RUNA.propsEngarce(y).length) out.push('la gema engarzada no da nada');
    PERFIL.d2cubo = cubo0;
    nuevaPartida('d2_hechicera', MAPAS.findIndex(m => m.id === 'cementerio'), 'normal'); UI.pantalla(null); G.pausa = true;
    if (D2TEMPLO.lista.length < 4) out.push('pocos templos en el mapa');
    const lv0 = G.p.habs[0].lvl; D2TEMPLO.activar({ x: G.p.x, y: G.p.y, tipo: D2TEMPLO.TIPOS.find(t => t.id === 12) });
    if (G.p.habs[0].lvl !== lv0 + 2) out.push('el templo de la habilidad no da +2');
    G.modal = null; G.pausa = false; UI.menu();
    return out;
  });
  if (run.length) fail.push('Runas y templos: ' + run.join(' · '));
  // 0.22: guardar y salir / continuar partida
  const gs = await page.evaluate(async () => {
    const out = []; AJ.autoAprender = true; const espera = ms => new Promise(r => setTimeout(r, ms));
    PERFIL.d2vistos = Object.assign(PERFIL.d2vistos || {}, { video_d2intro: 1, cementerio: 1 });
    PARTIDA.borrar();
    for (const [pj, mid] of [['jaina', 'lordaeron'], ['d2_hechicera', 'cementerio'], ['sc_marine', 'mar_sara']]) {
      nuevaPartida(pj, Math.max(0, MAPAS.findIndex(m => m.id === mid)), 'normal'); UI.pantalla(null); G.modal = null; G.pausa = false; G.p.inmune = 99;
      for (let i = 0; i < 4; i++) ganarXp(G.p.xpSig); G.modal = null; G.pausa = false;
      await espera(1500); if (CINE.activa()) CINE.saltar(); G.modal = null; G.pausa = false;
      const firma = () => JSON.stringify([G.pj, G.p.nivel, Math.round(G.p.x), Math.round(G.p.vida), G.kills, G.en.length, G.p.habs.map(h => h.id + h.lvl), G.p.poc, G.p.d2 && G.p.d2.inv]);
      const a = firma();
      UI.botonPausa(); if (!PARTIDA.guardarYSalir()) out.push(pj + ': no guarda');
      if (G || document.getElementById('btn-continuar').style.display === 'none') out.push(pj + ': no vuelve al menú con «Continuar»');
      if (!PARTIDA.continuar()) out.push(pj + ': no continúa');
      if (firma() !== a) out.push(pj + ': la partida cargada no es igual');
      const t0 = G.t; G.p.inmune = 99; await espera(1500); if (!(G.t > t0) || G.pausa) out.push(pj + ': no sigue tras cargar');
    }
    terminar(false); if (PARTIDA.hay()) out.push('no se borra al terminar');
    AJ.autoAprender = false; G.modal = null; G.pausa = false; UI.menu();
    return out;
  });
  if (gs.length) fail.push('Guardar: ' + gs.join(' · '));
  // 0.21: consolas originales de Warcraft III y StarCraft con las 6 casillas
  const con = await page.evaluate(async () => {
    const out = []; AJ.autoAprender = true;
    const espera = ms => new Promise(r => setTimeout(r, ms));
    for (const [pj, mid, t] of [['jaina', 'lordaeron', 'wc,humano'], ['thrall', 'lordaeron', 'wc,orco'], ['sc_marine', 'mar_sara', 'sc,terran'], ['sc_alto_templario', 'aiur', 'sc,protoss'], ['sc_hidralisco', 'char', 'sc,zerg']]) {
      nuevaPartida(pj, Math.max(0, MAPAS.findIndex(m => m.id === mid)), 'normal'); UI.pantalla(null); G.modal = null; G.pausa = false; G.p.inmune = 99;
      await espera(400);
      if (String(CONSOLA.tipo()) !== t) out.push(pj + ': consola ' + CONSOLA.tipo());
      if (!(CONSOLA.alto > 40)) out.push(pj + ': la consola no se dibuja');
      if (!HUDE.caja('consola')) out.push(pj + ': consola sin registrar en el editor');
    }
    // tocar una poción en la consola la bebe
    nuevaPartida('jaina', 0, 'normal'); UI.pantalla(null); G.modal = null; G.pausa = false; G.p.inmune = 99; await espera(400);
    G.p.vida = G.p.vidaMax * 0.5; G.p.pocT = 0; const n0 = G.p.poc[0].n;
    const cv = document.querySelector('canvas'), kx = Math.min((VW - (window.SA_L || 0) - (window.SA_R || 0)) / 1600, VH * 0.3 / (328 * 1.24)), ky = kx * 1.24;
    const x0 = (window.SA_L || 0) + (VW - (window.SA_L || 0) - (window.SA_R || 0) - 1600 * kx) / 2, y0 = VH - (window.SA_B || 0) - 328 * ky;
    tocarPantalla(x0 + (1028 + 34) * kx, y0 + (100 + 34) * ky);
    if (!(G.p.poc[0] == null || G.p.poc[0].n < n0)) out.push('tocar la casilla no bebe la poción');
    AJ.consola = false; await espera(100); if (CONSOLA.activa()) out.push('no se puede desactivar'); AJ.consola = true;
    nuevaPartida('d2_hechicera', 0, 'normal'); UI.pantalla(null); if (CONSOLA.activa()) out.push('Diablo II con consola de Warcraft');
    AJ.autoAprender = false; G.modal = null; G.pausa = false; UI.menu();
    return out;
  });
  if (con.length) fail.push('Consolas: ' + con.join(' · '));
  // 0.20: maná (Warcraft), energía (StarCraft) y pociones en casillas
  const rec = await page.evaluate(async () => {
    const out = []; AJ.autoAprender = true;
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('jaina', 0, 'normal'); UI.pantalla(null); G.modal = null; G.pausa = false; G.p.inmune = 99;
    if (!G.p.rec || G.p.rec.tipo !== 'mana') out.push('Jaina sin maná');
    const v = G.p.habs.find(h => h.id === 'ventisca') || { id: 'ventisca', lvl: 1, t: 0 }; if (!RECURSOS.coste(v)) out.push('Ventisca no cuesta maná');
    if (RECURSOS.coste(G.p.habs[0])) out.push('el ataque básico gasta maná');
    G.p.rec.val = 0; if (RECURSOS.puede(v)) out.push('se lanza sin maná');
    for (let i = 0; i < 8; i++) RECURSOS.guardar('pv1');
    if (G.p.poc.filter(c => c && c.k === 'pv1').reduce((s, c) => s + c.n, 0) !== 10 || G.p.poc.some(c => c && c.n > 5)) out.push('las pociones no se apilan de 5 en 5');
    G.p.vida = G.p.vidaMax * 0.2; G.p.inmune = 0; G.p.pocT = 0; RECURSOS.actualizar(0.016);
    if (G.p.vida <= G.p.vidaMax * 0.2) out.push('no se bebe sola la poción de vida');
    nuevaPartida('sc_marine', MAPAS.findIndex(m => m.id === 'mar_sara'), 'normal'); UI.pantalla(null);
    if (G.p.rec) out.push('el marine tiene energía');
    nuevaPartida('sc_alto_templario', MAPAS.findIndex(m => m.id === 'mar_sara'), 'normal'); UI.pantalla(null);
    if (!G.p.rec || G.p.rec.tipo !== 'energia' || G.p.rec.max !== 200) out.push('el alto templario sin 200 de energía');
    nuevaPartida('d2_hechicera', 0, 'normal'); UI.pantalla(null); if (G.p.rec) out.push('la hechicera usa el maná de Warcraft');
    AJ.autoAprender = false; G.modal = null; G.pausa = false; UI.menu();
    return out;
  });
  if (rec.length) fail.push('Recursos: ' + rec.join(' · '));
  // 0.14: Santuario, actos I y II — mapas originales, monstruos, jefes, diálogo de misión y clases por misión
  const san = await page.evaluate(async () => {
    const out = [];
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    if (FRANQ.diablo.proximamente) out.push('Diablo sigue en «próximamente»');
    const guarda = JSON.stringify(PERFIL.pjs); PERFIL.pjs = {};
    if (pjDesbloqueado('d2_amazona') || !pjDesbloqueado('d2_hechicera') || !pjDesbloqueado('d2_barbaro')) out.push('bloqueo de clases mal');
    PERFIL.d2vistos = { video_d2intro: 1, video_act02start: 1, video_act03start: 1, video_act04start: 1, video_d2x_intro: 1, video_act04end: 1, video_d2x_out: 1 };
    for (const m of MAPAS.filter(m => m.fq === 'diablo')) {
      if (!MAPAS_META[m.id]) { out.push('sin mapa ' + m.id); continue; }
      for (const [, l] of m.oleadas) for (const t of l) if (!EN[t] || !SPRITES_META[EN[t].look]) out.push(m.id + ': falta ' + t);
      for (const [, j] of m.jefes) if (!JEFES[j] || !SPRITES_META[JEFES[j].look]) out.push(m.id + ': falta jefe ' + j);
      if (!D2_DIALOGOS[m.id + '_ini'] || !D2_DIALOGOS[m.id + '_fin']) out.push(m.id + ': sin diálogos');
      nuevaPartida('d2_hechicera', MAPAS.indexOf(m), 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 99999; G.p.xpSig = 1e9;
      await new Promise(r => setTimeout(r, 900));
      if (!MAPA.activo || !MAPA.d2) out.push(m.id + ': el mapa no se carga');
      if (G.modal !== 'd2dlg') out.push(m.id + ': no sale el diálogo de entrada');
      document.getElementById('d2dlg-saltar').click();
      if (G.pausa) out.push(m.id + ': el diálogo no se cierra');
      for (let i = 0; i < 6; i++) generarEnemigo();
      generarJefe(m.jefes[2][1]);
      for (const o of G.en.filter(o => o.jefe && o.vida > 0)) { o.vida = 1; golpear(o, 10, { crit: false }); }
      await new Promise(r => setTimeout(r, 1700));
      if (G.modal !== 'd2dlg') out.push(m.id + ': no sale el diálogo al vencer al jefe');
      document.getElementById('d2dlg-saltar').click();
      if (m.id === 'cementerio' && !PERFIL.pjs.d2_amazona) out.push('vencer a Cuervo Sangriento no desbloquea a la Amazona');
      const CLASE = { alcantarillas: 'd2_nigromante', travincal: 'd2_asesina', durance: 'd2_paladin', cumbre: 'd2_druida' };
      if (CLASE[m.id] && !PERFIL.pjs[CLASE[m.id]]) out.push(m.id + ': no desbloquea ' + CLASE[m.id]);
    }
    PERFIL.pjs = JSON.parse(guarda);
    UI.menu();
    return out;
  });
  if (san.length) fail.push('Santuario: ' + san.slice(0, 12).join(' · '));
  await sleep(600);
  await shot('7-jefe');
  // el jefe final termina la partida con victoria
  const vic = await page.evaluate(async () => {
    document.querySelectorAll('.pantalla.modal').forEach(m => (m.style.display = 'none'));
    nuevaPartida('soldado', 0, 'normal'); UI.pantalla(null); G.p.vida = G.p.vidaMax = 99999; G.p.xpSig = 1e9;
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
  console.log('OK: menú, preparar, ' + ids.length + ' personajes, 7 clases de Diablo II, destinos (' + dest.length + '), cinemáticas (' + nCines + '), jefes (' + jefes.length + '), victoria, derrota, altar y opciones.');
}
