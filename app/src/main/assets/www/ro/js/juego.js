'use strict';
// Lógica de la partida: jugador, monstruos, habilidades, botín y subida de nivel.
let G = null;   // partida en curso (null en el menú)

const azar = (a, b) => a + Math.random() * (b - a);
const elegir = arr => arr[(Math.random() * arr.length) | 0];

// Efecto original de RO (horneado desde su .str) en un punto del mundo; los pies del objetivo son su origen
function efecto(id, x, y, esc = 1) {
  const E = window.EFECTOS && EFECTOS[id];
  if (!E || G.fx.length > OPC.maxEfectos()) return false;
  const d = E.cuadros.length * E.ms / 1000;
  G.fx.push({ tipo: 'ro', ef: id, x, y, esc, t: d, d });
  return true;
}

function nuevaPartida(mapa = 'prt_fild08', llegada = null, reanuda = false) {
  if (!reanuda && GUARDADO.pj && GUARDADO.pj.salida && !CIUDADES[mapa]) { GUARDADO.pj.salida = null; GUARDADO.guardar(); }   // 0.41: empezar otra salida descarta la guardada
  G = {
    t: 0, muertes: 0, pausa: false, fin: null, modal: null, pendientes: 0, cofres: [], mald: 0, cambioClase: false,
    P: { x: 0, y: 0, vida: 100, clase: 'novice', nivel: 1, exp: 0, expSig: 6, dx: 0, dy: 1, inv: 0, anda: 0, golpe: 0,
         herido: 0, ataca: 0, atkAcc: 10, fx: 0, fy: 1, ultAtk: -9,
         attr: { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }, habs: { golpe: 1 }, cartas: {}, cds: {}, cdMax: {}, buffs: {}, escudo: 0 },
    enemigos: [], proyectiles: [], zonas: [], botin: [], fx: [], textos: [], cadaveres: [], nombres: {},
    aparecer: 0, jefesHechos: 0, ciclo: 0, mvps: 0, jefe: null, aviso: null, D: null,
  };
  const pj = GUARDADO.pj;
  if (pj) {   // 0.10.6: atributos y clase permanentes del personaje; los puntos de la salida se suman encima
    Object.assign(G.P.attr, pj.stats);
    if (pj.class && CLASES[pj.class]) { G.P.clase = pj.class; darHabilidadesClase(G.P, pj.class); }
    for (const id in pj.skills || {}) if (HABILIDADES[id]) G.P.habs[id] = Math.max(G.P.habs[id] || 0, Math.min(HABILIDADES[id].max, pj.skills[id]));   // habilidades aprendidas con puntos de Job
  }
  EQUIPO.asegurar(); COMBATE.asegurar(); SERV.alEmpezarSalida(mapa);
  G.compa = null;
  recalcular();
  G.P.vida = G.D.vidaMax;
  G.mapa = mapa;
  G.mundo = MUNDOS.find(m => m.id === mapa) || MUNDOS[0];
  const mc = CUENTA.mods();
  G.zeny = 0; G.revivir = mc.revivir || 0; G.rerolls = mc.rerolls || 0; G.mald = Math.max(0, Math.min(5, OPC.datos.maldicion | 0)); G.arc = typeof DESB !== 'undefined' ? DESB.activa() : ''; G.cofres = []; G.destierros = DESTIERROS_BASE + (mc.destierros || 0); G.desterradas = new Set(); G.combos = new Set();
  const pet = CUENTA.datos.mascota;
  if (typeof MUNDO !== 'undefined') MUNDO.alEmpezar();
  if (typeof TEMPO !== 'undefined') TEMPO.alEmpezar();   // 0.28: evento de temporada (después del clima)
  G.clasico = !!OPC.datos.clasico && !G.ciudad; G.objetivo = null; G.destino = null;   // 0.29: modo clásico
  if (G.clasico) recalcular();
  if (G.clasico) G.aviso = { txt: 'Modo clásico: toca el suelo para caminar y toca un monstruo para atacarlo', t: 4, chico: true };   // 0.25: hora del día y clima de la salida
  if (typeof MONT !== 'undefined') MONT.alEmpezar();   // 0.24: compañero (Homúnculo o Lobo) de la salida
  G.mascota = pet ? { id: pet, x: 0, y: 0, anda: 0, dx: 0, dy: 1 } : null;
  MAPA.cargar(G.mapa);
  const pts = MAPA.datos.puntos || {};
  [G.P.x, G.P.y] = (llegada && pts[llegada]) || MAPA.datos.inicio;
  if (G.mascota) { G.mascota.x = G.P.x - 20; G.mascota.y = G.P.y + 10; }
}

// ---- 0.41: guardar partida y salir / continuar la salida guardada del personaje ----
// Se guarda lo esencial de la salida (reloj, posición, vida/SP, nivel de salida, habilidades, cartas, atributos, zeny, jefes ya vistos); los monstruos reaparecen según el reloj.
function guardarSalida() {
  const pj = GUARDADO.pj; if (!G || !pj || G.ciudad || G.fin || G.sinred) return false;
  const P = G.P;
  pj.salida = {
    mapa: G.mapa, t: G.t, muertes: G.muertes, zeny: G.zeny, ciclo: G.ciclo, jefesHechos: G.jefesHechos, mvps: G.mvps || 0, mald: G.mald, destierros: G.destierros, desterradas: [...G.desterradas],
    rerolls: G.rerolls, revivir: G.revivir, combos: [...G.combos],
    P: { x: P.x, y: P.y, vida: P.vida, sp: P.sp, nivel: P.nivel, exp: P.exp, expSig: P.expSig, attr: Object.assign({}, P.attr), habs: Object.assign({}, P.habs), cartas: Object.assign({}, P.cartas) },
    fecha: Date.now(),
  };
  GUARDADO.guardar(); return true;
}
function continuarSalida() {
  const pj = GUARDADO.pj, s = pj && pj.salida; if (!s || !MUNDOS.find(m => m.id === s.mapa)) { if (pj) pj.salida = null; return false; }
  nuevaPartida(s.mapa, null, true);
  Object.assign(G, { t: s.t, muertes: s.muertes, zeny: s.zeny, ciclo: s.ciclo, jefesHechos: s.jefesHechos, mvps: s.mvps, mald: s.mald, destierros: s.destierros, desterradas: new Set(s.desterradas), rerolls: s.rerolls, revivir: s.revivir, combos: new Set(s.combos) });
  Object.assign(G.P, { nivel: s.P.nivel, exp: s.P.exp, expSig: s.P.expSig, attr: Object.assign({}, s.P.attr), habs: Object.assign({}, s.P.habs), cartas: Object.assign({}, s.P.cartas) });
  const ps = G.mundo.pisos;
  if (ps) { const tc = G.t - G.ciclo * DURACION; let i = 0; ps.forEach((p, k) => { if (tc >= p.desde) i = k; }); G.piso = i; MAPA.cargar(ps[i].mapa); }
  recalcular();
  if (MAPA.libre(s.P.x, s.P.y)) { G.P.x = s.P.x; G.P.y = s.P.y; }
  G.P.vida = Math.min(G.D.vidaMax, Math.max(1, s.P.vida)); G.P.sp = Math.min(G.D.spMax, s.P.sp === undefined ? G.D.spMax : s.P.sp);
  if (G.mascota) { G.mascota.x = G.P.x - 20; G.mascota.y = G.P.y + 10; }
  pj.salida = null; GUARDADO.guardar();
  G.aviso = { txt: 'Salida retomada: ' + G.mundo.nombre, t: 3, chico: true };
  return true;
}
// ---- Ciudad (0.10.2): zona segura, sin monstruos ni habilidades; las puertas llevan a los mundos ----
function entrarCiudad(id = 'prontera', llegada = null) {
  const C = CIUDADES[id];
  nuevaPartida(id, llegada || C.llegada);
  G.ciudad = id; G.compa = null; G.compaE = null;
  NPC.construir(id);
  { const pts = MAPA.datos.puntos || (MAPA.datos.puntos = {});   // 0.16: puertas sin punto propio en el mapa → celda libre cercana
    for (const p of C.puertas) if (!pts[p.punto] && p.cerca) pts[p.punto] = MAPA.puntoLibre(p.cerca[0], p.cerca[1]); }
  EQUIPO.asegurar(); SERV.revisarCorreo();
  G.mundo = { id, nombre: C.nombre, bgm: C.bgm, dif: 0, mult: { vida: 1, dano: 1, exp: 1 }, oleadas: [{ desde: 0, ids: [] }], jefes: [] };
}
function actualizarCiudad(dt) {
  const P = G.P, D = G.D;
  const dir = dirJuego();
  MAPA.mover(P, dir.x * D.vel * dt, dir.y * D.vel * dt);
  moverMascota(dt); moverMerc(dt);
  NPC.actualizar(dt);
  if (dir.x || dir.y) { P.dx = dir.x; P.dy = dir.y; P.anda += dt; } else P.anda = 0;
  P.vida = D.vidaMax; P.sp = D.spMax;
  for (const f of G.fx) f.t -= dt; G.fx = G.fx.filter(f => f.t > 0);
  for (const x of G.textos) { x.t -= dt; x.y -= 30 * dt; } G.textos = G.textos.filter(x => x.t > 0);
  const C = CIUDADES[G.ciudad], pts = MAPA.datos.puntos || {};
  for (const p of C.puertas) {
    const q = pts[p.punto]; if (!q) continue;
    const d = Math.hypot(P.x - q[0], P.y - q[1]);
    if (d < 120 && !G.aviso) G.aviso = { txt: p.nombre, t: 0.3, chico: true };
    if (d < 30 && G.t > 1.5) {
      if (typeof DESB !== 'undefined' && !DESB.mundoAbierto(p.mundo)) { if (!G.aviso || G.aviso.txt[0] !== '🔒') G.aviso = { txt: '🔒 ' + p.nombre + ': ' + DESB.requisitoMundo(p.mundo), t: 2.5, chico: true }; continue; }
      return UI.irAMundo(p.mundo, p.llegada);
    }
  }
  for (const p of C.cerradas) {
    const q = pts[p.punto]; if (!q) continue;
    if (Math.hypot(P.x - q[0], P.y - q[1]) < 60 && !G.aviso) G.aviso = { txt: p.nombre + ' · Próximamente', t: 0.3, chico: true };
  }
}
// Portal del mundo que regresa a la ciudad: te llevas el zeny ganado (sin récord)
function revisarRegreso() {
  if (G.sinred) return false;
  const R = REGRESOS[G.mapa], q = R && (MAPA.datos.puntos || {})[R.punto];
  if (!q) return false;
  const d = Math.hypot(G.P.x - q[0], G.P.y - q[1]);
  if (d < 110 && !G.aviso) G.aviso = { txt: R.nombre, t: 0.3, chico: true };
  if (d < 26 && G.t > 3) { CUENTA.ganar(G.zeny); registrarRecord(G.ciclo > 0); reiniciarSalida(); UI.aCiudad(R.ciudad, R.llegada, `Volviste a ${CIUDADES[R.ciudad].nombre} con ${Math.floor(G.zeny).toLocaleString('es-MX')} zeny`); return true; }
  return false;
}

