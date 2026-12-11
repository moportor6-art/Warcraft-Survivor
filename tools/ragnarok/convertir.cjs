// (0.24) Ragnarok en el motor común: lee los datos de Ragnarok Survivor (www/ro/js) y escribe js/ragnarok-datos.js
// con sus clases (con los cambios de clase como destinos), habilidades, monstruos, jefes y mundos en el formato
// del motor de StarCraft / Diablo II, para que todos crucen: clases de Ragnarok en Koprulu y Santuario, y héroes de
// StarCraft y Diablo II en los mundos de Rune-Midgard. Las imágenes y sonidos NO se copian: apuntan a www/ro/assets.
// uso: node tools/ragnarok/convertir.cjs   (lo corre tools/ragnarok/traer.sh al traer una versión nueva)
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const WWW = path.resolve(__dirname, '../../app/src/main/assets/www');
const RO = WWW + '/ro/';
const SALIDA = WWW + '/js/ragnarok-datos.js';

// ─── cargar los datos de Ragnarok en una caja aislada ───
const ctx = { console, Math, JSON, Object, Array, Set, Map, Number, String, Date, parseInt, parseFloat, isNaN,
  document: { getElementById: () => null, createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {} },
  localStorage: { getItem: () => null, setItem() {} }, navigator: {}, addEventListener() {} };
ctx.window = ctx; vm.createContext(ctx);
const fuera = '\n;this.__HAB = typeof HABILIDADES !== "undefined" ? HABILIDADES : this.__HAB; this.__CLA = typeof CLASES !== "undefined" ? CLASES : this.__CLA;'
  + ' this.__MON = typeof MONSTRUOS !== "undefined" ? MONSTRUOS : this.__MON; this.__MUN = typeof MUNDOS !== "undefined" ? MUNDOS : this.__MUN;'
  + ' this.__TER = typeof TERCERA !== "undefined" ? TERCERA : this.__TER;';
for (const f of ['sprites-datos.js', 'efectos-datos.js', 'datos.js', 'clases2.js', 'clases3.js'])
  vm.runInContext(fs.readFileSync(RO + 'js/' + f, 'utf8') + fuera, ctx, { filename: f });
for (const f of fs.readdirSync(RO + 'js').filter(f => /^mapa-[a-z0-9_]+\.js$/.test(f) && f !== 'mapa-hd.js'))
  vm.runInContext(fs.readFileSync(RO + 'js/' + f, 'utf8'), ctx, { filename: f });
const SPR = ctx.SPRITES, EFE = ctx.EFECTOS, HAB = ctx.__HAB, CLA = ctx.__CLA, MON = ctx.__MON, MUN = ctx.__MUN, TER = ctx.__TER, MAPAS_RO = ctx.MAPAS;
const avisos = [];
const existe = f => fs.existsSync(RO + f);

