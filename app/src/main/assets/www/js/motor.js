'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  MOTOR: partida, jugador, habilidades automáticas, enemigos, jefes, aliados,
//  proyectiles, recogidos, subida de nivel y rutas de destino.
// ═══════════════════════════════════════════════════════════════════════════
let G = null;   // partida en curso (null en los menús)
const cv = document.getElementById('juego');
const cx = cv.getContext('2d');
let VW = 0, VH = 0, ZOOM = 1, DPR = 1;

const rnd = (a, b) => a + Math.random() * (b - a);
const elegir = a => a[(Math.random() * a.length) | 0];
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function ajustarPantalla() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  // Se ven unos 560 de ancho del mundo (como la cámara de Warcraft III) (más en tabletas), con el zoom de Opciones
  ZOOM = clamp(Math.min(VW / 560, VH / 300), 0.7, 2.4) * (AJ.zoom || 1);
}
window.addEventListener('resize', ajustarPantalla);

// ─── Rejilla espacial de enemigos ───
const CEL = 64;
let rejilla = new Map();
function rehacerRejilla() {
  rejilla = new Map();
  for (const e of G.en) {
    const k = ((e.x / CEL) | 0) * 73856093 ^ ((e.y / CEL) | 0) * 19349663;
    let a = rejilla.get(k); if (!a) rejilla.set(k, a = []); a.push(e);
  }
}
function cerca(x, y, r, fn) {
  const x0 = Math.floor((x - r) / CEL), x1 = Math.floor((x + r) / CEL), y0 = Math.floor((y - r) / CEL), y1 = Math.floor((y + r) / CEL);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
    const a = rejilla.get(i * 73856093 ^ j * 19349663); if (!a) continue;
    for (const e of a) if (e.vida > 0 && (e.x - x) ** 2 + (e.y - y) ** 2 <= (r + e.r) ** 2) fn(e);
  }
}
function masCercano(x, y, rmax, excluir) {
  let mejor = null, md = rmax * rmax;
  for (const e of G.en) { if (e.vida <= 0 || (excluir && excluir.has(e))) continue; const d = ((e.x - x) ** 2 + (e.y - y) ** 2) * (e.edifMapa ? 4 : 1); if (d < md) { md = d; mejor = e; } }   // los edificios, solo si no hay nadie más cerca
  return mejor;
}
function cercanos(x, y, rmax, n) {
  const l = [];
  for (const e of G.en) { if (e.vida <= 0) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < rmax * rmax) l.push([d, e]); }
  l.sort((a, b) => a[0] - b[0]);
  return l.slice(0, n).map(a => a[1]);
}

// ─── Estadísticas ───
const ST0 = () => ({ vida: 0, vel: 0, arm: 0, dano: 0, area: 0, cd: 0, crit: 0.05, critM: 0, eva: 0, regen: 0, robo: 0, iman: 0, xp: 0, oro: 0, proy: 0, hend: 0, atur: 0, espinas: 0, curaMatar: 0, bloq: 0, dproy: 0, perf: 0, almas: 0, explota: 0, quemaP: 0, lentoP: 0, revivir: 0, suerte: 0 });
function sumar(st, o, n) { for (const k in o) st[k] = (st[k] || 0) + o[k] * (n == null ? 1 : n); }
function recalcular() {
  const p = G.p, d = PJ[p.pj], st = ST0();
  for (const [k, n] of Object.entries(PERFIL.mejoras)) if (MEJORAS[k] && n) sumar(st, MEJORAS[k].st, n);
  for (const [k, n] of Object.entries(p.objs)) sumar(st, OBJ[k].st, n);
  for (const h of p.habs) if (H[h.id].t === 'pasiva') sumar(st, H[h.id].st, h.lvl);
  for (const s of p.extraSt) sumar(st, s);
  if (p.d2) D2.stats(st);   // (0.13) Diablo II: atributos, auras activas, maná
  let crece = 1;
  const creceBase = p.creceBase || 1;
  p.alt = false; p.lookAct = null;
  for (const b of p.buffs) { sumar(st, b.st); if (b.crece) crece = Math.max(crece, b.crece); const hb = H[b.id]; if (hb && hb.alt) p.alt = true; if (hb && hb.look) p.lookAct = hb.look; }
  if (p.d2) D2.despuesRecalcular();
  const viejaMax = p.vidaMax || 0;
  p.st = st;
  p.vidaMax = Math.max(30, d.vida + st.vida);
  if (viejaMax && p.vidaMax > viejaMax) p.vida += p.vidaMax - viejaMax;
  p.vida = Math.min(p.vida, p.vidaMax);
  p.vel = d.vel * (1 + st.vel);
  p.arm = d.arm + st.arm;
  p.mDano = (1 + st.dano) * (typeof BALANCE !== 'undefined' && BALANCE[p.pj] || 1);   // Fase 4: balance de cada personaje
  p.mArea = 1 + st.area;
  p.mCd = Math.max(0.3, 1 - st.cd);
  p.crece = crece * creceBase;
  p.iman = 70 * (1 + st.iman);
}
function nivelDe(id) { const h = G.p.habs.find(h => h.id === id); return h ? h.lvl : 0; }
function val(h, k) {   // valor de una habilidad a su nivel
  const d = H[h.id]; let v = d[k];
  if (v == null) return 0;
  if (d.mas && d.mas[k] != null) v += d.mas[k] * (h.lvl - 1);
  if (d.d2) {   // Diablo II: hasta nivel 10, con sinergias y maestrías
    if (k === 'dano') v *= D2.multDano(h, d);
    if (k === 'cd') v *= Math.max(0.6, 1 - 0.03 * (h.lvl - 1));
    return v;
  }
  if (k === 'dano') v *= 1 + 0.28 * (h.lvl - 1);
  if (k === 'cd') v *= Math.max(0.5, 1 - 0.06 * (h.lvl - 1));
  return v;
}
const entero = v => Math.floor(v) + (Math.random() < v - Math.floor(v) ? 1 : 0);

// ─── Partida nueva ───
function nuevaPartida(pjId, mapaIdx, modo) {
  const d = PJ[pjId], mapa = MAPAS[mapaIdx || 0];
  G = {
    pj: pjId, mapa, mapaIdx: mapaIdx || 0, modo: modo || 'normal', dif: DIFICULTADES[PERFIL.dif] ? PERFIL.dif : 'normal', difM: (DIFICULTADES[PERFIL.dif] || DIFICULTADES.normal).m, t: 0, pausa: false, fin: false, kills: 0, oroPartida: 0, danoHecho: 0,
    en: [], al: [], pr: [], pe: [], fx: [], areas: [], auras: [], ondas: [], gemas: [], nums: [],
    sigSpawn: 0, sigElite: 50, peligros: [], orbes: [], sigCerco: 90, jefesVistos: {}, jefe: null, ultimoFinal: 0, colaSubidas: 0, sacudir: 0,
    cam: { x: 0, y: 0 },
    p: { pj: pjId, x: 0, y: 0, r: 12, look: d.look, nivel: 1, xp: 0, xpSig: xpPara(1), vida: 1, vidaMax: 0, habs: [], objs: {}, buffs: [], extraSt: [],
      ult: null, fr: 0, frT: 0, izq: false, ang: Math.PI / 2, anim: null, alt: false, lookAct: null, inmune: 0, golpeado: 0, torb: null, hot: null, destino: null, etapa: 0, titulo: d.n, revividas: 0, orbAng: 0, mov: false },
  };
  const p = G.p;
  if (MAPA.cargar(mapa.id)) { [p.x, p.y] = MAPA.inicio(); G.cam.x = p.x; G.cam.y = p.y; }
  p.habs.push({ id: d.kit[0], lvl: 1, t: 0.5 });
  D2.iniciar(p);   // (0.13) clases de Diablo II: árbol, ranuras, maná y cinturón
  if (d.rasgo) p.habs.push({ id: d.rasgo, lvl: 1, t: 0, prestado: true });
  recalcular(); p.vida = p.vidaMax;
  RECURSOS.iniciar();   // (0.20) maná / energía y pociones de Warcraft y StarCraft
  if (p.d2) p.d2.mana = p.d2.manaMax;
  PERFIL.ultimoPj = pjId; PERFIL.ultimoMapa = mapa.id; PERFIL.partidas++; guardarPerfil();
  const looksMapa = [d.look, lookSkin(d.look, pjId)].concat(...mapa.oleadas.map(o => o[1]).flat().map(t => EN[t].look));
  ARTE.precargar(looksMapa);
  AUDIO.precargar(looksMapa, d.kit.concat(d.ult || [], d.rasgo || []));
  setTimeout(() => { if (G && G.p.pj === pjId) AUDIO.voz(d.look, 'listo') || AUDIO.voz(d.look, 'si'); }, 700);
  G.granjas = []; G.ovejas = []; G.sigOveja = 25;
  // en StarCraft, la fauna del planeta hace de oveja (Rhynadon, Bengalas, Ragnasaurio, Kakaru, Ursadon, Scantid)
  const TS = MAPAS_META[mapa.id] && MAPAS_META[mapa.id].tileset;
  G.critter = TS ? { badlands: 'rhynadon', jungle: 'bengalas', ashworld: 'ragnasaurio', twilight: 'kakaru', ice: 'ursadon', desert: 'scantid', platform: 'kakaru', install: 'scantid' }[TS] : null;
  if (G.critter) ARTE.precargar([G.critter]);
  ARTE.precargar(['oveja', 'oveja_voladora', 'rana']);
  if (G.modo === 'sheeptag') {
    // Sheep Tag: eres una oveja; no atacas, construyes granjas y aguantas a los lobos
    p.look = 'oveja'; p.titulo = 'Oveja (Sheep Tag)'; p.habs = []; p.ult = { id: 'granja', lvl: 1, carga: 1 };
    p.vidaMax = p.vida = SHEEPTAG.vidas; p.vel = SHEEPTAG.vel; p.st.regen = 0; p.st.eva = 0;
    ARTE.precargar(['oveja', 'lobo', 'lobo_escarcha', 'granja']); AUDIO.precargar(['oveja'], []);
    for (let i = 0; i < 3; i++) generarEnemigo('lobo_st');
    UI.anunciar('Sheep Tag', 'Construye granjas (★) y sobrevive 10 minutos a los lobos');
  } else for (let i = 0; i < 8; i++) generarEnemigo();
  if (AJ.cine !== false && G.modo !== 'sheeptag') CINE.precargar(escenasDe(pjId));
  UI.tema(mapa.fq);
  if (G.modo !== 'sheeptag') MISION.iniciar();
  UI.botonTienda(null);
  EVENTOS.iniciar();   // campamentos, edificios, tiendas y misiones secundarias del mapa
  if (G.obj) setTimeout(() => G && G.obj && UI.anunciar(mapa.n, '◆ ' + G.obj.texto), 3200);
  AUDIO.musicaInicia(mapa.id);
  return G;
}
function xpPara(n) { return Math.round(6 + (n - 1) * 5 + Math.pow(n, 1.5)); }

// ─── Animaciones (sprites de Warcraft III) ───
// Gira poco a poco hacia un ángulo (para que las unidades no cambien de dirección a saltos)
function girar(e, objetivo, dt, rapidez) {
  if (e.ang == null) { e.ang = objetivo; return; }
  let d = objetivo - e.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
  const m = (rapidez || 12) * dt;
  e.ang = Math.abs(d) <= m ? objetivo : e.ang + Math.sign(d) * m;
}
function animar(e, tipo, durMax) {
  const id = e.lookAct || e.look;
  const d = ARTE.duracion(id, tipo, e.alt) || 0.5;
  const vel = durMax && d > durMax ? d / durMax : 1;
  e.anim = { tipo, t: 0, vel, fin: d / vel, variante: (Math.random() * 4) | 0 };
}
function animUso(d, cd) {
  const p = G.p;
  if (d.t === 'torbellino') { p.anim = { tipo: 'channel', t: 0, vel: 1, fin: d.dur || 6, variante: 0 }; return; }
  if (d.t === 'pasiva' || d.t === 'aura' || d.t === 'orbita' && !d.ult || d.t === 'reencarnar') return;
  if (p.anim && p.anim.tipo === 'channel' && p.torb) return;
  // caminando, el golpe se ve igual pero más rápido (como cuando las unidades de Warcraft atacan al paso)
  const ataque = d.t === 'tajo' || d.t === 'disparo';
  const tope = p.mov ? (ataque ? 0.42 : 0.5) : (ataque ? 0.7 : 0.9);
  animar(p, ataque ? 'attack' : 'spell', Math.max(0.22, Math.min(cd * 0.9, tope)));
  p.anim.alPaso = p.mov;
}