// ---- Estadísticas derivadas ----
function sumarMods() {
  const P = G.P, m = {};
  const sumar = (mods, k = 1) => { for (const c in mods) m[c] = (m[c] || 0) + mods[c] * k; };
  const cl = CLASES[P.clase];
  if (cl.base && CLASES[cl.base].mods) sumar(CLASES[cl.base].mods);   // la 2ª clase conserva lo de su 1ª
  if (cl.mods) sumar(cl.mods);
  for (const id in P.habs) if (HABILIDADES[id].tipo === 'pasiva') sumar(HABILIDADES[id].mods, P.habs[id]);
  for (const id in P.buffs) sumar(HABILIDADES[id].mods, P.habs[id]);   // mejoras temporales activas
  for (const id in P.cartas) sumar(CARTAS[id].mods, P.cartas[id]);
  for (const cb of combosActivos()) sumar(cb.mods);   // combos de cartas
  sumar(CUENTA.mods());   // mejoras de la Kafra, mascota y Renacer
  sumar(EQUIPO.mods());   // 0.12: arma (ATK y refinamiento), armaduras (DEF/MDEF), accesorios, sombreros y cartas insertadas
  if (typeof DESB !== 'undefined') sumar(DESB.mods());   // 0.19: arcana de la salida
  sumar(SERV.mods());     // comida del chef y mercenario contratado
  if (G.clasico && !G.sinred && !G.ciudad) m.expPct = (m.expPct || 0) + 0.25;   // 0.29: el modo clásico es más lento: +25% de experiencia
  if (typeof TEMPO !== 'undefined') sumar(TEMPO.mods());   // 0.28: bono del evento de temporada
  if (typeof SINRED !== 'undefined') sumar(SINRED.mods());   // 0.27: bendición del Sacerdote del grupo
  if (typeof MONT !== 'undefined') sumar(MONT.mods());   // 0.24: Peco Peco, carro y compañero
  sumar(BEST.mods());     // 0.18: mundos completos de la enciclopedia
  return m;
}
function recalcular() {
  const P = G.P, m = sumarMods(), a = {};
  for (const k in ATRIBUTOS) a[k] = P.attr[k] + (m[k] || 0);
  const antes = G.D ? G.D.vidaMax : 0, defTotal = (m.def || 0) + a.vit * 0.5;
  G.D = {
    a, mod: m,   // 0.51: antes D.mod no existía y los bonos raza_/tam_/ele_ de las cartas nunca se aplicaban
    fis: 1 + a.str * 0.03 + a.dex * 0.03 + (m.danoFis || 0) + (m.dano || 0),
    mag: 1 + a.int * 0.03 + a.dex * 0.02 + (m.danoMag || 0) + (m.dano || 0),
    cd: 1 / (1 + a.agi * 0.03 + (m.aspd || 0)),
    vel: 115 * (1 + a.agi * 0.01 + (m.vel || 0)),
    vidaMax: Math.round((100 + a.vit * 8 + (m.vidaMax || 0)) * (1 + (m.vidaPct || 0))),
    regen: a.vit * 0.08 + (m.hpRegen || 0),
    def: Math.round(defTotal), mdef: Math.round((m.mdef || 0) + a.int * 0.3 + a.vit * 0.2),   // DEF real: el equipo + VIT; baja el daño de los monstruos
    reduc: Math.min(0.7, 1 - (1 - Math.min(0.6, m.reduc || 0)) * (1 - defTotal / (defTotal + 160))),
    spMax: Math.round((30 + a.int * 3 + a.dex + nivelBase() * 1.5 + (m.spMax || 0)) * (1 + (m.spPct || 0))),
    spRegen: 1.4 + a.int * 0.08 + (m.spRegen || 0),
    area: 1 + a.int * 0.02 + (m.area || 0),
    velProy: 1 + a.dex * 0.03 + (m.velProy || 0),
    crit: Math.min(0.75, 0.03 + a.luk * 0.015 + (m.crit || 0)),
    esquiva: Math.min(0.5, (m.esquiva || 0) + a.agi * 0.003),   // 0.44: AGI da esquiva (Flee), como en RO
    iman: 55 * (1 + (m.iman || 0)),
    botin: 1 + (m.botin || 0),
    doble: Math.min(0.8, m.doble || 0),
    exp: 1 + (m.expPct || 0),
    zeny: 1 + (m.zenyPct || 0) + (m.botin || 0),
  };
  if (P.sp === undefined) P.sp = G.D.spMax;
  P.sp = Math.min(P.sp, G.D.spMax);
  if (antes && G.D.vidaMax > antes) P.vida += G.D.vidaMax - antes;   // la vida nueva llega llena
  P.vida = Math.min(P.vida, G.D.vidaMax);
}

// ---- Rejilla espacial (búsquedas rápidas con cientos de monstruos) ----
const CELDA = 48;
let rejilla = new Map();
const claveCelda = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);
function armarRejilla() {
  rejilla = new Map();
  for (const e of G.enemigos) {
    const k = claveCelda(Math.floor(e.x / CELDA), Math.floor(e.y / CELDA));
    let l = rejilla.get(k); if (!l) rejilla.set(k, l = []); l.push(e);
  }
}
function vecinos(x, y, r, fn) {
  const x0 = Math.floor((x - r) / CELDA), x1 = Math.floor((x + r) / CELDA);
  const y0 = Math.floor((y - r) / CELDA), y1 = Math.floor((y + r) / CELDA);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const l = rejilla.get(claveCelda(cx, cy)); if (l) for (const e of l) if (e.vida > 0) fn(e);
  }
}
function masCercanos(x, y, n, maxD = 420) {
  const l = [];
  for (const e of G.enemigos) { if (e.vida <= 0) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < maxD) l.push([d, e]); }
  l.sort((a, b) => a[0] - b[0]);
  return l.slice(0, n).map(v => v[1]);
}

// ---- Daño ----
function golpear(e, base, fis, ef = {}) {
  if (e.vida <= 0) return;
  e.agro = true;   // 0.19: un pasivo herido te persigue
  const D = G.D;
  const cb = COMBATE.golpe(e, fis, ef);
  if (cb.fallo) { G.textos.push({ x: G.P.x, y: G.P.y - 26, v: 'Miss', t: 0.6, miss: true }); return; }   // Ceguera
  let d = base * cb.mult * (fis ? D.fis : D.mag) * azar(0.9, 1.1) * BEST.mult(e);
  const crit = Math.random() < D.crit;
  if (crit) { d *= 2; G.fx.push({ tipo: 'rayos', x: e.x, y: e.y, ang: azar(0.6, 2.4), n: 3, t: 0.25, d: 0.25 }); }
  if (fis && Math.random() < D.doble) d *= 2;
  if (e.guardiaT > 0) { d *= 0.2; if (Math.random() < 0.3) G.textos.push({ x: e.x, y: e.y - e.m.tam - 20, v: 'Guard', t: 0.5, miss: true }); }   // 0.51: Auto Guard
  if (e.cloakT > 0) e.cloakT = 0;   // 0.51: el golpe revela a quien usó Cloaking
  d = Math.max(1, Math.round(d));
  e.vida -= d; e.golpe = 0.12;
  if (ef.impacto) efecto(ef.impacto, e.x, e.y, ef.escImp || 1);
  if (ef.sonImp) AUDIO.sfx(ef.sonImp, 0.5);
  AUDIO.sfx(AUDIO.sonidoDe(e.spr, 3), 0.5, 'monstruo');
  if (ef.lento) e.lento = 1.5;
  if (ef.aturdir && !e.m.jefe) e.aturdido = ef.aturdir;
  if (ef.veneno) e.veneno = { t: 3, dps: ef.veneno * (fis ? D.fis : D.mag) };
  if (ef.empuje && !e.m.jefe) {
    const dx = e.x - G.P.x, dy = e.y - G.P.y, l = Math.hypot(dx, dy) || 1;
    e.kx = dx / l * ef.empuje * 4; e.ky = dy / l * ef.empuje * 4;
  }
  G.textos.push({ x: e.x + azar(-6, 6), y: e.y - e.m.tam, v: d, crit, t: 0.8, deb: cb.rel > 1.2, res: cb.rel < 0.8 });
  if (ef.congelar && !e.m.jefe && Math.random() < ef.congelar) e.aturdido = 2;
  if (e.vida <= 0) morir(e);
}
function morir(e) {
  if (typeof COMP !== 'undefined') COMP.alMorir(e);
  G.muertes++; BEST.contar(e); LOGROS.contar('muertes'); if (e.m.mvp) LOGROS.contar('mvp', e.spr);
  AUDIO.sfx(AUDIO.sonidoDe(e.spr, 4), 0.7, 'monstruo');
  const dur = RENDER.duracion(e.spr, 4);   // el monstruo hace su animación de muerte
  if (G.cadaveres.length > 80) G.cadaveres.shift();
  if (dur) G.cadaveres.push({ id: e.spr, esc: e.m.escala || 1, x: e.x, y: e.y, dir: RENDER.dirDe(G.P.x - e.x, G.P.y - e.y), t: 0, dur: dur + 0.25 });
  const D = G.D;
  if (e.m.jefe) {
    G.botin.push({ x: e.x, y: e.y, tipo: 'caja', spr: e.spr, mvp: !!e.m.mvp });
    if (G.jefe === e) G.jefe = null;
    if (e.m.mvp) G.mvps++;
    if (e.m.mvp) { G.aviso = { txt: '¡MVP derrotado: ' + e.m.nombre + '!', t: 4 }; efecto('mvp', G.P.x, G.P.y, 0.7); AUDIO.sfx('st_mvp.wav', 0.8); }
  }
  G.botin.push({ x: e.x, y: e.y, tipo: 'exp', v: e.m.exp * D.botin * G.mundo.mult.exp * D.exp * recompMald() * (typeof MUNDO !== 'undefined' ? MUNDO.expMon(e) : 1) });
  G.zeny += (e.m.exp * 0.25 + (e.m.mvp ? 1500 : e.m.jefe ? 300 : 0)) * 0.12 * G.mundo.mult.exp * D.zeny * recompMald();   // 0.53: zeny recortado (~700 mil por salida era absurdo)   // 0.10.6: zeny bajado (antes exp × 2)
  // Carta del monstruo (rara): se recoge como el botín
  if (CARTAS[e.spr] && Math.random() < PROB_CARTA * (1 + D.a.luk * 0.02) * recompMald()) G.botin.push({ x: e.x - 8, y: e.y, tipo: 'carta', id: e.spr });
  if (Math.random() < 0.012 + D.a.luk * 0.001) G.botin.push({ x: e.x + 8, y: e.y, tipo: 'pocion' });
  { const r = Math.random(), k = 1 + D.a.luk * 0.01;   // 0.16.1: objetos del suelo (los jefes sueltan uno seguro)
    if (e.m.jefe) G.botin.push({ x: e.x + 14, y: e.y + 6, tipo: ['pollo', 'iman', 'bomba'][Math.floor(Math.random() * 3)] });
    else if (r < 0.006 * k) G.botin.push({ x: e.x, y: e.y + 10, tipo: 'pollo' });
    else if (r < 0.009 * k) G.botin.push({ x: e.x, y: e.y + 10, tipo: 'iman' });
    else if (r < 0.0105 * k) G.botin.push({ x: e.x, y: e.y + 10, tipo: 'bomba' }); }
  EQUIPO.soltar(e);   // 0.12: equipo de rAthena
  if (typeof ARTE !== 'undefined') ARTE.soltar(e);   // 0.54: materiales de artesanía
  SERV.alMatar(e);    // misiones del tablón
  if (typeof TEMPO !== 'undefined') TEMPO.alMatar(e);   // 0.28: fichas del evento
}
function herirJugador(d, mon, tipo) {
  const P = G.P;
  const red = tipo === 'mag' ? Math.min(0.7, (G.D.mdef || 0) / ((G.D.mdef || 0) + 120)) : G.D.reduc;
  if (red) d = Math.max(1, Math.round(d * (1 - red)));
  if (mon && G.D.mod) { const r = MOB_RO[mon.spr]; if (r && G.D.mod['res_' + r.e]) d = Math.max(1, Math.round(d * (1 - Math.min(0.6, G.D.mod['res_' + r.e])))); }   // 0.51: resistencia a ataques de un elemento (cartas)
  if (mon && BEST.reduc(mon)) d = Math.max(1, Math.round(d * (1 - BEST.reduc(mon))));   // 0.18: bono de la enciclopedia
  if (mon && typeof MUNDO !== 'undefined') d = Math.max(1, Math.round(d * MUNDO.danoMon(mon)));   // 0.25: de noche los no-muertos pegan más
  if (P.inv > 0 || G.fin) return;
  if (Math.random() < G.D.esquiva) { G.textos.push({ x: P.x, y: P.y - 26, v: 'Miss', t: 0.7, miss: true }); P.inv = 0.25; return; }
  if (P.escudo > 0) { const a = Math.min(P.escudo, d); P.escudo -= a; d -= a; if (!d) { P.inv = 0.3; G.textos.push({ x: P.x, y: P.y - 26, v: 'Kyrie', t: 0.6, miss: true }); return; } }
  P.vida -= d; P.inv = 0.45; P.golpe = 0.15; P.herido = 0.25;
  G.textos.push({ x: P.x, y: P.y - 26, v: d, t: 0.8, propio: true });
  OPC.vibrar(mon && mon.m && (mon.m.mvp || mon.m.jefe) ? 70 : 35);
  if (mon) COMBATE.alGolpear(mon);
  if (P.vida <= 0) {
    if (G.revivir > 0) {   // Hoja de Yggdrasil
      G.revivir--; P.vida = G.D.vidaMax / 2; P.inv = 2;
      efecto('recovery', P.x, P.y, 0.5); AUDIO.sfx('_heal_effect.wav', 0.8);
      G.aviso = { txt: '¡La Hoja de Yggdrasil te revive!', t: 3 };
      return;
    }
    P.vida = 0; terminar(false);
  }
}