// ─── sprites: el atlas de RO (cuadros + acciones por dirección) tal cual ───
const SPRITES_META = {};
const ESC = 1.2;   // RO dibuja sus sprites a 0.6; el motor común a 0.5 × esc
function metaAtlas(id, nombre, esc) {
  const s = SPR[nombre]; if (!s) { avisos.push('sin sprite ' + nombre); return false; }
  const jugador = s.acciones.length >= 13;
  const acc = (i, j) => s.acciones[i] ? s.acciones[i] : s.acciones[j];
  const unir = (a, b) => a.map((l, d) => l.concat(b ? b[d] || [] : []));
  // jugadores: 0 quieto · 1 andar · 4 en guardia · 6 daño · 8 muerto · 10 atacar con arma · 12 lanzar
  // monstruos: 0 quieto · 1 andar · 2 atacar · 3 daño · 4 morir
  const A = jugador
    ? { Stand: [acc(4, 0), s.ms[4]], Walk: [s.acciones[1], s.ms[1]], Attack: [acc(10, 5), s.ms[10] || s.ms[5]], Spell: [acc(12, 10), s.ms[12] || 100], Death: [unir(s.acciones[6], s.acciones[8]), s.ms[6]] }
    : { Stand: [s.acciones[0], s.ms[0]], Walk: [acc(1, 0), s.ms[1]], Attack: [acc(2, 0), s.ms[2]], Death: [acc(4, 3), s.ms[4]] };
  const anims = {};
  for (const [n, [c, ms]] of Object.entries(A)) {
    const f0 = s.cuadros[c[0][0]] || [0, 0, 1, 1, 0, 0], len = Math.max(...c.map(l => l.length));
    anims[n] = { c, ms: ms || 100, n: len, dur: (ms || 100) * len, w: f0[2], h: f0[3], ox: f0[4], oy: f0[5] };
  }
  SPRITES_META[id] = { at: 'ro/assets/sprites/' + nombre + '.webp', q: s.cuadros, dirs: 8, ro: 1, esc, anims };
  return true;
}
// efectos .str (una dirección, luz aditiva)
const FX_REF = {};
function metaEfecto(nombre) {
  const id = 'rofx_' + nombre;
  if (SPRITES_META[id]) return id;
  const e = EFE[nombre]; if (!e || !existe('assets/efectos/' + nombre + '.webp')) { avisos.push('sin efecto ' + nombre); return null; }
  const c = [e.cuadros.map((_, i) => i)], W = Math.max(...e.cuadros.map(q => q[2]));
  const f0 = e.cuadros[Math.min(e.cuadros.length - 1, Math.floor(e.cuadros.length / 2))];
  // los efectos largos van en varias hojas (nombre, nombre_1, nombre_2…): el 7º dato de cada cuadro es su hoja
  const at = ['ro/assets/efectos/' + nombre + '.webp'];
  for (let k = 1; k < (e.pag || 1); k++) { if (!existe('assets/efectos/' + nombre + '_' + k + '.webp')) avisos.push('falta hoja ' + nombre + '_' + k); at.push('ro/assets/efectos/' + nombre + '_' + k + '.webp'); }
  SPRITES_META[id] = { at: at.length > 1 ? at : at[0], q: e.cuadros, dirs: 1, ro: 1, luz: 1, esc: ESC,
    anims: { Stand: { c, ms: e.ms || 33.3, n: e.cuadros.length, dur: (e.ms || 33.3) * e.cuadros.length, w: f0[2], h: f0[3], ox: f0[4], oy: f0[5] } } };
  FX_REF[id] = Math.max(10, W * 0.5 * ESC * 0.5);   // radio en el juego del efecto a escala 1
  return id;
}

// ─── atributos de RO → estadísticas del motor ───
const MODS = { hpRegen: ['regen', 1], danoFis: ['dano', 1], danoMag: ['dano', 1], dano: ['dano', 1], spRegen: ['cd', 0.03], dex: ['crit', 0.005], str: ['dano', 0.006],
  int: ['cd', 0.004], agi: ['vel', 0.004], vit: ['vida', 3], luk: ['crit', 0.004], velProy: ['dproy', 1], reduc: ['arm', 30], zenyPct: ['oro', 1], botin: ['xp', 1],
  doble: ['dano', 0.5], crit: ['crit', 1], aspd: ['cd', 0.8], vel: ['vel', 1], vidaMax: ['vida', 1], def: ['arm', 0.2], mdef: ['arm', 0.2], eva: ['eva', 1], flee: ['eva', 0.01],
  hit: ['crit', 0.003], vidaPct: ['vida', 120], spPct: ['cd', 0.2], atk: ['dano', 0.01], matk: ['dano', 0.01], esquiva: ['eva', 1], critico: ['crit', 1], robo: ['robo', 1], area: ['area', 1], exp: ['xp', 1] };
function stats(mods, f) {
  const st = {};
  for (const [k, v] of Object.entries(mods || {})) {
    const m = MODS[k]; if (!m || typeof v !== 'number') { avisos.push('atributo sin traducir: ' + k); continue; }
    st[m[0]] = +((st[m[0]] || 0) + v * m[1] * (f || 1)).toFixed(4);
  }
  return st;
}