// ─── Daño a enemigos ───
function golpear(e, dano, o) {
  if (!e || e.vida <= 0) return 0;
  const p = G.p; o = o || {};
  let d = dano;
  let crit = false;
  if (o.crit !== false && Math.random() < p.st.crit) { crit = true; d *= 1.75 + p.st.critM; }
  if (e.vuln && e.vuln.t > 0) d *= 1 + e.vuln.f;
  if (e.def) d *= 1 - e.def;
  if (e.dormido || e.vuelve) EVENTOS.despertar(e);   // criaturas de un campamento: si les pegas, despiertan
  e.vida -= d; e.flash = 0.08;
  G.danoHecho += d;
  if (d > 0 && AJ.numeros && G.nums.length < 70) G.nums.push({ x: e.x + rnd(-6, 6), y: e.y - e.r - 8, v: Math.round(d), t: 0.6, crit });
  if (p.st.robo || o.robo) curar(d * (p.st.robo + (o.robo || 0)) * 0.5);
  if (o.lento) e.lento = { f: Math.max(o.lento, e.lento ? e.lento.f : 0), t: o.dur || 1.5 };
  if (p.st.lentoP && o.proy) e.lento = { f: Math.max(p.st.lentoP, e.lento ? e.lento.f : 0), t: 1.5 };
  if (o.aturde && !e.jefe) e.stun = Math.max(e.stun || 0, o.aturde);
  else if (o.aturde && e.jefe) e.stun = Math.max(e.stun || 0, o.aturde * 0.25);
  if (o.quema || (o.proy && p.st.quemaP)) { const q = (o.quema || 0) + (o.proy ? p.st.quemaP : 0); e.dot = { dps: Math.max(e.dot && e.dot.t > 0 ? e.dot.dps : 0, dano * q), t: 3 }; }
  if (o.veneno) { e.ven = Math.min((e.ven || 0) + dano * o.veneno * 0.3, dano * o.veneno * 2); e.venT = 4; }
  if (o.vulnera) e.vuln = { f: o.vulnera, t: o.dur || 3 };
  if (o.debil) e.debil = { f: o.debil, t: o.dur || 3 };
  if (o.refleja) e.refleja = { f: o.refleja, t: o.dur || 3 };
  if (o.mal) e.mal = { look: o.mal, t: o.dur || 3 };
  // Polimorfia / Maleficio: se vuelve oveja o rana de verdad (deambula, no ataca); a los jefes les dura menos
  if (o.poli && e.vida > 0 && !e.edifMapa) convertir(e, o.poli, (o.dur || 2) * (e.jefe ? 0.3 : 1));
  if (o.melee && p.st.atur && !e.jefe && Math.random() < p.st.atur) { e.stun = Math.max(e.stun || 0, 1); G.fx.push({ tipo: 'texto', x: e.x, y: e.y - 20, s: '✪', c: '#ffd040', t: 0.5, dur: 0.5 }); }
  if (o.empuje && !e.jefe && !e.pesado) { const a = Math.atan2(e.y - (o.oy ?? p.y), e.x - (o.ox ?? p.x)); e.x += Math.cos(a) * o.empuje; e.y += Math.sin(a) * o.empuje; }
  if (e.vida <= 0) matar(e, o);
  return d;
}
function convertir(e, forma, dur) {
  if (!(e.poli > 0)) G.fx.push({ tipo: 'brillo', x: e.x, y: e.y - 10, c: forma === 'rana' ? '#a0ff60' : '#ffd0ff', t: 0.35, dur: 0.35 });
  e.poli = Math.max(e.poli || 0, dur); e.poliF = forma; e.carga = null; e.anim = null; e.vagar = Math.random() * 6.283;
}
function matar(e, o) {
  const p = G.p;
  e.vida = 0;
  G.kills++;
  if (p.st.curaMatar) curar(p.st.curaMatar);
  // gema de experiencia
  soltar(e.x, e.y, 'xp', e.xp);
  if (Math.random() < 0.035 * (e.jefe ? 0 : 1)) soltar(e.x + 6, e.y, 'oro', 1 + (Math.random() * 3 | 0));
  if (Math.random() < 0.012) soltar(e.x - 6, e.y, 'comida', 1);
  if (Math.random() < 0.0015) soltar(e.x, e.y + 6, 'iman', 1);
  if (e.elite) { soltar(e.x, e.y, 'cofre', 1); soltar(e.x + 10, e.y, 'oro', 15); }
  if (p.st.explota && !o.explosion) {   // Incinerar
    const r = 55 * p.mArea, dd = e.vidaMax * 0.25 * p.st.explota * 4 + 6;
    G.fx.push({ tipo: 'boom', x: e.x, y: e.y, r, c: '#ff7020', t: 0.3, dur: 0.3 });
    cerca(e.x, e.y, r, o2 => { if (o2 !== e) golpear(o2, dd, { explosion: true, crit: false }); });
  }
  if (p.st.almas && !e.jefe && Math.random() < p.st.almas && G.al.length < 40) {   // Frostmourne / Flecha Negra
    crearAliado(p.destino === 'banshee' ? 'arquero_esq' : 'alma', e.x, e.y, 20, 'almas');
  }
  for (const a of G.al) if (a.def.invocaAlMatar && dist2(a, e) < 200 * 200 && G.al.length < 40 && Math.random() < 0.3) { crearAliado(a.def.invocaAlMatar, e.x, e.y, 12, 'venganza'); break; }
  const dm = ARTE.tieneSprite(e.look) ? Math.min(2.2, ARTE.duracion(e.look, 'death') + 0.5) : 0.35;
  EVENTOS.muere(e);   // misiones secundarias, campamentos y edificios
  D2.alMorir(e);      // cadáveres (Explosión de Cadáver, Revivir) y pociones
  RECURSOS.soltarPocion(e);   // (0.20) pociones de Warcraft / StarCraft
  if (!e.edifMapa && (G.fx.length < 160 || e.jefe || e.elite)) G.fx.push({ tipo: 'muerte', x: e.x, y: e.y, look: e.look, izq: e.izq, ang: e.ang ?? Math.PI / 2, esc: e.escS || e.esc, t: dm, dur: dm });
  if (e.jefe) jefeMuerto(e);
  AUDIO.muerte(e.look);
}
function soltar(x, y, tipo, v) {
  if (tipo === 'xp' && G.gemas.length > 420) {   // demasiadas gemas: se juntan
    const g = G.gemas.find(g => g.tipo === 'xp'); if (g) { g.v += v; return; }
  }
  G.gemas.push({ x, y, tipo, v, vx: 0, vy: 0, atrae: false });
}
function curar(n) { const p = G.p; if (p.vida <= 0) return; p.vida = Math.min(p.vidaMax, p.vida + n); }

// ─── Daño al jugador ───
function danarJugador(d, fuente) {
  const p = G.p;
  if (p.inmune > 0 || G.fin) return;
  if (G.modo === 'sheeptag') {   // cada mordisco quita una vida
    p.vida -= 1; p.inmune = 2; p.golpeado = 0.4; G.sacudir = 0.3; AUDIO.sfx('oveja');
    G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r: 90, c: '#ff6060', t: 0.5, dur: 0.5 });
    cerca(p.x, p.y, 120, e => { const a = Math.atan2(e.y - p.y, e.x - p.x); MAPA.mover(e, Math.cos(a) * 70, Math.sin(a) * 70, 6); e.stun = 0.8; });
    if (p.vida <= 0) terminar(false); else UI.anunciar('¡Te mordieron!', 'Te quedan ' + p.vida + (p.vida === 1 ? ' vida' : ' vidas'));
    return;
  }
  if (Math.random() < Math.min(0.6, p.st.eva)) { if (G.nums.length < 70) G.nums.push({ x: p.x, y: p.y - 30, v: 'Esquiva', t: 0.5, c: '#a0e0ff' }); return; }
  if (fuente && fuente.proy && p.st.bloq) d *= 1 - Math.min(0.6, p.st.bloq);
  d = D2.alRecibir(d, fuente);   // Debilitar, Doncella de Hierro, Escudo de Energía, Armadura Gélida
  const a = p.arm;
  d *= a >= 0 ? 1 - (0.06 * a) / (1 + 0.06 * a) : 2 - Math.pow(0.94, -a);
  if (p.torb) d *= 0.5;
  p.vida -= d; p.golpeado = 0.15;
  if (fuente && fuente.e && p.st.espinas) golpear(fuente.e, d * p.st.espinas + 4, { crit: false });
  if (AJ.vibrar && navigator.vibrate && d > p.vidaMax * 0.06) try { navigator.vibrate(25); } catch (e) { /* nada */ }
  AUDIO.sfx('dano');
  if (p.vida <= 0) {
    if (p.ult && H[p.ult.id].t === 'reencarnar' && p.ult.carga >= 1) {   // Reencarnación de Cairne
      p.ult.carga = 0; p.vida = p.vidaMax; p.inmune = 3; UI.anunciar('¡Reencarnación!', 'Cairne vuelve a la batalla'); AUDIO.sfx('luz');
      G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r: 200, c: '#ffd070', t: 0.6, dur: 0.6 });
      return;
    }
    if (p.revividas < p.st.revivir) {
      p.revividas++; p.vida = p.vidaMax * 0.6; p.inmune = 3; UI.anunciar('Ankh de Reencarnación', 'Vuelves con el 60 % de vida'); AUDIO.sfx('luz');
      cerca(p.x, p.y, 220, e => golpear(e, 200, { crit: false, empuje: 60 }));
      return;
    }
    terminar(false);
  }
}

// ─── Aliados (invocaciones) ───
// (0.13.3) límites de invocaciones: 40 en total (como mucho), 5 trampas a la vez (como en Diablo II)
const MAX_ALIADOS = 40, MAX_TRAMPAS = 5;
function crearAliado(tipo, x, y, dur, fuente, nivel) {
  const d = INVOC[tipo]; if (!d) return null;
  if (d.trampa) { const tr = G.al.filter(a => a.def.trampa); if (tr.length >= MAX_TRAMPAS) { tr.sort((a, b) => a.t - b.t)[0].t = 0; } }   // la trampa más vieja se va
  else if (G.al.filter(a => !a.def.trampa).length >= MAX_ALIADOS) {
    const viejo = G.al.filter(a => !a.def.trampa && a.t < 900).sort((a, b) => a.t - b.t)[0];   // sustituye a la invocación temporal que menos le queda
    if (!viejo) return null; viejo.t = 0; viejo.vida = 0;
  }
  const lv = nivel || 1, m = 1 + 0.25 * (lv - 1);
  const a = { tipo, def: d, x: x + rnd(-14, 14), y: y + rnd(-14, 14), vida: d.vida * m * (1 + G.t / 900), vidaMax: d.vida * m * (1 + G.t / 900), dano: d.dano * m, cd: 0, t: dur || 30, fuente,
    look: d.copia ? G.p.look : d.looks ? d.looks[G.al.filter(x => x.tipo === tipo).length % d.looks.length] : d.look, r: d.r, fr: 0, frT: 0, izq: false, ang: Math.PI / 2 };
  if (G.p.d2) { const b = D2.bonoInvoc(tipo); a.vida *= b; a.vidaMax *= b; a.dano *= b; if (d.trampa) a.t *= 1 + 0.05 * (b - 1) * 10; }
  if (d.esc) a.esc = d.esc;
  G.al.push(a);
  return a;
}

