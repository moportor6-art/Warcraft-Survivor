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
  const COLOR = { normal: '#e0e0e0', superior: '#e0e0e0', magico: '#7878ff', raro: '#ffff64', conjunto: '#00ff00', unico: '#c7b377', poc: '#e0e0e0' };
  const CLASE_COD = { d2_amazona: 'ama', d2_hechicera: 'sor', d2_nigromante: 'nec', d2_paladin: 'pal', d2_barbaro: 'bar', d2_druida: 'dru', d2_asesina: 'ass' };
  const RANGO = new Set(['dmg-fire', 'dmg-ltng', 'dmg-cold', 'dmg-pois', 'dmg-norm', 'dmg-mag']);   // propiedades que son un rango de daño (mín y máx)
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
    const it = { id: sigId++, k: 'base', code, n: b.n, col: COLOR.normal, w: b.w, h: b.h, ico: b.icos ? b.icos[Math.floor(Math.random() * b.icos.length)] : b.ico, slot: b.slot, req: b.req.slice(), q: q || 'normal', props: [], nreq: 0 };
    if (b.ac) it.ac = rnd2(b.ac[0], b.ac[1]);
    if (b.dano) it.dano = b.dano.slice();
    if (it.q === 'superior') {   // superior: +5–15 % de defensa o de daño (el nombre lleva «superior»)
      const pc = rnd2(5, 15) / 100;
      if (it.ac) it.ac = Math.round(it.ac * (1 + pc)); if (it.dano) it.dano = it.dano.map(v => Math.round(v * (1 + pc)));
      it.n = b.n + ' ' + (b.g[1] === 'p' ? 'superiores' : 'superior');
      it.sup = Math.round(pc * 100);
    }
    if (typeof D2RUNA !== 'undefined') D2RUNA.alCrear(it);   // (0.19) huecos
    return it;
  }
  function elegirBase(ml) {
    const l = Object.entries(D2_BASES).filter(([, b]) => !b.soloMagico && b.lvl <= ml && b.lvl >= ml - 22);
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
    const it = { id: sigId++, k: 'hech', code, col: COLOR.magico, w: 1, h: h.h, ico: h.icos[Math.floor(Math.random() * h.icos.length)], props: [] };
    for (const a of [p, s]) if (a) for (const [m, par, mn, mx] of a.mods) it.props.push(rodar(m, par, mn, mx));
    it.n = [h.n, p ? generoTxt(p.n, h.g) : '', s ? generoTxt(s.n, h.g) : ''].filter(Boolean).join(' ');
    return it;
  }
  // ─── (0.17) rarezas: mágico, raro, de conjunto y único, con las propiedades reales ───
  function rodar(c, par, mn, mx) {   // una propiedad: [código, parámetro, valor, valor2]
    if (RANGO.has(c)) return [c, par, mn, Math.max(mn, mx)];
    if (/\/lvl$/.test(c)) return [c, par || mn, +(par || mn) || 0, 0];
    return [c, par, rnd2(Math.min(mn, mx), Math.max(mn, mx)), 0];
  }
  const tieneTipo = (b, l) => l.some(t => b.tipos && b.tipos.includes(t));
  function afijosPara(b, ml, pre, usados) {
    const cl = CLASE_COD[G.p.pj];
    return D2_AFIJOS_M.filter(a => a.pre === pre && a.lvl <= ml && (!a.max || a.max >= ml) && tieneTipo(b, a.it) && !tieneTipo(b, a.et) && (!a.cl || a.cl === cl) && !usados.has(a.g));
  }
  function elegirPeso(l) { let t = 0; for (const a of l) t += a.f; let r = Math.random() * t; for (const a of l) { r -= a.f; if (r <= 0) return a; } return l[l.length - 1]; }
  function magico(it, ml) {
    const b = D2_BASES[it.code], usados = new Set();
    let p = null, s = null; const dos = Math.random() < 0.4;
    if (dos || Math.random() < 0.5) { const l = afijosPara(b, ml, 1, usados); if (l.length) { p = elegirPeso(l); usados.add(p.g); } }
    if (dos || !p) { const l = afijosPara(b, ml, 0, usados); if (l.length) s = elegirPeso(l); }
    if (!p && !s) return it;
    for (const a of [p, s]) if (a) for (const [c, par, mn, mx] of a.m) it.props.push(rodar(c, par, mn, mx));
    it.q = 'magico'; it.col = COLOR.magico;
    it.n = [D2_BASES[it.code].n, p ? generoTxt(p.n, b.g) : '', s ? generoTxt(s.n, b.g) : ''].filter(Boolean).join(' ');
    return it;
  }
  function raro(it, ml) {
    const b = D2_BASES[it.code], usados = new Set(), n = rnd2(3, 6);
    let np = 0, ns = 0;
    for (let i = 0; i < n * 3 && np + ns < n; i++) {
      const pre = (np < 3 && (ns >= 3 || Math.random() < 0.5)) ? 1 : 0;
      const l = afijosPara(b, ml, pre, usados); if (!l.length) continue;
      const a = elegirPeso(l); usados.add(a.g); pre ? np++ : ns++;
      for (const [c, par, mn, mx] of a.m) it.props.push(rodar(c, par, mn, mx));
    }
    if (np + ns < 2) return magico(it, ml);
    const rp = D2_RAROS.pre.filter(r => tieneTipo(b, r.it)), rs = D2_RAROS.suf.filter(r => tieneTipo(b, r.it));
    const a = rp.length ? rp[Math.floor(Math.random() * rp.length)] : null, z = rs.length ? rs[Math.floor(Math.random() * rs.length)] : null;
    it.n = mayus([z ? generoTxt(z.n, b.g) : b.n, a ? generoTxt(a.n, b.g) : ''].filter(Boolean).join(' '));
    it.base = b.n; it.q = 'raro'; it.col = COLOR.raro;
    return it;
  }
  function unico(it, ml) {
    const l = D2_UNICOS.filter(u => u.code === it.code && u.lvl <= ml); if (!l.length) return null;
    const u = l[Math.floor(Math.random() * l.length)];
    it.n = u.n; it.base = D2_BASES[it.code].n; it.q = 'unico'; it.col = COLOR.unico; it.nreq = u.req;
    for (const [c, par, mn, mx] of u.m) it.props.push(rodar(c, par, mn, mx));
    return it;
  }
  function deConjunto(it, ml) {
    const l = []; D2_CONJUNTOS.forEach((c, ci) => c.piezas.forEach((p, pi) => { if (p.code === it.code && c.lvl <= ml + 5) l.push([ci, pi]); }));
    if (!l.length) return null;
    const [ci, pi] = l[Math.floor(Math.random() * l.length)], p = D2_CONJUNTOS[ci].piezas[pi];
    it.n = p.n; it.base = D2_BASES[it.code].n; it.q = 'conjunto'; it.col = COLOR.conjunto; it.nreq = p.req; it.set = ci;
    for (const [c, par, mn, mx] of p.m) it.props.push(rodar(c, par, mn, mx));
    it.extra = p.extra.map(([c, par, mn, mx]) => rodar(c, par, mn, mx));
    return it;
  }
  function mayus(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
  // calidad del objeto: cuanto más duro el monstruo, mejor (élites ×3, jefes ×8)
  function conCalidad(code, ml, mod) {
    const b = D2_BASES[code], r = Math.random();
    let it = base(code, Math.random() < 0.15 && !b.soloMagico ? 'superior' : 'normal');
    if (b.soloMagico) { it.q = 'normal'; }
    const pu = Math.min(0.14, 0.011 * mod), ps = Math.min(0.16, 0.018 * mod), pr = Math.min(0.35, 0.08 * mod), pm = Math.min(0.85 - pu - ps - pr, 0.25 * mod);
    if (r < pu) { const u = unico(base(code), ml); if (u) return u; }
    if (r < pu + ps) { const c = deConjunto(base(code), ml); if (c) return c; }
    if (r < pu + ps + pr) return raro(base(code), ml);
    if (r < pu + ps + pr + pm || b.soloMagico) return magico(base(code), ml);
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
    const mod = e.jefe ? (e.final ? 10 : 6) : e.elite ? 3 : 1;
    for (let i = 0; i < nObj; i++) { const c = elegirBase(ml); if (c) soltarObj(e.x, e.y, conCalidad(c, ml, mod)); }
    // anillos y amuletos (siempre mágicos o mejores)
    if (Math.random() < (e.jefe ? 0.35 : e.elite ? 0.05 : 0.002)) soltarObj(e.x, e.y, conCalidad(Math.random() < 0.65 ? 'rin' : 'amu', ml, mod));
    // oro: en Santuario los monstruos sueltan oro a menudo, como en el original
    if (G.mapa.fq === 'diablo' && !e.jefe && Math.random() < 0.08) soltar(e.x - 6, e.y + 4, 'oro', Math.round((2 + Math.random() * 4) * (1 + (G.mapa.orden || 0) * 0.4)));
    if (typeof D2RUNA !== 'undefined') D2RUNA.botin(e, ml, soltarObj);   // (0.19) runas y gemas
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
    d.bonoRama = [0, 0, 0]; d.bonoHab = {}; d.resist = 0; d.manaObj = 0; d.manaPct = 0; d.regenObj = 0; d.atrObj = { fue: 0, des: 0, vit: 0, ene: 0 };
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
  function atrTotal(d) { const o = d.atrObj || {}; return { fue: d.atr.fue + (o.fue || 0), des: d.atr.des + (o.des || 0) }; }
  function facil(it) { let e = 0; for (const p of it.props || []) if (p[0] === 'ease') e += p[2]; return 1 + e / 100; }   // «requisitos −X %»
  function reqDe(it) { const f = facil(it); return it.req ? [Math.floor(it.req[0] * f), Math.floor(it.req[1] * f)] : [0, 0]; }
  function claseDe(it) { const b = D2_BASES[it.code]; return b && b.clase; }
  function cumple(it) {
    if (!it.req) return true;
    const a = atrTotal(G.p.d2), r = reqDe(it), c = claseDe(it);
    return a.fue >= r[0] && a.des >= r[1] && (!c || c === G.p.pj) && G.p.nivel >= (it.nreq || 0);
  }
  // defensa y daño del propio objeto, con su «defensa/daño mejorado»
  function acDe(it) { let ac = it.ac || 0, pc = 0, fl = 0; for (const [c, par, v] of it.props || []) { if (c === 'ac%') pc += v; else if (c === 'ac/lvl') fl += v / 8 * G.p.nivel; else if (c === 'ac%/lvl') pc += v / 8 * G.p.nivel; } return Math.round(ac * (1 + pc / 100) + (ac ? fl : 0)); }
  function danoDe(it) {
    if (!it.dano) return null; let pc = 0, mn = 0, mx = 0;
    for (const [c, par, v, v2] of it.props || []) { if (c === 'dmg%') pc += v; else if (c === 'dmg%/lvl') pc += v / 8 * G.p.nivel; else if (c === 'dmg-min') mn += v; else if (c === 'dmg-max') mx += v; else if (c === 'dmg-norm') { mn += v; mx += v2; } else if (c === 'dmg/lvl') mx += v / 8 * G.p.nivel; }
    return [Math.round(it.dano[0] * (1 + pc / 100) + mn), Math.round(it.dano[1] * (1 + pc / 100) + mx)];
  }
  // suma todas las propiedades activas
  function sumarProps(T, props) {
    const L = G.p.nivel;
    for (const [c, par, v, v2] of props) {
      const pl = /\/lvl$/.test(c) ? v / 8 * L : v, k = c.replace(/\/lvl$/, '');
      switch (k) {
        case 'ac': if (!/\/lvl$/.test(c)) T.ac += v; break;
        case 'att': T.att += pl; break; case 'att%': T.attp += pl; break;
        case 'hp': T.hp += pl; break; case 'hp%': T.hpp += pl; break;
        case 'mana': T.mana += pl; break; case 'mana%': T.manap += pl; break;
        case 'str': T.str += pl; break; case 'dex': T.dex += pl; break; case 'vit': T.vit += pl; break; case 'enr': T.ene += pl; break;
        case 'all-stats': T.str += pl; T.dex += pl; T.vit += pl; T.ene += pl; break;
        case 'res-all': T.res += pl; break;
        case 'res-fire': case 'res-cold': case 'res-ltng': case 'res-pois': T.res += pl / 4; break;
        case 'abs-fire': case 'abs-cold': case 'abs-ltng': case 'abs-pois': case 'abs-fire%': case 'abs-ltng%': T.res += pl / 3; break;
        case 'res-all-max': case 'res-fire-max': case 'res-cold-max': case 'res-ltng-max': case 'res-pois-max': T.res += pl / 2; break;
        case 'lifesteal': T.robo += pl; break; case 'manasteal': T.roboM += pl; break;
        case 'swing1': case 'swing2': case 'swing3': T.ias += pl; break;
        case 'cast1': case 'cast2': case 'cast3': T.fcr += pl; break;
        case 'move1': case 'move2': case 'move3': T.frw += pl; break;
        case 'balance1': case 'balance2': case 'balance3': T.fhr += pl; break;
        case 'regen': T.regen += pl; break; case 'regen-mana': T.regenM += pl; break;
        case 'mag%': T.mag += pl; break; case 'gold%': T.gold += pl; break;
        case 'red-dmg': case 'red-mag': T.redF += pl; break; case 'red-dmg%': T.redP += pl; break;
        case 'thorns': case 'light-thorns': T.thorns += pl; break;
        case 'crush': T.crush += pl; break; case 'deadly': T.deadly += pl; break; case 'openwounds': T.ow += pl; break;
        case 'block': case 'block2': case 'block3': T.block += pl; break;
        case 'dmg-fire': case 'dmg-ltng': case 'dmg-cold': case 'dmg-pois': case 'dmg-mag': T.elem += (v + v2) / 2; break;
        case 'fire-min': case 'ltng-min': case 'cold-min': case 'pois-min': case 'fire-max': case 'ltng-max': case 'cold-max': case 'pois-max': T.elem += pl / 2; break;
        case 'allskills': T.todas += v; break;
        case 'skilltab': { const q = RAMA[+par]; if (q && q[0] === G.p.pj) T.rama[q[1]] += v; break; }
        case 'skill': { const id = Object.keys(H).find(h => H[h].d2 === G.p.pj && H[h].d2n && H[h].d2n.toLowerCase() === String(par).toLowerCase()); if (id) T.hab[id] = (T.hab[id] || 0) + v; break; }
        default: if (CLASE_COD[G.p.pj] === k) T.clase += v;
      }
    }
  }
  function stats(st, d) {
    if (!d.inv) return;
    const T = { ac: 0, dmin: 0, dmax: 0, att: 0, attp: 0, hp: 0, hpp: 0, mana: 0, manap: 0, str: 0, dex: 0, vit: 0, ene: 0, res: 0, robo: 0, roboM: 0, ias: 0, fcr: 0, frw: 0, fhr: 0,
      regen: 0, regenM: 0, mag: 0, gold: 0, redF: 0, redP: 0, thorns: 0, crush: 0, deadly: 0, ow: 0, block: 0, elem: 0, todas: 0, clase: 0, rama: [0, 0, 0], hab: {} };
    // primero los hechizos (pueden dar Fuerza/Destreza para cumplir requisitos)
    for (const o of d.inv.items) if (o.it.k === 'hech') sumarProps(T, o.it.props || []);
    d.atrObj = { fue: T.str, des: T.dex };
    const puestos = Object.values(d.inv.eq).filter(it => it && cumple(it));
    // piezas de conjunto llevadas
    const nSet = {}; for (const it of puestos) if (it.set != null) nSet[it.set] = (nSet[it.set] || 0) + 1;
    for (const it of puestos) {
      T.ac += acDe(it);
      const dd = danoDe(it); if (dd) { T.dmin += dd[0]; T.dmax += dd[1]; }
      const b = D2_BASES[it.code]; if (b && b.bloq) T.block += b.bloq;
      if (it.engarces && it.engarces.length) sumarProps(T, D2RUNA.propsEngarce(it));   // (0.19) gemas y runas engarzadas
      sumarProps(T, (it.props || []).filter(p => !/^(ac%|ac\/lvl|ac%\/lvl|dmg%|dmg%\/lvl|dmg-min|dmg-max|dmg-norm|dmg\/lvl|ease)$/.test(p[0])));
      if (it.set != null && it.extra) sumarProps(T, it.extra.slice(0, Math.max(0, nSet[it.set] - 1)));   // bonos de la pieza: uno por cada otra pieza del conjunto
    }
    for (const [ci, n] of Object.entries(nSet)) {   // bonos del conjunto: parciales desde 2 piezas, completo con todas
      const c = D2_CONJUNTOS[ci];
      sumarProps(T, c.parcial.slice(0, Math.max(0, n - 1)).map(([k, par, mn, mx]) => rodar(k, par, mn, mn)));
      if (n >= c.piezas.length) sumarProps(T, c.total.map(([k, par, mn, mx]) => rodar(k, par, mn, mn)));
    }
    d.atrObj = { fue: T.str, des: T.dex, vit: T.vit, ene: T.ene };
    st.arm += Math.sqrt(T.ac) * 0.8;
    st.dano += Math.sqrt((T.dmin + T.dmax) / 2 + T.elem * 0.5) * 0.04;
    st.crit += T.att * 0.0004 + T.attp * 0.001 + T.deadly / 200;
    st.critM += T.crush / 200;
    st.vida += T.hp * 1.5 + T.hpp * 2;
    st.bloq += T.block / 250;
    st.robo += T.robo / 100 * 0.6;
    st.cd += Math.min(0.25, (T.ias + T.fcr) / 400);
    st.vel += T.frw / 200;
    st.eva += T.fhr * 0.0008;
    st.regen += T.regen * 0.6 + T.roboM * 0.05;
    st.suerte += T.mag / 100; st.oro += T.gold / 100;
    st.espinas += T.thorns / 200;
    st.quemaP += T.ow / 400;
    d.manaObj = T.mana; d.manaPct = T.manap; d.regenObj = T.regenM + (typeof D2TEMPLO !== 'undefined' ? D2TEMPLO.activo('mana') : 0); d.resist = T.res; d.redP = T.redP; d.redF = T.redF;
    d.bonoRama = T.rama.map(v => v + T.todas + T.clase); d.bonoHab = T.hab;
    // el cinto marca las filas del cinturón: lo que sobra vuelve al inventario
    if (G && G.p && G.p.d2 === d) { const f = filasCinto(); for (const c of d.cint) while (c.niv.length > f) { const n = c.niv.pop(); if (!meter(pocion(c.t, n))) soltarObj(G.p.x, G.p.y, pocion(c.t, n)); } for (const c of d.cint) c.n = c.niv.length; }
  }
  // resistencias y reducción de daño: menos daño recibido
  function reduccion() { const d = G.p.d2, tr = typeof D2TEMPLO !== 'undefined' ? D2TEMPLO.activo('res') : 0; return d ? Math.min(0.5, ((d.resist || 0) + tr) / 200 + (d.redP || 0) / 100) : 0; }
  function reduccionPlana() { const d = G.p.d2; return d ? (d.redF || 0) * 0.5 : 0; }
  function bonoNivel(id) { const d = G.p.d2, h = H[id]; if (!d || !h || h.d2 !== G.p.pj) return 0; return (d.bonoRama ? d.bonoRama[h.ar] || 0 : 0) + (d.bonoHab && d.bonoHab[id] || 0) + (typeof D2TEMPLO !== 'undefined' ? D2TEMPLO.activo('hab') : 0); }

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
    if (it.k === 'cubo') return D2RUNA.recogerCubo();
    let ok;
    if (it.k === 'poc') ok = guardarPocion(it);
    else {
      // equipo: si su ranura está vacía y lo puedes llevar, te lo pones
      if (it.k === 'base' && !(it.slot === 'anillo' ? d.inv.eq.anillo1 && d.inv.eq.anillo2 : d.inv.eq[it.slot]) && cumple(it) && !(it.slot === 'escudo' && d.inv.eq.arma && D2_BASES[d.inv.eq.arma.code].dosManos) && !(it.slot === 'arma' && D2_BASES[it.code].dosManos && d.inv.eq.escudo)) { meter(it); equipar(it); ok = true; recalcular(); }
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
  // texto de una propiedad, como en la ficha del original
  const NOM_RES = { fire: 'al fuego', cold: 'al frío', ltng: 'al rayo', pois: 'al veneno' };
  function textoProp([c, par, v, v2]) {
    const lvl = /\/lvl$/.test(c), k = c.replace(/\/lvl$/, ''), n = lvl ? `+(${(v / 8).toFixed(2).replace(/\.?0+$/, '')} por nivel)` : (v >= 0 ? '+' + v : String(v));
    const T = {
      ac: `${n} de defensa`, 'ac%': `${n} % de defensa mejorada`, 'ac-miss': `${n} de defensa contra proyectiles`, 'ac-hth': `${n} de defensa contra cuerpo a cuerpo`,
      'dmg%': `${n} % de daño mejorado`, 'dmg-min': `${n} al daño mínimo`, 'dmg-max': `${n} al daño máximo`, dmg: `${n} al daño máximo`, 'dmg-norm': `Añade ${v}-${v2} de daño`,
      att: `${n} al índice de ataque`, 'att%': `${n} % de bonificación al índice de ataque`, hp: `${n} a la vida`, 'hp%': `Aumenta la vida máxima un ${v} %`,
      mana: `${n} al maná`, 'mana%': `Aumenta el maná máximo un ${v} %`, str: `${n} a la fuerza`, dex: `${n} a la destreza`, vit: `${n} a la vitalidad`, enr: `${n} a la energía`,
      'all-stats': `${n} a todos los atributos`, 'res-all': `Todas las resistencias ${n}`, lifesteal: `${v} % de vida robada por golpe`, manasteal: `${v} % de maná robado por golpe`,
      swing1: `${n} % de velocidad de ataque mayor`, swing2: `${n} % de velocidad de ataque mayor`, swing3: `${n} % de velocidad de ataque mayor`,
      cast1: `${n} % de velocidad de lanzamiento mayor`, cast2: `${n} % de velocidad de lanzamiento mayor`, cast3: `${n} % de velocidad de lanzamiento mayor`,
      move1: `${n} % de velocidad al correr`, move2: `${n} % de velocidad al correr`, move3: `${n} % de velocidad al correr`,
      balance1: `${n} % de recuperación de golpes más rápida`, balance2: `${n} % de recuperación de golpes más rápida`, balance3: `${n} % de recuperación de golpes más rápida`,
      regen: `Regenera ${v} de vida`, 'regen-mana': `Regenera maná un ${v} %`, 'mag%': `${v} % más de probabilidad de objetos mágicos`, 'gold%': `${v} % más de oro de los monstruos`,
      'red-dmg': `El daño se reduce en ${v}`, 'red-dmg%': `El daño se reduce un ${v} %`, 'red-mag': `El daño mágico se reduce en ${v}`, thorns: `El atacante recibe ${v} de daño`,
      'light-thorns': `El atacante recibe ${v} de daño de rayo`, crush: `${v} % de probabilidad de golpe aplastante`, deadly: `${v} % de probabilidad de golpe mortal`,
      openwounds: `${v} % de probabilidad de herida abierta`, block: `${v} % más de probabilidad de bloquear`, block3: `${v} % de bloqueo más rápido`, block2: `${v} % de bloqueo más rápido`,
      'dmg-fire': `Añade ${v}-${v2} de daño de fuego`, 'dmg-cold': `Añade ${v}-${v2} de daño de frío`, 'dmg-ltng': `Añade ${v}-${v2} de daño de rayo`, 'dmg-pois': `Añade ${v}-${v2} de daño de veneno`, 'dmg-mag': `Añade ${v}-${v2} de daño mágico`,
      'fire-min': `${n} al daño mínimo de fuego`, 'fire-max': `${n} al daño máximo de fuego`, 'cold-min': `${n} al daño mínimo de frío`, 'cold-max': `${n} al daño máximo de frío`,
      'ltng-min': `${n} al daño mínimo de rayo`, 'ltng-max': `${n} al daño máximo de rayo`, 'pois-min': `${n} al daño de veneno`, 'pois-max': `${n} al daño de veneno`,
      allskills: `${n} a todas las habilidades`, light: `${n} al radio de luz`, ease: `Requisitos ${v} %`, sock: `Engarzado (${v})`, indestruct: 'Indestructible',
      'dmg-undead': `${n} % de daño a los no muertos`, 'att-undead': `${n} al índice de ataque contra no muertos`, 'dmg-demon': `${n} % de daño a los demonios`, 'att-demon': `${n} al índice de ataque contra demonios`,
      knock: 'Hace retroceder', slow: `Ralentiza al objetivo un ${v} %`, 'half-freeze': 'Reduce a la mitad la duración de la congelación', nofreeze: 'No se puede congelar', stam: `${n} a la resistencia`,
      'mana-kill': `${n} de maná por cada monstruo muerto`, noheal: 'Impide que el monstruo se cure', howl: `Hace huir al monstruo ${v}`, 'ignore-ac': 'Ignora la defensa del objetivo', pierce: `${v} % de probabilidad de atravesar`,
      'regen-stam': `Regenera la resistencia un ${v} %`, 'pois-len': `Duración del veneno: ${Math.round(v / 25)} s`, 'cold-len': `Duración del frío: ${Math.round(v / 25)} s`,
      'res-pois-len': `Duración del veneno reducida un ${v} %`, 'reduce-ac': `−${v} % a la defensa del objetivo`, fireskill: `+${v} a las habilidades de fuego`, magicarrow: 'Dispara flechas mágicas',
      explosivearrow: 'Dispara flechas explosivas', 'res-all-max': `${n} % a todas las resistencias máximas`, stamdrain: `${v} % menos de agotamiento`, 'rep-dur': 'Se repara solo', 'rep-quant': 'Se recarga sola',
      'att-und': `${n} al índice de ataque contra no muertos`, 'dmg-und': `${n} % de daño a los no muertos`, 'dmg-dem': `${n} % de daño a los demonios`, 'dur%': `${n} % de durabilidad`, dur: `${n} a la durabilidad máxima`,
      'dmg-ac': `−${v} a la defensa del monstruo por golpe`, stack: `${n} a la cantidad máxima`, Light: `${n} al radio de luz`,
      'abs-fire': `Absorbe ${v} de daño de fuego`, 'abs-cold': `Absorbe ${v} de daño de frío`, 'abs-ltng': `Absorbe ${v} de daño de rayo`, 'abs-pois': `Absorbe ${v} de daño de veneno`,
      'abs-fire%': `Absorbe un ${v} % del daño de fuego`, 'abs-ltng%': `Absorbe un ${v} % del daño de rayo`, stupidity: 'Ciega al objetivo', freeze: `Congela al objetivo ${v}`, bloody: 'Sangriento', 'dmg-to-mana': `${v} % del daño recibido se convierte en maná`,
    };
    if (/^res-(\w+)$/.test(k) && NOM_RES[k.slice(4)]) return `Resistencia ${NOM_RES[k.slice(4)]} ${n} %`;
    if (/^res-(\w+)-max$/.test(k) && NOM_RES[k.split('-')[1]]) return `${n} % a la resistencia máxima ${NOM_RES[k.split('-')[1]]}`;
    if (k === 'skilltab') { const q = RAMA[+par]; return q ? `+${v} a ${D2_CLASES[q[0]].arboles[q[1]]} (solo ${D2_CLASES[q[0]].n})` : ''; }
    if (k === 'skill') return `+${v} a ${par}`;
    if (['charged', 'hit-skill', 'gethit-skill', 'att-skill'].includes(k)) return k === 'charged' ? `${par} (cargas)` : `${v} % de probabilidad de lanzar ${par}`;
    const cl = Object.entries(CLASE_COD).find(([, cc]) => cc === k); if (cl) return `+${v} a las habilidades de ${D2_CLASES[cl[0]].n}`;
    return T[k] ? (lvl ? T[k].replace(n, n) : T[k]) : '';
  }
  function lineas(it) {
    const l = [], d = G.p.d2, a = atrTotal(d), b = D2_BASES[it.code];
    if (it.k === 'eng') return D2RUNA.lineas(it);
    if (it.k === 'cubo') return ['Transmuta runas, gemas, pociones y más.'];
    if (it.k === 'poc') { const [v, m] = curaDe(it.t, it.niv); if (v) l.push(`Recupera el ${Math.round(v * 100)} % de la vida`); if (m) l.push(`Recupera el ${Math.round(m * 100)} % del maná`); return l; }
    if (it.base) l.push(`<span style="color:${it.col}">${it.base}</span>`);
    const ac = it.ac ? acDe(it) : 0, dd = danoDe(it);
    if (ac) l.push(`Defensa: <span class="${ac !== it.ac ? 'az' : ''}">${ac}</span>`);
    if (dd) l.push(`${b && b.dosManos ? 'Daño a dos manos' : 'Daño a una mano'}: <span class="${dd[0] !== it.dano[0] || dd[1] !== it.dano[1] ? 'az' : ''}">${dd[0]} a ${dd[1]}</span>`);
    if (b && b.bloq) l.push(`Probabilidad de bloquear: ${b.bloq} %`);
    if (b && b.filas) l.push(`Cinturón: ${b.filas} filas de pociones`);
    if (it.sup) l.push(`<span class="az">+${it.sup} % de ${it.ac ? 'defensa mejorada' : 'daño mejorado'}</span>`);
    const r = reqDe(it);
    if (r[1]) l.push(`<span class="${a.des < r[1] ? 'rojo' : ''}">Destreza necesaria: ${r[1]}</span>`);
    if (r[0]) l.push(`<span class="${a.fue < r[0] ? 'rojo' : ''}">Fuerza necesaria: ${r[0]}</span>`);
    if (it.nreq) l.push(`<span class="${G.p.nivel < it.nreq ? 'rojo' : ''}">Nivel necesario: ${it.nreq}</span>`);
    if (b && b.clase) l.push(`<span class="${b.clase !== G.p.pj ? 'rojo' : ''}">(Solo ${D2_CLASES[b.clase].n})</span>`);
    for (const pr of it.props || []) { if (pr[0] === 'ease' && !pr[2]) continue; const t = textoProp(pr); if (t) l.push(`<span class="az">${t}</span>`); }
    if (it.set != null) {
      const c = D2_CONJUNTOS[it.set], llevo = Object.values(d.inv.eq).filter(o => o && o.set === it.set).length;
      (it.extra || []).forEach((pr, i) => { const t = textoProp(pr); if (t) l.push(`<span class="${llevo - 1 > i ? 'verde' : 'gris'}">${t} (${i + 2} piezas)</span>`); });
      l.push(`<span class="oro">${c.n} (${llevo}/${c.piezas.length})</span>`);
      for (const p of c.piezas) l.push(`<span class="${Object.values(d.inv.eq).some(o => o && o.set === it.set && o.n === p.n) ? 'verde' : 'gris'}">${p.n}</span>`);
    }
    if (it.k === 'base' && typeof D2RUNA !== 'undefined') l.push(...D2RUNA.lineas(it));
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
    const cb = $('d2o-cubo'); if (cb) cb.style.display = typeof D2RUNA !== 'undefined' && D2RUNA.tiene() ? '' : 'none';
    for (const [s, n] of RANURAS) {
      const it = d.inv.eq[s], b = celda(it, 'd2o-ranura r-' + s);
      if (!it) b.innerHTML = `<small>${n}</small>`;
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
      if (puesto) boton('Quitar', () => { if (meter(sel)) quitarDe(sel); else UI.anunciar('Inventario lleno', ''); });
      if (sel.k === 'poc') boton('Beber', () => { beberObjeto(sel); sel = null; });
      if (sel.k === 'eng') {   // (0.19) engarzar: elige el objeto (puesto o en el inventario) con huecos libres
        const dest = Object.values(d.inv.eq).concat(d.inv.items.map(o => o.it)).filter(o => D2RUNA.puedeEngarzar(o));
        if (!dest.length) det.insertAdjacentHTML('beforeend', '<div class="gris">No tienes ningún objeto con huecos libres.</div>');
        for (const o of dest) boton('Engarzar en ' + o.n, () => { const g = sel; if (D2RUNA.engarzar(g, o)) { sacar(g); sel = o; AUDIO.sfx('objeto'); } });
      }
      boton('Tirar', () => { if (puesto) quitarDe(sel); else sacar(sel); soltarObj(G.p.x, G.p.y, sel); sel = null; }, 'gris');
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
  function ranuraDe(it) { const d = G.p.d2; return Object.keys(d.inv.eq).find(k => d.inv.eq[k] === it); }
  function quitarDe(it) { const k = ranuraDe(it); if (k) delete G.p.d2.inv.eq[k]; }
  function equipar(it) {
    const d = G.p.d2;
    if (!cumple(it)) return UI.anunciar('No puedes usarlo', 'Te falta Fuerza o Destreza');
    const b = D2_BASES[it.code], fuera = [];
    const ranura = it.slot === 'anillo' ? (!d.inv.eq.anillo1 ? 'anillo1' : !d.inv.eq.anillo2 ? 'anillo2' : 'anillo1') : it.slot;
    if (d.inv.eq[ranura]) fuera.push(d.inv.eq[ranura]);
    if (it.slot === 'arma' && b.dosManos && d.inv.eq.escudo) fuera.push(d.inv.eq.escudo);
    if (it.slot === 'escudo' && d.inv.eq.arma && D2_BASES[d.inv.eq.arma.code].dosManos) fuera.push(d.inv.eq.arma);
    sacar(it);
    for (const o of fuera) { quitarDe(o); if (!meter(o)) soltarObj(G.p.x, G.p.y, o); }
    d.inv.eq[ranura] = it;
    if (it.slot === 'cinto') rellenarCinto();
  }
  // valor de un objeto para su ranura (defensa o daño medio)
  const RANGO_Q = { normal: 0, superior: 1, magico: 2, raro: 3, conjunto: 4, unico: 5, palabra: 5 };
  function valor(it) {
    const b = D2_BASES[it.code], dd = danoDe(it);
    return (it.ac ? acDe(it) + (b.bloq || 0) * 0.5 + (b.filas || 0) * 4 : dd ? (dd[0] + dd[1]) / 2 * 2 : 0) + (it.props || []).length * 12 + RANGO_Q[it.q] * 6;
  }
  function equiparMejor() {
    const d = G.p.d2; let n = 0;
    for (const [slot] of RANURAS) {
      const act = d.inv.eq[slot], tipoR = /^anillo/.test(slot) ? 'anillo' : slot;
      const cand = d.inv.items.map(o => o.it).filter(it => it.k === 'base' && it.slot === tipoR && cumple(it))
        .filter(it => !(slot === 'arma' && D2_BASES[it.code].dosManos && d.inv.eq.escudo && !(act && D2_BASES[act.code].dosManos)))
        .sort((a, b) => valor(b) - valor(a))[0];
      if (cand && (!act || !cumple(act) || valor(cand) > valor(act))) {
        if (tipoR === 'anillo') { sacar(cand); if (act) { delete d.inv.eq[slot]; if (!meter(act)) soltarObj(G.p.x, G.p.y, act); } d.inv.eq[slot] = cand; } else equipar(cand);
        n++;
      }
    }
    recalcular();
    return n;
  }
  function beberObjeto(it) {
    const p = G.p, d = p.d2, [v, m] = curaDe(it.t, it.niv);
    sacar(it); if (v) curar(p.vidaMax * v); if (m) d.mana = Math.min(d.manaMax, d.mana + d.manaMax * m);
    AUDIO.sfx('beber') || AUDIO.sfx('luz');
  }
  // (0.17) brillo del arma (MU Online): color de la rareza; cuantas más propiedades, más fuerte
  const BRILLO = { superior: ['#ffffff', 0.35], magico: ['#5a6aff', 0.6], raro: ['#ffe640', 0.7], conjunto: ['#30ff40', 0.8], unico: ['#ffb030', 0.95], palabra: ['#ffd890', 1] };
  function brillo() {
    const d = G.p.d2; if (!d || !d.inv || AJ.brilloArma === false) return null;
    const a = d.inv.eq.arma || d.inv.eq.escudo; if (!a || !BRILLO[a.q]) return null;
    const [c, f] = BRILLO[a.q], n = (a.props || []).length;
    return { c, a: Math.min(1, f + n * 0.03), r: 2 + Math.min(3, n * 0.4), b: 1.2 + f * 0.4 };
  }
  return { get sigId() { return sigId; }, set sigId(v) { sigId = Math.max(sigId, v); }, soltarSuelo: it => soltarObj(G.p.x, G.p.y, it), lineas, nivelPocion, brillo, reduccionPlana, conCalidad, unico, deConjunto, raro, magico, textoProp, equiparMejor, valor, etiquetas, iniciar, stats, reduccion, bonoNivel, botin, tipoPocionSuelta, nivelMapa, recoger, dibujarSuelo, pintar, beberCol, curaDe, codPocion, rellenarCinto, filasCinto,
    equipar, meter, base, hechizo, pocion, cumple, get sel() { return sel; }, set sel(v) { sel = v; } };
})();