// ─── habilidades ───
const H = {}, ICO_HAB = {}, FX = { MISIL: {}, AREA: {}, NOVA: {}, GOLPE: {}, CADENA: {} }, SFX = {}, HAB_SFX = {};
const EMOJI = { cerca: '⚔', arco: '⚔', aura: '✹', proyectil: '➶', lluvia: '☄', muro: '🔥', curar: '✚', pasiva: '★', buff: '▲', escudo: '🛡', trampa: '✱', zona: '◎', halcon: '🦅' };
function sonido(f) {
  if (!f) return null;
  if (!existe('assets/wav/' + f)) { avisos.push('sin sonido ' + f); return null; }
  const k = 'ro:' + f; SFX[k] = ['../../ro/assets/wav/' + f]; return k;
}
function convertirHab(id) {
  const k = 'ro_' + id; if (H[k]) return k;
  const h = HAB[id]; if (!h) { avisos.push('sin habilidad ' + id); return null; }
  const c = h.color || '#ffe0a0', base = { n: h.nombre, ico: EMOJI[h.tipo] || '✦', c, d: h.desc || '' };
  const ef = h.efecto ? metaEfecto(h.efecto) : null, imp = h.impacto ? metaEfecto(h.impacto) : null;
  let d;
  switch (h.tipo) {
    case 'cerca': d = { t: 'tajo', dano: h.dano, cd: h.cd, r: Math.max(60, h.alcance || 70) }; if (imp) FX.GOLPE[k] = [imp, h.escImp || 0.6]; break;
    case 'arco':
      if ((h.angulo || 0) >= 6) { d = { t: 'nova', dano: h.dano, cd: h.cd, r: h.alcance || 100 }; if (ef || imp) FX.NOVA[k] = [ef || imp, FX_REF[ef || imp]]; }
      else { d = { t: 'tajo', dano: h.dano, cd: h.cd, r: Math.max(70, h.alcance || 80) }; if (ef || imp) FX.GOLPE[k] = [ef || imp, h.esc || h.escImp || 0.7]; }
      break;
    case 'aura': d = { t: 'nova', dano: h.dano, cd: h.cd, r: h.radio || 95, aturde: h.aturdir, mas: { r: 4 } }; if (ef || imp) FX.NOVA[k] = [ef || imp, FX_REF[ef || imp]]; break;
    case 'proyectil':
      d = { t: 'disparo', dano: h.dano, cd: h.cd, vel: Math.max(300, (h.vel || 400) * 1.4), cant: h.n || 1, perf: h.perfora || 0, tam: 5, lento: h.lento, veneno: h.veneno };
      if (h.vuelo) { const v = metaEfecto(h.vuelo); if (v) FX.MISIL[k] = v; }
      if (imp) FX.IMPACTO[k] = imp;
      break;
    case 'lluvia': d = { t: 'area', dano: h.dano, cd: h.cd, r: h.radio || 90, cant: h.n || 1, retraso: 0.35, lento: h.lento, mas: { cant: (h.n || 1) > 1 ? 0.3 : 0.15 } }; if (ef) FX.AREA[k] = [ef, FX_REF[ef]]; break;
    case 'muro': d = { t: 'area', dano: h.dano, cd: h.cd, r: Math.max(50, (h.largo || 100) / 2), cant: 1, olas: Math.max(2, Math.round((h.dura || 3) * 2)), retraso: 0.1, quema: 0.5 }; if (ef) FX.AREA[k] = [ef, FX_REF[ef]]; break;
    case 'trampa': d = { t: 'area', dano: h.dano, cd: h.cd, r: h.radio || 60, cant: 1, retraso: 0.9, aturde: 0.4, mas: { cant: 0.25 } }; if (ef) FX.AREA[k] = [ef, FX_REF[ef]]; break;
    case 'zona':
      if (h.cura) { d = { t: 'cura', cura: Math.min(0.2, h.cura * 0.012), dur: h.dura || 4, dano: h.dano || 0, r: h.radio || 80, cd: h.cd }; if (ef) FX.NOVA[k] = [ef, FX_REF[ef]]; }
      else { d = { t: 'area', dano: h.dano, cd: h.cd, r: h.radio || 90, cant: 1, olas: Math.max(2, Math.round((h.dura || 4) * 2)), retraso: 0, veneno: h.veneno }; if (ef) FX.AREA[k] = [ef, FX_REF[ef]]; }
      break;
    case 'curar': d = { t: 'cura', cura: Math.min(0.15, (h.cura || 5) * 0.008 + 0.02), cd: h.cd || 6, mas: { cura: 0.008 } }; if (ef) FX.NOVA[k] = [ef, FX_REF[ef]]; break;
    case 'pasiva': d = { t: 'pasiva', st: stats(h.mods) }; break;
    case 'buff': d = { t: 'buff', dur: h.dura || 8, cd: h.cd || 15, st: stats(h.mods, 1.5), mas: { dur: 0.5 } }; if (ef) FX.NOVA[k] = [ef, 40]; break;
    case 'escudo': d = { t: 'escudo', dur: Math.min(4, Math.max(1.5, (h.absorbe || 30) / 15)), cd: h.cd || 12, mas: { dur: 0.3 } }; if (ef) FX.NOVA[k] = [ef, 40]; break;
    case 'halcon': d = { t: 'cadena', dano: h.dano, cd: h.cd, r: 280, saltos: h.rebotes || 2, mas: { saltos: 0.4 } }; if (imp) FX.CADENA[k] = imp; break;
    default: avisos.push('tipo sin traducir: ' + h.tipo + ' (' + id + ')'); d = { t: 'pasiva', st: {} };
  }
  for (const x of ['lento', 'veneno', 'aturde', 'quema']) if (d[x] == null) delete d[x];
  if (h.lento) d.dur = d.dur || 1.5;
  if (h.veneno && d.t !== 'pasiva') { d.quema = d.quema || Math.min(1, h.veneno / 15); delete d.veneno; }
  if (h.empuje && (d.t === 'tajo' || d.t === 'nova')) d.empujeRO = h.empuje;
  H[k] = Object.assign(base, d);
  const ico = 'ro/assets/ui/hab/' + id + '.png';
  if (existe('assets/ui/hab/' + id + '.png')) ICO_HAB[k] = '../../' + ico; else avisos.push('sin ícono ' + id);
  const s = sonido(h.sonido || h.sonExp || h.sonImp); if (s) HAB_SFX[k] = s;
  return k;
}
// la definitiva de cada clase: su habilidad estrella, enorme
function definitiva(id, nombre) {
  const k0 = convertirHab(id); if (!k0) return null;
  const k = k0 + '_ult', b = H[k0];
  if (H[k]) return k;
  const d = Object.assign({}, b, { n: nombre || b.n + ' (definitiva)', ult: true, cd: 40, d: 'DEFINITIVA: ' + b.d });
  delete d.mas;
  if (d.t === 'tajo') { d.t = 'nova'; d.r = Math.max(140, d.r * 1.8); }
  if (d.t === 'disparo') { d.t = 'area'; d.r = 110; d.cant = 6; d.retraso = 0.3; d.olas = 3; delete d.vel; delete d.perf; delete d.tam; }
  if (d.t === 'cadena') { d.saltos = 10; }
  if (d.t === 'area') { d.r = Math.round(d.r * 1.5); d.cant = Math.max(4, (d.cant || 1) * 3); d.olas = Math.max(3, d.olas || 1); }
  if (d.t === 'nova') { d.r = Math.round(d.r * 1.8); }
  if (d.t === 'cura') { d.cura = 0.6; }
  if (d.t === 'buff') { d.dur = 14; for (const s in d.st) d.st[s] *= 2.5; }
  if (d.t === 'escudo') { d.dur = 6; }
  if (d.t === 'pasiva') return null;
  if (d.dano) d.dano = Math.round(d.dano * 4);
  H[k] = d;
  for (const T of ['GOLPE', 'NOVA', 'AREA', 'CADENA']) if (FX[T][k0]) FX[T][k] = FX[T][k0];
  if (FX.MISIL[k0] && d.t === 'area') FX.AREA[k] = [FX.IMPACTO && FX.IMPACTO[k0] || FX.MISIL[k0], 30];
  if (FX.IMPACTO[k0] && d.t === 'area' && !FX.AREA[k]) FX.AREA[k] = [FX.IMPACTO[k0], 30];
  if (ICO_HAB[k0]) ICO_HAB[k] = ICO_HAB[k0];
  if (HAB_SFX[k0]) HAB_SFX[k] = HAB_SFX[k0];
  return k;
}
FX.IMPACTO = {};