// ─── Habilidades ───
function usar(h) {
  const d = H[h.id], p = G.p;
  const dano = val(h, 'dano') * p.mDano;
  const efe = { lento: d.lento, dur: d.poli ? val(h, 'dur') : d.dur, aturde: d.aturde, quema: d.quema, veneno: d.veneno, vulnera: d.vulnera, robo: d.robo, poli: d.poli };
  if (d.d2) { D2.efe(d, efe); if (D2.TIPOS[d.t]) return D2.usar(h, d, dano, efe); }
  switch (d.t) {
    case 'tajo': {
      const r = val(h, 'r') * p.mArea * p.crece;
      const obj = masCercano(p.x, p.y, r * 1.6);
      if (!obj) return false;
      const ang = Math.atan2(obj.y - p.y, obj.x - p.x);
      p.izq = Math.cos(ang) < 0; p.ang = ang;
      const golpeados = new Set();
      cerca(p.x, p.y, r, e => {
        let da = Math.atan2(e.y - p.y, e.x - p.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 1.15 || dist2(e, p) < 26 * 26) { golpeados.add(e); golpear(e, dano, Object.assign({ melee: true, empuje: 6 }, efe)); }
      });
      if (p.st.hend) cerca(p.x, p.y, r * 1.3, e => { if (!golpeados.has(e)) golpear(e, dano * Math.min(1, p.st.hend * 3), { melee: true, crit: false }); });
      G.fx.push({ tipo: 'tajo', x: p.x, y: p.y - 10, ang, r: Math.min(r, 110), c: d.c, t: 0.18, dur: 0.18, ancho: p.st.hend ? 3.6 : 2.3, fino: ARTE.tieneSprite(p.lookAct || p.look) });
      AUDIO.sfx('tajo');
      return true;
    }
    case 'disparo': {
      const n = Math.max(1, entero(val(h, 'cant')) + entero(p.st.proy));
      const objs = cercanos(p.x, p.y, 560, n);
      if (!objs.length) return false;
      const base = Math.atan2(objs[0].y - p.y, objs[0].x - p.x);
      p.izq = Math.cos(base) < 0; p.ang = base;
      const ya = IMPACTO_YA[h.id];
      if (ya) {   // (0.13.1) armas sin proyectil en el original: el impacto aparece sobre el blanco
        for (let i = 0; i < n; i++) {
          const o = objs[i % objs.length]; if (o.vida <= 0) continue;
          golpear(o, dano * (1 + p.st.dproy), Object.assign({ proy: true }, efe));
          if (d.expl) cerca(o.x, o.y, d.expl * p.mArea, o2 => { if (o2 !== o) golpear(o2, dano * 0.6, Object.assign({}, efe, { crit: false })); });
          fxSpr(ya[0], o.x + rnd(-4, 4), o.y - 10 + rnd(-4, 4), ya[1]);
          if (ya[2]) G.fx.push({ tipo: 'rayo', x: p.x, y: p.y - 18, x2: o.x, y2: o.y - 10, c: d.c, t: 0.25, dur: 0.25, tex: ya[2] });
        }
        AUDIO.sfx(/fusil|gauss|c10/.test(h.id) ? 'disparo' : 'rayo');
        return true;
      }
      for (let i = 0; i < n; i++) {
        let ang;
        if (d.abanico) ang = base + (i - (n - 1) / 2) * d.abanico / Math.max(1, (n - 1) / 2) * 0.5;
        else { const o = objs[i % objs.length]; ang = Math.atan2(o.y - p.y, o.x - p.x) + (i >= objs.length ? rnd(-0.25, 0.25) : 0); }
        const vel = d.vel || 500;
        G.pr.push({ x: p.x, y: p.y - 14, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, vel, dano: dano * (1 + p.st.dproy), r: (d.tam || 5) * Math.sqrt(p.mArea),
          perf: (d.perf || 0) + entero(p.st.perf), reb: entero(val(h, 'reb')), hit: new Set(), vida: 1.6, c: d.c, busca: d.busca ? objs[i % objs.length] : null,
          expl: d.expl ? d.expl * p.mArea : 0, efe: Object.assign({ proy: true }, efe), fx: FX_MISIL[h.id], imp: IMPACTO_PROY[h.id] });
      }
      AUDIO.sfx(/flecha|arco|lanza/.test(h.id) ? 'flecha' : /fuego|lava|llamas/.test(h.id) ? 'fuego' : /escarcha/.test(h.id) ? 'hielo' : 'disparo');
      return true;
    }
    case 'cadena': {
      let e = masCercano(p.x, p.y, val(h, 'r'));
      if (!e) return false;
      const vistos = new Set();
      p.ang = Math.atan2(e.y - p.y, e.x - p.x); p.izq = Math.cos(p.ang) < 0;
      let px = p.x, py = p.y - 14, saltos = entero(val(h, 'saltos'));
      for (let i = 0; i <= saltos && e; i++) {
        vistos.add(e);
        if (RAYO_TEX[h.id] !== null) G.fx.push({ tipo: 'rayo', x: px, y: py, x2: e.x, y2: e.y - 10, c: d.c, t: 0.3, dur: 0.3, tex: RAYO_TEX[h.id] });
        golpear(e, dano * Math.pow(0.85, i), efe);
        if (FX_CADENA[h.id]) fxSpr(FX_CADENA[h.id], e.x, e.y - 6, 0.9, 0.6);
        px = e.x; py = e.y - 10;
        e = masCercano(e.x, e.y, 190, vistos);
      }
      AUDIO.sfx(h.id === 'quemar_alma' ? 'fuego' : 'rayo');
      return true;
    }
    case 'area': {
      const olas = Math.max(1, entero(val(h, 'olas') || 1));
      for (let w = 0; w < olas; w++) G.areas.push({ ola: w * (d.ult ? 0.55 : 0.45), h, dano, r: val(h, 'r') * p.mArea, cant: entero(val(h, 'cant')), retraso: d.retraso || 0, c: d.c, efe, id: h.id });
      return true;
    }
    case 'nova': {
      const r = val(h, 'r') * p.mArea * p.crece;
      if (!d.ult && !masCercano(p.x, p.y, r)) return false;
      cerca(p.x, p.y, r, e => golpear(e, dano, Object.assign({ empuje: 18 }, efe)));
      if (d.cura) curar(p.vidaMax * d.cura);
      if (d.inmune) p.inmune = Math.max(p.inmune, d.inmune);
      G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r, c: d.c, t: 0.45, dur: 0.45 });
      if (FX_NOVA[h.id]) fxSpr(FX_NOVA[h.id][0], p.x, p.y, Math.max(0.6, Math.min(2.6, r / FX_NOVA[h.id][1])));
      if (d.ult) G.sacudir = 0.3;
      AUDIO.sfx(d.cura ? 'luz' : 'nova');
      return true;
    }
    case 'cura': {
      let c = val(h, 'cura');
      if (d.sacrifica) { const a = G.al.find(a => a.fuente !== 'almas_no'); if (a) { a.vida = 0; c *= 1.6; G.fx.push({ tipo: 'anillo', x: a.x, y: a.y, r: 40, c: d.c, t: 0.3, dur: 0.3 }); } }
      if (d.dur) p.hot = { t: d.dur, ps: p.vidaMax * c / d.dur, dano, r: (d.r || 0) * p.mArea, c: d.c, tick: 0 };
      else curar(p.vidaMax * c);
      if (d.dano && !d.dur) { const r = val(h, 'r') * p.mArea; cerca(p.x, p.y, r, e => golpear(e, dano, efe)); G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r, c: d.c, t: 0.4, dur: 0.4 }); }
      G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: d.c, t: 0.6, dur: 0.6 });
      fxSpr(FX_NOVA[h.id] ? FX_NOVA[h.id][0] : 'fx_curar', p.x, p.y + 2, 1.3);
      AUDIO.sfx('luz');
      return true;
    }
    case 'escudo':
      p.inmune = Math.max(p.inmune, val(h, 'dur'));
      G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: d.c, t: 0.5, dur: 0.5 });
      AUDIO.sfx('luz');
      return true;
    case 'buff': {
      const dur = val(h, 'dur');
      p.buffs.push({ id: h.id, st: d.st, t: dur, crece: d.crece });
      if (d.inmune) p.inmune = Math.max(p.inmune, d.inmune);
      if (d.salto) {   // Parpadeo: lejos del enemigo más cercano
        const e = masCercano(p.x, p.y, 300);
        const a0 = e ? Math.atan2(p.y - e.y, p.x - e.x) : Math.random() * 6.28;
        G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: d.c, t: 0.4, dur: 0.4 });
        // (0.13.2) nunca fuera del mapa ni dentro de un muro: prueba direcciones y distancias hasta dar con suelo pisable
        const L = MAPA.limites ? MAPA.limites() : null, ok = (x, y) => (!L || (x > L[0] + 30 && x < L[2] - 30 && y > L[1] + 30 && y < L[3] - 30)) && (!MAPA.activo || MAPA.alcanzable(x, y));
        let hecho = false;
        for (const f of [1, 0.7, 0.45]) { for (let k = 0; k < 12 && !hecho; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.52, x = p.x + Math.cos(a) * d.salto * f, y = p.y + Math.sin(a) * d.salto * f; if (ok(x, y)) { p.x = x; p.y = y; hecho = true; } } if (hecho) break; }
        if (!MAPA.alcanzable(p.x, p.y)) MAPA.desatascar(p);
      }
      if (d.arma && !p.habs.find(x => x.id === d.arma)) p.habs.push({ id: d.arma, lvl: h.lvl, t: 0, temporal: dur });
      recalcular();
      AUDIO.sfx(d.ult ? 'invocar' : 'luz');
      return true;
    }
    case 'invocar': {
      const n = entero(val(h, 'cant')), dur = d.dur || 30;
      const mios = G.al.filter(a => a.fuente === h.id).length;
      const faltan = d.ult ? n : Math.max(0, n - mios);
      if (!faltan) return true;
      const inv = d.formas ? d.formas[Math.min(d.formas.length - 1, Math.floor((h.lvl - 1) / 2.5))] : d.inv;   // Gólem: barro, sangre, hierro, fuego
      for (let i = 0; i < faltan; i++) crearAliado(inv, p.x, p.y, dur, h.id, h.lvl);
      if (d.impacto) { const r = d.impacto * p.mArea; cerca(p.x, p.y, r, e => golpear(e, 80 * p.mDano * h.lvl, { aturde: 1, empuje: 30 })); G.fx.push({ tipo: 'boom', x: p.x, y: p.y, r, c: '#80ff40', t: 0.5, dur: 0.5 }); G.sacudir = 0.3; }
      G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r: 50, c: '#c0a0ff', t: 0.35, dur: 0.35 });
      AUDIO.sfx('invocar');
      return true;
    }
    case 'onda': {
      const obj = masCercano(p.x, p.y, val(h, 'largo') || 320);
      if (!obj) return false;
      const ang = Math.atan2(obj.y - p.y, obj.x - p.x), v = d.vel || 500;
      p.izq = Math.cos(ang) < 0; p.ang = ang;
      G.ondas.push({ x: p.x, y: p.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vel: v, rec: 0, largo: val(h, 'largo') * p.mArea, ancho: val(h, 'ancho') * p.mArea, dano, efe, hit: new Set(), c: d.c, ang, id: h.id });
      AUDIO.sfx(/aliento/.test(h.id) ? 'fuego' : 'nova');
      return true;
    }
    case 'torbellino':
      p.torb = { t: val(h, 'dur'), dano, r: val(h, 'r') * p.mArea, c: d.c, quema: d.quema, tick: 0 };
      AUDIO.sfx('tajo');
      return true;
    case 'aura':   // solo las definitivas (Terremoto, Muerte y Descomposición): las normales son continuas
      G.auras.push({ x: p.x, y: p.y, sigue: true, r: val(h, 'r') * p.mArea, dano, pct: d.pct, lento: d.lento, t: d.dur, dur: d.dur, c: d.c, tick: 0, id: h.id });
      G.sacudir = 0.25; AUDIO.sfx('nova');
      return true;
    case 'tornado':
      G.auras.push({ x: p.x + 60, y: p.y, mueve: true, vx: 0, vy: 0, r: val(h, 'r') * p.mArea, dano, lento: 0.5, t: d.dur, dur: d.dur, c: d.c, tick: 0, tornado: true });
      AUDIO.sfx('nova');
      return true;
    case 'orbita':   // definitiva (Langostas): enjambre temporal
      p.orbTemp = { t: d.dur, h, n: d.cant, r: d.r * p.mArea, dano, robo: d.robo };
      AUDIO.sfx('invocar');
      return true;
    case 'encanto': {
      let mejor = null;
      for (const e of G.en) if (!e.jefe && !e.edifMapa && e.vida > 0 && dist2(e, p) < 520 * 520 && (!mejor || e.vidaMax > mejor.vidaMax)) mejor = e;
      if (!mejor) return false;
      for (let i = 0; i < 1 + h.lvl - 1; i++) {
        const e = i === 0 ? mejor : G.en.filter(x => !x.jefe && !x.edifMapa && x.vida > 0 && dist2(x, p) < 400 * 400).sort((a, b) => b.vidaMax - a.vidaMax)[0];
        if (!e) break;
        const a = crearAliado('encantado', e.x, e.y, 40, h.id);
        Object.assign(a, { look: e.look, vida: e.vidaMax * 2, vidaMax: e.vidaMax * 2, dano: e.dano * 2.5 * p.mDano, r: e.r, esc: e.esc, x: e.x, y: e.y });
        e.vida = 0; if (e.campo || e.grupo) EVENTOS.muere(e); G.fx.push({ tipo: 'brillo', x: e.x, y: e.y, c: d.c, t: 0.6, dur: 0.6 });
      }
      AUDIO.sfx('invocar');
      return true;
    }
    case 'polimorfia': {
      const dur = d.dur + h.lvl - 1;
      for (const e of G.en) if (e.vida > 0 && Math.abs(e.x - p.x) < VW / ZOOM / 2 + 30 && Math.abs(e.y - p.y) < VH / ZOOM / 2 + 30) {
        convertir(e, 'oveja', dur); e.vuln = { f: 0.5, t: dur };
      }
      G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r: 400, c: d.c, t: 0.7, dur: 0.7 });
      AUDIO.sfx('oveja');
      return true;
    }
    case 'granja': {
      const a = p.ang ?? Math.PI / 2, gx = p.x + Math.cos(a) * 30, gy = p.y + Math.sin(a) * 30;
      if (MAPA.activo && MAPA.bloqueado(gx, gy)) return false;
      G.granjas.push({ granja: true, x: gx, y: gy, r: 22, vida: SHEEPTAG.granjaVida, vidaMax: SHEEPTAG.granjaVida, t: 0 });
      if (G.granjas.length > SHEEPTAG.maxGranjas) G.granjas.shift();
      G.fx.push({ tipo: 'brillo', x: gx, y: gy, c: '#ffe0a0', t: 0.35, dur: 0.35 });
      AUDIO.sfx('objeto');
      return true;
    }
    case 'transmutar': {
      const r = d.r * p.mArea;
      let n = 0;
      cerca(p.x, p.y, r, e => {
        if (!e.jefe && (e.vida < e.vidaMax * (d.umbral + 0.1 * (h.lvl - 1)) || e.vidaMax < 60)) { soltar(e.x, e.y, 'oro', 2); matar(e, {}); n++; }
        else golpear(e, 60 * p.mDano * h.lvl, {});
      });
      G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r, c: '#ffd700', t: 0.6, dur: 0.6 });
      AUDIO.sfx('oro');
      return true;
    }
  }
  return false;
}