// ---- Habilidades ----
// 0.16: versión evolucionada de una habilidad (×2 daño, −20% recarga, más proyectiles/rebotes/perforación y área)
function habEf(id) {
  const h = HABILIDADES[id], P = G && G.P, ev = P && P.evo && P.evo[id];
  if (!ev) return h;
  if (!ev.h) {
    const x = Object.assign({}, h, { nombre: ev.nombre, dano: (h.dano || 0) * 2, cd: h.cd * 0.8 });
    if (h.n) x.n = h.n + 1; if (h.perfora) x.perfora = h.perfora + 2; if (h.rebotes) x.rebotes = h.rebotes + 2;
    if (h.radio) x.radio = Math.round(h.radio * 1.25); if (h.alcance) x.alcance = Math.round(h.alcance * 1.2); if (h.dura) x.dura = h.dura * 1.3; if (h.cura) x.cura = h.cura * 1.5;
    ev.h = x;
  }
  return ev.h;
}
const evolucionesDisponibles = () => EVOLUCIONES.filter(e => { const P = G.P; return P.habs[e.hab] >= HABILIDADES[e.hab].max && (P.habs[e.pasiva] || 0) >= EVO_PASIVA_MIN && !(P.evo && P.evo[e.hab]); });
function usarHabilidad(id, lv) {
  const h = habEf(id), P = G.P, D = G.D;
  if (['aura', 'lluvia', 'zona', 'muro'].includes(h.tipo) && h.radio) G.fx.push({ tipo: 'circulo', x: P.x, y: P.y + 4, r: Math.min(h.radio * D.area, 170), color: h.color || '#7ab8ff', t: 0.55, d: 0.55 });   // 0.17.0
  let dano = (h.dano || 0) * (1 + 0.3 * (lv - 1));
  const ef = { lento: h.lento, veneno: h.veneno, empuje: h.empuje, aturdir: h.aturdir, impacto: h.impacto, escImp: h.escImp, sonImp: h.sonImp, el: COMBATE.elementoHab(id),
               congelar: id === 'coldbolt' ? 0.25 : id === 'stormgust' ? 0.2 : 0 };
  const mun = COMBATE.municion(id);   // flechas: elemento y daño de la flecha equipada (o la mitad sin flechas)
  if (mun) { dano *= mun.mult; if (mun.el !== 'Neutral') ef.el = mun.el; }
  switch (h.tipo) {
    case 'cerca': {
      const [e] = masCercanos(P.x, P.y, 1, h.alcance);
      if (!e) return false;
      P.dx = Math.sign(e.x - P.x) || P.dx; P.golpe = 0.15;
      golpear(e, dano, h.fis, ef);
      if (!h.impacto) G.fx.push({ tipo: 'tajo', x: e.x, y: e.y, t: 0.18, d: 0.18, color: h.color || '#fff' });
      return true;
    }
    case 'arco': {
      const [obj] = masCercanos(P.x, P.y, 1, h.alcance * D.area + 20);
      if (!obj) return false;
      const ang = Math.atan2(obj.y - P.y, obj.x - P.x), r = h.alcance * D.area;
      vecinos(P.x, P.y, r, e => {
        const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > r + e.m.tam) return;
        let da = Math.abs(Math.atan2(e.y - P.y, e.x - P.x) - ang); if (da > Math.PI) da = 2 * Math.PI - da;
        if (da <= h.angulo / 2) golpear(e, dano, h.fis, ef);
      });
      if (!(h.efecto && efecto(h.efecto, P.x, P.y, h.esc * D.area))) G.fx.push({ tipo: 'arco', x: P.x, y: P.y, ang, abre: h.angulo, r, t: 0.2, d: 0.2, color: h.color || '#fff' });
      return true;
    }
    case 'aura': {
      const r = h.radio * D.area;
      if (!masCercanos(P.x, P.y, 1, r).length) return false;
      vecinos(P.x, P.y, r, e => { if (Math.hypot(e.x - P.x, e.y - P.y) <= r + e.m.tam) golpear(e, dano, h.fis, ef); });
      if (!(h.efecto && efecto(h.efecto, P.x, P.y, h.esc * D.area))) G.fx.push({ tipo: 'anillo', x: P.x, y: P.y, r, t: 0.35, d: 0.35, color: h.color });
      return true;
    }
    case 'proyectil': {
      const n = h.n + (id === 'firebolt' ? lv - 1 : Math.floor((lv - 1) / 2));
      const objs = masCercanos(P.x, P.y, n);
      if (!objs.length) return false;
      for (let i = 0; i < n; i++) {
        const e = objs[i % objs.length], a = Math.atan2(e.y - P.y, e.x - P.x) + (i >= objs.length ? azar(-0.25, 0.25) : 0);
        const v = h.vel * D.velProy;
        G.proyectiles.push({ x: P.x, y: P.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.6, dano, fis: h.fis, ef, color: h.color, r: 5,
                             vuelo: h.vuelo, escVuelo: h.escVuelo, flecha: h.flecha, edad: 0,
                             perf: h.perfora ? h.perfora + Math.floor((lv - 1) / 2) : 0, tocados: h.perfora ? new Set() : null });
      }
      return true;
    }
    case 'lluvia': {
      const n = h.n ? h.n + Math.floor((lv - 1) / 2) : 1;   // Meteor Storm: varios impactos en enemigos distintos
      const cerca = masCercanos(P.x, P.y, n > 1 ? 10 : 1, 380);
      if (!cerca.length) return false;
      const r = h.radio * D.area;
      for (let k = 0; k < n; k++) {
        const e = n > 1 ? elegir(cerca) : cerca[0];
        vecinos(e.x, e.y, r, o => { if (Math.hypot(o.x - e.x, o.y - e.y) <= r + o.m.tam) golpear(o, dano, h.fis, ef); });
        if (!(h.efecto && efecto(h.efecto, e.x + (k ? azar(-20, 20) : 0), e.y, h.esc * D.area))) G.fx.push({ tipo: 'lluvia', x: e.x, y: e.y, r, t: 0.45, d: 0.45, color: h.color });
      }
      return true;
    }
    case 'buff': {   // mejora temporal (Two-Hand Quicken, Adrenaline Rush, Maximize Power)
      if (!masCercanos(P.x, P.y, 1, 300).length) return false;
      P.buffs[id] = h.dura; recalcular();
      efecto(h.efecto, P.x, P.y, h.esc);
      return true;
    }
    case 'escudo': {   // Kyrie Eleison
      if (P.escudo > 0) return false;
      P.escudo = h.absorbe * lv;
      efecto(h.efecto, P.x, P.y, h.esc);
      return true;
    }
    case 'trampa': {   // Land Mine / Claymore: se coloca entre tú y el enemigo, explota al pisarla
      const [e] = masCercanos(P.x, P.y, 1, 320);
      if (!e || G.zonas.filter(z => z.hab === id).length >= 2 + lv) return false;
      const x = P.x + (e.x - P.x) * 0.7, y = P.y + (e.y - P.y) * 0.7;
      G.zonas.push({ trampa: true, el: ef.el, hab: id, x, y, r: h.radio * D.area, dano, fis: h.fis, ef: h.efecto, esc: h.esc, sonExp: h.sonExp, arma: 0.4, t: 20, tick: 0, edad: 0 });
      return true;
    }
    case 'zona': {   // Magnus Exorcismus, Venom Dust (en los enemigos) y Sanctuary (en ti)
      let x = P.x, y = P.y;
      if (!h.enJugador) { const [e] = masCercanos(P.x, P.y, 1, 340); if (!e) return false; x = e.x; y = e.y; }
      else if (!masCercanos(P.x, P.y, 1, 300).length && P.vida >= D.vidaMax) return false;
      G.zonas.push({ circ: true, hab: id, x, y, r: h.radio * D.area, dano, fis: h.fis, cura: h.cura ? h.cura * lv : 0, ef: { veneno: h.veneno, el: ef.el },
                     color: h.color, t: h.dura, dura: h.dura, tick: 0, edad: 0 });
      efecto(h.efecto, x, y, h.esc * D.area);
      return true;
    }
    case 'halcon': {   // Blitz Beat: el halcón vuela al enemigo y salta a otros
      const [e] = masCercanos(P.x, P.y, 1, 420);
      if (!e) return false;
      const a = Math.atan2(e.y - P.y, e.x - P.x);
      G.proyectiles.push({ x: P.x, y: P.y - 30, vx: Math.cos(a) * h.vel, vy: Math.sin(a) * h.vel, t: 2, dano, fis: false, ef, r: 8, edad: 0,
                           sprite: 'halcon', rebotes: h.rebotes + Math.floor(lv / 2), vel: h.vel, tocados: new Set(), sonImp: h.sonido });
      return true;
    }
    case 'muro': {
      const [e] = masCercanos(P.x, P.y, 1, 300);
      const a = e ? Math.atan2(e.y - P.y, e.x - P.x) : Math.atan2(P.dy, P.dx);
      const cx = P.x + Math.cos(a) * 60, cy = P.y + Math.sin(a) * 60, largo = h.largo * D.area;
      const px = -Math.sin(a), py = Math.cos(a);
      G.zonas.push({ x1: cx - px * largo / 2, y1: cy - py * largo / 2, x2: cx + px * largo / 2, y2: cy + py * largo / 2,
                     t: h.dura, tick: 0, dano, fis: h.fis, el: ef.el, color: h.color, ef: h.efecto, esc: h.esc, edad: 0 });
      return true;
    }
    case 'curar': {
      if (P.vida >= G.D.vidaMax) return false;
      const c = Math.round(h.cura * lv);
      P.vida = Math.min(G.D.vidaMax, P.vida + c);
      G.textos.push({ x: P.x, y: P.y - 30, v: '+' + c, t: 0.9, cura: true });
      if (!(h.efecto && efecto(h.efecto, P.x, P.y, h.esc))) G.fx.push({ tipo: 'anillo', x: P.x, y: P.y, r: 30, t: 0.4, d: 0.4, color: '#7dff9a' });
      return true;
    }
  }
  return false;
}