// ─── clases: la 1ª clase se juega y cambia de clase como en RO (nivel 10: 2ª clase; 20: trascendente; 30: tercera) ───
const LINEA = { swordman: 'ro_espada', mage: 'ro_magia', archer: 'ro_arco', acolyte: 'ro_sagrado', thief: 'ro_sombra', merchant: 'ro_comercio' };
const RAZAS = {
  ro_espada: { n: 'Espadachines', c: '#5b7bd5', fq: 'ragnarok' }, ro_magia: { n: 'Magos', c: '#9b59d0', fq: 'ragnarok' }, ro_arco: { n: 'Arqueros', c: '#4caf50', fq: 'ragnarok' },
  ro_sagrado: { n: 'Acólitos', c: '#e8dcb0', fq: 'ragnarok' }, ro_sombra: { n: 'Ladrones', c: '#8a8a8a', fq: 'ragnarok' }, ro_comercio: { n: 'Mercaderes', c: '#c9873a', fq: 'ragnarok' },
  ro_expandida: { n: 'Expandidas', c: '#e0a0c0', fq: 'ragnarok' },
};
// habilidad estrella de cada clase (su definitiva)
const ESTRELLA = { swordman: 'magnum', mage: 'firewall', archer: 'lluvia', acolyte: 'heal', thief: 'envenenar', merchant: 'carro',
  knight: 'bowling', wizard: 'meteor', hunter: 'blitz', priest: 'magnus', assassin: 'sonic', blacksmith: 'hammerfall',
  crusader: 'grandcross', sage: 'volcano', bard: 'sunset', monk: 'extremityfist', rogue: 'raid', alchemist: 'demonstration',
  novice: 'golpe', supernovice: 'bash', taekwon: 'stormkick', soullinker: 'eswoo', ninja: 'kouenka', gunslinger: 'desperado' };