// Áreas con retraso (Ventisca, Ataque de Llamas, Lluvia de Estrellas…)
function procesarAreas(dt) {
  const p = G.p;
  for (const a of G.areas) {
    if (a.ola > 0) { a.ola -= dt; continue; }
    if (!a.puestas) {
      a.puestas = [];
      const objs = G.en.filter(e => e.vida > 0 && Math.abs(e.x - p.x) < VW / ZOOM / 2 + 40 && Math.abs(e.y - p.y) < VH / ZOOM / 2 + 40);
      for (let i = 0; i < a.cant; i++) {
        const o = objs.length ? elegir(objs) : null;
        a.puestas.push(o ? { x: o.x + rnd(-10, 10), y: o.y + rnd(-10, 10) } : { x: p.x + rnd(-200, 200), y: p.y + rnd(-150, 150) });
      }
      a.t = a.retraso;
    }
    a.t -= dt;
    if (a.t <= 0 && !a.hecha) {
      a.hecha = true;
      for (const q of a.puestas) {
        cerca(q.x, q.y, a.r, e => golpear(e, a.dano, a.efe));
        if (a.id === 'lluvia_flechas') for (let k = 0; k < 4; k++) G.fx.push({ tipo: 'cae', look: 'm_flecha', x: q.x + rnd(-a.r, a.r) * 0.7, y: q.y + rnd(-a.r, a.r) * 0.5, t: 0.35, dur: 0.35 });
        else if (!FX_AREA[a.id] || !ARTE.tieneSprite(FX_AREA[a.id][0])) G.fx.push({ tipo: 'boom', x: q.x, y: q.y, r: a.r, c: a.c, t: 0.4, dur: 0.4, id: a.id });
        if (FX_AREA[a.id]) fxSpr(FX_AREA[a.id][0], q.x, q.y, Math.max(0.5, Math.min(2.2, a.r / FX_AREA[a.id][1])));
        if (a.efe.quema && !/estrellas/.test(a.id)) G.auras.push({ x: q.x, y: q.y, r: a.r * 0.8, dano: a.dano * a.efe.quema * 0.5, t: 2, dur: 2, c: a.c, tick: 0, suelo: true });
      }
      AUDIO.sfx(/ventisca|nova_escarcha/.test(a.id) ? 'hielo' : /llamas|fuego|volcan|cohete|granada/.test(a.id) ? 'fuego' : /estrella|maleficio|silencio|sueno|destierro/.test(a.id) ? 'luz' : 'nova');
    }
  }
  G.areas = G.areas.filter(a => !a.hecha);
}

// ─── Subir de nivel ───
function ganarXp(v) {
  const p = G.p;
  p.xp += v * (1 + p.st.xp);
  while (p.xp >= p.xpSig) { p.xp -= p.xpSig; p.nivel++; p.xpSig = xpPara(p.nivel); G.colaSubidas++; fxSpr('fx_nivel', p.x, p.y + 2, 1, 1.3); }
}
function opcionesSubida() {
  const p = G.p, d = PJ[p.pj], ops = [];
  const kit = d.kit.map(id => cambiada(id)).concat(p.extraKit || []);
  for (const id of kit) {
    const h = p.habs.find(h => h.id === id);
    if (!h) ops.push({ tipo: 'hab', id, lvl: 0, peso: 3.2 });
    else if (h.lvl < MAX_HAB) ops.push({ tipo: 'hab', id, lvl: h.lvl, peso: 3 });
  }
  for (const h of p.habs) if (h.prestado && h.lvl < MAX_HAB) ops.push({ tipo: 'hab', id: h.id, lvl: h.lvl, peso: 1.2 });
  if (p.ult && p.ult.lvl < MAX_ULT && p.nivel >= NIVEL_ULT * p.ult.lvl + NIVEL_ULT) ops.push({ tipo: 'ult', id: p.ult.id, lvl: p.ult.lvl, peso: 6 });
  const ultId = ultActual();
  if (ultId && !p.ult && p.nivel >= NIVEL_ULT) ops.push({ tipo: 'ult', id: ultId, lvl: 0, peso: 9 });
  const nObj = Object.keys(p.objs).length;
  for (const id in OBJ) {
    const l = p.objs[id] || 0;
    if (l >= MAX_OBJ_NIVEL || (!l && nObj >= MAX_OBJ)) continue;
    ops.push({ tipo: 'obj', id, lvl: l, peso: l ? 1.6 : 1 });
  }
  const n = 3 + (Math.random() < p.st.suerte ? 1 : 0);
  const out = [];
  while (out.length < n && ops.length) {
    let tot = ops.reduce((s, o) => s + o.peso, 0), r = Math.random() * tot, i = 0;
    for (; i < ops.length; i++) { r -= ops[i].peso; if (r <= 0) break; }
    out.push(ops.splice(Math.min(i, ops.length - 1), 1)[0]);
  }
  if (!out.length) out.push({ tipo: 'oro', id: 'oro', v: 25 }, { tipo: 'cura', id: 'cura' });
  return out;
}
// (0.13.3) Auto aprender en Warcraft y StarCraft: definitiva → habilidades (las nuevas primero, luego la de menos nivel)
// → si ya no hay habilidades: con poca vida, el Festín; si no, objetos y, al final, la bolsa de oro (o cristales)
function autoOpcion() {
  const p = G.p, d = PJ[p.pj];
  const ultId = ultActual();
  if (ultId && !p.ult && p.nivel >= NIVEL_ULT) return { tipo: 'ult', id: ultId, lvl: 0 };
  if (p.ult && p.ult.lvl < MAX_ULT && p.nivel >= NIVEL_ULT * p.ult.lvl + NIVEL_ULT) return { tipo: 'ult', id: p.ult.id, lvl: p.ult.lvl };
  const kit = d.kit.map(id => cambiada(id)).concat(p.extraKit || []);
  const nueva = kit.find(id => !p.habs.find(h => h.id === id));
  if (nueva) return { tipo: 'hab', id: nueva, lvl: 0 };
  const subir = p.habs.filter(h => h.temporal == null && h.lvl < MAX_HAB && (kit.includes(h.id) || h.prestado)).sort((a, b) => a.lvl - b.lvl)[0];
  if (subir) return { tipo: 'hab', id: subir.id, lvl: subir.lvl };
  if (p.vida < p.vidaMax * 0.5) return { tipo: 'cura', id: 'cura' };
  const nObj = Object.keys(p.objs).length;
  const obj = Object.keys(OBJ).filter(id => (p.objs[id] || 0) < MAX_OBJ_NIVEL && (p.objs[id] || nObj < MAX_OBJ)).sort((a, b) => (p.objs[b] || 0) - (p.objs[a] || 0))[0];
  if (obj) return { tipo: 'obj', id: obj, lvl: p.objs[obj] || 0 };
  return { tipo: 'oro', id: 'oro', v: 25 };
}
function textoAuto(o) {
  if (o.tipo === 'cura') return 'Auto: Festín (recuperas la mitad de la vida)';
  if (o.tipo === 'oro') return 'Auto: +' + o.v + ' de ' + FRANQ[G.mapa.fq].nMoneda;
  if (o.tipo === 'obj') return 'Auto: ' + OBJ[o.id].n + (o.lvl ? ' nivel ' + (o.lvl + 1) : '');
  return 'Auto: ' + H[o.id].n + (o.lvl ? ' nivel ' + (o.lvl + 1) : (o.tipo === 'ult' ? ' (definitiva)' : ' (nueva)'));
}
function cambiada(id) { return (G.p.cambios && G.p.cambios[id]) || id; }
function ultActual() { const p = G.p; return p.ultCambio || PJ[p.pj].ult || null; }
function aplicarOpcion(o) {
  const p = G.p;
  if (o.tipo === 'hab') {
    const h = p.habs.find(h => h.id === o.id);
    if (h) h.lvl++; else p.habs.push({ id: o.id, lvl: 1, t: 0.3 });
  } else if (o.tipo === 'ult') {
    if (p.ult) p.ult.lvl++; else p.ult = { id: o.id, lvl: 1, carga: 0.5 };
  } else if (o.tipo === 'obj') p.objs[o.id] = (p.objs[o.id] || 0) + 1;
  else if (o.tipo === 'oro') { G.oroPartida += o.v; }
  else if (o.tipo === 'cura') curar(p.vidaMax * 0.5);
  recalcular();
  AUDIO.sfx('clic');
}

// ─── Rutas de destino ───
function revisarDestino() {
  const p = G.p, ds = PJ[p.pj].destino;
  if (!ds) return false;
  if (!p.destino && p.nivel >= ds.nivel) {
    // cinemática de destino (si está activada): luego la ventana para elegir, o la evolución si solo hay una
    const cine = ds.cine && CINE.puede(ds.cine);
    if (ds.opciones.length === 1) {
      if (cine) { CINE.reproducir(ds.cine, () => aplicarDestino(ds.opciones[0])); return true; }
      aplicarDestino(ds.opciones[0]); return false;
    }
    if (cine) { CINE.reproducir(ds.cine, () => UI.mostrarDestino(ds)); return true; }
    UI.mostrarDestino(ds);
    return true;
  }
  if (ds.etapa2 && p.destino === ds.etapa2.de && p.etapa < 2 && p.nivel >= ds.etapa2.nivel) {
    if (ds.etapa2.cine && CINE.puede(ds.etapa2.cine)) { CINE.reproducir(ds.etapa2.cine, () => aplicarEtapa(ds.etapa2, 2)); return true; }
    aplicarEtapa(ds.etapa2, 2);
    return false;
  }
  return false;
}
// La opción elegida en la ventana de destino: su desenlace (si tiene) y luego el cambio
function elegirDestino(op) {
  if (op.cine && CINE.puede(op.cine)) CINE.reproducir(op.cine, () => aplicarDestino(op));
  else aplicarDestino(op);
}
// Escenas de un personaje (para precargarlas al empezar la partida)
function escenasDe(pj) {
  const ds = PJ[pj].destino; if (!ds) return [];
  return [ds.cine, ...ds.opciones.map(o => o.cine), ds.etapa2 && ds.etapa2.cine].filter(Boolean);
}
function aplicarDestino(op) {
  const p = G.p;
  p.destino = op.id; p.etapa = 1;
  aplicarEtapa(op, 1);
}
function aplicarEtapa(op, etapa) {
  const p = G.p;
  p.etapa = etapa;
  if (op.look) p.look = op.look;
  if (op.titulo) p.titulo = op.titulo;
  p.cambios = p.cambios || {};
  for (const [viejo, nuevo] of Object.entries(op.cambia || {})) {
    p.cambios[viejo] = nuevo;
    const h = p.habs.find(h => h.id === viejo);
    if (h) h.id = nuevo;
  }
  p.extraKit = p.extraKit || [];
  for (const id of op.agrega || []) {
    if (!p.habs.find(h => h.id === id)) p.habs.push({ id, lvl: 1, t: 0.5, prestado: !!H[id].prestado });
    if (!H[id].prestado && !p.extraKit.includes(id)) p.extraKit.push(id);
  }
  if (op.ult) { p.ultCambio = op.ult; if (p.ult) p.ult = { id: op.ult, lvl: p.ult.lvl, carga: p.ult.carga }; }
  if (op.stats) p.extraSt.push(op.stats);
  if (op.crece) p.creceBase = op.crece;
  recalcular();
  p.vida = Math.min(p.vidaMax, p.vida + p.vidaMax * 0.3);
  p.inmune = Math.max(p.inmune, 2);
  G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r: 260, c: '#ffd040', t: 0.9, dur: 0.9 });
  cerca(p.x, p.y, 260, e => golpear(e, 150, { crit: false, empuje: 50 }));
  UI.anunciar(op.titulo || op.n, op.d);
  AUDIO.sfx('destino');
  ARTE.precargar([p.look]); AUDIO.precargar([p.look], []);
  setTimeout(() => AUDIO.voz(p.look, 'grito') || AUDIO.voz(p.look, 'listo'), 900);
}