// ---- Bucle de la partida ----
// 0.16: dirección del jugador; si la caminata automática está activa y hay guía, camina solo por el camino real (cualquier control lo cancela)
// ---- 0.29 · Modo clásico: clic/toque para caminar y atacar, sin oleadas ----
const clasico = () => !!(G && G.clasico && !G.sinred && !G.ciudad && !G.fin);
function rangoClasico() {   // a qué distancia del objetivo te detienes para atacar: el alcance de tu golpe básico
  const P = G.P, h = P.habs && P.habs.golpe ? habEf('golpe') : null;
  return Math.max(46, Math.min(300, ((h && h.alcance) || 60) * (G.D.area || 1) * 0.85));
}
function clasicoClic(x, y) {   // (x, y) en coordenadas del mundo
  if (!clasico()) return false;
  let mejor = null, dm = Infinity;
  for (const e of G.enemigos) { if (e.vida <= 0 || e.oculto) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < (e.m.tam || 12) + 16 && d < dm) { dm = d; mejor = e; } }
  if (mejor) { G.objetivo = mejor; G.destino = null; G.textos.push({ x: mejor.x, y: mejor.y - 40, v: '¡Objetivo!', t: 0.6, hab: true }); }
  else { G.objetivo = null; G.destino = { x, y }; }
  return true;
}
function clasicoApunta() { const o = G.objetivo; return !!o && o.vida > 0 && Math.hypot(o.x - G.P.x, o.y - G.P.y) <= rangoClasico() + (o.m.tam || 12) + 14; }
function clasicoDir() {
  const P = G.P, o = G.objetivo;
  if (o && (o.vida <= 0 || !G.enemigos.includes(o))) G.objetivo = null;
  if (G.objetivo) {
    const dx = o.x - P.x, dy = o.y - P.y, d = Math.hypot(dx, dy);
    if (d > rangoClasico() + (o.m.tam || 12)) return { x: dx / d, y: dy / d };
    return { x: 0, y: 0 };
  }
  if (G.destino) {
    const dx = G.destino.x - P.x, dy = G.destino.y - P.y, d = Math.hypot(dx, dy);
    if (!G.dpos || Math.hypot(P.x - G.dpos.x, P.y - G.dpos.y) > 3) G.dpos = { x: P.x, y: P.y, t: G.t };
    if (d < 8 || G.t - G.dpos.t > 0.7) { G.destino = null; G.dpos = null; return { x: 0, y: 0 }; }   // llegaste o te atoraste en una pared
    return { x: dx / d, y: dy / d };
  }
  return { x: 0, y: 0 };
}
function dirJuego() {
  const d = ENTRADA.dir();
  if (d.x || d.y) { if (G.nav && G.nav.auto) G.nav.auto = false; G.destino = null; G.objetivo = null; return d; }
  if (clasico() && (G.objetivo || G.destino)) return clasicoDir();
  return (G.nav && G.nav.auto) ? NAV.pasoAuto() : d;
}
function actualizar(dt) {
  const P = G.P, D = G.D;
  G.t += dt;
  if (G.aviso && (G.aviso.t -= dt) <= 0) G.aviso = null;
  if (G.ciudad) return actualizarCiudad(dt);

  // Jugador
  COMBATE.actualizar(dt);
  if (!(G.t % 3 > dt)) LOGROS.revisar();   // cada ~3 s
  const dir = COMBATE.inmovil() ? { x: 0, y: 0 } : dirJuego();
  const vp = D.vel * COMBATE.factorVel();
  MAPA.mover(P, dir.x * vp * dt, dir.y * vp * dt);
  if (G.sinred && G.sinred.emp) MAPA.actualizarCampo(dt, G.sinred.emp.x, G.sinred.emp.y); else MAPA.actualizarCampo(dt, P.x, P.y);   // 0.27: en el Emperium todos van hacia el cristal
  moverMascota(dt); moverMerc(dt); MONT.mover(dt); MUNDO.actualizar(dt); SINRED.mover(dt); SINRED.actualizar(dt);
  if (dir.x || dir.y) { P.dx = dir.x; P.dy = dir.y; P.anda += dt; } else P.anda = 0;
  P.inv -= dt; P.golpe -= dt; P.herido -= dt; P.ataca -= dt;
  for (const id in P.buffs) if ((P.buffs[id] -= dt) <= 0) { delete P.buffs[id]; recalcular(); }
  P.vida = Math.min(D.vidaMax, P.vida + D.regen * dt);
  P.quieto = (dir.x || dir.y) ? 0 : (P.quieto || 0) + dt;   // sentado: quieto más de 1.5 s recupera el triple de SP
  P.sp = Math.min(D.spMax, P.sp + D.spRegen * (P.quieto > 1.5 ? 3 : 1) * dt);

  // Habilidades (todas automáticas)
  P.gcd = (P.gcd || 0) - dt;   // 0.43: pausa global entre habilidades: ya no salen todas a la vez
  for (const id of Object.keys(P.habs).sort((x, y) => (P.cds[x] || 0) - (P.cds[y] || 0))) {   // la que más lleva esperando va primero
    const h = habEf(id); if (h.tipo === 'pasiva') continue;
    if (COMBATE.inmovil() || (COMBATE.silenciado() && !h.fis)) continue;   // aturdido/congelado no actúa; en silencio solo la magia se corta
    P.cds[id] = (P.cds[id] || 0) - dt;
    if (clasico() && P.cds[id] <= 0 && ['cerca', 'arco', 'aura', 'proyectil', 'lluvia', 'muro', 'zona', 'trampa', 'halcon'].includes(h.tipo) && !clasicoApunta()) continue;   // 0.29: solo atacas lo que tocaste
    const sp = costoSP(id) ? Math.max(1, Math.round(costoSP(id) * (1 + Math.max(-0.8, (D.mod && D.mod.spCoste) || 0)))) : 0;   // 0.51: cartas que suben/bajan el coste de SP
    if (P.cds[id] <= 0 && sp > P.sp) { if ((G.sinSP || 0) <= G.t) { G.sinSP = G.t + 6; G.textos.push({ x: P.x, y: P.y - 50, v: 'Sin SP', t: 1, miss: true }); } continue; }
    const libreGcd = id === 'golpe' || h.tipo === 'buff' || h.tipo === 'escudo' || P.gcd <= 0;   // ataque básico y buffs no esperan
    if (P.cds[id] <= 0 && !libreGcd) continue;
    if (P.cds[id] <= 0 && usarHabilidad(id, P.habs[id])) {
      if (id !== 'golpe' && h.tipo !== 'buff' && h.tipo !== 'escudo') P.gcd = gcdDe(h) * D.cd;
      P.sp -= sp; COMBATE.alUsar(id);
      P.cds[id] = P.cdMax[id] = h.cd * D.cd * (1 - 0.05 * (P.habs[id] - 1));
      if (h.sonido) AUDIO.sfx(h.sonido, 0.6);
      if (id !== 'golpe' && (G.nombres[id] || 0) <= G.t) { G.nombres[id] = G.t + 2.5; G.textos.push({ x: P.x, y: P.y - 62, v: h.nombre + '!!', t: 1.1, hab: true }); }
      if (h.tipo === 'buff') G.fx.push({ tipo: 'resplandor', x: P.x, y: P.y, t: 0.7, d: 0.7 });
      else if (id !== 'golpe' && h.tipo !== 'curar' && h.tipo !== 'escudo') {   // rayos de luz al lanzar, como en RO
        const [o2] = masCercanos(P.x, P.y, 1, 500), a2 = o2 ? Math.atan2(o2.y - P.y, o2.x - P.x) : -0.6;
        G.fx.push({ tipo: 'rayos', x: o2 ? o2.x : P.x, y: o2 ? o2.y : P.y, ang: a2 + 1.2, n: h.fis ? 4 : 7, t: 0.32, d: 0.32 });
      }
      if (h.tipo !== 'curar') {   // animación de ataque o de lanzar magia mirando al objetivo
        if (!h.fis && h.tipo !== 'buff') efecto('spell', P.x, P.y, 0.5);   // círculo de hechizo al lanzar magia
        P.ataca = 0.35; P.atkAcc = h.fis ? 10 : 12; P.ultAtk = G.t;   // 10: ataque con arma, 12: lanzar magia
        const [o] = masCercanos(P.x, P.y, 1, 500);
        if (o) { P.fx = o.x - P.x; P.fy = o.y - P.y; }
        if (h.fis) AUDIO.sfx(AUDIO.sonidoDe(P.clase, 10), 0.6);
      }
    }
  }

  aparecerMonstruos(dt);
  if (typeof SEGADOR !== 'undefined') SEGADOR.actualizar(dt);
  armarRejilla();

  // Monstruos
  for (const e of G.enemigos) {
    if (e.vida <= 0) continue;
    if (e.veneno) { e.veneno.t -= dt; e.vida -= e.veneno.dps * dt; if (e.vida <= 0) { morir(e); continue; } if (e.veneno.t <= 0) e.veneno = null; }
    e.golpe -= dt; e.lento -= dt; e.anim += dt; e.ataca -= dt;
    if (e.aturdido > 0) { e.aturdido -= dt; continue; }   // aturdido: ni se mueve ni ataca
    if ((e.m.mvp || COMBATE.ATQ[e.spr]) && COMBATE.mvp(e, dt)) continue;           // ataques de MVP (0.14.2)
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
    if ((e.duel || e.sitio) && SINRED.paso(e, dt, d, dx, dy)) continue;   // 0.27: jugadores de IA y atacantes del Emperium
    if (typeof COMP !== 'undefined' && COMP.paso(e, dt, d, dx, dy)) continue;   // 0.19: pasivos, huidas, invocadores y ladrones
    const rg = COMBATE.rango(e);
    let v = (e.velX || e.m.vel) * (e.lento > 0 ? 0.5 : 1);
    if (e.m.fantasma) {   // 0.19: el Segador atraviesa muros y nunca se atasca
      e.x += dx / d * v * dt; e.y += dy / d * v * dt; e.dx = Math.sign(dx) || e.dx;
      if (d < e.m.tam + 12) { if (e.ataca <= 0) { e.ataca = 0.6; AUDIO.sfx(AUDIO.sonidoDe(e.spr, 2), 0.5, 'monstruo'); } herirJugador(e.dano, e); }
      if (e.m.jefe && !e.visto && d < RENDER.radioCorto() + e.m.tam) e.visto = true;
      continue;
    }
    if (rg && d < rg.rango && !G.fin) {   // arqueros y magos: se detienen a distancia y disparan
      e.tiro = (e.tiro === undefined ? rg.cd * Math.random() : e.tiro) - dt;
      if (e.tiro <= 0) { COMBATE.disparar(e, rg); e.tiro = rg.cd; }
      if (d > 130) v = 0;
    }
    const r = MAPA.rumbo(e.x, e.y) || { x: dx / d, y: dy / d };   // rodea árboles y acantilados
    MAPA.mover(e, r.x * v * dt + e.kx * dt, r.y * v * dt + e.ky * dt);
    e.kx *= 0.85; e.ky *= 0.85; e.dx = Math.sign(dx) || e.dx;
    // Se separan entre ellos para no encimarse
    vecinos(e.x, e.y, e.m.tam * 2, o => {
      if (o === e) return;
      const sx = e.x - o.x, sy = e.y - o.y, s = Math.hypot(sx, sy), min = (e.m.tam + o.m.tam) * 0.8;
      if (s > 0 && s < min) { const f = (min - s) / s * 0.5; MAPA.mover(e, sx * f, sy * f); }
    });
    if (d < e.m.tam + 12) { if (e.ataca <= 0) { e.ataca = 0.6; AUDIO.sfx(AUDIO.sonidoDe(e.spr, 2), 0.5, 'monstruo'); } herirJugador(e.dano, e); if (typeof COMP !== 'undefined') COMP.alTocar(e); }
    if (e.m.jefe && !e.visto && d < RENDER.radioCorto() + e.m.tam) e.visto = true;   // la barra del jefe sale cuando entra en pantalla
    if (d > 900) { reubicar(e); continue; }   // los rezagados vuelven cerca (jefes incluidos)
    // Atascos: sin camino hasta ti (se le acaba el campo o quedó en un rincón) o fuera de la vista sin acercarse → se reubica
    if ((e.revisa -= dt) <= 0) {
      e.revisa = 1;
      const sinCamino = MAPA.distEn(e.x, e.y) < 0, fuera = d > RENDER.radioVista();
      const avanza = e.dAnt - d > 15;
      e.atasco = sinCamino || (fuera && !avanza) ? e.atasco + 1 : 0;
      e.dAnt = d;
      if (e.atasco >= (sinCamino ? 2 : 3)) reubicar(e);
    }
  }
  G.enemigos = G.enemigos.filter(e => e.vida > 0);
  COMBATE.proyectiles(dt);

  // Proyectiles
  for (const p of G.proyectiles) {
    p.edad += dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
    vecinos(p.x, p.y + 10, 30, e => {
      if (p.t > 0 && Math.hypot(e.x - p.x, e.y - (p.y + 10)) < e.m.tam + p.r && !(p.tocados && p.tocados.has(e))) {
        golpear(e, p.dano, p.fis, p.ef);
        if (p.perf > 0) { p.tocados.add(e); p.perf--; } else p.t = 0;   // 0.15.6: las flechas de arquero atraviesan enemigos
        if (p.rebotes > 0) {   // salta al siguiente enemigo que no haya tocado
          p.tocados.add(e); p.rebotes--;
          const sig = masCercanos(p.x, p.y, 6, 260).find(o => !p.tocados.has(o));
          if (sig) { const a = Math.atan2(sig.y - p.y, sig.x - p.x); p.vx = Math.cos(a) * p.vel; p.vy = Math.sin(a) * p.vel; p.t = 1.2; AUDIO.sfx(p.sonImp, 0.4); }
        }
      }
    });
  }
  G.proyectiles = G.proyectiles.filter(p => p.t > 0);

  // Zonas (muros de fuego)
  for (const z of G.zonas) {
    z.t -= dt; z.tick -= dt; z.edad += dt;
    if (z.trampa) {
      if (z.edad < z.arma) continue;
      let pisada = false;
      vecinos(z.x, z.y, 22, e => { if (Math.hypot(e.x - z.x, e.y - z.y) < 18 + e.m.tam) pisada = true; });
      if (pisada) {
        vecinos(z.x, z.y, z.r, e => { if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.m.tam) golpear(e, z.dano, z.fis, { el: z.el }); });
        efecto(z.ef, z.x, z.y, z.esc); AUDIO.sfx(z.sonExp, 0.6); z.t = 0;
      }
      continue;
    }
    if (z.circ) {
      if (z.tick <= 0) {
        z.tick = 0.5;
        if (z.dano) vecinos(z.x, z.y, z.r, e => { if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.m.tam) golpear(e, z.dano, z.fis, z.ef); });
        if (z.cura && Math.hypot(P.x - z.x, P.y - z.y) <= z.r && P.vida < D.vidaMax) {
          const c = Math.min(z.cura, D.vidaMax - P.vida); P.vida += c; G.textos.push({ x: P.x, y: P.y - 30, v: '+' + Math.round(c), t: 0.7, cura: true });
        }
      }
      continue;
    }
    if (z.tick <= 0) {
      z.tick = 0.4;
      const mx = (z.x1 + z.x2) / 2, my = (z.y1 + z.y2) / 2, r = Math.hypot(z.x2 - z.x1, z.y2 - z.y1) / 2 + 20;
      vecinos(mx, my, r, e => { if (distSegmento(e.x, e.y, z) < e.m.tam + 10) golpear(e, z.dano, z.fis, { el: z.el }); });
    }
  }
  G.zonas = G.zonas.filter(z => z.t > 0);

  // Botín
  for (const b of G.botin) {
    const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy);
    if (d < D.iman || b.vuela) { b.vuela = true; const v = 380 * dt; b.x += dx / (d || 1) * v; b.y += dy / (d || 1) * v; }
    if (d < 16) { recoger(b); b.hecho = true; }
  }
  G.botin = G.botin.filter(b => !b.hecho);
  if (G.botin.length > 500) juntarExp();
  // 0.16.1: de vez en cuando aparece un objeto del suelo cerca de ti (carne, lupa o botella de fuego)
  G.objT = (G.objT == null ? 40 : G.objT) - dt;
  if (G.objT <= 0) {
    G.objT = 45 + Math.random() * 35;
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * 6.283, r = 140 + Math.random() * 160, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
      if (MAPA.libre(x, y)) { G.botin.push({ x, y, tipo: ['pollo', 'pollo', 'iman', 'bomba'][Math.floor(Math.random() * 4)] }); break; }
    }
  }

  for (const c of G.cadaveres) c.t += dt;
  G.cadaveres = G.cadaveres.filter(c => c.t < c.dur);
  for (const f of G.fx) f.t -= dt;
  G.fx = G.fx.filter(f => f.t > 0);
  for (const x of G.textos) { x.t -= dt; x.y -= 30 * dt; }
  G.textos = G.textos.filter(x => x.t > 0);

  if ((G.svT = (G.svT || 0) + dt) > 10) { G.svT = 0; guardarBase(); }
  if (revisarRegreso()) return;
  revisarPiso();
  if (G.t >= DURACION * (G.ciclo + 1) && !G.fin) nuevoCiclo();
  if (!G.modal && !G.fin) revisarSubida();
}
// 0.23: mazmorras con pisos: cada piso es otro mapa original; bajas solo (el jefe, el botín y tu mascota te siguen)
function revisarPiso() {
  const ps = G.mundo && G.mundo.pisos; if (!ps || G.ciudad) return;
  const tc = G.t - G.ciclo * DURACION; let i = 0;
  ps.forEach((p, k) => { if (tc >= p.desde) i = k; });
  if (i === (G.piso || 0)) return;
  G.piso = i; MAPA.cargar(ps[i].mapa);
  const [x, y] = MAPA.datos.inicio, P = G.P, cerca = (o, d) => { o.x = x + d; o.y = y + 20; if (!MAPA.libre(o.x, o.y)) { o.x = x; o.y = y; } };
  P.x = x; P.y = y;
  G.enemigos = G.enemigos.filter(e => e.m.jefe); G.enemigos.forEach((e, k) => cerca(e, 90 + k * 30));
  G.proyectiles = []; G.proyMon = []; G.zonas = []; G.avisos = []; G.cadaveres = []; G.nav = null;
  (G.botin || []).forEach(b => cerca(b, Math.random() * 60 - 30)); (G.cofres || []).forEach(c => cerca(c, Math.random() * 80 - 40));
  if (G.mascota) { G.mascota.x = x - 20; G.mascota.y = y + 10; } if (G.mercE) { G.mercE.x = x + 30; G.mercE.y = y + 14; }
  G.aviso = { txt: ps[i].nombre, t: 3, chico: false };
  AUDIO.sfx('ef_coin.wav', 0.5);
}
// Sin reloj de 15 min (0.10.6): al cumplir cada ciclo el mundo queda superado, los jefes y el MVP vuelven a salir y todo es más fuerte
function nuevoCiclo() {
  G.ciclo++; G.jefesHechos = 0;
  const primera = !(leerRecords()[G.mapa] || {}).gano;
  registrarRecord(true);
  G.aviso = { txt: primera ? `¡${G.mundo.nombre} superado! Sigues cazando: ciclo ${G.ciclo + 1}` : `Ciclo ${G.ciclo + 1}: los monstruos son más fuertes`, t: 4 };
  efecto('joblvup', G.P.x, G.P.y, 0.7); AUDIO.sfx('st_job_level_up.wav', 0.8);
}
function distSegmento(x, y, z) {
  const vx = z.x2 - z.x1, vy = z.y2 - z.y1, l2 = vx * vx + vy * vy;
  const k = Math.max(0, Math.min(1, ((x - z.x1) * vx + (y - z.y1) * vy) / l2));
  return Math.hypot(x - (z.x1 + vx * k), y - (z.y1 + vy * k));
}
// Si hay demasiadas gemas tiradas, las lejanas se juntan en una sola (no se pierde experiencia)
function juntarExp() {
  const P = G.P; let total = 0, lejos = null;
  G.botin = G.botin.filter(b => { if (b.tipo === 'exp' && Math.hypot(b.x - P.x, b.y - P.y) > 300) { total += b.v; lejos = lejos || b; return false; } return true; });
  if (lejos) G.botin.push({ x: lejos.x, y: lejos.y, tipo: 'exp', v: total, grande: true });
}