const PJ = {};
const segundas = b => Object.keys(CLA).filter(k => CLA[k].base === b && CLA[k].trans);   // 2-1 y 2-2 (las que tienen trans)
const nombreDe = k => (CLA[k] && CLA[k].nombre) || k;
const vidaDe = k => 140 + Math.round(((CLA[k].mods || {}).vidaMax || 0) * 0.5);
function kitDe(habs) {
  const ks = habs.map(convertirHab).filter(Boolean);
  const act = ks.filter(k => H[k].t !== 'pasiva'), pas = ks.filter(k => H[k].t === 'pasiva');
  return act.concat(pas);
}
function opcionClase(k, etapa) {
  const c = CLA[k], prev = etapa === 1 ? [] : null;
  if (!SPR[k]) { avisos.push('clase sin sprite ' + k); return null; }
  metaAtlas('ro_' + k, k, ESC);
  const propias = (c.habs || []).filter(h => !(CLA[c.base] && (CLA[c.base].habs || []).includes(h)));
  const op = { id: k, n: c.nombre, sub: etapa === 1 ? '2ª clase' : etapa === 2 ? 'Trascendente' : '3ª clase', d: c.desc || '', look: 'ro_' + k, titulo: c.nombre,
    agrega: propias.map(convertirHab).filter(Boolean), stats: stats(c.mods, 0.6), nivel: [0, 10, 20, 30][etapa] };
  const est = ESTRELLA[k] || propias.find(h => HAB[h] && HAB[h].tipo !== 'pasiva');
  if (est) { const u = definitiva(est); if (u) op.ult = u; }
  return op;
}
const ORDEN_CLASES = Object.keys(CLA).sort((a, b) => (LINEA[a] && !CLA[a].base ? 0 : 1) - (LINEA[b] && !CLA[b].base ? 0 : 1));
for (const k of ORDEN_CLASES) {
  const c = CLA[k];
  const primera = !c.base && !c.trans && LINEA[k];
  const extra = ['novice', 'supernovice', 'taekwon', 'soullinker', 'ninja', 'gunslinger'].includes(k);
  if (!primera && !extra) continue;
  if (!metaAtlas('ro_' + k, k, ESC)) continue;
  const kit = kitDe(c.habs || []);
  const pj = { n: c.nombre, sub: primera ? '1ª clase de Ragnarok' : 'Clase expandida de Ragnarok', raza: LINEA[k] || 'ro_expandida', tipo: primera || k === 'novice' ? 'unidad' : 'heroe',
    vida: vidaDe(k), vel: 150 + Math.round(((c.mods || {}).vel || 0) * 120), arm: 1, kit, look: 'ro_' + k, d: c.desc || '' };
  if (k === 'novice') pj.vida = 110;
  if (extra && k !== 'novice') pj.precio = 400;
  const u = ESTRELLA[k] && definitiva(ESTRELLA[k]); if (u) pj.ult = u;
  if (primera) {
    const ops = segundas(k).map(s => opcionClase(s, 1)).filter(Boolean);
    const e2 = [], e3 = [];
    for (const o of ops) {
      const tr = CLA[o.id].trans; if (!tr || !CLA[tr]) continue;
      const t = opcionClase(tr, 2); if (!t) continue;
      t.de = o.id; t.cambiaDe = o.id; t.nivel = 20; e2.push(t);
      const te = TER && TER[tr]; if (te && CLA[te]) { const x = opcionClase(te, 3); if (x) { x.de = tr; x.nivel = 30; e3.push(x); } }
    }
    pj.destino = { nivel: 10, titulo: 'Cambio de clase', texto: 'Has llegado al nivel de Job: ¿qué camino sigues?', opciones: ops, etapa2: e2, etapa3: e3 };
  }
  if (k === 'novice' && CLA.supernovice) {
    const o = opcionClase('supernovice', 1); if (o) { o.agrega = kitDe(CLA.supernovice.habs); o.sub = 'Clase expandida'; pj.destino = { nivel: 10, titulo: 'Super Novice', opciones: [o] }; }
  }
  PJ['ro_' + k] = pj;
}