// ─── Enemigos ───
function oleadaActual() {
  const m = G.t / 60; let l = G.mapa.oleadas[0][1];
  for (const [desde, lista] of G.mapa.oleadas) if (m >= desde) l = lista;
  return l;
}
function generarEnemigo(tipo, x, y, extra) {
  const id = tipo || elegir(oleadaActual());
  const d = EN[id];
  if (x == null) { const q = MAPA.puntoAparicion(G.p.x, G.p.y, Math.hypot(VW, VH) / ZOOM / 2 + 40); if (!q) return null; [x, y] = q; }
  else if (MAPA.activo && !d.vuela && !MAPA.alcanzable(x, y)) { const q = MAPA.puntoAparicion(x, y, 60); if (!q) return null; [x, y] = q; }
  const m = G.mapa.mult * (G.difM || 1), min = G.t / 60;
  const infinito = G.t > DURACION ? 1 + (G.t - DURACION) / 240 : 1;
  const vida = d.vida * m * (1 + min * 0.1) * infinito;
  const e = { tipo: id, x, y, vida, vidaMax: vida, vel: d.vel * (0.92 + Math.random() * 0.16), dano: d.dano * (0.8 + 0.2 * m) * (1 + min * 0.03) * infinito, r: d.r, xp: d.xp, look: d.look, fr: Math.random() * 4, izq: false,
    dispara: d.dispara, cdDisp: d.dispara ? rnd(1, d.dispara.cd) : 0, vuela: d.vuela, pesado: d.pesado, golpeT: 0, esc: 1, escS: d.escS, invisible: d.invisible, filtro: d.filtro };
  if (extra) Object.assign(e, extra);
  G.en.push(e);
  return e;
}
function generarElite() {
  const e = generarEnemigo();
  if (!e) return;
  e.elite = true; e.vida = e.vidaMax = e.vidaMax * 10; e.esc = 1.45; e.escS = 1.3; e.r *= 1.4; e.dano *= 1.6; e.xp *= 8; e.vel *= 0.9;
}
function generarJefe(id) {
  const d = JEFES[id], p = G.p;
  const a = Math.random() * 6.283, R = Math.min(VW, VH) / ZOOM / 2 + 60;
  let bx = p.x + Math.cos(a) * R, by = p.y + Math.sin(a) * R;
  if (MAPA.activo) { const q = MAPA.puntoAparicion(p.x, p.y, R) || [p.x + 40, p.y]; [bx, by] = q; }
  const ronda = (G.t > DURACION + 10 ? 1 + (G.t - DURACION) / 300 : 1) * (G.difM || 1);
  const e = generarEnemigo('kobold', bx, by, {
    jefe: id, nombre: d.n, look: d.look, esc: d.tam, escS: d.tamS || 1.5, r: d.r, vida: d.vida * ronda, vidaMax: d.vida * ronda, vel: d.vel, dano: d.dano * ronda, xp: 60, pesado: true, pat: d.pat.filter(q => !(d.fijo && q === 'embestida')), patT: 3, final: d.final, invoca: d.invoca, dispara: null, oveja: !!d.oveja, def: d.def || 0, vuela: !!d.vuela, fijo: !!d.fijo, invisible: false, filtro: d.filtro,
  });
  G.jefe = e;
  UI.anunciar(d.n, d.final ? '¡Jefe final!' : '¡Un jefe se acerca!');
  AUDIO.sfx('jefe');
  AUDIO.musicaJefe(d.oveja ? 'oveja' : G.mapa.fq === 'starcraft' ? 'jefe_sc' : G.mapa.fq === 'diablo' ? (d.final && AUDIO_META.musica['jefe_' + G.mapa.id] ? 'jefe_' + G.mapa.id : 'jefe_d2') : 'jefe');
  AUDIO.precargar([d.look], []);
  setTimeout(() => AUDIO.voz(d.look, 'grito') || AUDIO.voz(d.look, 'que'), 600);
  return e;
}
function jefeMuerto(e) {
  soltar(e.x, e.y, 'cofre', 1); soltar(e.x + 20, e.y, 'cofre', 1);
  soltar(e.x - 20, e.y, 'oro', 60 + G.mapa.orden * 40);
  for (let i = 0; i < 10; i++) soltar(e.x + rnd(-40, 40), e.y + rnd(-40, 40), 'xp', 10);
  if (G.jefe === e) G.jefe = null;
  if (!G.en.some(o => o.jefe && o.vida > 0 && o !== e)) AUDIO.musicaJefe(null);
  if (e.final) G.finalMuerto = true;
  if (e.final && G.modo === 'normal' && !G.gano) {
    if (MISION.finalPermiteVictoria()) { G.gano = true; registrarVictoria(); G.victoriaEn = 2.5; UI.anunciar('¡Victoria!', e.nombre + ' ha caído'); AUDIO.sfx('victoria'); }
    else UI.anunciar(e.nombre + ' ha caído', 'Falta el objetivo: ' + G.obj.texto);
  }
  // la Legión: vencer a su señor lo desbloquea como personaje
  for (const [id, d] of Object.entries(PJ)) if (d.vence === e.jefe && !PERFIL.pjs[id]) {
    PERFIL.pjs[id] = true; guardarPerfil();
    setTimeout(() => { UI.anunciar('¡' + d.n + ' desbloqueado!', 'Ya puedes jugar con él (pestaña ' + RAZAS[d.raza].n + ')'); AUDIO.sfx('secreto'); }, 1800);
  }
  if (e.oveja) {
    PERFIL.pjs.oveja = true; PERFIL.ovejaVencida = (PERFIL.ovejaVencida || 0) + 1; PERFIL.oro += 3000; guardarPerfil();
    G.oroPartida += 0; G.ovejaMuerta = true;
    UI.anunciar('¡Venciste a la Oveja Rancia!', 'Desbloqueaste a La Oveja · +3000 de oro');
    AUDIO.sfx('victoria');
    if (G.modo === 'normal') G.victoriaEn = 4;
  }
}
function patronJefe(e, dt) {
  if (e.oveja) {   // fases de la Oveja Rancia
    if (!e.f2 && e.vida < e.vidaMax * 0.6) { e.f2 = true; e.pat = e.pat.concat(['invocar', 'invocar']); UI.anunciar('¡El rebaño acude!', 'Bee bee bee'); AUDIO.sfx('oveja'); }
    if (!e.f3 && e.vida < e.vidaMax * 0.3) { e.f3 = true; e.furia = true; e.vel *= 1.45; e.escS *= 1.25; e.r *= 1.2; UI.anunciar('¡FURIA LANOSA!', 'La Oveja Rancia está roja de rabia'); AUDIO.sfx('jefe'); }
  }
  e.patT -= dt * (e.furia ? 1.6 : 1);
  if (e.patT > 0) return;
  const p = G.p, pat = elegir(e.pat);
  e.patT = rnd(3.5, 5.5);
  if (pat === 'embestida') { e.carga = { t: 0.9, vx: (p.x - e.x), vy: (p.y - e.y), aviso: 0.6 }; const l = Math.hypot(e.carga.vx, e.carga.vy) || 1; e.carga.vx = e.carga.vx / l * e.vel * 5; e.carga.vy = e.carga.vy / l * e.vel * 5; }
  else if (pat === 'anillo') { const n = 14 + G.mapa.orden * 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283; G.pe.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, dano: e.dano * 0.5, r: 7, c: '#ff6060', vida: 3 }); } }
  else if (pat === 'invocar' && e.invoca) { for (let i = 0; i < 6 + G.mapa.orden * 2; i++) generarEnemigo(e.invoca, e.x + rnd(-80, 80), e.y + rnd(-80, 80)); }
  else if (pat === 'lluvia') { for (let i = 0; i < 6 + G.mapa.orden; i++) G.peligros.push({ x: p.x + rnd(-170, 170), y: p.y + rnd(-120, 120), r: 55, t: 1.1 + i * 0.12, dano: e.dano * 0.7, c: '#ff5030' }); }
  else if (pat === 'balido') { G.peligros.push({ x: e.x, y: e.y, r: 170 + e.r, t: 0.9, dano: e.dano * 0.5, c: '#fff6e0', sigue: e, aturde: 1.2 }); AUDIO.sfx('oveja'); }
  else if (pat === 'explosion') { G.peligros.push({ x: e.x, y: e.y, r: e.furia ? 360 : 260, t: 1.4, dano: e.dano * 1.4, c: '#ffd0a0', sigue: e }); }
  else if (pat === 'pisoton') { G.peligros.push({ x: e.x, y: e.y, r: 150 + e.r, t: 1, dano: e.dano * 0.8, c: '#ffb050', sigue: e }); }
}

