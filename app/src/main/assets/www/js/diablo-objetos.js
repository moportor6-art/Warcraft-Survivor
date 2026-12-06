'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  OBJETOS DE DIABLO II (0.16): inventario de 10×4, equipo, hechizos (talismanes), pociones por niveles
//  y botín en el suelo con su icono y su nombre en color, como en el original.
//  Datos reales (armor/weapons/misc, afijos de los hechizos, iconos DC6): js/diablo-objetos-datos.js.
//  · Las bases (normales o superiores) dan defensa o daño; piden Fuerza/Destreza como en el juego.
//  · Los hechizos solo cuentan mientras están en el inventario (pequeño 1×1, grande 1×2, gran hechizo 1×3).
//  · Pociones: 5 niveles de vida y de maná, rejuvenecimiento y rejuvenecimiento total; al recoger una mejor,
//    sustituye a la peor de su columna del cinturón. Las filas del cinturón dependen del cinto equipado.
// ═══════════════════════════════════════════════════════════════════════════
const D2OBJ = (() => {
  const $ = id => document.getElementById(id);
  const COLS = 10, FILAS = 4;
  const RANURAS = [['cabeza', 'Yelmo'], ['amuleto', 'Amuleto'], ['arma', 'Arma'], ['cuerpo', 'Armadura'], ['escudo', 'Escudo'], ['anillo1', 'Anillo'], ['guantes', 'Guantes'], ['cinto', 'Cinto'], ['anillo2', 'Anillo'], ['botas', 'Botas']];
  const COLOR = { normal: '#e0e0e0', superior: '#e0e0e0', magico: '#7878ff', poc: '#e0e0e0' };
  // ramas de habilidades de los afijos «+1 a …» (orden del original) → clase y rama del árbol
  const RAMA = [['d2_amazona', 0], ['d2_amazona', 2], ['d2_amazona', 1], ['d2_hechicera', 0], ['d2_hechicera', 1], ['d2_hechicera', 2], ['d2_nigromante', 2], ['d2_nigromante', 1], ['d2_nigromante', 0],
    ['d2_paladin', 0], ['d2_paladin', 1], ['d2_paladin', 2], ['d2_barbaro', 2], ['d2_barbaro', 0], ['d2_barbaro', 1], ['d2_druida', 2], ['d2_druida', 1], ['d2_druida', 0], ['d2_asesina', 2], ['d2_asesina', 1], ['d2_asesina', 0]];
  const INICIO = { d2_amazona: ['jav', 'buc'], d2_hechicera: ['sst'], d2_nigromante: ['wnd'], d2_paladin: ['ssd', 'buc'], d2_barbaro: ['hax', 'buc'], d2_druida: ['clb', 'buc'], d2_asesina: ['ktr', 'buc'] };
  const CURA = { vida: [0, 0.12, 0.2, 0.3, 0.4, 0.55], mana: [0, 0.2, 0.3, 0.4, 0.55, 0.7] };
  let sigId = 1, sel = null, avisoLleno = 0;
  const es = () => G && G.p && G.p.d2;
  const rnd2 = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // ─── nivel de los objetos según el mapa ───
  function nivelMapa() {
    if (!G) return 1;
    const o = G.mapa.orden || 0;
    return G.mapa.fq === 'diablo' ? [3, 7, 11, 15, 20, 25, 31, 38, 46, 56, 68][o] || 70 : 4 + o * 5;
  }
  function nivelPocion(ml) { return ml < 6 ? 1 : ml < 13 ? 2 : ml < 22 ? 3 : ml < 36 ? 4 : 5; }
  // ─── creación ───
  function codPocion(t, niv) { return t === 'rejuv' ? (niv >= 7 ? 'rvl' : 'rvs') : (t === 'vida' ? 'hp' : 'mp') + niv; }
  function pocion(t, niv) { const k = codPocion(t, niv), b = D2_POCIONES[k]; return { id: sigId++, k: 'poc', code: k, t, niv: b.niv, n: b.n, col: COLOR.poc, w: 1, h: 1, ico: b.ico }; }
  function base(code, q) {
    const b = D2_BASES[code]; if (!b) return null;
    const it = { id: sigId++, k: 'base', code, n: b.n, col: COLOR.normal, w: b.w, h: b.h, ico: b.ico, slot: b.slot, req: b.req.slice(), q: q || 'normal', mods: {} };
    if (b.ac) it.ac = rnd2(b.ac[0], b.ac[1]);
    if (b.dano) it.dano = b.dano.slice();
    if (it.q === 'superior') {   // superior: +5–15 % de defensa o de daño (el nombre lleva «superior»)
      const pc = rnd2(5, 15) / 100;
      if (it.ac) it.ac = Math.round(it.ac * (1 + pc)); if (it.dano) it.dano = it.dano.map(v => Math.round(v * (1 + pc)));
      it.n = b.n + ' ' + (b.g[1] === 'p' ? 'superiores' : 'superior');
      it.sup = Math.round(pc * 100);
    }
    return it;
  }
  function elegirBase(ml) {
    const l = Object.entries(D2_BASES).filter(([, b]) => b.lvl <= ml && b.lvl >= ml - 22);
    if (!l.length) return null;
    // las más cercanas al nivel del mapa salen más
    let tot = 0; const w = l.map(([, b]) => { const p = 1 + (b.lvl / Math.max(1, ml)) * 3; tot += p; return p; });
    let r = Math.random() * tot; for (let i = 0; i < l.length; i++) { r -= w[i]; if (r <= 0) return l[i][0]; }
    return l[l.length - 1][0];
  }
  function generoTxt(s, g) { if (!s.startsWith('[')) return s; const m = {}; s.replace(/\[(\w\w)\]([^[]*)/g, (_, k, v) => { m[k] = v.trim(); }); return m[g] || Object.values(m)[0]; }
  function hechizo(code, ml) {
    const h = D2_HECHIZOS[code];
    const pre = D2_AFIJOS.filter(a => a.pre && a.tipo === h.tipo && a.lvl <= ml), suf = D2_AFIJOS.filter(a => !a.pre && a.tipo === h.tipo && a.lvl <= ml);
    let p = null, s = null;
    const dos = Math.random() < 0.35;
    if (dos || Math.random() < 0.5) p = pre.length ? pre[Math.floor(Math.random() * pre.length)] : null;
    if (dos || !p) s = suf.length ? suf[Math.floor(Math.random() * suf.length)] : null;
    if (!p && !s) s = suf[0] || pre[0];
    const it = { id: sigId++, k: 'hech', code, col: COLOR.magico, w: 1, h: h.h, ico: h.icos[Math.floor(Math.random() * h.icos.length)], mods: {}, ramas: [] };
    for (const a of [p, s]) if (a) for (const [m, par, mn, mx] of a.mods) {
      if (m === 'skilltab') it.ramas.push(par); else it.mods[m] = (it.mods[m] || 0) + rnd2(mn, mx);
    }
    it.n = [h.n, p ? generoTxt(p.n, h.g) : '', s ? generoTxt(s.n, h.g) : ''].filter(Boolean).join(' ');
    return it;
  }
  // ─── botín ───
  function soltarObj(x, y, it) {
    let px = x + (Math.random() - 0.5) * 30, py = y + (Math.random() - 0.5) * 20;
    if (MAPA.activo && (MAPA.bloqueado(px, py) || !MAPA.alcanzable(px, py))) {   // nunca encima de una pared: al suelo pisable más cercano
      const q = MAPA.alcanzable(x, y) && !MAPA.bloqueado(x, y) ? [x, y] : MAPA.puntoAparicion(x, y, 24) || [G.p.x, G.p.y]; px = q[0]; py = q[1];
    }
    soltar(px, py, 'objd2', it);
    // como mucho 70 objetos en el suelo: se van los más viejos de los normales
    const l = G.gemas.filter(g => g.tipo === 'objd2' && g.v.k === 'base' && g.v.q === 'normal');
    if (G.gemas.filter(g => g.tipo === 'objd2').length > 70 && l.length) l[0].tomada = true, G.gemas.splice(G.gemas.indexOf(l[0]), 1);
  }
  function botin(e) {
    if (!es() || !e || e.critter || e.edifMapa) return;
    const ml = nivelMapa() + (e.jefe ? 3 : e.elite ? 2 : 0);
    const nObj = e.jefe ? 2 + (e.final ? 1 : 0) : e.elite ? (Math.random() < 0.35 ? 1 : 0) : (Math.random() < 0.007 ? 1 : 0);
    for (let i = 0; i < nObj; i++) { const c = elegirBase(ml); if (c) soltarObj(e.x, e.y, base(c, Math.random() < 0.15 ? 'superior' : 'normal')); }
    const pH = e.jefe ? 0.4 : e.elite ? 0.06 : 0.0025;
    if (Math.random() < pH) { const r = Math.random(), c = ml >= 50 && r < 0.2 ? 'cm3' : r < 0.55 ? 'cm1' : r < 0.85 ? 'cm2' : 'cm3'; soltarObj(e.x, e.y, hechizo(c, ml)); }
  }
  function tipoPocionSuelta(ml) {   // lo que suelta un monstruo (lo llama alMorir)
    const r = Math.random();
    if (r < 0.1) return pocion('rejuv', ml >= 40 && Math.random() < 0.25 ? 7 : 6);
    return pocion(r < 0.55 ? 'vida' : 'mana', nivelPocion(ml));
  }

  // ─── estado de la partida ───
  function iniciar(p) {
    const d = p.d2; if (!d) return;
    d.inv = { items: [], eq: {} };
    d.cint = [0, 1, 2, 3].map(i => ({ t: i < 2 ? 'vida' : 'mana', niv: [1, 1] }));
    for (const c of d.cint) c.n = c.niv.length;
    for (const code of INICIO[p.pj] || []) { const it = base(code); if (it) d.inv.eq[it.slot] = it; }
    d.bonoRama = [0, 0, 0]; d.resist = 0; d.manaObj = 0; d.atrObj = { fue: 0, des: 0 };
  }
  function filasCinto() { const d = G.p.d2, c = d.inv && d.inv.eq.cinto; return c ? Math.max(2, D2_BASES[c.code].filas || 2) : 2; }
  // ─── rejilla ───
  function ocupado(d, x, y, w, h, salvo) {
    if (x < 0 || y < 0 || x + w > COLS || y + h > FILAS) return true;
    return d.inv.items.some(o => o !== salvo && x < o.x + o.it.w && o.x < x + w && y < o.y + o.it.h && o.y < y + h);
  }
  function hueco(d, it) {
    for (let x = 0; x < COLS; x++) for (let y = 0; y < FILAS; y++) if (!ocupado(d, x, y, it.w, it.h)) return [x, y];
    return null;
  }
  function meter(it) {
    const d = G.p.d2, h = hueco(d, it); if (!h) return false;
    d.inv.items.push({ it, x: h[0], y: h[1] }); return true;
  }
  function sacar(it) { const d = G.p.d2; d.inv.items = d.inv.items.filter(o => o.it !== it); }
  // ─── requisitos y estadísticas ───
  function atrTotal(d) { return { fue: d.atr.fue + (d.atrObj ? d.atrObj.fue : 0), des: d.atr.des + (d.atrObj ? d.atrObj.des : 0) }; }
  function cumple(it) { if (!it.req) return true; const a = atrTotal(G.p.d2); return a.fue >= it.req[0] && a.des >= it.req[1]; }
  function stats(st, d) {
    if (!d.inv) return;
    let ac = 0, dmin = 0, dmax = 0, att = 0, hp = 0, mana = 0, res = 0, bloq = 0;
    const atr = { fue: 0, des: 0 }, ramas = [0, 0, 0], mods = {};
    const sumarMods = m => { for (const [k, v] of Object.entries(m || {})) mods[k] = (mods[k] || 0) + v; };
    // primero los hechizos (pueden dar Fuerza/Destreza para cumplir requisitos)
    for (const o of d.inv.items) if (o.it.k === 'hech') { sumarMods(o.it.mods); for (const r of o.it.ramas) { const q = RAMA[r]; if (q && q[0] === G.p.pj) ramas[q[1]]++; } }
    atr.fue += mods.str || 0; atr.des += mods.dex || 0;
    d.atrObj = atr;
    for (const it of Object.values(d.inv.eq)) {
      if (!it || !cumple(it)) continue;
      if (it.ac) ac += it.ac;
      if (it.dano) { dmin += it.dano[0]; dmax += it.dano[1]; }
      const b = D2_BASES[it.code]; if (b && b.bloq) bloq += b.bloq;
      sumarMods(it.mods);
    }
    ac += mods.ac || 0; dmin += mods['dmg-min'] || 0; dmax += mods['dmg-max'] || 0; att += mods.att || 0; hp += mods.hp || 0; mana += mods.mana || 0;
    res += (mods['res-all'] || 0) + ((mods['res-fire'] || 0) + (mods['res-cold'] || 0) + (mods['res-ltng'] || 0) + (mods['res-pois'] || 0)) / 4;
    st.arm += Math.sqrt(ac) * 0.8;
    st.dano += Math.sqrt((dmin + dmax) / 2) * 0.04;
    st.crit += att * 0.0004;
    st.vida += hp * 1.5;
    st.bloq += bloq / 250;
    st.suerte += (mods['mag%'] || 0) / 100; st.oro += (mods['gold%'] || 0) / 100;
    st.eva += ((mods.balance1 || 0) + (mods.balance2 || 0) + (mods.balance3 || 0)) * 0.001;
    st.vel += ((mods.move1 || 0) + (mods.move2 || 0) + (mods.move3 || 0)) / 100;
    d.manaObj = mana; d.resist = res; d.bonoRama = ramas;
    // el cinto marca las filas del cinturón: lo que sobra vuelve al inventario
    if (G && G.p && G.p.d2 === d) { const f = filasCinto(); for (const c of d.cint) while (c.niv.length > f) { const n = c.niv.pop(); if (!meter(pocion(c.t, n))) soltarObj(G.p.x, G.p.y, pocion(c.t, n)); } for (const c of d.cint) c.n = c.niv.length; }
  }
  function reduccion() { const d = G.p.d2; return d && d.resist ? Math.min(0.4, d.resist / 200) : 0; }   // resistencias: menos daño recibido
  function bonoNivel(id) { const d = G.p.d2, h = H[id]; return d && d.bonoRama && h && h.d2 === G.p.pj ? d.bonoRama[h.ar] || 0 : 0; }

  // ─── pociones ───
  function beberCol(c) {   // la mejor de la columna
    c.niv.sort((a, b) => b - a); const n = c.niv.shift(); c.n = c.niv.length; return n;
  }
  function curaDe(t, niv) {
    if (t === 'rejuv') return niv >= 7 ? [1, 1] : [0.35, 0.35];
    return t === 'vida' ? [CURA.vida[niv] || 0.3, 0] : [0, CURA.mana[niv] || 0.4];
  }
  function guardarPocion(it) {   // al cinturón (sustituye a la peor si es mejor) o al inventario
    const d = G.p.d2, f = filasCinto();
    let c = d.cint.find(c => c.t === it.t && c.niv.length && c.niv.length < f) || d.cint.find(c => !c.niv.length);
    if (c) { if (!c.niv.length) c.t = it.t; c.niv.push(it.niv); c.n = c.niv.length; return true; }
    c = d.cint.filter(c => c.t === it.t).sort((a, b) => Math.min(...a.niv) - Math.min(...b.niv))[0];
    if (c && Math.min(...c.niv) < it.niv) {
      const i = c.niv.indexOf(Math.min(...c.niv)), vieja = c.niv[i]; c.niv[i] = it.niv;
      if (!meter(pocion(it.t, vieja))) { /* la peor se queda en el suelo */ soltarObj(G.p.x, G.p.y, pocion(it.t, vieja)); }
      return true;
    }
    if (d.inv.items.filter(o => o.it.k === 'poc').length >= 8) return false;   // como mucho 8 pociones sueltas en el inventario
    return meter(it);
  }
  function rellenarCinto() {   // las pociones del inventario suben al cinturón cuando hay sitio
    const d = G.p.d2, f = filasCinto();
    for (const o of d.inv.items.filter(o => o.it.k === 'poc')) {
      const c = d.cint.find(c => c.t === o.it.t && c.niv.length && c.niv.length < f) || d.cint.find(c => !c.niv.length);
      if (!c) continue;
      if (!c.niv.length) c.t = o.it.t; c.niv.push(o.it.niv); c.n = c.niv.length; sacar(o.it);
    }
  }
  // ─── recoger del suelo ───
  function recoger(g) {
    const d = G.p.d2, it = g.v; if (!d || !it) return false;
    let ok;
    if (it.k === 'poc') ok = guardarPocion(it);
    else {
      // equipo: si su ranura está vacía y lo puedes llevar, te lo pones
      if (it.k === 'base' && !d.inv.eq[it.slot] && cumple(it) && !(it.slot === 'escudo' && d.inv.eq.arma && D2_BASES[d.inv.eq.arma.code].dosManos) && !(it.slot === 'arma' && D2_BASES[it.code].dosManos && d.inv.eq.escudo)) { d.inv.eq[it.slot] = it; ok = true; recalcular(); }
      else ok = meter(it);
      if (ok && it.k === 'hech') recalcular();
    }
    if (!ok) { if (G.t - avisoLleno > 6) { avisoLleno = G.t; UI.anunciar('Inventario lleno', 'Tira o equipa algo (Inventario)'); } return false; }
    AUDIO.sfx('objeto');
    const n = G.fx.filter(f => f.d2obj && f.t > 0.6).length;
    G.fx.push({ tipo: 'texto', x: G.p.x, y: G.p.y - 46 - n * 14, s: it.n, c: it.col, t: 1.2, dur: 1.2, d2obj: 1 });
    return true;
  }
  // ─── en el suelo: icono y nombre en color (como con Alt en el original) ───
  const imgs = new Map();
  function img(f) { let im = imgs.get(f); if (!im) { im = new Image(); im.src = 'assets/ui/d2/obj/' + f + '.webp'; imgs.set(f, im); } return im.complete && im.naturalWidth ? im : null; }
  function dibujarSuelo(x, g) {
    const it = g.v; if (!it) return;
    const im = img(it.ico), s = it.k === 'poc' ? 0.55 : 0.5;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(g.x, g.y + 4, 9, 3.5, 0, 0, 6.283); x.fill();
    if (im) x.drawImage(im, g.x - im.width * s / 2, g.y - im.height * s + 4, im.width * s, im.height * s);
    if (it.k === 'poc') return;
    x.font = '9px Georgia, serif';
    pend.push({ it, x: g.x, y: g.y - (im ? im.height * s : 14) - 4, w: x.measureText(it.n).width + 6 });
  }
  // las etiquetas se separan para no pisarse (como al pulsar Alt en el original); van por encima de todo
  let pend = [];
  function etiquetas(x) {
    const l = pend; pend = []; if (!l.length) return;
    l.sort((a, b) => b.y - a.y);
    const hechas = [];
    x.font = '9px Georgia, serif'; x.textAlign = 'center';
    for (const e of l) {
      let y = e.y;
      for (let k = 0; k < 30; k++) {
        const c = hechas.find(o => Math.abs(o.x - e.x) * 2 < o.w + e.w && Math.abs(o.y - y) < 12);
        if (!c) break; y = c.y - 12;
      }
      hechas.push({ x: e.x, y, w: e.w });
      x.fillStyle = 'rgba(0,0,0,.72)'; x.fillRect(e.x - e.w / 2, y - 9, e.w, 12);
      x.fillStyle = e.it.col; x.fillText(e.it.n, e.x, y);
    }
  }

  // ─── ventana de inventario ───
  function lineas(it) {
    const l = [], d = G.p.d2, a = atrTotal(d), b = D2_BASES[it.code];
    if (it.k === 'poc') { const [v, m] = curaDe(it.t, it.niv); if (v) l.push(`Recupera el ${Math.round(v * 100)} % de la vida`); if (m) l.push(`Recupera el ${Math.round(m * 100)} % del maná`); return l; }
    if (it.ac) l.push(`Defensa: ${it.ac}`);
    if (it.dano) l.push(`${b && b.dosManos ? 'Daño a dos manos' : 'Daño a una mano'}: ${it.dano[0]} a ${it.dano[1]}`);
    if (b && b.bloq) l.push(`Probabilidad de bloquear: ${b.bloq} %`);
    if (b && b.filas) l.push(`Cinturón: ${b.filas} filas de pociones`);
    if (it.sup) l.push(`<span class="az">+${it.sup} % de ${it.ac ? 'defensa mejorada' : 'daño mejorado'}</span>`);
    if (it.req && it.req[0]) l.push(`<span class="${a.fue < it.req[0] ? 'rojo' : ''}">Fuerza necesaria: ${it.req[0]}</span>`);
    if (it.req && it.req[1]) l.push(`<span class="${a.des < it.req[1] ? 'rojo' : ''}">Destreza necesaria: ${it.req[1]}</span>`);
    if (b && b.clase) l.push(`<span class="${b.clase !== G.p.pj ? 'rojo' : ''}">(Solo ${D2_CLASES[b.clase].n})</span>`);
    const TXT = { ac: 'de defensa', 'dmg-min': 'al daño mínimo', 'dmg-max': 'al daño máximo', att: 'al índice de ataque', hp: 'a la vida', mana: 'al maná', str: 'a la fuerza', dex: 'a la destreza',
      'res-all': '% a todas las resistencias', 'res-fire': '% a la resistencia al fuego', 'res-cold': '% a la resistencia al frío', 'res-ltng': '% a la resistencia al rayo', 'res-pois': '% a la resistencia al veneno',
      'mag%': '% más de objetos mágicos', 'gold%': '% más de oro', balance1: '% de recuperación de golpes más rápida', balance2: '% de recuperación de golpes más rápida', balance3: '% de recuperación de golpes más rápida',
      move1: '% más de velocidad al correr', move2: '% más de velocidad al correr', move3: '% más de velocidad al correr' };
    for (const r of it.ramas || []) { const q = RAMA[r]; if (q) l.push(`<span class="az">+1 a ${D2_CLASES[q[0]].arboles[q[1]]} (solo ${D2_CLASES[q[0]].n})</span>`); }
    for (const [k, v] of Object.entries(it.mods || {})) l.push(`<span class="az">+${v} ${TXT[k] || k}</span>`);
    if (it.k === 'hech') l.push('<span class="gris">Funciona mientras esté en el inventario</span>');
    return l;
  }
  function crearVentana() {   // la ventana la crea diablo.js; aquí solo el botón de equipar lo mejor
    const b = $('d2o-mejor'); if (!b || b.dataset.ok) return; b.dataset.ok = 1;
    b.onclick = () => { const n = equiparMejor(); AUDIO.sfx(n ? 'objeto' : 'clic'); if (!n) UI.anunciar('Ya llevas lo mejor', ''); pintar(); };
  }
  function celda(it, cls) {
    const b = document.createElement('button'); b.className = cls + (sel === it ? ' sel' : '') + (it && it.k === 'base' && !cumple(it) ? ' malo' : '');
    if (it) { b.innerHTML = `<img src="assets/ui/d2/obj/${it.ico}.webp" alt="">`; b.onclick = () => { sel = sel === it ? null : it; AUDIO.sfx('clic'); pintar(); }; }
    return b;
  }
  function pintar() {
    crearVentana();
    const d = G.p.d2, eq = $('d2o-equipo'), rj = $('d2o-rejilla'); if (!eq) return;
    eq.innerHTML = ''; rj.innerHTML = '';
    for (const [s, n] of RANURAS) {
      const it = d.inv.eq[s], b = celda(it, 'd2o-ranura r-' + s);
      if (!it) b.innerHTML = `<small>${n}</small>`;
      if (/^(anillo|amuleto)/.test(s) && !it) b.title = 'Anillos y amuletos: llegan con la 0.17';
      eq.appendChild(b);
    }
    rj.style.setProperty('--cols', COLS); rj.style.setProperty('--filas', FILAS);
    for (let i = 0; i < COLS * FILAS; i++) { const c = document.createElement('div'); c.className = 'd2o-hueco'; c.style.gridColumn = (i % COLS) + 1; c.style.gridRow = Math.floor(i / COLS) + 1; rj.appendChild(c); }
    for (const o of d.inv.items) { const b = celda(o.it, 'd2o-obj'); b.style.gridColumn = `${o.x + 1} / span ${o.it.w}`; b.style.gridRow = `${o.y + 1} / span ${o.it.h}`; rj.appendChild(b); }
    // detalle del objeto elegido
    const det = $('d2o-det'), bot = $('d2o-bot'); bot.innerHTML = '';
    if (!sel) det.innerHTML = '<div class="gris">Toca un objeto para verlo. Los hechizos cuentan desde el inventario; el resto, puesto.</div>';
    else {
      det.innerHTML = `<b style="color:${sel.col}">${sel.n}</b><div>${lineas(sel).join('<br>')}</div>`;
      const puesto = Object.values(d.inv.eq).includes(sel);
      const boton = (t, fn, cls) => { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = t; b.onclick = () => { fn(); AUDIO.sfx('clic'); recalcular(); pintar(); }; bot.appendChild(b); };
      if (sel.k === 'base' && !puesto) boton('Equipar', () => equipar(sel));
      if (puesto) boton('Quitar', () => { if (meter(sel)) { delete d.inv.eq[sel.slot]; } else UI.anunciar('Inventario lleno', ''); });
      if (sel.k === 'poc') boton('Beber', () => { beberObjeto(sel); sel = null; });
      boton('Tirar', () => { if (puesto) delete d.inv.eq[sel.slot]; else sacar(sel); soltarObj(G.p.x, G.p.y, sel); sel = null; }, 'gris');
    }
    // cinturón: columnas con sus pociones
    const ci = $('d2i-cint'); ci.innerHTML = ''; const f = filasCinto();
    d.cint.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'd2i-col';
      const top = c.niv.length ? D2_POCIONES[codPocion(c.t, Math.max(...c.niv))] : null;
      b.innerHTML = `<small>${i + 1}</small>` + (top ? `<img src="assets/ui/d2/obj/${top.ico}.webp" alt=""><b>${c.niv.length}/${f}</b><span>${top.n}</span>` : `<span>Vacío (0/${f})</span>`);
      b.onclick = () => { const bt = d.bebeT; d.bebeT = 0; if (!D2.beber(i)) d.bebeT = bt; pintar(); };
      ci.appendChild(b);
    });
    $('d2i-beber').classList.toggle('sel', d.beber);
    $('d2i-beber').textContent = d.beber ? '✔ Beber solo: activado' : '✖ Beber solo: desactivado';
  }
  function equipar(it) {
    const d = G.p.d2;
    if (!cumple(it)) return UI.anunciar('No puedes usarlo', 'Te falta Fuerza o Destreza');
    const b = D2_BASES[it.code], fuera = [];
    if (d.inv.eq[it.slot]) fuera.push(d.inv.eq[it.slot]);
    if (it.slot === 'arma' && b.dosManos && d.inv.eq.escudo) fuera.push(d.inv.eq.escudo);
    if (it.slot === 'escudo' && d.inv.eq.arma && D2_BASES[d.inv.eq.arma.code].dosManos) fuera.push(d.inv.eq.arma);
    sacar(it);
    for (const o of fuera) { delete d.inv.eq[o.slot]; if (!meter(o)) soltarObj(G.p.x, G.p.y, o); }
    d.inv.eq[it.slot] = it;
    if (it.slot === 'cinto') rellenarCinto();
  }
  // valor de un objeto para su ranura (defensa o daño medio)
  function valor(it) { return it.ac ? it.ac + (D2_BASES[it.code].bloq || 0) * 0.5 + (D2_BASES[it.code].filas || 0) * 4 : it.dano ? (it.dano[0] + it.dano[1]) / 2 : 0; }
  function equiparMejor() {
    const d = G.p.d2; let n = 0;
    for (const [slot] of RANURAS) {
      if (/^(anillo|amuleto)/.test(slot)) continue;
      const act = d.inv.eq[slot];
      const cand = d.inv.items.map(o => o.it).filter(it => it.k === 'base' && it.slot === slot && cumple(it) && (!D2_BASES[it.code].clase || D2_BASES[it.code].clase === G.p.pj))
        .filter(it => !(slot === 'arma' && D2_BASES[it.code].dosManos && d.inv.eq.escudo && !(act && D2_BASES[act.code].dosManos)))
        .sort((a, b) => valor(b) - valor(a))[0];
      if (cand && (!act || !cumple(act) || valor(cand) > valor(act))) { equipar(cand); n++; }
    }
    recalcular();
    return n;
  }
  function beberObjeto(it) {
    const p = G.p, d = p.d2, [v, m] = curaDe(it.t, it.niv);
    sacar(it); if (v) curar(p.vidaMax * v); if (m) d.mana = Math.min(d.manaMax, d.mana + d.manaMax * m);
    AUDIO.sfx('beber') || AUDIO.sfx('luz');
  }
  return { equiparMejor, valor, etiquetas, iniciar, stats, reduccion, bonoNivel, botin, tipoPocionSuelta, nivelMapa, recoger, dibujarSuelo, pintar, beberCol, curaDe, codPocion, rellenarCinto, filasCinto,
    equipar, meter, base, hechizo, pocion, cumple, get sel() { return sel; }, set sel(v) { sel = v; } };
})();