// ─── monstruos y jefes ───
const EN = {}, JEFES = {}, MUERTES = {};
const DISPARA = /archer|shooter|firelock|drosera|nepenthes|stem_worm|hydra|isis|wraith/;
function metaMonstruo(k) {
  const m = MON[k]; if (!m) { avisos.push('sin monstruo ' + k); return null; }
  const id = 'ro_' + k;
  if (!SPRITES_META[id] && !metaAtlas(id, m.spr || k, ESC * (m.escala || 1))) return null;
  // sonido de morir (cuadros de la acción 4)
  const s = SPR[m.spr || k], son = s && s.sonidos && s.sonidos[4] ? [...new Set(s.sonidos[4].flat().filter(Boolean))].filter(f => existe('assets/wav/' + f)) : [];
  if (son.length) MUERTES[id] = son.map(f => '../../ro/assets/wav/' + f);
  return id;
}
function enemigo(k) {
  const id = 'ro_' + k; if (EN[id]) return id;
  const m = MON[k], look = metaMonstruo(k); if (!look) return null;
  EN[id] = { n: m.nombre, vida: m.vida, vel: Math.min(150, Math.round(m.vel * 1.7)), dano: m.dano, r: Math.max(8, Math.round(m.tam * 0.75)), xp: Math.max(1, Math.round(m.exp)), look };
  if (m.alas) EN[id].vuela = true;
  if (DISPARA.test(k)) EN[id].dispara = { cd: 2.4, vel: 300, dano: Math.round(m.dano * 0.8), dist: 260, c: m.color || '#ffe0a0' };
  return id;
}
function jefe(k, final, invoca) {
  const id = 'ro_' + k; if (JEFES[id]) return id;
  const m = MON[k], look = metaMonstruo(k); if (!look) return null;
  JEFES[id] = { n: m.nombre, vida: m.vida, vel: Math.min(140, Math.round(m.vel * 1.6)), dano: m.dano, r: Math.max(18, Math.round(m.tam * 0.9)), look, tam: 1.25, tamS: 1.4,
    pat: m.mvp ? ['embestida', 'anillo', 'lluvia', 'invocar', 'pisoton'] : ['embestida', 'anillo', 'invocar'], invoca };
  if (final) JEFES[id].final = true;
  if (m.alas) JEFES[id].vuela = true;
  return id;
}