// ─── Actualizar ───
function actualizar(dt) {
  const p = G.p;
  G.t += dt;
  G.peligros = G.peligros || [];
  // los enemigos de tierra persiguen al último punto pisable del héroe (si vuela sobre un acantilado o el agua)
  if (!MAPA.activo || !MAPA.bloqueado(p.x, p.y)) { p.libreX = p.x; p.libreY = p.y; }
  MAPA.actualizarFlujo(p.libreX ?? p.x, p.libreY ?? p.y, dt);
  // movimiento del jugador
  const mv = (p.aturdido = Math.max(0, (p.aturdido || 0) - dt)) > 0 ? { x: 0, y: 0 } : ENTRADA.dir();
  const vel = p.vel * (p.torb ? 1.3 : 1);
  const px0 = p.x, py0 = p.y;
  if ((PJ[p.pj].vuela || p.buffs.some(b => H[b.id] && H[b.id].vuela)) && G.modo !== 'sheeptag') {   // (0.12) las unidades aéreas vuelan sobre todo (solo los bordes del mapa las paran)
    p.x += mv.x * vel * dt; p.y += mv.y * vel * dt;
    const L = MAPA.limites(); if (L) { p.x = clamp(p.x, L[0] + 20, L[2] - 20); p.y = clamp(p.y, L[1] + 20, L[3] - 20); }
  } else MAPA.mover(p, mv.x * vel * dt, mv.y * vel * dt, 7);
  p.mov = mv.x !== 0 || mv.y !== 0;
  p.velReal = Math.hypot(p.x - px0, p.y - py0) / Math.max(dt, 1e-4);   // lo que de verdad avanza (contra un muro, nada)
  if (mv.x) p.izq = mv.x < 0;
  if (p.mov && (!p.anim || p.anim.tipo === 'channel')) girar(p, Math.atan2(mv.y, mv.x), dt, 16);
  if (p.anim) { p.anim.t += dt; if (p.anim.t >= p.anim.fin) p.anim = null; }
  if (p.mov) { p.frT += dt * vel / 40; p.fr = (p.frT | 0) & 3; } else p.fr = 0;
  p.inmune = Math.max(0, p.inmune - dt); p.golpeado = Math.max(0, p.golpeado - dt);
  p.vida = Math.min(p.vidaMax, p.vida + p.st.regen * dt);
  // buffs
  let cambio = false;
  for (const b of p.buffs) { b.t -= dt; if (b.t <= 0) cambio = true; }
  if (cambio) { p.buffs = p.buffs.filter(b => b.t > 0); recalcular(); }
  p.habs = p.habs.filter(h => !(h.temporal != null && (h.temporal -= dt) <= 0));
  D2.actualizar(dt);
  RECURSOS.actualizar(dt);
  PARTIDA.auto(dt);   // (0.22) guardado automático cada minuto
  // (0.13.1) invisibilidad: se activa al dejar de atacar; al atacar reapareces
  p.atkT = (p.atkT || 0) + dt;
  if (p.invis && p.invisT != null && (p.invisT -= dt) <= 0) revelar();
  // habilidades
  for (const h of p.habs) {
    const d = H[h.id];
    if (d.invis) { invisHab(h, d, dt); continue; }
    if (d.t === 'pasiva') continue;
    if (d.t === 'aura') {   // aura continua
      h.t -= dt;
      if (h.t <= 0) { h.t = 0.25; const r = val(h, 'r') * p.mArea; cerca(p.x, p.y, r, e => golpear(e, val(h, 'dano') * p.mDano * 0.25, { lento: d.lento, dur: 0.5, crit: false })); }
      continue;
    }
    if (d.t === 'orbita') continue;
    h.t -= dt;
    if (h.t <= 0) {
      if (p.d2 && !D2.puedePagar(h)) { h.t = 0.3; continue; }   // sin maná
      if (!p.d2 && p.rec && !RECURSOS.puede(h)) { h.t = 0.3; continue; }   // (0.20) sin maná / energía
      const cd = val(h, 'cd') * p.mCd, n0 = G.pr.length;
      if (usar(h)) { h.t = cd; animUso(d, cd); AUDIO.hab(h.id); atacado(); if (p.d2) { D2.pagar(h); D2.trasUsar(h, d, n0); } else if (p.rec) RECURSOS.pagar(h); } else h.t = 0.25;
    }
  }
  // definitiva
  if (p.ult) {
    const d = H[p.ult.id];
    p.ult.carga = Math.min(1, p.ult.carga + dt / (d.cd * p.mCd * (1 - 0.12 * (p.ult.lvl - 1))));
    if (AJ.autoUlt && p.ult.carga >= 1 && d.t !== 'reencarnar' && masCercano(p.x, p.y, 300)) lanzarUlt();
  }
  // órbitas (permanentes y temporales)
  p.orbAng += dt * 2.6;
  const orbes = [];
  for (const h of p.habs) if (H[h.id].t === 'orbita') { const n = Math.max(1, Math.floor(val(h, 'cant'))); for (let i = 0; i < n; i++) orbes.push({ h, i, n, r: val(h, 'r') * p.mArea, dano: val(h, 'dano') * p.mDano, c: H[h.id].c }); }
  if (p.orbTemp) { p.orbTemp.t -= dt; if (p.orbTemp.t <= 0) p.orbTemp = null; else for (let i = 0; i < p.orbTemp.n; i++) orbes.push({ h: p.orbTemp.h, i, n: p.orbTemp.n, r: p.orbTemp.r * (0.6 + (i % 3) * 0.2), dano: p.orbTemp.dano, c: H[p.orbTemp.h.id].c, robo: p.orbTemp.robo, rapido: 1.6 }); }
  G.orbes = orbes;
  for (const o of orbes) {
    const a = p.orbAng * (o.rapido || 1) + o.i / o.n * 6.283;
    o.x = p.x + Math.cos(a) * o.r; o.y = p.y - 10 + Math.sin(a) * o.r * 0.8;
    cerca(o.x, o.y, 14, e => { e.orbT = e.orbT || {}; const k = o.h.id; if ((e.orbT[k] || 0) <= G.t) { e.orbT[k] = G.t + 0.45; golpear(e, o.dano, { robo: o.robo, crit: false }); } });
  }
  // torbellino
  if (p.torb) {
    p.torb.t -= dt; p.torb.tick -= dt;
    if (p.torb.tick <= 0) { p.torb.tick = 0.2; cerca(p.x, p.y, p.torb.r, e => golpear(e, p.torb.dano * 0.35, { quema: p.torb.quema, melee: true })); }
    if (p.torb.t <= 0) p.torb = null;
  }
  // curación en el tiempo (Tranquilidad)
  if (p.hot) {
    p.hot.t -= dt; curar(p.hot.ps * dt); p.hot.tick -= dt;
    if (p.hot.dano && p.hot.tick <= 0) { p.hot.tick = 0.5; cerca(p.x, p.y, p.hot.r, e => golpear(e, p.hot.dano * 0.4, { crit: false })); }
    if (p.hot.t <= 0) p.hot = null;
  }
  procesarAreas(dt);
  // auras temporales (Terremoto, Muerte y Descomposición, Tornado, suelo ardiendo)
  for (const a of G.auras) {
    a.t -= dt; a.tick -= dt;
    if (a.sigue) { a.x = p.x; a.y = p.y; }
    if (a.mueve) {
      const obj = masCercano(a.x, a.y, 600);
      if (obj) { const l = Math.hypot(obj.x - a.x, obj.y - a.y) || 1; a.vx += (obj.x - a.x) / l * 400 * dt; a.vy += (obj.y - a.y) / l * 400 * dt; }
      const v = Math.hypot(a.vx, a.vy); if (v > 140) { a.vx *= 140 / v; a.vy *= 140 / v; }
      a.x += a.vx * dt; a.y += a.vy * dt;
    }
    if (a.tick <= 0) {
      a.tick = 0.3;
      cerca(a.x, a.y, a.r, e => golpear(e, (a.dano * 0.3) + (a.pct ? e.vidaMax * a.pct * 0.3 * (e.jefe ? 0.15 : 1) : 0), { lento: a.lento, dur: 0.6, crit: false, empuje: a.tornado ? -8 : 0, ox: a.x, oy: a.y }));
    }
  }
  G.auras = G.auras.filter(a => a.t > 0);
  // ondas (Onda de Choque, Enjambre, Empalar, Aliento)
  for (const o of G.ondas) {
    o.x += o.vx * dt; o.y += o.vy * dt; o.rec += o.vel * dt;
    cerca(o.x, o.y, o.ancho / 2, e => { if (!o.hit.has(e)) { o.hit.add(e); golpear(e, o.dano, o.efe); } });
  }
  G.ondas = G.ondas.filter(o => o.rec < o.largo);
  // proyectiles del jugador
  for (const b of G.pr) {
    if (b.busca && b.busca.vida > 0) { const a = Math.atan2(b.busca.y - 10 - b.y, b.busca.x - b.x); b.vx += (Math.cos(a) * b.vel - b.vx) * dt * 6; b.vy += (Math.sin(a) * b.vel - b.vy) * dt * 6; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.vida -= dt;
    if (b.vida <= 0) continue;
    cerca(b.x, b.y + 10, b.r, e => {
      if (b.vida <= 0 || b.hit.has(e)) return;
      b.hit.add(e);
      golpear(e, b.dano, b.efe);
      if (b.imp) fxSpr(b.imp, e.x, e.y - 8, 1, 0.6);
      if (b.expl) { cerca(e.x, e.y, b.expl, o => { if (o !== e) golpear(o, b.dano * 0.6, Object.assign({}, b.efe, { crit: false })); }); G.fx.push({ tipo: 'boom', x: e.x, y: e.y, r: b.expl, c: b.c, t: 0.3, dur: 0.3 }); if (b.hid && FX_EXPL_D2[b.hid]) fxSpr(FX_EXPL_D2[b.hid], e.x, e.y, Math.max(0.7, b.expl / 55), 0.7); }
      if (b.reb > 0) {
        b.reb--; const sig = masCercano(e.x, e.y, 220, b.hit);
        if (sig) { const a = Math.atan2(sig.y - e.y, sig.x - e.x); b.x = e.x; b.y = e.y - 10; b.vx = Math.cos(a) * b.vel; b.vy = Math.sin(a) * b.vel; b.vida = 1; return; }
      }
      if (b.perf > 0) b.perf--; else b.vida = 0;
    });
  }
  G.pr = G.pr.filter(b => b.vida > 0);
  // aliados
  actualizarAliados(dt);
  // enemigos
  generar(dt);
  rehacerRejilla();
  for (const e of G.en) {
    if (e.vida <= 0) continue;
    e.flash = Math.max(0, (e.flash || 0) - dt);
    if (e.dot && e.dot.t > 0) { e.dot.t -= dt; e.vida -= e.dot.dps * dt; if (e.vida <= 0) { matar(e, {}); continue; } }
    if (e.ven > 0) { e.venT -= dt; e.vida -= e.ven * dt; if (e.venT <= 0) e.ven = 0; if (e.vida <= 0) { matar(e, {}); continue; } }
    if (e.vuln) { e.vuln.t -= dt; if (e.vuln.t <= 0) e.vuln = null; }
    if (e.poli > 0) {   // oveja o rana: deambula despacio y no ataca
      e.poli -= dt; if (e.stun > 0) e.stun -= dt;
      if (Math.random() < dt * 0.8) e.vagar += rnd(-1.5, 1.5);
      const vx = Math.cos(e.vagar) * 38 * dt, vy = Math.sin(e.vagar) * 38 * dt;
      if (e.vuela) { e.x += vx; e.y += vy; } else MAPA.mover(e, vx, vy, 6);
      e.ang = e.vagar; e.fr += dt * 1.3;
      continue;
    }
    if (e.stun > 0) { e.stun -= dt; continue; }
    let v = e.vel;
    if (e.lento && e.lento.t > 0) { e.lento.t -= dt; v *= 1 - e.lento.f; }
    if (e.dormido) {   // campamento dormido: quietos en su sitio hasta que te acercas
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 260 * 260) EVENTOS.despertar(e);
      else { if (e.anim) { e.anim.t += dt; if (e.anim.t >= e.anim.fin) e.anim = null; } continue; }
    }
    if (e.jefe) patronJefe(e, dt);
    if (e.fijo) { e.ang = Math.PI / 2; }   // estructuras y jefes que no se mueven (cerebrados, la Supermente, emisores)
    else if (e.carga) {
      e.carga.aviso -= dt;
      if (e.carga.aviso <= 0) { MAPA.mover(e, e.carga.vx * dt, e.carga.vy * dt, 8); e.carga.t -= dt; if (e.carga.t <= 0) e.carga = null; }
    } else {
      // objetivo: el jugador (o el objetivo de la misión que defiende el jugador)
      const meta = e.vuelve ? e.casa : G.obj ? MISION.metaPara(e) : null;   // las criaturas que huyeron vuelven a su campamento
      let ox = meta ? meta.x : p.x, oy = meta ? meta.y : p.y;
      const oculto = !!p.invis && !meta;   // invisible: te buscan por donde te vieron por última vez
      if (oculto) {
        if (!e.pista || e.pista.t < G.t) e.pista = { x: (G.invisX ?? p.x) + rnd(-160, 160), y: (G.invisY ?? p.y) + rnd(-120, 120), t: G.t + rnd(1.2, 2.6) };
        ox = e.pista.x; oy = e.pista.y; v *= 0.55;
      } else e.pista = null;
      const dx = ox - e.x, dy = oy - e.y, l = Math.hypot(dx, dy) || 1;
      let ux = dx / l, uy = dy / l;
      if (!e.vuela && MAPA.activo && !meta && !oculto) { const f = MAPA.direccion(e.x, e.y); if (f) { ux = f[0]; uy = f[1]; } }
      if (e.dispara && !e.vuelve && l < e.dispara.dist * 0.8) {   // tiradores: se quedan a distancia
        if (l < e.dispara.dist * 0.5) { if (e.vuela) { e.x -= ux * v * 0.5 * dt; e.y -= uy * v * 0.5 * dt; } else MAPA.mover(e, -dx / l * v * 0.5 * dt, -dy / l * v * 0.5 * dt, 6); }
      } else if (e.vuela) { e.x += ux * v * dt; e.y += uy * v * dt; }
      else MAPA.mover(e, ux * v * dt, uy * v * dt, 6);
      e.izq = ux < 0; girar(e, Math.atan2(uy, ux), dt, 9);
      if (e.dispara && !e.vuelve && !oculto) {
        e.cdDisp -= dt;
        if (e.cdDisp <= 0 && l < e.dispara.dist) {
          e.cdDisp = e.dispara.cd * rnd(0.8, 1.2); animar(e, 'attack', 0.8);
          const s = e.dispara.vel;
          G.pe.push({ x: e.x, y: e.y - 14, vx: dx / l * s, vy: dy / l * s, dano: e.dispara.dano * (e.dano / EN[e.tipo].dano), r: 5, c: e.dispara.c, vida: 2.5, fx: FX_ENEMIGO[e.tipo] });
        }
      }
      // alejarse de un enemigo en lejanía extrema (se recolocan delante del jugador)
      if (l > Math.hypot(VW, VH) / ZOOM * 0.9 && !e.jefe && !meta && !e.campo && !e.de) { const q = MAPA.puntoAparicion(p.x, p.y, Math.hypot(VW, VH) / ZOOM / 2 + 30); if (q) [e.x, e.y] = q; }
    }
    e.fr += dt * v / 30;
    if (e.anim) { e.anim.t += dt; if (e.anim.t >= e.anim.fin) e.anim = null; }
    if (e.edifMapa) continue;   // edificios: ni se empujan ni golpean al tocar
    // separación entre enemigos (empujones suaves)
    if (!e.vuela && !e.fijo) cerca(e.x, e.y, e.r, o => { if (o === e || o.vuela) return; const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy) || 0.01, s = (e.r + o.r - d); if (s > 0) { const k = o.pesado && !e.pesado ? 0.9 : 0.5; const nx = e.x + dx / d * s * k, ny = e.y + dy / d * s * k; if (!MAPA.activo || !MAPA.bloqueado(nx, ny)) { e.x = nx; e.y = ny; } } });
    // granjas (Sheep Tag): los lobos chocan con ellas y las rompen
    for (const f of G.granjas) {
      const gx = e.x - f.x, gy = e.y - f.y, gd = Math.hypot(gx, gy) || 0.01, s = e.r + f.r - gd;
      if (s > 0) { e.x += gx / gd * s; e.y += gy / gd * s; f.vida -= (EN[e.tipo] && EN[e.tipo].rompe || 1) * 18 * dt; f.golpe = 0.1; if (!e.anim) animar(e, 'attack', 0.7); }
    }
    // contacto con el jugador
    const dj = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (dj < (e.r + p.r) ** 2 && !p.invis) {   // invisible: no te ven
      e.golpeT -= dt;
      if (EN[e.tipo] && EN[e.tipo].explota && !e.jefe && !(e.poli > 0)) { e.vida = 0; danarJugador(e.dano * 2, {}); G.fx.push({ tipo: 'boom', x: e.x, y: e.y, r: EN[e.tipo].explota, c: '#fff0d0', t: 0.4, dur: 0.4 }); AUDIO.sfx('oveja'); continue; }
      if (e.golpeT <= 0 && !(e.poli > 0)) { e.golpeT = 0.6; danarJugador(e.dano, { e }); animar(e, 'attack', 0.6); }
    }
  }
  G.en = G.en.filter(e => e.vida > 0);
  if (G.obj) MISION.actualizar(dt);
  EVENTOS.actualizar(dt);
  for (const f of G.granjas) { f.golpe = Math.max(0, (f.golpe || 0) - dt); if (f.vida <= 0) { G.fx.push({ tipo: 'muerte', x: f.x, y: f.y, look: 'granja', ang: Math.PI / 2, esc: 0.7, t: 1.2, dur: 1.2 }); AUDIO.sfx('golpe'); } }
  G.granjas = G.granjas.filter(f => f.vida > 0);
  actualizarOvejas(dt);
  // peligros de jefes (marcas en el suelo)
  for (const z of G.peligros) {
    z.t -= dt;
    if (z.sigue) { z.x = z.sigue.x; z.y = z.sigue.y; }
    if (z.t <= 0) { if ((p.x - z.x) ** 2 + (p.y - z.y) ** 2 < z.r * z.r) { danarJugador(z.dano, {}); if (z.aturde && p.inmune <= 0) p.aturdido = z.aturde; } G.fx.push({ tipo: 'boom', x: z.x, y: z.y, r: z.r, c: z.c, t: 0.35, dur: 0.35 }); G.sacudir = Math.max(G.sacudir, 0.15); }
  }
  G.peligros = G.peligros.filter(z => z.t > 0);
  // proyectiles enemigos
  for (const b of G.pe) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.vida -= dt;
    if ((b.x - p.x) ** 2 + (b.y - (p.y - 12)) ** 2 < (b.r + p.r) ** 2) { b.vida = 0; danarJugador(b.dano, { proy: true }); }
  }
  G.pe = G.pe.filter(b => b.vida > 0);
  // gemas y recogidos
  for (const g of G.gemas) {
    const d2 = (g.x - p.x) ** 2 + (g.y - p.y) ** 2;
    if (g.tipo === 'pocwc') {   // (0.20) pociones de Warcraft / StarCraft: si no caben, se quedan en el suelo
      if (p.d2 || (g.rechazo && G.t - g.rechazo < 3)) continue;
      if (g.atrae || d2 < p.iman * p.iman) {
        g.atrae = true; const l = Math.sqrt(d2) || 1, s = 380 + (g.vel = (g.vel || 0) + dt * 600);
        g.x += (p.x - g.x) / l * s * dt; g.y += (p.y - g.y) / l * s * dt;
        if (l < 16) { if (RECURSOS.recoger(g)) g.tomada = true; else { g.atrae = false; g.vel = 0; g.rechazo = G.t; } }
      }
      continue;
    }
    if (g.tipo === 'objd2') {   // (0.16) objetos de Diablo II: el equipo se queda en el suelo hasta que pasas encima; si no cabe, sigue ahí
      if (!p.d2 || (g.rechazo && G.t - g.rechazo < 3)) continue;
      if (g.v.k !== 'poc') { if (d2 < 22 * 22) { if (D2OBJ.recoger(g)) g.tomada = true; else g.rechazo = G.t; } continue; }
      if (g.atrae || d2 < p.iman * p.iman) {
        g.atrae = true; const l = Math.sqrt(d2) || 1, s = 380 + (g.vel = (g.vel || 0) + dt * 600);
        g.x += (p.x - g.x) / l * s * dt; g.y += (p.y - g.y) / l * s * dt;
        if (l < 16) { if (D2OBJ.recoger(g)) g.tomada = true; else { g.atrae = false; g.vel = 0; g.rechazo = G.t; } }
      }
      continue;
    }
    if (g.atrae || d2 < p.iman * p.iman) {
      g.atrae = true;
      const l = Math.sqrt(d2) || 1, s = 380 + (g.vel = (g.vel || 0) + dt * 600);
      g.x += (p.x - g.x) / l * s * dt; g.y += (p.y - g.y) / l * s * dt;
      if (l < 16) { g.tomada = true; recoger(g); }
    }
  }
  G.gemas = G.gemas.filter(g => !g.tomada);
  // efectos
  for (const f of G.fx) f.t -= dt;
  G.fx = G.fx.filter(f => f.t > 0);
  for (const n of G.nums) { n.t -= dt; n.y -= 30 * dt; }
  G.nums = G.nums.filter(n => n.t > 0);
  G.sacudir = Math.max(0, G.sacudir - dt);
  // cámara
  G.cam.x += (p.x - G.cam.x) * Math.min(1, dt * 10); G.cam.y += (p.y - G.cam.y) * Math.min(1, dt * 10);
  // subidas pendientes y destino
  if (!G.pausa && !G.modal) {
    if (revisarDestino()) return;
    if (G.colaSubidas > 0 && p.d2) { let abrir = false; while (G.colaSubidas > 0) { G.colaSubidas--; abrir = D2.subirNivel() || abrir; } AUDIO.sfx('nivel'); if (abrir) { D2.abrirArbol(true); return; } }
    else if (G.colaSubidas > 0) { G.colaSubidas--; AUDIO.sfx('nivel'); if (AJ.autoAprender) { const o = autoOpcion(); aplicarOpcion(o); UI.anunciar('¡Nivel ' + p.nivel + '!', textoAuto(o)); } else { if (Math.random() < 0.35) AUDIO.voz(p.lookAct || p.look, 'si'); UI.mostrarSubida(opcionesSubida()); return; } }
  }
  if (G.victoriaEn != null) {
    G.victoriaEn -= dt;
    if (G.victoriaEn <= 0) { G.victoriaEn = null; if (G.extra || G.ovejaMuerta) terminar(true); else UI.mostrarVictoria(); }
  }
}
function recoger(g) {
  const p = G.p;
  if (g.tipo === 'xp') { ganarXp(g.v); AUDIO.sfx('xp'); }
  else if (g.tipo === 'oro') { G.oroPartida += Math.round(g.v * (1 + p.st.oro)); AUDIO.sfx('oro'); }
  else if (g.tipo === 'comida') { curar(p.vidaMax * 0.25); G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: '#80ff80', t: 0.4, dur: 0.4 }); }
  else if (g.tipo === 'iman') { for (const o of G.gemas) if (o.tipo === 'xp') o.atrae = true; AUDIO.sfx('cofre'); }
  else if (g.tipo === 'cofre') abrirCofre();
  else if (g.tipo === 'pocion') D2.recoger(g);
}
function abrirCofre() {
  const p = G.p;
  const n = Math.random() < 0.15 + p.st.suerte ? 3 : 1;
  const premios = [];
  for (let i = 0; i < n; i++) {
    const ops = [];
    for (const h of p.habs) if (H[h.id].t !== 'pasiva' || h.lvl < MAX_HAB) if (h.lvl < MAX_HAB && !h.temporal) ops.push({ tipo: 'hab', id: h.id, lvl: h.lvl });
    for (const id in p.objs) if (p.objs[id] < MAX_OBJ_NIVEL) ops.push({ tipo: 'obj', id, lvl: p.objs[id] });
    if (!ops.length) { const o = { tipo: 'oro', id: 'oro', v: 30 }; premios.push(o); aplicarOpcion(o); continue; }
    const o = elegir(ops); premios.push(o); aplicarOpcion(o);
  }
  const oro = Math.round((10 + G.mapa.orden * 8) * (1 + p.st.oro)); G.oroPartida += oro;
  AUDIO.sfx('cofre');
  UI.mostrarCofre(premios, oro);
}
// ─── Invisibilidad (Fusión Sombría, Viento Veloz, Camuflaje, Templarios Tétricos…) ───
function invisHab(h, d, dt) {
  const p = G.p, I = d.invis;
  h.t = Math.max(0, (h.t || 0) - dt);
  if (p.invis || p.atkT < I.espera || (I.dur && h.t > 0) || G.modo === 'sheeptag') return;
  const dur = I.dur ? val(h, 'dur') : null;
  p.invis = h.id; p.invisT = dur; G.invisX = p.x; G.invisY = p.y;
  if (I.dur) { h.t = val(h, 'cd') * p.mCd; if (d.st) { p.buffs.push({ id: h.id, st: d.st, t: dur + 0.6 }); recalcular(); } }
  G.fx.push({ tipo: 'brillo', x: p.x, y: p.y - 10, c: d.c || '#a0c0ff', t: 0.5, dur: 0.5 });
  AUDIO.sfx('luz');
}
function revelar() { const p = G.p; if (!p.invis) return; p.invis = null; p.invisT = null; G.fx.push({ tipo: 'brillo', x: p.x, y: p.y - 10, c: '#ffffff', t: 0.3, dur: 0.3 }); }
function atacado() { const p = G.p; p.atkT = 0; if (p.invis) revelar(); }
function lanzarUlt() {
  const p = G.p;
  if (!G || !p.ult || p.ult.carga < 1 || G.pausa) return;
  const d = H[p.ult.id];
  if (d.t === 'reencarnar') return;
  const h = { id: p.ult.id, lvl: p.ult.lvl };
  if (d.t === 'granja') { if (usar(h)) p.ult.carga = 0; return; }
  if (usar(h)) { atacado(); p.ult.carga = 0; UI.anunciar(d.n, ''); animUso(d, 1.2); AUDIO.hab(h.id); AUDIO.voz(p.lookAct || p.look, 'grito'); }
}
function actualizarAliados(dt) {
  // (0.12) IA de las invocaciones: cada una tiene su sitio alrededor del héroe, reparten los objetivos (no todos al mismo),
  // los de distancia guardan su rango, los de cuerpo a cuerpo rodean al enemigo, se separan entre sí y vuelven si se alejan.
  const p = G.p;
  const fijados = new Map();   // cuántos aliados van ya a por cada enemigo
  for (const a of G.al) if (a.blanco && a.blanco.vida > 0) fijados.set(a.blanco, (fijados.get(a.blanco) || 0) + 1);
  let k = 0;
  for (const a of G.al) {
    a.t -= dt; a.cd -= dt;
    if (a.t <= 0 || a.vida <= 0) { a.muerto = true; if (a.def.explota) { cerca(a.x, a.y, a.def.explota, e => golpear(e, a.dano * 1.5, { crit: false })); G.fx.push({ tipo: 'boom', x: a.x, y: a.y, r: a.def.explota, c: '#ffb040', t: 0.3, dur: 0.3 }); } continue; }
    const d = a.def, idx = k++;
    if (a.slot == null) a.slot = Math.random() * 6.283;
    const rango = d.distancia || 0;
    // elegir objetivo cada medio segundo (o si murió): cerca del héroe, sin amontonarse sobre el mismo
    a.pensar = (a.pensar || 0) - dt;
    if (!a.blanco || a.blanco.vida <= 0 || a.pensar <= 0) {
      a.pensar = 0.4 + Math.random() * 0.3;
      const viejo = a.blanco && a.blanco.vida > 0 ? a.blanco : null;
      if (viejo) fijados.set(viejo, Math.max(0, (fijados.get(viejo) || 1) - 1));
      let mejor = null, mv = Infinity;
      const radio = (rango || 120) + 300;
      for (const e of G.en) {
        if (e.vida <= 0 || e.dormido || e.guardado) continue;
        const da = (e.x - a.x) ** 2 + (e.y - a.y) ** 2; if (da > radio * radio) continue;
        if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 > 480 * 480) continue;   // no se van lejos del héroe
        const ya = fijados.get(e) || 0, cupo = e.jefe || e.elite ? 6 : e.edifMapa ? 3 : 2;
        const v = Math.sqrt(da) * (1 + Math.max(0, ya - cupo + 1) * 0.9) * (e.edifMapa ? 2.5 : 1) * (e === viejo ? 0.75 : 1);
        if (v < mv) { mv = v; mejor = e; }
      }
      a.blanco = mejor;
      if (mejor) fijados.set(mejor, (fijados.get(mejor) || 0) + 1);
    }
    const obj = a.blanco;
    // a dónde ir
    let tx, ty;
    if (obj) {
      if (rango) {   // a distancia: un punto a ~80 % del alcance, en su propio ángulo alrededor del objetivo
        const ang = Math.atan2(a.y - obj.y, a.x - obj.x) * 0.7 + a.slot * 0.3;
        tx = obj.x + Math.cos(ang) * rango * 0.8; ty = obj.y + Math.sin(ang) * rango * 0.8 * 0.8;
      } else {       // cuerpo a cuerpo: rodean al objetivo
        const R = (obj.r || 10) + a.r + 2;
        tx = obj.x + Math.cos(a.slot) * R; ty = obj.y + Math.sin(a.slot) * R * 0.7;
      }
    } else {         // sin enemigos: formación alrededor del héroe
      const anillo = 55 + (idx % 3) * 22 + (rango ? 25 : 0), ang = idx * 2.399 + G.t * 0.15;
      tx = p.x + Math.cos(ang) * anillo; ty = p.y + Math.sin(ang) * anillo * 0.75;
    }
    if ((a.x - p.x) ** 2 + (a.y - p.y) ** 2 > 560 * 560) { tx = p.x; ty = p.y; }   // se alejó demasiado: vuelve
    let dx = tx - a.x, dy = ty - a.y, l = Math.hypot(dx, dy) || 1;
    // separación entre aliados
    let sx = 0, sy = 0;
    for (const b of G.al) {
      if (b === a || !!b.def.vuela !== !!d.vuela) continue;
      const ex = a.x - b.x, ey = a.y - b.y, dd = ex * ex + ey * ey, m = (a.r + b.r) * 1.6;
      if (dd < m * m && dd > 0.01) { const q = Math.sqrt(dd); sx += ex / q * (m - q); sy += ey / q * (m - q); }
    }
    a.mov = false;
    if (a.anim) { a.anim.t += dt; if (a.anim.t >= a.anim.fin) a.anim = null; }
    const golpeando = a.anim && a.anim.tipo !== 'walk' && obj && Math.hypot(obj.x - a.x, obj.y - a.y) < (rango || a.r + (obj.r || 10) + 14);   // (0.13.3) quietos mientras golpean: se ve su animación
    if (!d.fijo && !golpeando) {
      const v = d.vel * (l > 300 ? 1.6 : 1);
      let mx = 0, my = 0;
      if (l > 6) { const f = Math.min(1, l / 30); mx = dx / l * v * dt * f; my = dy / l * v * dt * f; }
      mx += sx * Math.min(1, dt * 8); my += sy * Math.min(1, dt * 8);
      if (Math.abs(mx) + Math.abs(my) > 0.05) {
        if (d.vuela || l > 600) { a.x += mx; a.y += my; } else MAPA.mover(a, mx, my, 6);
        a.mov = l > 6; a.frT += dt * v / 40; a.fr = (a.frT | 0) & 3;
        if (a.mov) { a.izq = mx < 0; girar(a, Math.atan2(my, mx), dt, 10); }
      }
    }
    if (d.fijo && !a.puesto) { a.puesto = true; a.x = p.x + rnd(-60, 60); a.y = p.y + rnd(-50, 50); }
    // atacar
    if (obj && d.dano) {
      const ox = obj.x - a.x, oy = obj.y - a.y, lo = Math.hypot(ox, oy) || 1;
      const alcance = rango || (a.r + (obj.r || 10) + 8);
      if (lo <= alcance + 4 && a.cd <= 0) {
        a.cd = d.cd * (0.9 + Math.random() * 0.2); a.izq = ox < 0; a.ang = Math.atan2(oy, ox); animar(a, 'attack', d.cd * 0.9);
        if (rango) G.pr.push({ x: a.x, y: a.y - 12, vx: ox / lo * 420, vy: oy / lo * 420, vel: 420, dano: a.dano * p.mDano, r: d.tam || 5, perf: 0, reb: 0, hit: new Set(), vida: 1.2, c: d.proyC, efe: { quema: d.quema }, fx: d.fx, expl: d.expl || 0 });
        else { golpear(obj, a.dano * p.mDano, { crit: false }); if (d.explota) { a.vida = 0; } }
      } else if (lo <= alcance + 40 && !a.mov) { a.ang = Math.atan2(oy, ox); }
    }
    // (0.13.3) invocaciones con habilidad propia (el Maestro de las Sombras usa sus artes marciales)
    if (d.habil && obj) {
      a.habT = (a.habT ?? d.habil.cada * 0.5) - dt;
      if (a.habT <= 0 && (obj.x - a.x) ** 2 + (obj.y - a.y) ** 2 < d.habil.r * d.habil.r * 2.2) {
        a.habT = d.habil.cada * rnd(0.85, 1.15);
        const hb = d.habil, cx0 = hb.enBlanco ? obj.x : a.x, cy0 = hb.enBlanco ? obj.y : a.y;
        cerca(cx0, cy0, hb.r, e => golpear(e, a.dano * hb.mult * p.mDano, { crit: false, quema: hb.quema, lento: hb.lento, dur: 1.2, empuje: 10, ox: cx0, oy: cy0 }));
        if (hb.fx) fxSpr(hb.fx, cx0, cy0, hb.esc || 1, 0.6);
        animar(a, hb.anim || 'spell', 0.6); a.ang = Math.atan2(obj.y - a.y, obj.x - a.x);
      }
    }
    if (d.quemaAura) cerca(a.x, a.y, 60, e => { e.dot = { dps: d.quemaAura * p.mDano, t: 1 }; });
    // los enemigos que tocan a un aliado lo dañan
    if (!d.vuela && !d.invulnerable) cerca(a.x, a.y, a.r, e => { if (!e.dormido && !e.edifMapa) a.vida -= e.dano * dt * 0.8; });
  }
  G.al = G.al.filter(a => !a.muerto);
}
function generar(dt) {
  const min = G.t / 60;
  if (G.modo === 'sheeptag') { generarSheepTag(dt, min); return; }
  // Jefes por minuto (y en infinito, cada 5 minutos después del final)
  for (const [m, id] of G.mapa.jefes) if (min >= m && !G.jefesVistos[id + m]) { G.jefesVistos[id + m] = true; generarJefe(id); }
  if ((G.modo === 'infinito' || G.extra) && G.t > DURACION + 60) {
    const ronda = Math.floor((G.t - DURACION) / 300);
    if (!G.jefesVistos['inf' + ronda]) { G.jefesVistos['inf' + ronda] = true; generarJefe(elegir(G.mapa.jefes)[1]); }
  }
  // jefe secreto del mapa (Kil'jaeden en Hyjal): si sigues luchando tras ganar, o en Infinito
  const jx = G.mapa.jefeExtra;
  if (jx && (G.modo === 'infinito' || G.extra) && min >= jx[0] && !G.jefesVistos['extra']) { G.jefesVistos['extra'] = true; generarJefe(jx[1]); G.sacudir = 0.5; }
  if (G.jefe && G.jefe.final && G.jefe.vida > 0) dt *= 0.4;   // durante el jefe final, menos relleno
  const ritmo = (1.3 + min * 0.55) * (0.85 + G.mapa.mult * 0.15);
  G.sigSpawn -= dt * ritmo;
  const max = 300 + G.mapa.orden * 20;
  while (G.sigSpawn <= 0) { G.sigSpawn += 1; if (G.en.length < max) generarEnemigo(); }
  G.sigElite -= dt;
  if (G.sigElite <= 0) { G.sigElite = 55; generarElite(); }
  G.sigCerco -= dt;
  if (G.sigCerco <= 0) {   // cerco: un anillo de enemigos
    G.sigCerco = 100;
    const tipo = elegir(oleadaActual()), n = 26 + G.mapa.orden * 4, R = Math.min(VW, VH) / ZOOM / 2 + 40;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = G.p.x + Math.cos(a) * R, y = G.p.y + Math.sin(a) * R; if (!MAPA.activo || MAPA.alcanzable(x, y)) generarEnemigo(tipo, x, y); }
    UI.anunciar('¡Os rodean!', '');
  }
  // la Oveja Rancia: minuto 30, si sigues luchando tras la victoria o en Infinito
  if ((G.modo === 'infinito' || G.extra) && G.t >= MINUTO_OVEJA * 60 && !G.ovejaVista) {
    G.ovejaVista = true;
    const o = generarJefe('oveja_rancia');
    o.vida = o.vidaMax = JEFES.oveja_rancia.vida * G.mapa.mult; o.def = JEFES.oveja_rancia.def; o.dano = JEFES.oveja_rancia.dano * (0.8 + 0.2 * G.mapa.mult);
    UI.anunciar('¡BEEEEEEE!', 'La Oveja Rancia ha llegado'); AUDIO.sfx('oveja'); G.sacudir = 0.6;
  }
}