// Aviso de "objeto obtenido" en la parte alta de la pantalla (como el de RO)
function obtener(txt, ico) { (G.obtenidos || (G.obtenidos = [])).push({ txt, ico, hasta: Date.now() + 3200 }); if (G.obtenidos.length > 4) G.obtenidos.shift(); }
function recoger(b) {
  const P = G.P;
  if (b.tipo === 'exp') {
    P.exp += b.v;
    if (!G.ciudad) ganarBase(b.v);
    const antes = P.nivel;
    while (P.exp >= P.expSig) { P.exp -= P.expSig; P.nivel++; P.expSig = Math.round(3 + P.nivel * 2.2 + P.nivel * P.nivel * 0.07); G.pendientes++; OPC.vibrar(120); }
    if (P.nivel > antes) { efecto('h_levelup', P.x, P.y, 0.6); AUDIO.sfx('levelup.wav', 0.8); }
  } else if (b.tipo === 'pollo' || b.tipo === 'iman' || b.tipo === 'bomba') {
    G.textos.push({ x: P.x, y: P.y - 62, v: OBJETOS_SUELO[b.tipo].txt, t: 1.6, hab: true });
    AUDIO.sfx('ef_coin.wav', 0.8);
    if (b.tipo === 'pollo') { const c = Math.round(G.D.vidaMax * 0.5); P.vida = Math.min(G.D.vidaMax, P.vida + c); G.textos.push({ x: P.x, y: P.y - 30, v: '+' + c, t: 0.9, cura: true }); efecto('recovery', P.x, P.y, 0.5); }
    else if (b.tipo === 'iman') { for (const o of G.botin) o.vuela = true; G.fx.push({ tipo: 'resplandor', x: P.x, y: P.y, t: 0.7, d: 0.7 }); }
    else {   // bomba: arrasa lo que se ve en pantalla (a los jefes les quita 12% de su vida)
      efecto('meteor1', P.x, P.y, 1.4); efecto('firehit1', P.x, P.y, 2.2); AUDIO.sfx('ef_firewall.wav', 0.8); OPC.vibrar(150);
      for (const e of G.enemigos.slice()) {
        if (Math.hypot(e.x - P.x, e.y - P.y) > 560) continue;
        if (e.m.jefe) golpear(e, e.vidaMax * 0.12, false, { el: 'Fuego' }); else golpear(e, e.vidaMax + 9999, false, { el: 'Fuego' });
      }
    }
  } else if (b.tipo === 'pocion') {
    const c = Math.round(G.D.vidaMax * 0.3); P.vida = Math.min(G.D.vidaMax, P.vida + c);
    G.textos.push({ x: P.x, y: P.y - 30, v: '+' + c, t: 0.9, cura: true });
  } else if (b.tipo === 'caja') G.cofres.push(b);   // 0.16.2: se abre cuando no hay otra ventana (premios múltiples)
  else if (b.tipo === 'mat') ARTE.recoger(b);   // 0.54
  else if (b.tipo === 'equipo') {
    const d = EQUIPO.recibir(b.id);
    G.textos.push({ x: P.x, y: P.y - 62, v: '¡' + EQUIPO.def(b.id).n + (d ? '' : ' (vendido)') + '!', t: 1.6, hab: true });
    obtener(EQUIPO.def(b.id).n + (d ? '' : ' (vendido)'), 'assets/ui/items/eq/' + b.id + '.png');
    AUDIO.sfx('ef_coin.wav', 0.8);
  } else if (b.tipo === 'carta' && b.eq) {   // 0.33: carta de equipo del servidor (solo a la bolsa de cartas)
    const c = CARTAS_EQ[b.id]; EQUIPO.recibirCarta(b.id);
    G.textos.push({ x: P.x, y: P.y - 62, v: '¡' + c.nombre + '!', t: 1.6, hab: true });
    obtener(c.nombre, 'assets/ui/items/carta.png');
    AUDIO.sfx('ef_coin.wav', 0.8);
  } else if (b.tipo === 'carta') {
    EQUIPO.recibirCarta(b.id);   // además del bono temporal, la carta se queda en tu bolsa para insertarla en el equipo
    const n = P.cartas[b.id] || 0;
    if (n < MAX_CARTA) { P.cartas[b.id] = n + 1; recalcular(); }
    else G.zeny += 500;   // si ya tienes 3, la vendes
    G.textos.push({ x: P.x, y: P.y - 62, v: '¡' + CARTAS[b.id].nombre + '!', t: 1.6, hab: true });
    obtener(CARTAS[b.id].nombre, 'assets/ui/items/carta.png');
    AUDIO.sfx('ef_coin.wav', 0.8);
    revisarCombos();
  }
}