// ─── mundos → mapas del motor ───
const MAPAS = [], MAPAS_META = {}, MUSICA = {};
const orden = MUN.slice().sort((a, b) => a.dif - b.dif);
const DIFS = ['Fácil', 'Fácil +', 'Normal', 'Normal +', 'Difícil', 'Difícil +', 'Pesadilla', 'Pesadilla +', 'Infierno', 'Infierno +', 'Apocalipsis'];
const NOMBRES = { prt_fild08: 'Campo de Prontera', prt_sewb4: 'Cloacas de Prontera', pay_fild08: 'Bosque de Payon', gef_fild10: 'Aldea Orca', moc_fild17: 'Desierto de Sograt',
  glast_01: 'Glast Heim', moc_pryd01: 'Pirámides de Morroc', pay_dun00: 'Cueva de Payon', gef_dun00: 'Torre de Geffen', cmd_fild01: 'Costa de Comodo' };
const C = ['#7cbf5a', '#6a7a5a', '#4a8a4a', '#8a6a3a', '#c8a860', '#5a4a6a', '#c8b070', '#5a5040', '#6a5a8a', '#4aa0c0'];
function meta(id) {
  const m = MAPAS_RO[id]; if (!m) { avisos.push('sin mapa ' + id); return null; }
  // colisión: en RO 1 = se camina (bit alto primero); en el motor 1 = bloqueado (bit bajo primero)
  const bin = Buffer.from(m.col.bits, 'base64'), n = m.col.w * m.col.h, out = Buffer.alloc(Math.ceil(n / 8));
  for (let i = 0; i < n; i++) { const libre = (bin[i >> 3] >> (7 - (i & 7))) & 1; if (!libre) out[i >> 3] |= 1 << (i & 7); }
  const mid = 'ro_' + id;
  MAPAS_META[mid] = { ro: 1, src: id, g: 1, k: 1, T: m.tam, nx: m.cols, ny: m.filas, hojas: m.hojas, cel: m.col.paso, gw: m.col.w, gh: m.col.h, proyectada: 1,
    rejilla: out.toString('base64'), ancho: m.ancho, alto: m.alto, inicio: m.inicio, objetosRO: m.objetos };
  return mid;
}
orden.forEach((mu, i) => {
  const mid = meta(mu.id); if (!mid) return;
  const ole = mu.oleadas.map(o => [+(o.desde / 120).toFixed(2), o.ids.map(enemigo).filter(Boolean)]).filter(o => o[1].length);
  const normales = ole[ole.length - 1][1];
  const js = mu.jefes, tiempos = js.length >= 4 ? [4, 8, 12, 15] : [5, 10, 15];
  const jefes = js.slice(-tiempos.length).map((j, n) => [tiempos[n], jefe(j.id, n === tiempos.length - 1, normales[n % normales.length])]).filter(j => j[1]);
  const mult = +(1 + (mu.mult.vida - 1) * 1.4 + i * 0.12).toFixed(2);
  MAPAS.push({ id: mid, fq: 'ragnarok', n: NOMBRES[mu.id] || mu.nombre, dif: DIFS[i] || 'Apocalipsis', mult, c: C[i % C.length], suelo: ['#5a6a4a', '#647454', '#506040'], deco: ['roca'],
    d: (mu.nombre || NOMBRES[mu.id]) + ' de Ragnarok Online, con sus monstruos y sus MVP.', oleadas: ole, jefes });
  if (existe('assets/bgm/' + mu.bgm + '.mp3')) MUSICA[mid] = ['../../ro/assets/bgm/' + mu.bgm + '.mp3']; else avisos.push('sin música ' + mu.bgm);
});
if (existe('assets/bgm/01.mp3')) MUSICA.menu_ro = ['../../ro/assets/bgm/01.mp3'];