// ─── Sheep Tag: cada vez más lobos, más rápidos; dos pastores; ganas a los 10 minutos ───
function generarSheepTag(dt, min) {
  const lobos = G.en.filter(e => e.tipo === 'lobo_st').length;
  const meta = Math.min(30, 3 + Math.floor(min * 2.4));
  if (lobos < meta) { G.sigSpawn -= dt; if (G.sigSpawn <= 0) { G.sigSpawn = 1.2; const e = generarEnemigo('lobo_st'); if (e) e.vel = 150 + min * 7; } }
  for (const m of [4, 7]) if (min >= m && !G.jefesVistos['pastor' + m]) { G.jefesVistos['pastor' + m] = true; const e = generarEnemigo('pastor'); if (e) { e.escS = 1.4; UI.anunciar('¡Un Lobo Pastor!', 'Rompe las granjas muy rápido'); AUDIO.sfx('jefe'); } }
  for (const e of G.en) if (EN[e.tipo] && EN[e.tipo].st && e.tipo === 'lobo_st') e.vel = Math.max(e.vel, 150 + min * 7);
  G.oroPartida += dt * 0.6;
  if (G.t >= SHEEPTAG.duracion && !G.fin) { G.gano = true; UI.anunciar('¡Sobreviviste!', 'Los lobos se rinden'); AUDIO.sfx('mision'); terminar(true); }
}
// ─── Ovejas sueltas (huevo de pascua): tócalas varias veces y… ───
function actualizarOvejas(dt) {
  if (G.modo === 'sheeptag') return;
  const p = G.p;
  G.sigOveja -= dt;
  if (G.sigOveja <= 0) {
    G.sigOveja = 40 + Math.random() * 30;
    if (G.ovejas.length < 3) { const q = MAPA.puntoAparicion(p.x, p.y, Math.min(VW, VH) / ZOOM / 2 - 40) || [p.x + 150, p.y]; G.ovejas.push({ critter: true, x: q[0], y: q[1], r: 10, ang: Math.random() * 6.283, toques: 0, t: 0, quieta: 0 }); }
  }
  for (const o of G.ovejas) {
    o.t += dt; o.quieta -= dt;
    if (o.quieta <= 0) {
      if (Math.random() < dt * 0.5) o.quieta = 1 + Math.random() * 2;
      if (Math.random() < dt) o.ang += rnd(-1.2, 1.2);
      MAPA.mover(o, Math.cos(o.ang) * 30 * dt, Math.sin(o.ang) * 30 * dt, 6); o.mov = true;
    } else o.mov = false;
  }
  G.ovejas = G.ovejas.filter(o => (o.x - p.x) ** 2 + (o.y - p.y) ** 2 < 1400 * 1400 && !o.bum);
}
function tocarOveja(o) {
  o.toques++; o.quieta = 0.8; o.ang += Math.PI;
  AUDIO.sfx('oveja');
  G.fx.push({ tipo: 'texto', x: o.x, y: o.y - 24, s: G.critter ? (o.toques < 4 ? '?' : o.toques < 6 ? '!' : '!!!') : o.toques < 4 ? 'Bee?' : o.toques < 6 ? '¡Bee!' : '¡¡BEE!!', c: o.toques < 6 ? '#fff' : '#ff8080', t: 0.6, dur: 0.6 });
  if (o.toques >= 7) {   // como en Warcraft III: de tanto tocarla, explota
    o.bum = true;
    const dano = 120 * G.mapa.mult * (G.difM || 1);
    cerca(o.x, o.y, 170, e => golpear(e, dano + e.vidaMax * (e.jefe ? 0.02 : 0.25), { crit: false, empuje: 40, ox: o.x, oy: o.y }));
    G.fx.push({ tipo: 'boom', x: o.x, y: o.y, r: 170, c: '#fff4e0', t: 0.5, dur: 0.5 });
    if (G.critter) fxSpr('fx_zsangre', o.x, o.y, 1.4); else G.fx.push({ tipo: 'vuela', look: 'oveja_voladora', x: o.x, y: o.y, t: 3, dur: 3 });
    G.sacudir = 0.4; soltar(o.x, o.y, 'oro', 8); AUDIO.sfx('oveja');
    PERFIL.ovejasBum = (PERFIL.ovejasBum || 0) + 1; guardarPerfil();
    UI.anunciar('¡BEEE-BUM!', PERFIL.ovejasBum === 1 ? 'Descubriste el secreto de las ovejas' : 'Ovejas explotadas: ' + PERFIL.ovejasBum);
    if (PERFIL.ovejasBum === 1) AUDIO.sfx('secreto');
  }
}
// Toque en la pantalla (coordenadas de la pantalla): ¿hay una oveja ahí?
function tocarPantalla(sx, sy) {
  if (D2.tocar(sx, sy)) return true;   // cinturón y árbol de Diablo II
  if (RECURSOS.tocar(sx, sy)) return true;   // (0.20) casillas de pociones
  if (CONSOLA.tocar(sx, sy)) return true;   // (0.21) consola: pociones, definitiva y menú
  if (!G || G.pausa || G.fin || !G.ovejas || !G.ovejas.length) return false;
  const wx = G.cam.x - VW / ZOOM / 2 + sx / ZOOM, wy = G.cam.y - VH / ZOOM / 2 + sy / ZOOM;
  let mejor = null, md = 34 * 34;
  for (const o of G.ovejas) { const d = (o.x - wx) ** 2 + (o.y - 10 - wy) ** 2; if (d < md) { md = d; mejor = o; } }
  if (mejor) tocarOveja(mejor);
  return !!mejor;
}