function aparecerMonstruos(dt) {
  if (G.sinred) return;   // 0.27: en la arena y en el Emperium los enemigos salen de SINRED
  const P = G.P;
  // Jefes a su hora
  const tc = G.t - G.ciclo * DURACION;   // tiempo dentro del ciclo
  const j = G.mundo.jefes[G.jefesHechos];
  if (j && tc >= j.t) {
    const jefe = crearMonstruo(j.id);
    if (!jefe) return;   // reintenta el siguiente cuadro
    G.jefesHechos++;
    G.jefe = jefe;
    if (jefe.m.mvp) { efecto('mvp', P.x, P.y, 0.7); AUDIO.sfx('st_mvp.wav', 0.8); }
    G.aviso = { txt: (MONSTRUOS[j.id].mvp ? '¡Apareció el MVP ' : '¡Apareció ') + MONSTRUOS[j.id].nombre + '!', t: 3.5 };
  }
  if (clasico()) {   // 0.29: población fija del campo, sin oleadas que crezcan
    if (!G.pool) G.pool = [...new Set(G.mundo.oleadas.flatMap(o => o.ids))];
    const pob = 34 + Math.min(16, Math.floor((G.P.nivel || 1) / 5));
    if (G.enemigos.length < pob && G.pool.length) { G.aparecer += dt / 0.9; while (G.aparecer >= 1) { G.aparecer--; const e = crearMonstruo(elegir(G.pool)); if (e && typeof COMP !== 'undefined') G.aparecer -= Math.min(COMP.alCrear(e), 3); } }
    return;
  }
  if (G.enemigos.length >= 320) return;
  G.aparecer += dt * (1.2 + G.t / (25 * ESC_TIEMPO)) * (1 + 0.1 * (G.mald || 0));
  let oleada = G.mundo.oleadas[0];
  for (const o of G.mundo.oleadas) if (tc >= o.desde) oleada = o;
  while (G.aparecer >= 1) { G.aparecer--; const e = crearMonstruo(elegir(oleada.ids)); if (e && typeof COMP !== 'undefined') G.aparecer -= COMP.alCrear(e); }   // 0.19: las manadas cuentan por todas sus crías
}
// Punto para aparecer: justo fuera de la vista (o a la distancia r), en suelo pisable y con camino hasta el jugador
function puntoAparicion(r) {
  const P = G.P, r0 = r || RENDER.radioVista() + 40;
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, r = i < 10 ? r0 : azar(200, r0);
    const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
    if (MAPA.libre(x, y) && MAPA.distEn(x, y) > 0) return { x, y };
  }
  return null;
}
// Los jefes nacen en el borde de la pantalla, para que se vean llegar
const puntoDe = m => (m.jefe && puntoAparicion(RENDER.radioCorto() * 0.85)) || puntoAparicion();
function reubicar(e) {
  const q = puntoDe(e.m);
  if (!q) return;
  e.x = q.x; e.y = q.y; e.kx = e.ky = 0; e.atasco = 0; e.dAnt = Infinity; e.revisa = 1;
}
function crearMonstruo(id) {
  const m = MONSTRUOS[id], q = puntoDe(m);
  if (!q) return null;
  const mult = G.mundo.mult, cic = 1 + 0.35 * (G.ciclo || 0), nv = (G.P && G.P.nivel) || 1, pj = m.mvp || m.jefe ? Math.pow(1 + Math.max(0, nv - 20) / 5, 1.55) * (1 + G.t / 1500) * (1 + 0.25 * ((G.mundo.dif || 1) - 1)) : 1 + Math.max(0, nv - 30) / 22, pd = 1 + Math.max(0, nv - 30) / 45 + (m.mvp || m.jefe ? Math.max(0, nv - 30) / 90 : 0),   /* 0.53/0.55: jefes y monstruos escalan más con tu nivel y con la dificultad del mapa (caían en 5-10 s) */ extra = pj * (m.mvp ? 2 : m.jefe ? 1.4 : G.clasico && !G.sinred ? 1 : 1 + G.t / (300 * ESC_TIEMPO)) * mult.vida * cic * (1 + 0.2 * (G.mald || 0));   // 0.15.6: los MVP aguantan el doble y los jefes 1.4× (caían en 10-30 s)   // con el tiempo aguantan más; los mapas difíciles, más
  const e = { id, m, spr: m.spr || id, dano: Math.round(m.dano * mult.dano * cic * pd * (1 + 0.15 * (G.mald || 0))), x: q.x, y: q.y, vida: m.vida * extra, vidaMax: m.vida * extra,
              golpe: 0, lento: 0, ataca: 0, kx: 0, ky: 0, dx: 1, anim: Math.random() * 5, veneno: null,
              revisa: 1, atasco: 0, dAnt: Infinity, visto: false };
  G.enemigos.push(e);
  return e;
}

// ---- Clase meta y Auto ----
// La meta elegida en opciones; si no hay, la que sale de tu clase actual (Novato sin meta: ninguna)
function metaActual() {
  const elegida = OPC.datos.meta && METAS[OPC.datos.meta];
  if (elegida) return OPC.datos.meta;
  if (METAS[G.P.clase]) return G.P.clase;   // 0.20: una 2-2 es su propia meta
  const cl = CLASES[G.P.clase], base = cl.base || G.P.clase;
  return Object.keys(METAS).find(k => METAS[k].base === base) || '';
}
// ¿La carta conviene a la clase meta (o a tu clase)? null en 'clases' = a todas
function cartaRecomendada(id) {
  const c = CARTAS[id], m = metaActual();
  return !c.clases || (!!m && c.clases.includes(METAS[m].base));
}
const nombresClases = l => l ? l.map(k => CLASES[k].nombre + '/' + (CLASES[k].segundas || [CLASES[k].segunda]).map(s => CLASES[s].nombre).join('/')).join(', ') : 'todas las clases';
// Elige la mejor opción para la build: habilidad nueva de tu clase → tu habilidad principal → atributo de la build → carta recomendada → lo demás
function puntajeOpcion(o) {
  const P = G.P, cl = CLASES[P.clase], m = metaActual(), pesos = m ? METAS[m].pesos : {};
  const propias = P.clase === 'novice' ? [] : [...(cl.base ? CLASES[cl.base].habs : []), ...cl.habs];
  if (o.tipo === 'evo') return 150;
  if (o.tipo === 'hab') {
    if (propias.includes(o.id) && !P.habs[o.id]) return 100;
    if (o.id === cl.habs[0] || (cl.base && o.id === CLASES[cl.base].habs[0])) return 70;
    return propias.includes(o.id) ? 55 : 25;
  }
  if (o.tipo === 'attr') return pesos[o.id] ? 30 + pesos[o.id] * 8 : 8;   // el atributo principal de la build (peso 5) empata con tu habilidad principal
  if (o.tipo === 'carta') return cartaRecomendada(o.id) ? 35 : 12;
  return 0;
}
function elegirAuto(ops) { return ops.slice().sort((a, b) => puntajeOpcion(b) - puntajeOpcion(a))[0]; }
// Clase recomendada en un cambio de clase: la del camino de tu meta
function claseRecomendada(lista) {
  const m = OPC.datos.meta && METAS[OPC.datos.meta] ? OPC.datos.meta : '';
  if (!m) return null;
  return lista.find(k => k === m || (CLASES[m] && CLASES[m].trans === k) || (CLASES[m] && CLASES[CLASES[m].trans] && CLASES[CLASES[m].trans].tercera === k)) || lista.find(k => k === METAS[m].base || CLASES[k].base === METAS[m].base) || null;
}

