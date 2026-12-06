'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  RUNAS, GEMAS, PALABRAS RÚNICAS Y CUBO HORÁDRICO (0.19)
//  · Gemas (5 calidades × 7 tipos) y runas (El–Zod) con sus iconos y propiedades reales al engarzarlas
//    (arma / yelmo y armadura / escudo, como en el original).
//  · Los objetos normales y superiores pueden salir con huecos (los que permite su base).
//  · Palabras rúnicas del juego final: las runas exactas, en orden, en un objeto normal con ese número de huecos.
//    (Las tablas que trae el MPQ son de la beta y tienen propiedades de relleno: estas se escriben a mano.)
//  · Cubo Horádrico: se consigue en el acto II; recetas de runas, gemas, pociones, anillos/amuletos, huecos y más.
// ═══════════════════════════════════════════════════════════════════════════
const D2RUNA = (() => {
  const $ = id => document.getElementById(id);
  const COLOR_PALABRA = '#c7b377', COLOR_ENG = '#e8b050';
  const R = n => 'r' + String(n).padStart(2, '0');
  // tipos de objeto del original: weap (armas), mele (cuerpo a cuerpo), miss (a distancia), tors (armadura), helm, shld…
  // [nombre, tipos, runas, propiedades]
  const PALABRAS = [
    ['Acero', ['swor', 'axe', 'mace'], ['r03', 'r01'], [['dmg%', '', 20], ['dmg-min', '', 3], ['dmg-max', '', 3], ['att', '', 50], ['swing2', '', 25], ['openwounds', '', 50], ['mana-kill', '', 2], ['light', '', 1]]],
    ['Sigilo', ['tors'], ['r07', 'r05'], [['red-mag', '', 3], ['dex', '', 6], ['move2', '', 25], ['cast2', '', 25], ['balance2', '', 25], ['stam', '', 15]]],
    ['Hoja', ['staf'], ['r03', 'r08'], [['fireskill', '', 3], ['res-cold', '', 33], ['ac/lvl', '16', 16], ['mana-kill', '', 2]]],
    ['Nadir', ['helm'], ['r04', 'r03'], [['ac%', '', 50], ['ac', '', 10], ['str', '', 5], ['mana-kill', '', 2], ['light', '', -3]]],
    ['Maldad', ['mele'], ['r06', 'r01', 'r05'], [['dmg%', '', 33], ['dmg-max', '', 9], ['openwounds', '', 100], ['att', '', 50], ['light', '', -1], ['regen', '', -5]]],
    ['Fuerza', ['mele'], ['r11', 'r03'], [['dmg%', '', 35], ['crush', '', 25], ['lifesteal', '', 7], ['str', '', 20], ['vit', '', 10], ['mana-kill', '', 2]]],
    ['Promesa de los ancianos', ['shld'], ['r08', 'r09', 'r07'], [['ac%', '', 50], ['res-cold', '', 43], ['res-fire', '', 48], ['res-ltng', '', 48], ['res-pois', '', 48], ['dmg-to-mana', '', 10]]],
    ['Rima', ['shld'], ['r13', 'r05'], [['block3', '', 40], ['block', '', 20], ['res-all', '', 25], ['regen-mana', '', 15], ['mag%', '', 25], ['gold%', '', 50], ['nofreeze', '', 1]]],
    ['Blanco', ['wand'], ['r14', 'r16'], [['skilltab', '7', 3], ['cast2', '', 20], ['mana', '', 13], ['red-mag', '', 4], ['vit', '', 10]]],
    ['Humo', ['tors'], ['r04', 'r17'], [['ac%', '', 75], ['ac-miss', '', 280], ['res-all', '', 50], ['balance2', '', 20], ['enr', '', 10], ['light', '', -1]]],
    ['Esplendor', ['shld'], ['r05', 'r17'], [['allskills', '', 1], ['cast2', '', 10], ['block3', '', 20], ['ac%', '', 120], ['ac/lvl', '8', 8], ['mag%', '', 20], ['gold%', '', 50], ['light', '', 3]]],
    ['Saber', ['helm'], ['r09', 'r12'], [['allskills', '', 1], ['enr', '', 10], ['regen-mana', '', 15], ['res-ltng', '', 30], ['red-dmg', '', 7], ['mana-kill', '', 2], ['light', '', 2]]],
    ['Zarza', ['tors'], ['r08', 'r27', 'r29', 'r05'], [['dmg%', '', 50], ['allskills', '', 1], ['regen-mana', '', 15], ['res-cold', '', 30], ['res-fire', '', 30], ['res-pois', '', 100], ['mana', '', 5], ['thorns', '', 300]]],
    ['Espíritu', ['swor', 'shld'], ['r07', 'r10', 'r09', 'r11'], [['allskills', '', 2], ['cast2', '', 30], ['balance2', '', 55], ['mana', '', 100], ['vit', '', 22], ['res-cold', '', 35], ['res-ltng', '', 35], ['res-pois', '', 35], ['red-mag', '', 8], ['att', '', 250]]],
    ['Perspicacia', ['pole', 'staf'], ['r08', 'r03', 'r07', 'r12'], [['regen-mana', '', 300], ['dmg%', '', 230], ['att%', '', 250], ['cast2', '', 35], ['crush', '', 5], ['all-stats', '', 5], ['mag%', '', 23]]],
    ['Corazón de león', ['tors'], ['r15', 'r17', 'r19'], [['dmg%', '', 20], ['str', '', 25], ['dex', '', 15], ['vit', '', 20], ['enr', '', 10], ['hp', '', 50], ['res-all', '', 30]]],
    ['Honor', ['mele'], ['r11', 'r01', 'r06', 'r03', 'r12'], [['allskills', '', 1], ['dmg%', '', 160], ['dmg-min', '', 9], ['dmg-max', '', 9], ['deadly', '', 25], ['att', '', 250], ['str', '', 10], ['regen', '', 10], ['lifesteal', '', 7], ['mana-kill', '', 2], ['light', '', 1]]],
    ['Gracia del rey', ['swor', 'scep'], ['r11', 'r08', 'r10'], [['dmg%', '', 100], ['att', '', 150], ['dmg-demon', '', 100], ['dmg-undead', '', 50], ['dmg-fire', '', 5, 30], ['dmg-cold', '', 3, 14], ['lifesteal', '', 7]]],
    ['Viento', ['mele'], ['r29', 'r01'], [['move2', '', 20], ['swing2', '', 40], ['balance2', '', 15], ['dmg%', '', 160], ['att', '', 50], ['light', '', 1]]],
    ['Corazón de roble', ['staf', 'mace'], ['r18', 'r26', 'r21', 'r10'], [['allskills', '', 3], ['cast2', '', 40], ['dex', '', 10], ['regen-mana', '', 15], ['mana%', '', 15], ['regen', '', 20], ['res-all', '', 35]]],
    ['Llamada a las armas', ['weap'], ['r11', 'r08', 'r23', 'r24', 'r27'], [['allskills', '', 1], ['swing2', '', 40], ['dmg%', '', 250], ['dmg-fire', '', 5, 30], ['lifesteal', '', 7], ['regen', '', 12], ['mag%', '', 30], ['half-freeze', '', 1], ['skill', 'Battle Orders', 4]]],
    ['Fe', ['miss'], ['r27', 'r31', 'r20', 'r02'], [['allskills', '', 1], ['dmg%', '', 330], ['att', '', 300], ['ignore-ac', '', 1], ['res-all', '', 15], ['gold%', '', 75], ['regen', '', 7], ['dmg-fire', '', 120, 160]]],
    ['Enigma', ['tors'], ['r31', 'r06', 'r30'], [['allskills', '', 2], ['move2', '', 45], ['ac%', '', 775], ['str/lvl', '6', 6], ['mag%/lvl', '8', 8], ['red-dmg%', '', 8], ['hp%', '', 5], ['balance2', '', 10]]],
    ['Infinito', ['pole'], ['r30', 'r23', 'r30', 'r24'], [['dmg%', '', 300], ['move2', '', 35], ['crush', '', 40], ['vit/lvl', '4', 4], ['dmg-ltng', '', 1, 700], ['mag%', '', 30]]],
    ['Veneno', ['weap'], ['r07', 'r14', 'r23'], [['ignore-ac', '', 1], ['dmg-pois', '', 120, 273], ['manasteal', '', 7], ['howl', '', 1]]],
    ['Caos', ['h2h'], ['r19', 'r27', 'r22'], [['swing2', '', 35], ['dmg%', '', 290], ['dmg-mag', '', 216, 471], ['dmg-ltng', '', 1, 300], ['str', '', 10], ['openwounds', '', 25], ['skill', 'Whirlwind', 1]]],
    ['Exilio', ['ashd'], ['r26', 'r27', 'r06', 'r14'], [['block3', '', 30], ['ac%', '', 250], ['res-fire-max', '', 5], ['res-cold-max', '', 5], ['regen', '', 7], ['mag%', '', 25]]],
    ['Eternidad', ['mele'], ['r11', 'r30', 'r24', 'r12', 'r29'], [['dmg%', '', 310], ['regen', '', 16], ['mana%', '', 16], ['mag%', '', 30], ['nofreeze', '', 1], ['skill', 'Revive', 8]]],
    ['Fortaleza', ['weap', 'tors'], ['r01', 'r12', 'r14', 'r28'], [['dmg%', '', 300], ['ac%', '', 200], ['res-all', '', 30], ['hp/lvl', '8', 8], ['cast2', '', 25]]],
    ['Juramento', ['swor', 'axe', 'mace'], ['r13', 'r21', 'r23', 'r17'], [['swing2', '', 50], ['dmg%', '', 260], ['att%', '', 75], ['dmg-mag', '', 9, 23], ['enr', '', 10], ['indestruct', '', 1]]],
    ['Muerte', ['swor', 'axe'], ['r15', 'r01', 'r26', 'r09', 'r25'], [['dmg%', '', 360], ['deadly', '', 50], ['att', '', 50], ['dmg-ltng', '', 1, 50], ['light', '', 1]]],
    ['Silencio', ['weap'], ['r14', 'r02', 'r15', 'r24', 'r03', 'r26'], [['allskills', '', 2], ['swing2', '', 20], ['balance2', '', 20], ['dmg%', '', 200], ['res-all', '', 75], ['mag%', '', 30], ['lifesteal', '', 11], ['manasteal', '', 4]]],
  ].map(([n, it, r, m]) => ({ n, it, r, m }));
  const esEngarce = it => it && it.k === 'eng';
  const esRuna = code => /^r\d\d$/.test(code);
  // ─── creación ───
  function engarce(code) { const e = D2_ENGARCES[code]; return e ? { id: Date.now() + Math.random(), k: 'eng', code, n: e.n, col: COLOR_ENG, w: 1, h: 1, ico: e.ico } : null; }
  function alCrear(it) {   // huecos al crear una base (lo llama D2OBJ.base)
    const b = D2_BASES[it.code]; if (!b || !b.huecos || b.soloMagico) return;
    if (Math.random() < 0.22) { it.huecos = 1 + Math.floor(Math.random() * b.huecos); it.engarces = []; }
  }
  // ─── botín: gemas y runas ───
  const FAM = ['v', 'b', 'g', 'r', 'w', 'y'];
  function gemaAzar(ml) {
    const q = ml < 12 ? 0 : ml < 25 ? (Math.random() < 0.5 ? 0 : 1) : ml < 40 ? 1 + (Math.random() < 0.4 ? 1 : 0) : ml < 55 ? 2 + (Math.random() < 0.3 ? 1 : 0) : 3 + (Math.random() < 0.25 ? 1 : 0);
    if (Math.random() < 0.15) return ['skc', 'skf', 'sku', 'skl', 'skz'][q];
    const f = FAM[Math.floor(Math.random() * FAM.length)];
    return (f === 'v' ? ['gcv', 'gfv', 'gsv', 'gzv', 'gpv'] : ['gc', 'gf', 'gs', 'gl', 'gp'].map(p => p + f))[q];
  }
  function runaAzar(ml) {
    const max = Math.min(33, 4 + Math.floor(ml / 2.2));
    let n = 1; while (n < max && Math.random() < 0.62) n++;   // las altas son mucho más raras
    return R(n);
  }
  function botin(e, ml, soltarObj) {
    const pr = e.jefe ? 0.45 : e.elite ? 0.07 : 0.004, pg = e.jefe ? 0.35 : e.elite ? 0.08 : 0.006;
    if (Math.random() < pr) soltarObj(e.x, e.y, engarce(runaAzar(ml + (e.jefe ? 8 : 0))));
    if (Math.random() < pg) soltarObj(e.x, e.y, engarce(gemaAzar(ml)));
  }
  // ─── engarzar ───
  function cat(it) { const s = it.slot; return s === 'arma' ? 'arma' : s === 'escudo' ? 'escudo' : (s === 'cabeza' || s === 'cuerpo') ? 'yelmo' : null; }
  function propsEngarce(it) {
    const c = cat(it), l = []; if (!c || !it.engarces) return l;
    for (const code of it.engarces) { const e = D2_ENGARCES[code]; if (e) for (const [k, par, mn] of e[c] || []) l.push([k, par, mn, 0]); }
    return l;
  }
  function puedeEngarzar(it) { return it && it.huecos && it.engarces.length < it.huecos && !it.rw && !!cat(it); }
  function engarzar(g, it) {
    if (!esEngarce(g) || !puedeEngarzar(it)) return false;
    it.engarces.push(g.code);
    palabra(it);
    return true;
  }
  function tieneTipo(it, l) { const b = D2_BASES[it.code]; return l.some(t => b.tipos && b.tipos.includes(t)); }
  function palabra(it) {   // ¿forma una palabra rúnica?
    if (!it.huecos || it.engarces.length !== it.huecos || !/^(normal|superior)$/.test(it.q)) return null;
    const p = PALABRAS.find(p => p.r.length === it.huecos && p.r.every((r, i) => it.engarces[i] === r) && tieneTipo(it, p.it));
    if (!p) return null;
    it.base = it.base || D2_BASES[it.code].n; it.n = p.n; it.rw = p.n; it.col = COLOR_PALABRA; it.q = 'palabra';
    it.props = (it.props || []).concat(p.m.map(([k, par, mn, mx]) => [k, par, mn, mx || 0]));
    UI.anunciar('¡Palabra rúnica!', p.n); AUDIO.sfx('secreto');
    return p;
  }
  function lineas(it) {
    const l = [];
    if (it.k === 'eng') {
      const e = D2_ENGARCES[it.code], f = (t, m) => m && m.length ? `<span class="gris">${t}:</span> <span class="az">${m.map(([k, par, mn]) => D2OBJ.textoProp([k, par, mn, 0])).filter(Boolean).join(', ')}</span>` : '';
      l.push('Se engarza en un objeto con huecos.', f('Armas', e.arma), f('Yelmos y armaduras', e.yelmo), f('Escudos', e.escudo));
      if (esRuna(it.code)) { const p = PALABRAS.filter(p => p.r.includes(it.code)).map(p => p.n); if (p.length) l.push(`<span class="gris">En: ${p.slice(0, 6).join(', ')}${p.length > 6 ? '…' : ''}</span>`); }
      return l.filter(Boolean);
    }
    if (it.huecos) {
      l.push(`Engarzado (${it.huecos})`);
      if (it.engarces.length) l.push(`<span class="gris">${it.engarces.map(c => (D2_ENGARCES[c] || {}).n).join(' · ')}${it.rw ? '' : ` (${it.engarces.length}/${it.huecos})`}</span>`);
      for (const pr of propsEngarce(it)) { const t = D2OBJ.textoProp(pr); if (t) l.push(`<span class="az">${t}</span>`); }
    }
    if (it.rw) { const p = PALABRAS.find(p => p.n === it.rw); if (p) l.unshift(`<span class="oro">'${p.r.map(r => D2_ENGARCES[r].n.replace(/^Runa /, '')).join('')}'</span>`); }
    return l;
  }

  // ─── Cubo Horádrico ───
  const tiene = () => !!PERFIL.d2cubo;
  let selCubo = new Set();
  const FAMILIAS = [['gcv', 'gfv', 'gsv', 'gzv', 'gpv'], ...['b', 'g', 'r', 'w', 'y'].map(f => ['gc', 'gf', 'gs', 'gl', 'gp'].map(p => p + f)), ['skc', 'skf', 'sku', 'skl', 'skz']];
  const esGema = c => FAMILIAS.some(f => f.includes(c));
  const perfecta = c => /^(gp.|skz)$/.test(c);
  // cada receta: comprueba lo elegido y devuelve [descripción, objetos que salen] o null
  const RECETAS = [
    ['3 runas iguales (2 de Pul en adelante, + 1 gema desde Thul) → la runa siguiente', l => {
      const r = l.filter(i => i.k === 'eng' && esRuna(i.code)), g = l.filter(i => i.k === 'eng' && esGema(i.code));
      if (!r.length || r.some(i => i.code !== r[0].code)) return null;
      const n = +r[0].code.slice(1); if (n >= 33) return null;
      const cuantas = n >= 21 ? 2 : 3, gema = n >= 10 ? 1 : 0;
      return r.length === cuantas && g.length === gema && l.length === cuantas + gema ? [engarce(R(n + 1))] : null;
    }],
    ['3 gemas iguales → una gema de mejor calidad', l => {
      if (l.length !== 3 || l.some(i => i.k !== 'eng' || i.code !== l[0].code)) return null;
      const f = FAMILIAS.find(f => f.includes(l[0].code)); if (!f) return null;
      const q = f.indexOf(l[0].code); return q < 4 ? [engarce(f[q + 1])] : null;
    }],
    ['3 pociones de vida + 3 de maná (+ 1 gema) → rejuvenecimiento (total)', l => {
      const v = l.filter(i => i.k === 'poc' && i.t === 'vida').length, m = l.filter(i => i.k === 'poc' && i.t === 'mana').length, g = l.filter(i => i.k === 'eng' && esGema(i.code)).length;
      if (v === 3 && m === 3 && l.length === 6 + g && g <= 1) return [D2OBJ.pocion('rejuv', g ? 7 : 6)];
      return null;
    }],
    ['3 pociones de rejuvenecimiento → rejuvenecimiento total', l => l.length === 3 && l.every(i => i.k === 'poc' && i.t === 'rejuv' && i.niv === 6) ? [D2OBJ.pocion('rejuv', 7)] : null],
    ['3 anillos → un amuleto mágico · 3 amuletos → un anillo mágico', l => {
      if (l.length !== 3) return null;
      if (l.every(i => i.code === 'rin')) return [D2OBJ.magico(D2OBJ.base('amu'), D2OBJ.nivelMapa())];
      if (l.every(i => i.code === 'amu')) return [D2OBJ.magico(D2OBJ.base('rin'), D2OBJ.nivelMapa())];
      return null;
    }],
    ['Ral + Amn + Amatista perfecta + arma normal · Tal + Thul + Topacio perfecto + armadura normal · Ral + Thul + Zafiro perfecto + yelmo normal · Tal + Amn + Rubí perfecto + escudo normal → con huecos', l => {
      if (l.length !== 4) return null;
      const obj = l.find(i => i.k === 'base'), cs = l.filter(i => i.k === 'eng').map(i => i.code).sort().join(',');
      if (!obj || obj.q !== 'normal' || obj.huecos) return null;
      const NEC = { arma: 'gpv,r08,r11', cuerpo: 'gpy,r07,r10', cabeza: 'gpb,r08,r10', escudo: 'gpr,r07,r11' };
      if (NEC[obj.slot] !== cs) return null;
      const b = D2_BASES[obj.code]; if (!b.huecos) return null;
      obj.huecos = b.huecos; obj.engarces = []; return [obj];
    }],
    ['3 gemas perfectas + 1 objeto mágico → otro objeto mágico de la misma base', l => {
      const obj = l.find(i => i.k === 'base' && i.q === 'magico'), g = l.filter(i => i.k === 'eng' && perfecta(i.code) && !/^skz$/.test(i.code));
      return obj && g.length === 3 && l.length === 4 ? [D2OBJ.magico(D2OBJ.base(obj.code), D2OBJ.nivelMapa())] : null;
    }],
    ['6 cráneos perfectos + 1 objeto raro → otro objeto raro de la misma base', l => {
      const obj = l.find(i => i.k === 'base' && i.q === 'raro'), s = l.filter(i => i.code === 'skz');
      return obj && s.length === 6 && l.length === 7 ? [D2OBJ.raro(D2OBJ.base(obj.code), D2OBJ.nivelMapa() + 5)] : null;
    }],
    ['Runa Hel + objeto con huecos (sin palabra rúnica) → vacía los huecos (lo engarzado se pierde)', l => {
      const obj = l.find(i => i.k === 'base' && i.huecos && i.engarces.length && !i.rw), h = l.filter(i => i.code === 'r15');
      if (!obj || h.length !== 1 || l.length !== 2) return null;
      obj.engarces = []; return [obj];
    }],
  ];
  function transmutar() {
    const d = G.p.d2, l = d.inv.items.map(o => o.it).filter(it => selCubo.has(it));
    if (!l.length) return null;
    for (const [n, f] of RECETAS) {
      const r = f(l); if (!r) continue;
      for (const it of l) if (!r.includes(it)) d.inv.items = d.inv.items.filter(o => o.it !== it);
      for (const it of r) if (!d.inv.items.some(o => o.it === it) && !D2OBJ.meter(it)) D2OBJ.soltarSuelo(it);
      selCubo = new Set(r.filter(it => d.inv.items.some(o => o.it === it)));
      AUDIO.sfx('cofre'); recalcular();
      return r;
    }
    return false;
  }
  function crearCubo() {
    if ($('d2cubo')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div class="pantalla modal d2" id="d2cubo"><div class="caja d2caja d2t-caja">
        <h2>${D2_CUBO.n}</h2><div class="d2a-pts">Elige lo que metes en el cubo y pulsa Transmutar</div>
        <div class="d2t-cuerpo"><div class="d2t-lista" id="d2c-lista"></div><div class="d2t-lado"><div class="d2o-det" id="d2c-det"></div></div></div>
        <div class="botones"><button class="btn" id="d2c-ok">Transmutar</button><button class="btn gris" id="d2c-rec">Recetas</button><button class="btn rojo" id="d2c-salir">Salir</button></div>
      </div></div>`);
    $('d2c-ok').onclick = () => {
      const r = transmutar();
      if (r === null) return AUDIO.sfx('aviso');
      if (r === false) { AUDIO.sfx('aviso'); $('d2c-det').innerHTML = '<span class="rojo">Esa combinación no hace nada.</span>'; return; }
      $('d2c-det').innerHTML = 'Sale: ' + r.map(it => `<b style="color:${it.col}">${it.n}</b>`).join(', ');
      pintarCubo(true);
    };
    $('d2c-rec').onclick = () => { $('d2c-det').innerHTML = RECETAS.map(([n]) => '· ' + n).join('<br>'); };
    $('d2c-salir').onclick = () => { UI.cerrarModal('d2cubo'); D2.abrirInv(); };
  }
  function pintarCubo(mantenerDet) {
    const l = $('d2c-lista'); l.innerHTML = '';
    for (const o of G.p.d2.inv.items) {
      const it = o.it, b = document.createElement('button'); b.className = 'd2t-art' + (selCubo.has(it) ? ' sel' : '');
      b.innerHTML = `<img src="assets/ui/d2/obj/${it.ico}.webp" alt=""><span style="color:${it.col}">${it.n}</span><b>${selCubo.has(it) ? 'En el cubo' : ''}</b>`;
      b.onclick = () => { selCubo.has(it) ? selCubo.delete(it) : selCubo.add(it); AUDIO.sfx('clic'); pintarCubo(true); };
      l.appendChild(b);
    }
    if (!mantenerDet) $('d2c-det').innerHTML = '<span class="gris">Toca «Recetas» para ver qué se puede hacer.</span>';
  }
  function abrirCubo() {
    if (!tiene() || !G.p.d2) return;
    crearCubo(); selCubo = new Set();
    UI.cerrarModal('d2inv'); pintarCubo(); UI.modal('d2cubo');
  }
  // el cubo aparece en el primer mapa del acto II (o más) que juegues con una clase de Diablo
  function alEmpezar() {
    if (!G || !G.p.d2 || tiene() || G.mapa.fq !== 'diablo' || (G.mapa.acto || 1) < 2) return;
    const q = MAPA.puntoAparicion(G.p.x, G.p.y, 120) || [G.p.x + 80, G.p.y];
    soltar(q[0], q[1], 'objd2', { id: 'cubo', k: 'cubo', n: D2_CUBO.n, col: '#c7b377', w: 2, h: 2, ico: D2_CUBO.ico });
  }
  function recogerCubo() { PERFIL.d2cubo = true; guardarPerfil(); UI.anunciar(D2_CUBO.n, 'Ábrelo desde el Inventario: transmuta runas, gemas, pociones y más'); AUDIO.sfx('secreto'); return true; }
  { const np = nuevaPartida; nuevaPartida = function (...a) { const r = np.apply(this, a); alEmpezar(); return r; }; }
  return { PALABRAS, RECETAS, engarce, alCrear, botin, propsEngarce, puedeEngarzar, engarzar, palabra, lineas, tiene, abrirCubo, recogerCubo, transmutar, seleccionar: l => { selCubo = new Set(l); }, esRuna };
})();