function registrarVictoria() {
  if (G.modo !== 'normal') return;
  PERFIL.ganados[G.mapa.id] = true; const sig = mapaSiguiente(G.mapaIdx); if (sig >= 0) PERFIL.mapas[MAPAS[sig].id] = true;
  guardarPerfil();
}
function terminar(gano) {
  if (G.fin) return;
  G.fin = true;
  PARTIDA.alTerminar();   // (0.22) la partida guardada de esta carrera ya no vale
  gano = gano || !!G.gano;
  const oro = Math.round((G.oroPartida + G.kills / 8 + G.t / 60 * 6 + (gano ? 120 + G.mapa.orden * 120 : 0)) * (DIFICULTADES[G.dif] || DIFICULTADES.normal).oro);
  sumarMoneda(G.mapa.fq, oro);
  PERFIL.matados += G.kills;
  if (!gano) PERFIL.muertes++;
  if (gano) registrarVictoria();
  const k = G.mapa.id + '|' + G.pj;
  const r = PERFIL.records[k] || {};
  if (!r.t || G.t > r.t) r.t = Math.round(G.t);
  if (!r.kills || G.kills > r.kills) r.kills = G.kills;
  if (gano) r.gano = true;
  PERFIL.records[k] = r;
  guardarPerfil();
  AUDIO.musicaJefe(null);
  AUDIO.musicaInicia((gano ? 'victoria' : 'derrota') + (G.mapa.fq === 'diablo' ? '_d2' : G.mapa.fq === 'starcraft' ? '_sc_' + ({ zerg: 'z', protoss: 'p' }[PJ[G.p.pj].raza] || 't') : ''));   // StarCraft: tema de victoria/derrota de tu raza
  if (!gano) AUDIO.muerte(G.p.look);
  UI.finPartida(gano, oro);
}