// ---- Subir de nivel ----
function revisarSubida() {
  const P = G.P;
  if (P.clase === 'novice' && nivelJob() >= NIVEL_CAMBIO_CLASE && !G.cambioClase) { G.cambioClase = true; UI.cambioClase(Object.keys(CLASES).filter(k => k !== 'novice' && !CLASES[k].base)); return; }
  const segs = CLASES[P.clase].segundas || (CLASES[P.clase].segunda ? [CLASES[P.clase].segunda] : null);   // 0.20: dos caminos (Caballero/Cruzado, Wizard/Sabio…)
  if (segs && nivelJob() >= NIVEL_SEGUNDA_CLASE && !G.cambio2) { G.cambio2 = true; UI.cambioClase(segs.map(s => CUENTA.datos.renacer ? CLASES[s].trans : s), true); return; }
  if (CLASES[P.clase].tercera && nivelJob() >= NIVEL_TERCERA_CLASE && !G.cambio3) { G.cambio3 = true; UI.cambioClase([CLASES[P.clase].tercera], 'tercera'); return; }   // 0.36
  if (G.pendientes > 0) {
    G.pendientes--;
    const ops = opcionesSubida();
    if (OPC.datos.auto && ops.length) {   // Auto: elige solo, sin pausar, y avisa qué tomó
      const o = elegirAuto(ops);
      aplicarOpcion(o);
      G.textos.push({ x: G.P.x, y: G.P.y - 78, v: 'Auto: ' + o.titulo, t: 1.4, hab: true });
      G.autoElegidas = (G.autoElegidas || 0) + 1;
    } else UI.subida(ops);
  } else if (G.cofres.length) abrirCofre(G.cofres.shift());
}
// ---- 0.16.2: Maldición y cofres con premios múltiples ----
const recompMald = () => 1 + 0.25 * ((G && G.mald) || 0);
function premiosCofre(b) {   // jefe: 3 premios, MVP: 5; la Maldición 3+ añade más. Los aplica y devuelve sus líneas
  const P = G.P, D = G.D, n = (b.mvp ? 5 : 3) + (G.mald >= 5 ? 2 : G.mald >= 3 ? 1 : 0), lin = [];
  const ev = evolucionesDisponibles()[0];
  for (let i = 0; i < n; i++) {
    const r = Math.random();
    if (i === 0 && ev) { aplicarOpcion({ tipo: 'evo', id: ev.hab, evo: ev }); lin.push('★ Evolución: ' + ev.nombre); continue; }
    if (r < 0.5) {
      const ops = opcionesSubida().filter(o => o.tipo !== 'nada');
      if (ops.length) { const o = ops[Math.floor(Math.random() * ops.length)]; aplicarOpcion(o); lin.push(o.titulo + ' · ' + o.sub); continue; }
    }
    if (r < 0.75) { const z = Math.round((40 + P.nivel * 2) * G.mundo.mult.exp * recompMald()); G.zeny += z; lin.push(z.toLocaleString('es-MX') + ' zeny'); continue; }
    if (r < 0.88) { P.vida = D.vidaMax; P.sp = D.spMax; lin.push('Vida y SP al máximo'); continue; }
    const dr = DROPS_EQ[b.spr];   // equipo de ese jefe según rAthena (nunca algo fuera de su tabla)
    if (dr && dr.length) { const [id] = dr[Math.floor(Math.random() * dr.length)]; const ok = EQUIPO.recibir(id); lin.push(EQUIPO.def(id).n + (ok ? '' : ' (vendido)')); obtener(EQUIPO.def(id).n, 'assets/ui/items/eq/' + id + '.png'); continue; }
    G.pendientes++; lin.push('Un nivel de bonificación');
  }
  if (CARTAS[b.spr] && Math.random() < (b.mvp ? 0.3 : 0.1)) { const c = { tipo: 'carta', id: b.spr }; recoger(c); lin.push(CARTAS[b.spr].nombre); }
  return lin;
}
function abrirCofre(b) {
  AUDIO.sfx('ef_coin.wav', 0.9); OPC.vibrar(120);
  const lin = premiosCofre(b);
  if (OPC.datos.auto) { G.textos.push({ x: G.P.x, y: G.P.y - 78, v: 'Cofre: ' + lin.length + ' premios', t: 1.6, hab: true }); return; }
  PANEL.abrir({ titulo: b.mvp ? '¡Cofre de MVP!' : '¡Cofre del jefe!', texto: `${lin.length} premios${G.mald ? ' (Maldición ' + G.mald + ')' : ''}`, cuerpo: c => {
    for (const t of lin) { const f = document.createElement('div'); f.className = 'k-fila'; f.textContent = '• ' + t; c.appendChild(f); }
  }, cerrar: 'Aceptar' });
}
function opcionesSubida() {
  const P = G.P, pool = [];
  const cl = CLASES[P.clase];
  const habs = [...CLASES.novice.habs, ...(cl.base ? CLASES[cl.base].habs : []), ...(P.clase === 'novice' ? [] : cl.habs)];
  for (const e of evolucionesDisponibles()) pool.push({ tipo: 'evo', id: e.hab, peso: 40, titulo: '★ ' + e.nombre, sub: 'Evolución de ' + HABILIDADES[e.hab].nombre, desc: `¡Evoluciona! Doble daño, recarga −20% y más alcance, proyectiles o rebotes (${HABILIDADES[e.pasiva].nombre} nv ${P.habs[e.pasiva]}).`, evo: e });
  for (const id of habs) {
    const lv = P.habs[id] || 0, h = HABILIDADES[id];
    if (lv < h.max) pool.push({ tipo: 'hab', id, peso: 3, titulo: h.nombre, sub: lv ? `Nivel ${lv + 1}` : 'Nueva habilidad', desc: h.desc });
  }
  for (const id in CARTAS) {
    const n = P.cartas[id] || 0;
    if (n < MAX_CARTA) pool.push({ tipo: 'carta', id, peso: 1.2, titulo: CARTAS[id].nombre, sub: n ? `${n + 1}/${MAX_CARTA}` : 'Carta', desc: CARTAS[id].desc });
  }
  for (const id in ATRIBUTOS) { const A = ATRIBUTOS[id]; pool.push({ tipo: 'attr', id, peso: 0.8, titulo: `${A.nombre} +${PUNTOS_ATRIBUTO}`, sub: `Atributo (${A.ro})`, desc: `${A.desc}. Mejor para: ${A.mejor}.` }); }
  const sale = [], vet = G.desterradas || (G.desterradas = new Set());
  for (let i = pool.length - 1; i >= 0; i--) if (vet.has(clavePool(pool[i]))) pool.splice(i, 1);
  { const i = pool.findIndex(o => o.tipo === 'evo'); if (i >= 0) sale.push(pool.splice(i, 1)[0]); }   // una evolución disponible siempre se ofrece
  while (sale.length < 3 && pool.length) {
    let r = Math.random() * pool.reduce((s, o) => s + o.peso, 0), i = 0;
    while ((r -= pool[i].peso) > 0) i++;
    sale.push(pool.splice(i, 1)[0]);
  }
  return sale;
}
const clavePool = o => o.tipo + ':' + o.id;
function aplicarOpcion(o) {
  const P = G.P;
  if (o.tipo === 'evo') {
    (P.evo || (P.evo = {}))[o.id] = { nombre: o.evo.nombre };
    G.aviso = { txt: '¡Evolución: ' + o.evo.nombre + '!', t: 3.5 }; efecto('joblvup', P.x, P.y, 0.7); AUDIO.sfx('st_job_level_up.wav', 0.9); OPC.vibrar(200);
  }
  if (o.tipo === 'hab') P.habs[o.id] = (P.habs[o.id] || 0) + 1;
  else if (o.tipo === 'carta') P.cartas[o.id] = (P.cartas[o.id] || 0) + 1;
  if (o.tipo === 'carta') setTimeout(revisarCombos, 0);
  else if (o.tipo === 'attr') P.attr[o.id] += PUNTOS_ATRIBUTO;
  recalcular();
}
// Las habilidades de tu clase quedan aprendidas en nivel 1 para siempre (hasta la ventana Skill, 0.11.4)
function darHabilidadesClase(P, id) {
  const cl = CLASES[id];
  for (const k of [...(cl.base ? CLASES[cl.base].habs : []), ...(id === 'novice' ? [] : cl.habs)]) if (!P.habs[k]) P.habs[k] = 1;
}
function cambiarClase(id) {
  G.P.clase = id;
  darHabilidadesClase(G.P, id);
  if (GUARDADO.pj) { const pj = GUARDADO.pj; pj.class = id; pj.jobLevel = 1; pj.jobExp = 0; GUARDADO.guardar(); EQUIPO.alCambiarClase(); }   // como en RO: el Job vuelve a 1 con la clase nueva (los puntos de habilidad se conservan)   // la clase es del personaje, no de la salida
  recalcular();
  G.aviso = { txt: '¡Ahora eres ' + CLASES[id].nombre + '!', t: 3 };
  efecto('joblvup', G.P.x, G.P.y, 0.6); AUDIO.sfx('st_job_level_up.wav', 0.8);
}

// ---- Nivel base permanente, puntos de estadística y Status (0.10.6) ----
const nivelBase = () => (GUARDADO.pj ? GUARDADO.pj.baseLevel : 1);
const nivelJob = () => (GUARDADO.pj ? GUARDADO.pj.jobLevel : 1);
function pesosAuto() {   // a dónde van los puntos con el reparto Auto: la build de tu clase meta
  const m = OPC.datos.meta && METAS[OPC.datos.meta] ? OPC.datos.meta : '';
  let k = m;
  if (!k) { const cl = CLASES[(GUARDADO.pj && GUARDADO.pj.class) || 'novice'], base = cl.base || (GUARDADO.pj && GUARDADO.pj.class); k = Object.keys(METAS).find(x => METAS[x].base === base) || ''; }
  return k ? METAS[k].pesos : { str: 1, agi: 1, vit: 2, int: 1, dex: 1, luk: 0.5 };
}
function gastarPunto(k) {   // sube un atributo permanente con puntos libres, al costo de RO
  const pj = GUARDADO.pj; if (!pj) return false;
  const v = pj.stats[k], c = costoStat(v);
  if (v >= STAT_MAX || pj.statPoints < c) return false;
  pj.stats[k]++; pj.statPoints -= c;
  if (G && G.P) { G.P.attr[k]++; recalcular(); }
  G && (G.baseSucia = true);
  return true;
}
function repartirAuto() {   // gasta todos los puntos libres según la build (el atributo más atrasado respecto a su peso)
  const pj = GUARDADO.pj; if (!pj) return 0;
  const pesos = pesosAuto(); let gastados = 0;
  for (let i = 0; i < 2000; i++) {
    let mejor = null, ms = Infinity;
    for (const k in pesos) { if (pj.stats[k] >= STAT_MAX || costoStat(pj.stats[k]) > pj.statPoints) continue; const sc = pj.stats[k] / pesos[k]; if (sc < ms) { ms = sc; mejor = k; } }
    if (!mejor) break;
    gastarPunto(mejor); gastados++;
  }
  return gastados;
}
// 0.39: lista de habilidades que muestra la ventana Skill y reparto Auto de los puntos de habilidad
function idsHabilidades(pj) {
  const clase = pj.class || 'novice', cl = CLASES[clase];
  return [...CLASES.novice.habs, ...(cl.base ? CLASES[cl.base].habs : []), ...(clase === 'novice' ? [] : cl.habs)];
}
function aprenderAuto() {   // gasta todos los puntos de habilidad: primero las que ya puedes subir con menos nivel (activas antes que pasivas)
  const pj = GUARDADO.pj; if (!pj) return 0;
  const clase = pj.class || 'novice', cl = CLASES[clase], ids = idsHabilidades(pj); let n = 0;
  for (let i = 0; i < 500 && pj.skillPoints > 0; i++) {
    let mejor = null, ms = Infinity;
    for (const id of ids) {
      const h = HABILIDADES[id], lv = pj.skills[id] || 1; if (!h || lv >= h.max) continue;
      const req = reqHabilidad(clase, id) || reqHabilidad(cl.base || clase, id); if (req && (pj.skills[req.id] || 1) < req.nivel) continue;
      const sc = lv / h.max + (h.tipo === 'pasiva' ? 0.5 : 0); if (sc < ms) { ms = sc; mejor = id; }
    }
    if (!mejor || !aprenderHabilidad(mejor)) break; n++;
  }
  return n;
}
function ganarJob(v) {
  const pj = GUARDADO.pj; if (!pj) return;
  const tope = jobMax(pj.class || 'novice');
  if (pj.jobLevel >= tope) { pj.jobExp = 0; return; }
  pj.jobExp += v * factorExpMapa(G.mapa, pj.baseLevel); G.baseSucia = true;
  while (pj.jobLevel < tope && pj.jobExp >= expJob(pj.jobLevel)) {
    pj.jobExp -= expJob(pj.jobLevel); pj.jobLevel++; pj.skillPoints++;
    G.aviso = { txt: `Nivel de Job ${pj.jobLevel} · +1 punto de habilidad`, t: 3, chico: true };
    efecto('joblvup', G.P.x, G.P.y, 0.6); AUDIO.sfx('st_job_level_up.wav', 0.7);
    if (pj.jobLevel >= tope) pj.jobExp = 0;
  }
  if (pj.repartirHab === 'auto' && pj.skillPoints > 0 && aprenderAuto()) G.aviso = { txt: `Nivel de Job ${pj.jobLevel} · habilidades subidas (Auto)`, t: 3, chico: true };
}
function ganarBase(v) {
  ganarJob(v * 0.9);
  const pj = GUARDADO.pj; if (!pj || pj.baseLevel >= NIVEL_MAX) return;
  pj.exp += v * factorExpMapa(G.mapa, pj.baseLevel); G.baseSucia = true;
  let subio = 0;
  while (pj.baseLevel < NIVEL_MAX && pj.exp >= expBase(pj.baseLevel)) {
    pj.exp -= expBase(pj.baseLevel); pj.baseLevel++; pj.statPoints += puntosPorNivel(pj.baseLevel); subio++;
  }
  if (!subio) return;
  const gastados = pj.repartir === 'auto' ? repartirAuto() : 0;
  G.aviso = { txt: `Nivel base ${pj.baseLevel}` + (pj.repartir === 'auto' ? (gastados ? ` · puntos repartidos (Auto)` : '') : ` · ${pj.statPoints} puntos libres`), t: 3, chico: true };
  efecto('joblvup', G.P.x, G.P.y, 0.6); AUDIO.sfx('st_job_level_up.wav', 0.7);
  GUARDADO.guardar(); G.baseSucia = false;
}
function aprenderHabilidad(id) {   // gasta 1 punto de habilidad (ventana Skill)
  const pj = GUARDADO.pj, h = HABILIDADES[id]; if (!pj || !h) return false;
  const lv = pj.skills[id] || 1, req = reqHabilidad(pj.class || 'novice', id);
  if (pj.skillPoints < 1 || lv >= h.max || (req && (pj.skills[req.id] || 1) < req.nivel)) return false;
  pj.skills[id] = lv + 1; pj.skillPoints--;
  if (G && G.P) { G.P.habs[id] = Math.max(G.P.habs[id] || 0, pj.skills[id]); recalcular(); }
  GUARDADO.guardar(); return true;
}
function guardarBase() { if (G && G.baseSucia) { G.baseSucia = false; GUARDADO.guardar(); } }
function morirBase() {   // morir: −1% de la exp del nivel base (sin bajar de nivel)
  const pj = GUARDADO.pj; if (pj) { pj.exp = Math.max(0, pj.exp - Math.round(expBase(pj.baseLevel) * 0.01)); GUARDADO.guardar(); }
}
function reiniciarStats() {   // el Instructor: devuelve todos los puntos gastados
  const pj = GUARDADO.pj; if (!pj) return;
  let total = 0; for (let n = 2; n <= pj.baseLevel; n++) total += puntosPorNivel(n);
  pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }; pj.statPoints = total;
  if (G && G.P) { Object.assign(G.P.attr, pj.stats); recalcular(); }
  if (pj.repartir === 'auto') repartirAuto();
  GUARDADO.guardar();
}