// ─── balance (medido a mano en la 0.24; ajustar aquí) ───
const BAL = { ro_novice: 0.6, ro_swordman: 0.85, ro_mage: 1.5, ro_archer: 0.5, ro_acolyte: 1.3, ro_thief: 1, ro_merchant: 0.95, ro_supernovice: 1,
  ro_taekwon: 0.8, ro_soullinker: 1.5, ro_ninja: 0.85, ro_gunslinger: 0.6 };
for (const k of Object.keys(BAL)) if (!PJ[k]) delete BAL[k];

// ─── escribir ───
const J = o => JSON.stringify(o);
const ico = Object.fromEntries(Object.entries(ICO_HAB));
const salida = `// GENERADO por tools/ragnarok/convertir.cjs a partir de www/ro (Ragnarok Survivor). No editar a mano.
// (0.24) Ragnarok en el motor común: sus clases, habilidades, monstruos, jefes y mundos, cruzables con StarCraft y Diablo II.
// Las imágenes y los sonidos son los de www/ro/assets (no se copian).
FRANQ.ragnarok = { n: 'Ragnarok', sub: 'Rune-Midgard', moneda: 'zeny', icoMoneda: '🪙', nMoneda: 'zeny', c: '#ffd27a', altar: 'Servicios Kafra' };
Object.assign(RAZAS, ${J(RAZAS)});
Object.assign(SPRITES_META, ${J(SPRITES_META)});
Object.assign(H, ${J(H)});
Object.assign(PJ, ${J(PJ)});
Object.assign(EN, ${J(EN)});
Object.assign(JEFES, ${J(JEFES)});
Object.assign(MAPAS_META, ${J(MAPAS_META)});
MAPAS.push(...${J(MAPAS)});
{ const n = {}; for (const m of MAPAS) m.orden = n[m.fq] = (n[m.fq] ?? -1) + 1; }
Object.assign(ICONOS.hab, ${J(ico)});
Object.assign(AUDIO_META.musica, ${J(MUSICA)});
Object.assign(AUDIO_META.sfx, ${J(SFX)});
Object.assign(AUDIO_META.hab, ${J(HAB_SFX)});
Object.assign(AUDIO_META.muertes, ${J(MUERTES)});
Object.assign(FX_MISIL, ${J(FX.MISIL)});
Object.assign(FX_AREA, ${J(FX.AREA)});
Object.assign(FX_NOVA, ${J(FX.NOVA)});
Object.assign(FX_CADENA, ${J(FX.CADENA)});
Object.assign(IMPACTO_PROY, ${J(FX.IMPACTO)});
Object.assign(FX_GOLPE, ${J(FX.GOLPE)});
// multiplicador de daño medido contra las unidades de StarCraft y las clases de Diablo II (12 s en Antiga, 30 enemigos)
Object.assign(BALANCE, ${J(BAL)});
`;
fs.writeFileSync(SALIDA, salida);
const tam = (fs.statSync(SALIDA).size / 1024).toFixed(0);
console.log(`ragnarok-datos.js: ${Object.keys(PJ).length} personajes, ${Object.keys(H).length} habilidades, ${Object.keys(EN).length} monstruos, ${Object.keys(JEFES).length} jefes, ${MAPAS.length} mapas, ${Object.keys(SPRITES_META).length} sprites (${tam} KB)`);
const unicos = [...new Set(avisos)];
if (unicos.length) console.log('avisos (' + unicos.length + '):\n  ' + unicos.join('\n  '));