// Récord del mapa: mejor tiempo, si lo superaste (sobreviviste un ciclo) y MVP derrotados en total
function registrarRecord(supero) {
  const recs = leerRecords(), r = recs[G.mapa] || {};
  const nuevo = G.t > (r.t || 0) || (supero && !r.gano);
  recs[G.mapa] = Object.assign({}, r, { mvps: (r.mvps || 0) + (G.mvps - (G.mvpsReg || 0)), gano: !!(supero || r.gano) },
    nuevo ? { t: G.t, nivel: G.P.nivel, clase: G.P.clase, muertes: G.muertes } : {});
  G.mvpsReg = G.mvps;
  if (GUARDADO.pj) GUARDADO.pj.nivelMax = Math.max(GUARDADO.pj.nivelMax || 0, G.P.nivel);   // 0.54.2: sirve para poder equipar piezas de nivel alto
  if (GUARDADO.pj) { GUARDADO.pj.records = recs; GUARDADO.guardar(); }
  return nuevo;
}
// 0.39: cada salida empieza de cero: al volver a la ciudad se reinician clase, nivel base y de Job, estadísticas y habilidades; se conserva todo lo demás (equipo, mochila, cartas, zeny, mascotas, logros, récords)
function reiniciarSalida() {
  const pj = GUARDADO.pj; if (!pj || OPC.datos.reiniciar === false) return false;
  pj.class = 'novice'; pj.baseLevel = 1; pj.exp = 0; pj.jobLevel = 1; pj.jobExp = 0;
  pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }; pj.statPoints = 0; pj.skills = {}; pj.skillPoints = 0;
  GUARDADO.guardar(); return true;
}
function terminar(victoria) {
  if (G.sinred) return SINRED.terminarModo(victoria);   // 0.27: arena y Emperium tienen su propio final
  G.fin = victoria ? 'victoria' : 'derrota';
  OPC.vibrar(victoria ? 200 : 350);
  LOGROS.contar('ciclo', G.ciclo || 0);
  if (!victoria) { G.zeny = Math.floor(G.zeny * 0.8); morirBase(); }   // morir: pierdes el 20% del zeny ganado en la salida (los ahorros no se tocan)
  CUENTA.ganar(G.zeny);
  const nuevo = registrarRecord(victoria || G.ciclo > 0);
  UI.fin(victoria, nuevo);
  reiniciarSalida();
}

// Récords por mapa del personaje activo (los de antes, 'ro-records'/'ro-record', se migran al personaje 1 en guardado.js)
function leerRecords() { return GUARDADO.pj ? GUARDADO.pj.records : {}; }

// ---- Combos de cartas ----
function combosActivos() {
  const P = G && G.P;
  return P ? COMBOS.filter(cb => cb.cartas.every(id => P.cartas[id] > 0)) : [];
}
function revisarCombos() {
  if (!G) return;
  for (const cb of combosActivos()) if (!G.combos.has(cb.nombre)) {
    G.combos.add(cb.nombre);
    G.aviso = { txt: '¡Combo de cartas: ' + cb.nombre + '!', t: 3 };
    recalcular();
  }
}
// ---- 0.17.1: mercenario contratado: se dibuja con su sprite de RO, te sigue y pelea solo ----
const MERC = {
  arquero:    { clase: 'hunter',   sexo: 'f', arma: 'hunter_Bow_f',        rango: 340, cd: 1.0,  melee: false, mult: 1.0, snd: '_hit_arrow.wav', imp: 'hit' },
  lancero:    { clase: 'knight',   sexo: 'm', arma: 'knight_1hSpear_m',    rango: 52,  cd: 0.95, melee: true,  mult: 1.35, snd: 'ef_hit2.wav', imp: 'hit' },
  espadachin: { clase: 'swordman', sexo: 'm', arma: 'swordman_1hSword_m',  rango: 46,  cd: 0.7,  melee: true,  mult: 1.1, snd: 'ef_hit2.wav', imp: 'hit' },
};
function moverMerc(dt) {
  const k = G.merc && MERC[G.merc]; if (!k) { G.mercE = null; return; }
  const P = G.P;
  const m = G.mercE || (G.mercE = { id: G.merc, x: P.x + 30, y: P.y + 14, anda: 0, dx: 0, dy: 1, cd: 0.5, ataca: 0 });
  m.cd -= dt; m.ataca = Math.max(0, m.ataca - dt);
  let t = null, td = 1e9;
  for (const e of G.enemigos) { if (e.vida <= 0) continue; const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < td && Math.hypot(e.x - P.x, e.y - P.y) < 300) { td = d; t = e; } }
  if (t && Math.hypot(P.x - m.x, P.y - m.y) < 460) {
    m.dx = t.x - m.x; m.dy = t.y - m.y;
    if (td > k.rango * 0.9) {   // acercarse hasta tener alcance
      const v = G.D.vel * 1.15 * dt, l = td || 1; MAPA.mover(m, m.dx / l * v, m.dy / l * v); m.anda += dt;
    } else m.anda = 0;
    if (td <= k.rango && m.cd <= 0) {
      m.cd = k.cd; m.ataca = 0.35;
      golpear(t, (10 + P.nivel * 2) * k.mult, true, { impacto: k.imp, sonImp: k.snd });
      if (!k.melee) G.fx.push({ tipo: 'linea', x: m.x, y: m.y - 22, x2: t.x, y2: t.y - 14, t: 0.12, d: 0.12 });
    }
  } else moverSeguidor(m, dt, -1.7);
}
// ---- Mascota: como en RO, te sigue a unos pasos, pasea cerca cuando te detienes y respeta las paredes ----
function moverMascota(dt) { if (G.mascota) moverSeguidor(G.mascota, dt, 1); }
function moverSeguidor(m, dt, lado) {
  const P = G.P;
  m.pensar = (m.pensar || 0) - dt;
  const lejos = Math.hypot(P.x - m.x, P.y - m.y);
  if (lejos > 420 || (m.atasco || 0) > 1.5) {   // muy lejos o atorada: aparece a tu lado
    const a = Math.random() * Math.PI * 2;
    for (let k = 0; k < 8; k++) { const x = P.x + Math.cos(a + k) * 36, y = P.y + Math.sin(a + k) * 26; if (MAPA.libre(x, y)) { m.x = x; m.y = y; break; } }
    m.atasco = 0; m.meta = null; return;
  }
  const andando = P.anda > 0;
  if (andando) {
    // detrás de ti, un poco a un lado
    const l = Math.hypot(P.dx, P.dy) || 1;
    m.meta = { x: P.x - P.dx / l * 40 * Math.abs(lado) - P.dy / l * 16 * lado, y: P.y - P.dy / l * 30 * Math.abs(lado) + P.dx / l * 12 * lado };
  } else if (!m.meta || m.pensar <= 0) {
    // quieto: cada pocos segundos elige un lugar cerca de ti para pasear (o se queda)
    m.pensar = 2 + Math.random() * 3;
    const a = Math.random() * Math.PI * 2, r = 28 + Math.random() * 34;
    m.meta = Math.random() < 0.7 ? { x: P.x + Math.cos(a) * r * Math.abs(lado), y: P.y + Math.sin(a) * r * 0.75 * Math.abs(lado) } : { x: m.x, y: m.y };
  }
  const dx = m.meta.x - m.x, dy = m.meta.y - m.y, d = Math.hypot(dx, dy);
  if (d > 6) {
    const v = Math.min(G.D.vel * (lejos > 90 ? 1.35 : andando ? 1.05 : 0.45), d * 4) * dt;
    const x0 = m.x, y0 = m.y;
    MAPA.mover(m, dx / d * v, dy / d * v);
    const avance = Math.hypot(m.x - x0, m.y - y0);
    m.atasco = avance < v * 0.2 ? (m.atasco || 0) + dt : 0;
    if (avance < v * 0.2 && !andando) m.meta = null;   // no puede llegar: elige otro lugar
    m.anda += dt; m.dx = dx; m.dy = dy;
  } else { m.anda = 0; m.atasco = 0; m.dx = P.x - m.x; m.dy = P.y - m.y; }   // al detenerse te mira
}
