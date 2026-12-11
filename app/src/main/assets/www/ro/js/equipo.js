'use strict';
// Equipo (0.12): armas, armaduras, escudos, capas, zapatos, accesorios y sombreros de rAthena (js/items-datos.js, generado).
// El personaje (GUARDADO.pj) guarda lo equipado en pj.equipment (por hueco) y lo que lleva en pj.inventory.
// Cada pieza es { id, r: refinamiento, c: [cartas] }. Las cartas que caen en las partidas se guardan en pj.cartas y se insertan en las ranuras.
const EQUIPO = (() => {
  const SLOTS = ['headTop', 'headMid', 'headLow', 'rightHand', 'leftHand', 'armor', 'garment', 'shoes', 'accessory1', 'accessory2'];
  const NOMBRE_SLOT = { headTop: 'Sombrero (arriba)', headMid: 'Sombrero (medio)', headLow: 'Sombrero (abajo)', rightHand: 'Arma', leftHand: 'Escudo', armor: 'Armadura', garment: 'Capa', shoes: 'Zapatos', accessory1: 'Accesorio 1', accessory2: 'Accesorio 2' };
  const TIPO = { arma: 'Arma', escudo: 'Escudo', armadura: 'Armadura', capa: 'Capa', zapatos: 'Zapatos', acc: 'Accesorio', sombrero: 'Sombrero' };
  const SUB = { Dagger: 'Daga', '1hSword': 'Espada', '2hSword': 'Espada a dos manos', Bow: 'Arco', Staff: 'Báculo', '2hStaff': 'Báculo a dos manos', Mace: 'Maza', '1hSpear': 'Lanza', '2hSpear': 'Lanza a dos manos',
                '1hAxe': 'Hacha', '2hAxe': 'Hacha a dos manos', Katar: 'Katar', Knuckle: 'Puño', Book: 'Libro', Whip: 'Látigo', Musical: 'Instrumento' };
  const TRANS = { lordknight: 'knight', highwizard: 'wizard', sniper: 'hunter', highpriest: 'priest', assassincross: 'assassin', whitesmith: 'blacksmith',
                 // 0.20/0.21: las clases nuevas usan el equipo de su rama (el item_db de rAthena que traemos solo distingue las 13 clásicas)
                 crusader: 'knight', sage: 'wizard', bard: 'hunter', monk: 'priest', rogue: 'assassin', alchemist: 'blacksmith',
                 paladin: 'knight', professor: 'wizard', clown: 'hunter', champion: 'priest', stalker: 'assassin', creator: 'blacksmith',
                 runeknight: 'knight', royalguard: 'knight', ranger: 'hunter', warlock: 'wizard', sorcerer: 'wizard', archbishop: 'priest', mechanic: 'blacksmith', guillotine: 'assassin', shadowchaser: 'assassin', minstrel: 'hunter', sura: 'priest', genetic: 'blacksmith',
                 supernovice: 'swordman', taekwon: 'thief', soullinker: 'mage', ninja: 'assassin', gunslinger: 'hunter' };
  const REFINO_ATK = [0, 2, 3, 5, 7];   // ATK por refinamiento según el nivel del arma (RO pre-renewal)
  const MAX_REF = 10, MAX_MOCHILA = 120;
  const INICIAL = { novice: [1201], swordman: [1101, 1201], mage: [1601, 1201], archer: [1701, 1201], acolyte: [1501, 1201], thief: [1201], merchant: [1301, 1201] };
  const MODTXT = { str: 'Fuerza', agi: 'Agilidad', vit: 'Vitalidad', int: 'Inteligencia', dex: 'Destreza', luk: 'Suerte', vidaMax: 'Vida', spMax: 'SP', def: 'DEF', mdef: 'MDEF' };
  const MODPCT = { vidaPct: 'vida máx.', spPct: 'SP máx.', aspd: 'velocidad de ataque y de lanzar habilidades', crit: 'crítico', esquiva: 'esquiva', dano: 'daño', danoFis: 'daño físico', danoMag: 'daño mágico', area: 'área de habilidades', spCoste: 'coste de SP', jefe: 'daño a jefes y MVP', spRegen: 'recup. de SP', hpRegen: 'recup. de vida', expPct: 'exp', zenyPct: 'zeny', botin: 'botín', iman: 'radio de recogida', vel: 'movimiento', reduc: 'daño recibido' };

  const pj = () => GUARDADO.pj;
  const def = id => ITEMS_EQ[id];
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const claveClase = c => TRANS[c] || c;
  const venta = id => Math.floor(precio(id) * (id >= 100000 ? 0.04 : 0.25));   // 0.54.1: lo que te pagan por una pieza (las del servidor valían ~30 mil z cada una y rompían la economía)
  const precio = id => Math.max(5, Math.round(def(id).p * 0.3));   // los precios de rAthena × 0.3 (aquí el zeny rinde menos que en RO)
  const nuevo = id => ({ id, r: 0, c: [] });
  const aviso = (t, s = 2) => { if (G) G.aviso = { txt: t, t: s, chico: true }; };

  // ---- Personaje: huecos, inventario, arma inicial ----
  function asegurar() {
    const p = pj(); if (!p) return null;
    p.equipment = Object.assign({}, ...SLOTS.map(s => ({ [s]: null })), p.equipment || {});
    if (!Array.isArray(p.inventory)) p.inventory = [];
    if (!p.cartas || typeof p.cartas !== 'object') p.cartas = {};
    if (!p.armaDada) {
      p.armaDada = true;
      const w = armaInicial(p.class);
      if (w && !p.equipment.rightHand) { const it = nuevo(w); it.r = Math.min(MAX_REF, p.cuenta.refino || 0); p.equipment.rightHand = it; }   // el refinamiento de antes pasa al arma
      if (!p.equipment.armor) p.equipment.armor = nuevo(2301);
      GUARDADO.guardar();
    }
    sync();
    return p;
  }
  function armaInicial(clase) {
    for (const id of INICIAL[(CLASES[clase] || {}).base || clase] || INICIAL[clase] || INICIAL.novice) if (ITEMS_EQ[id] && puedeBase(id, clase, 99).ok) return id;
    return 1201;
  }
  const sync = () => { const p = pj(); if (p) p.cuenta.refino = p.equipment.rightHand ? p.equipment.rightHand.r : 0; };   // el Kafra 'refinar' ve el arma

  // ---- Reglas de uso ----
  function puedeBase(id, clase, nivel) {
    const d = def(id);
    if (nivel < d.lv) return { ok: false, motivo: `Nivel base ${d.lv} (o nivel de salida ${Math.ceil(d.lv / 0.8)})` };
    if (d.j && !d.j.includes(claveClase(clase))) return { ok: false, motivo: 'Tu clase no puede usarlo' };
    return { ok: true };
  }
  // 0.54.2: el nivel base solo sube hasta ~50 en una salida, y las piezas del servidor piden 99: cuenta también el nivel de salida (80%): el de la salida en curso o el mejor que hayas alcanzado
  const nivelUso = () => { const p = pj(); return Math.max(nivelBase(), G && !G.ciudad && G.P ? Math.floor(G.P.nivel * 0.8) : 0, p ? Math.floor((p.nivelMax || 0) * 0.8) : 0); };
  const puede = it => { const p = pj(); return puedeBase(it.id, p ? p.class : 'novice', nivelUso()); };
  const carta = id => CARTAS[id] || (typeof CARTAS_EQ !== 'undefined' ? CARTAS_EQ[id] : null);   // 0.33: cartas de equipo del servidor
  const hechos = it => !!def(it.id);
  // 0.19: prefijo (1ª carta) y sufijo (2ª carta) según las cartas insertadas
  const nombre = it => {
    const c = (it.c || []).map(k => carta(k)).filter(Boolean);
    return `${it.r ? '+' + it.r + ' ' : ''}${c[0] && c[0].pref ? c[0].pref + ' ' : ''}${def(it.id).n}${def(it.id).sl ? ` [${def(it.id).sl}]` : ''}${c[1] && c[1].suf ? ' ' + c[1].suf : ''}`;
  };
  const icono = id => `assets/ui/items/eq/${id}.png`;
  function huecosDe(it) {   // en qué huecos ocupa
    const d = def(it.id), p = pj();
    if (d.t === 'acc') return [p.equipment.accessory1 && !p.equipment.accessory2 ? 'accessory2' : 'accessory1'];
    return d.l.slice();
  }
  const esDosManos = it => it && def(it.id).t === 'arma' && def(it.id).d2;

  // ---- Equipar / quitar ----
  function devolver(it) { if (it) { const p = pj(); p.inventory.push(it); } }
  function equipar(i) {
    const p = asegurar(), it = p.inventory[i]; if (!it || !hechos(it)) return false;
    const ck = puede(it); if (!ck.ok) { aviso(ck.motivo); return false; }
    p.inventory.splice(i, 1);
    const E = p.equipment, d = def(it.id), hs = huecosDe(it);
    for (const h of hs) { devolver(E[h]); E[h] = null; }
    if (d.t === 'escudo' && esDosManos(E.rightHand)) { devolver(E.rightHand); E.rightHand = null; }
    if (esDosManos(it)) { devolver(E.leftHand); E.leftHand = null; }
    for (const h of hs) E[h] = it;
    terminar(); return true;
  }
  function quitar(slot) {
    const p = asegurar(), it = p.equipment[slot]; if (!it) return false;
    for (const s of SLOTS) if (p.equipment[s] === it) p.equipment[s] = null;
    devolver(it); terminar(); return true;
  }
  function terminar() { sync(); GUARDADO.guardar(); if (G && G.P) recalcular(); }
  // Al cambiar de clase: lo que ya no puedes usar vuelve a la mochila, y recibes el arma de tu clase si quedaste sin ninguna
  function alCambiarClase() {
    const p = asegurar(); if (!p) return;
    const vistos = [];
    for (const s of SLOTS) { const it = p.equipment[s]; if (it && !puede(it).ok && !vistos.includes(it)) { vistos.push(it); for (const s2 of SLOTS) if (p.equipment[s2] === it) p.equipment[s2] = null; devolver(it); } }
    if (!p.equipment.rightHand) { const w = armaInicial(p.class); if (w) p.equipment.rightHand = nuevo(w); }
    terminar();
  }

  // ---- Efectos en la partida ----
  function piezas() {   // piezas distintas equipadas y válidas
    const p = pj(), l = [];
    if (!p || !p.equipment) return l;
    for (const s of SLOTS) { const it = p.equipment[s]; if (it && hechos(it) && !l.includes(it) && puede(it).ok) l.push(it); }
    return l;
  }
  // 0.55: familias de arma. Cada tipo de arma es ideal para unas clases y reparte su ataque entre físico y mágico (como en Lineage 2)
  const FAMILIA = { Dagger: 'ladron', Katar: 'ladron', Bow: 'arquero', Whip: 'arquero', Musical: 'arquero', Staff: 'mago', '2hStaff': 'mago', Book: 'mago',
                    Mace: 'sacerdote', Knuckle: 'sacerdote', '1hSword': 'guerrero', '2hSword': 'guerrero', '1hSpear': 'guerrero', '2hSpear': 'guerrero', '1hAxe': 'mercader', '2hAxe': 'mercader' };
  const FAM_INFO = {
    guerrero:  { nombre: 'Guerrero', ideal: 'Caballero, Cruzado y clases de espada', fis: 1, mag: 0.1 },
    ladron:    { nombre: 'Ladrón', ideal: 'Ladrón, Asesino y Pícaro', fis: 1, mag: 0.1 },
    arquero:   { nombre: 'Arquero', ideal: 'Arquero, Cazador, Bardo y Bailarina', fis: 1, mag: 0.1 },
    mercader:  { nombre: 'Mercader', ideal: 'Mercader, Herrero y Alquimista', fis: 1, mag: 0.1 },
    mago:      { nombre: 'Mago', ideal: 'Mago, Wizard y Sabio', fis: 0.3, mag: 1 },
    sacerdote: { nombre: 'Sacerdote', ideal: 'Acólito, Sacerdote y Monje', fis: 0.7, mag: 0.7 },
  };
  const familia = id => { const d = def(id); return d && d.t === 'arma' ? FAMILIA[d.s] || null : null; };
  const ataqueFis = it => Math.round(atkArma(it) * ((FAM_INFO[familia(it.id)] || { fis: 1 }).fis));
  const ataqueMag = it => Math.round(atkArma(it) * ((FAM_INFO[familia(it.id)] || { mag: 0.1 }).mag));
  const atkArma = it => (it && it.r !== undefined) ? def(it.id).a + (REFINO_ATK[Math.min(4, def(it.id).w)] || 2) * it.r : 0;
  function mods() {
    const m = {}, sumar = (o, k = 1) => { for (const x in o) m[x] = (m[x] || 0) + o[x] * k; };
    for (const it of piezas()) {
      const d = def(it.id);
      if (d.t === 'arma') { const f = FAM_INFO[familia(it.id)] || { fis: 1, mag: 0.1 }, mx = Math.max(f.fis, f.mag); sumar({ danoFis: ataqueFis(it) * 0.008 + it.r * 0.03 * f.fis / mx, danoMag: ataqueMag(it) * 0.008 + it.r * 0.03 * f.mag / mx }); }
      else sumar({ def: d.d + it.r, mdef: d.m });
      if (d.mod) sumar(d.mod);
      if (it.x) sumar(it.x);   // 0.55: bonos de forja
      for (const c of it.c || []) if (carta(c)) sumar(carta(c).mods);
    }
    return m;
  }
  const totales = () => { const m = mods(), w = piezas().find(i => def(i.id).t === 'arma'); return { atk: w ? atkArma(w) : 0, atkFis: w ? ataqueFis(w) : 0, atkMag: w ? ataqueMag(w) : 0, def: m.def || 0, mdef: m.mdef || 0 }; };

  // ---- Refinar (Hollegren y la Kafra) ----
  const PROB = [1, 1, 1, 1, 0.8, 0.6, 0.4, 0.3, 0.2, 0.1];
  function costoRefino(slot) {
    const p = pj(), it = p && p.equipment[slot]; if (!it) return 0;
    const d = def(it.id), mult = d.t === 'arma' ? [0, 1, 1.6, 2.6, 4][Math.min(4, d.w)] : 0.6;
    return Math.round(650 * Math.pow(it.r + 1, 1.9) * mult);   // 0.54: refinar cuesta ~2× más
  }
  function refinar(slot) {
    const p = asegurar(), it = p.equipment[slot];
    if (!it || !def(it.id).r || it.r >= MAX_REF || CUENTA.datos.zeny < costoRefino(slot)) return null;
    CUENTA.datos.zeny -= costoRefino(slot);
    const ok = Math.random() < PROB[it.r];
    it.r = ok ? it.r + 1 : 0;   // si falla, vuelve a +0 (la pieza no se rompe)
    terminar(); return ok;
  }
  const quitarRefinoArma = () => { const p = pj(); if (p && p.equipment && p.equipment.rightHand) p.equipment.rightHand.r = 0; sync(); };   // Renacer

  // ---- Cartas: se insertan en las ranuras de las piezas (para siempre) ----
  function insertar(it, cid) {
    const p = pj(), d = def(it.id), c = carta(cid);
    if (!p.cartas[cid] || it.c.length >= d.sl || !c || !cabe(c, d)) return false;
    p.cartas[cid]--; if (!p.cartas[cid]) delete p.cartas[cid];
    it.c.push(cid); terminar(); return true;
  }
  const cabe = (c, d) => !c.en || c.en.includes(d.t);   // 0.33: las cartas custom solo van en su tipo de pieza
  function recibirCarta(id) { const p = asegurar(); if (!p) return; p.cartas[id] = Math.min(99, (p.cartas[id] || 0) + 1); }

  // ---- Botín ----
  function soltar(e) {   // al morir un monstruo: su equipo de rAthena (probabilidad × 0.3 (0.50: medido con simular.cjs, antes × 1.5 daba 80-320 piezas y 120-700 cartas en 10 min))
    if (typeof DROPS_CARTAS !== 'undefined' && DROPS_CARTAS[e.spr]) for (const [id, pct] of DROPS_CARTAS[e.spr]) if (Math.random() * 100 < pct * 0.04 * Math.min(1.5, 1 + G.D.a.luk * 0.02) * recompMald()) { G.botin.push({ x: e.x + (Math.random() - 0.5) * 24, y: e.y + 4, tipo: 'carta', id, eq: true }); break; }
    const l = DROPS_EQ[e.spr]; if (!l) return;
    for (const [id, pct] of l) if (Math.random() * 100 < pct * 0.3 * Math.min(1.5, 1 + G.D.a.luk * 0.02) * recompMald()) { G.botin.push({ x: e.x + (Math.random() - 0.5) * 24, y: e.y + 4, tipo: 'equipo', id }); return; }
  }
  function recibir(id) {   // recoger del suelo: a la mochila (o se vende solo si está llena)
    const p = asegurar(), d = def(id);
    if (p.inventory.length >= MAX_MOCHILA) { if (G) G.zeny += venta(id); return false; }
    p.inventory.push(nuevo(id)); return d;
  }

  // ---- Descripciones ----
  function modTxt(m) {
    const l = [];
    for (const k in m) {
      const v = m[k];
      if (MODTXT[k]) l.push(`${MODTXT[k]} ${v > 0 ? '+' : ''}${v}`);
      else if (MODPCT[k]) l.push(`${MODPCT[k]} ${v > 0 ? '+' : ''}${Math.round(v * 1000) / 10}%`);
      else { const mm = /^(raza|tam|ele|atk|res)_(.+)$/.exec(k); if (mm) l.push(`${{ raza: 'daño a raza', tam: 'daño a tamaño', ele: 'daño a elemento', atk: 'ataque de elemento', res: 'resistencia a' }[mm[1]]} ${mm[2]} ${v > 0 ? '+' : ''}${Math.round(v * 1000) / 10}%`); }
    }
    return l.join(' · ');
  }
  function descr(it) {
    const d = def(it.id), l = [d.t === 'arma' ? (SUB[d.s] || 'Arma') + (d.d2 ? ' (2 manos)' : '') : TIPO[d.t]];
    if (d.t === 'arma') { l.push(`Ataque físico ${ataqueFis(it)} · Ataque mágico ${ataqueMag(it)} · Nv. arma ${d.w}`); const fi = FAM_INFO[familia(it.id)]; if (fi) l.push('Ideal: ' + fi.ideal); } else if (d.d || d.m) l.push(`DEF ${d.d + it.r}` + (d.m ? ` · MDEF ${d.m}` : ''));
    if (d.lv) l.push(`Nv. ${d.lv}`);
    if (d.j) { const nn = d.j.map(k => (CLASES[k] || {}).nombre).filter(Boolean); l.push(nn.length > 4 ? nn.length + ' clases' : nn.join('/')); }
    if (d.mod) l.push(modTxt(d.mod));
    if (it.x) l.push('⚒ Forja: ' + modTxt(it.x));
    if (it.c && it.c.length) l.push('✦ Cartas: ' + it.c.map(c => carta(c) ? carta(c).nombre + (carta(c).desc ? ' (' + carta(c).desc + ')' : '') : c).join('; '));   // 0.51: muestra qué da cada carta insertada
    return l.join(' · ');
  }


  // ---- Equipar lo mejor y vender lo que sobra (0.15.5) ----
  const MAGOS = ['mage', 'wizard', 'acolyte', 'priest'];
  const PESO_MAGO = { danoMag: 250, danoFis: 0, int: 4, spMax: 0.2, spPct: 60, spRegen: 20 }, PESO_FIS = { danoMag: 0, str: 3, dex: 3, agi: 3, danoFis: 250 };
  const PESO = { vit: 2, luk: 1, vidaMax: 0.1, vidaPct: 120, def: 3, mdef: 1.5, aspd: 150, crit: 100, esquiva: 100, dano: 250, hpRegen: 20, spRegen: 5, expPct: 50, zenyPct: 20, botin: 30, iman: 5, spMax: 0.05, spPct: 10, int: 0.5, str: 0.5, dex: 0.5, agi: 0.5 };
  function valorMods(m, mago) {
    let s = 0;
    for (const k in m) {
      const w = (mago ? PESO_MAGO[k] : PESO_FIS[k]) ?? PESO[k] ?? (/^(raza|tam|ele)_/.test(k) ? 60 : 0);
      s += (+m[k] || 0) * w;
    }
    return s;
  }
  // Qué tan buena es una pieza para la clase del personaje (solo sirve para comparar piezas del mismo tipo)
  function puntaje(it) {
    const d = def(it.id), clase = claveClase(pj().class), mago = MAGOS.includes(clase);
    let s = 0;
    if (d.t === 'arma') {
      s += mago ? ataqueMag(it) * 0.8 + ataqueFis(it) * 0.1 : ataqueFis(it) + ataqueMag(it) * 0.1;
      if ((clase === 'archer' || clase === 'hunter') && d.s === 'Bow') s += 1000;   // sus habilidades necesitan arco
    } else s += (d.d + it.r) * 3 + d.m * 1.5;
    if (d.mod) s += valorMods(d.mod, mago);
    if (it.x) s += valorMods(it.x, mago);
    for (const c of it.c || []) if (carta(c)) s += valorMods(carta(c).mods, mago);
    return s + (d.sl - (it.c || []).length) * 2;   // las ranuras libres valen un poco
  }
  const mejorDe = l => l.reduce((m, it) => (!m || puntaje(it) > puntaje(m) + 1e-9 ? it : m), null);
  function planMejor() {   // qué debería llevar puesto el personaje (no cambia nada)
    const p = asegurar(), E = {}; for (const s of SLOTS) E[s] = null;
    const equipadas = []; for (const s of SLOTS) { const it = p.equipment[s]; if (it && !equipadas.includes(it)) equipadas.push(it); }
    const pool = [...equipadas, ...p.inventory].filter(it => hechos(it) && puede(it).ok);
    const tipo = (it, t) => def(it.id).t === t;
    const armas = pool.filter(i => tipo(i, 'arma')), w1 = mejorDe(armas.filter(i => !def(i.id).d2)), w2 = mejorDe(armas.filter(i => def(i.id).d2)), sh = mejorDe(pool.filter(i => tipo(i, 'escudo')));
    const A = (w1 ? puntaje(w1) : 0) + (sh ? puntaje(sh) : 0), B = w2 ? puntaje(w2) : 0;
    if (w2 && B > A + 1e-9) E.rightHand = w2; else { E.rightHand = w1; E.leftHand = sh; }
    const acc = pool.filter(i => tipo(i, 'acc')).sort((a, b) => puntaje(b) - puntaje(a));
    E.accessory1 = acc[0] || null; E.accessory2 = acc[1] || null;
    const resto = pool.filter(i => !['arma', 'escudo', 'acc'].includes(def(i.id).t)).sort((a, b) => puntaje(b) / def(b.id).l.length - puntaje(a) / def(a.id).l.length);
    for (const it of resto) { const l = def(it.id).l; if (l.every(h => !E[h])) for (const h of l) E[h] = it; }
    let cambios = 0; for (const s of SLOTS) if (E[s] !== p.equipment[s]) cambios++;
    return { E, cambios };
  }
  function equiparMejor() {   // aplica el plan: lo que ya no te sirve vuelve a la mochila
    const p = asegurar(), plan = planMejor(); if (!plan.cambios) return 0;
    const puestas = new Set(Object.values(plan.E).filter(Boolean)), antes = new Set(SLOTS.map(s => p.equipment[s]).filter(Boolean));
    for (const it of antes) if (!puestas.has(it)) p.inventory.push(it);
    p.inventory = p.inventory.filter(it => !puestas.has(it));
    p.equipment = plan.E; terminar(); return plan.cambios;
  }
  // Valiosa = no se vende sola: con candado, refinada, con cartas, con efectos especiales para tu clase o muy cara
  const VALIOSA_PRECIO = 50000;
  function valiosa(it) {
    const d = def(it.id), p = pj();
    if (it.k || it.r > 0 || (it.c && it.c.length) || d.p >= VALIOSA_PRECIO) return true;
    // con efectos especiales: solo si compite con lo mejor de su tipo (si no, casi todo con bonos de estadística sería "valioso")
    if (d.mod && Object.keys(d.mod).some(k => k !== 'mdef' && k !== 'def') && puedeBase(it.id, p.class, 99).ok) {
      const k = d.t === 'arma' ? 'w' + d.s : d.t === 'acc' ? 'acc' : d.l.join(), s = puntaje(it);
      let mejor = 0;
      for (const o of [...p.inventory, ...SLOTS.map(h => p.equipment[h])]) {
        if (!o || o === it || !hechos(o) || !puedeBase(o.id, p.class, 99).ok) continue;
        const e = def(o.id), ko = e.t === 'arma' ? 'w' + e.s : e.t === 'acc' ? 'acc' : e.l.join();
        if (ko === k) mejor = Math.max(mejor, puntaje(o));
      }
      if (s >= mejor * 0.9) return true;
    }
    return false;
  }
  function futuras() {   // de tu clase pero con nivel pedido mayor: se guarda la mejor de cada tipo
    const p = pj(), mejor = {};
    for (const it of p.inventory) {
      if (!hechos(it) || puede(it).ok || !puedeBase(it.id, p.class, 99).ok) continue;
      const d = def(it.id), k = d.t === 'arma' ? 'w' + d.s : d.t === 'acc' ? 'acc' : d.l.join();
      if (!mejor[k] || puntaje(it) > puntaje(mejor[k])) mejor[k] = it;
    }
    return new Set(Object.values(mejor));
  }
  const valorVenta = it => venta(it.id) + it.r * 20;
  function planVenta(plan = planMejor()) {   // piezas de la mochila que sobran (las que el plan pondría no se tocan)
    const p = pj(), puestas = new Set(Object.values(plan.E).filter(Boolean)), fut = futuras();
    return p.inventory.filter(it => hechos(it) && !puestas.has(it) && !valiosa(it) && !fut.has(it));
  }
  function venderLista(lista) {
    const p = pj(); let z = 0;
    for (const it of lista) { const i = p.inventory.indexOf(it); if (i >= 0) { p.inventory.splice(i, 1); z += valorVenta(it); } }
    CUENTA.datos.zeny += z; GUARDADO.guardar(); if (z) AUDIO.sfx('ef_coin.wav', 0.8); return z;
  }
  const venderBasura = () => venderLista(planVenta());
  const ventaOn = () => pj().ventaInferior !== false;   // 0.39: interruptor «Vender lo inferior» (por personaje; activado por defecto)
  function textoCambios(plan) {
    const p = pj(), l = [], vistos = new Set();
    for (const s of SLOTS) { const it = plan.E[s]; if (it && it !== p.equipment[s] && !vistos.has(it)) { vistos.add(it); l.push(`${NOMBRE_SLOT[s]}: ${nombre(it)}`); } }
    return l;
  }
  // Ventana de confirmación: modo 'equipar' | 'vender' | 'todo'
  function limpieza(modo) {
    const p = asegurar(), plan = planMejor(), cambios = modo === 'vender' ? [] : textoCambios(plan), vende = ventaOn(), lista = modo === 'equipar' || !vende ? [] : planVenta(plan);
    const total = lista.reduce((a, it) => a + valorVenta(it), 0), ciudad = !!(G && G.ciudad);
    PANEL.abrir({ titulo: modo === 'equipar' ? 'Equipar lo mejor' : modo === 'vender' ? 'Vender lo que sobra' : 'Equipar lo mejor y vender lo que sobra',
      texto: (cambios.length ? `Te pondrás ${cambios.length} pieza${cambios.length > 1 ? 's' : ''}. ` : modo !== 'vender' ? 'Ya llevas lo mejor para tu clase. ' : '') + (modo !== 'equipar' && vende ? `Se venden ${lista.length} (${fmt(total)} z). No se venden las refinadas, con cartas, con candado, las especiales ni las muy caras.` : ''),
      cuerpo: c => {
        c.classList.add('lista-inv');
        for (const t of cambios) { const d = document.createElement('div'); d.className = 'k-txt'; d.style.padding = '2px 8px'; d.textContent = '⬆ ' + t; c.appendChild(d); }
        for (const it of lista.slice().sort((a, b) => valorVenta(b) - valorVenta(a))) fila(c, it, descr(it) + ` · ${fmt(valorVenta(it))} z`, [['🔒 Conservar', () => { it.k = 1; GUARDADO.guardar(); limpieza(modo); }]]);
        if (modo !== 'equipar' && !lista.length) { const d = document.createElement('div'); d.className = 'k-txt'; d.style.padding = '8px'; d.textContent = 'No hay nada que vender.'; c.appendChild(d); }
      },
      opciones: [{ txt: modo === 'equipar' ? 'Equipar' : modo === 'vender' ? `Vender ${fmt(total)} z` : 'Equipar y vender', off: (modo === 'vender' && (!lista.length || !ciudad)) || (modo === 'equipar' && !cambios.length) || (modo === 'todo' && !cambios.length && (!lista.length || !ciudad)),
        fn: () => {
          let n = 0, z = 0;
          if (modo !== 'vender') n = equiparMejor();
          if (modo !== 'equipar' && ciudad && vende) z = venderLista(planVenta());
          aviso([n ? `Equipaste ${n} pieza${n > 1 ? 's' : ''}` : '', z ? `vendiste por ${fmt(z)} z` : ''].filter(Boolean).join(' · ') || 'Nada que hacer', 3);
          PANEL.cerrar();
        } }],
      cerrar: 'Cancelar', alCerrar: () => abrir('mochila') });
    if (modo !== 'equipar' && !ciudad) aviso('Vender solo se puede en la ciudad', 2.5);
  }

  // ---- Ventana de Equipo (tecla Q): equipado, mochila y cartas ----
  let tabSel = 'equipado';
  function abrir(tab) {
    if (!G) return;
    const p = asegurar(); if (!p) return;
    if (tab) tabSel = tab;
    const pie = p.inventory.length, T = totales();
    PANEL.abrir({ titulo: `Equipo · ${fmt(CUENTA.datos.zeny)} z`, texto: `ATK de arma ${T.atk} · DEF ${Math.round(G && G.D ? G.D.def : T.def)} · MDEF ${Math.round(G && G.D ? G.D.mdef : T.mdef)} · Mochila ${pie}/${MAX_MOCHILA}`,
      cuerpo: c => {
        const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
        for (const [k, t] of [['equipado', 'Equipado'], ['mochila', `Mochila (${pie})`], ['cartas', `Cartas (${Object.values(p.cartas).reduce((a, b) => a + b, 0)})`]]) {
          const b = document.createElement('button'); b.textContent = t; if (k === tabSel) b.className = 'activo';
          b.onclick = () => { tabSel = k; repintar(); }; tabs.appendChild(b);
        }
        c.appendChild(tabs);
        const l = document.createElement('div'); l.className = 'lista-inv'; c.appendChild(l);
        if (tabSel === 'equipado') pintarEquipado(l, p); else if (tabSel === 'mochila') pintarMochila(l, p); else pintarCartas(l, p);
      } });
  }
  const repintar = () => { if (G && G.modal === 'panel') { PANEL.cerrar(); abrir(); } };
  function fila(l, it, txtSub, botones, extra) {
    const d = document.createElement('div'); d.className = 'k-fila';
    d.innerHTML = `<img class="inv-ico" alt=""><div class="k-txt"><b></b><br><span></span></div>`;
    d.querySelector('img').src = it ? icono(it.id) : 'assets/ui/items/jellopy.png'; if (!it) d.querySelector('img').style.opacity = 0.25;
    d.querySelector('b').textContent = extra || nombre(it); d.querySelector('span').textContent = txtSub;
    if (botones.length) { const g = document.createElement('div'); g.className = 'k-bots'; d.appendChild(g);
      for (const [t, fn, off] of botones) { const b = document.createElement('button'); b.textContent = t; b.disabled = !!off; b.onclick = fn; if (t.length <= 2) b.classList.add('chico'); g.appendChild(b); } }
    if (it && !puede(it).ok) d.querySelector('b').style.color = '#b0262c';
    l.appendChild(d);
  }
  function pintarEquipado(l, p) {
    const vistos = [];
    for (const s of SLOTS) {
      const it = p.equipment[s];
      if (it && vistos.includes(it)) continue; if (it) vistos.push(it);
      if (!it) { fila(l, null, 'Vacío', [], NOMBRE_SLOT[s]); continue; }
      const libres = def(it.id).sl - it.c.length;
      fila(l, it, `${NOMBRE_SLOT[s]} · ${descr(it)}${puede(it).ok ? '' : ' · ✖ ' + puede(it).motivo}`,
        [['Quitar', () => { quitar(s); repintar(); }], libres > 0 ? ['Carta', () => elegirCarta(it)] : null].filter(Boolean));
    }
  }
  let filtroMochila = 'todo';
  function pintarMochila(l, p) {
    if (!p.inventory.length) { l.innerHTML = '<div class="k-txt" style="padding:8px">La mochila está vacía. Los monstruos sueltan equipo y puedes comprar en las tiendas de Prontera.</div>'; return; }
    const ciudad = !!(G && G.ciudad), plan = planMejor(), sobran = new Set(planVenta(plan)), puestas = new Set(Object.values(plan.E).filter(Boolean)), fut = futuras();
    const barra = document.createElement('div'); barra.className = 'eq-tabs';
    const bt = (t, fn, off, tip) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!off; if (tip) b.title = tip; b.onclick = fn; barra.appendChild(b); };
    bt('Equipar lo mejor', () => limpieza('equipar'), !plan.cambios, 'Elige lo mejor para tu clase entre lo que llevas puesto y la mochila');
    const vende = ventaOn();
    bt(`Vender sobrantes (${sobran.size})`, () => limpieza('vender'), !sobran.size || !vende, vende ? (ciudad ? 'Vende lo que no sirve (no toca lo valioso)' : 'Solo en la ciudad') : 'Activa «Vender lo inferior» para usarlo');
    bt('Equipar y vender', () => limpieza('todo'), !plan.cambios && (!sobran.size || !vende));
    bt(vende ? '🗑 Vender lo inferior: Sí' : '🗑 Vender lo inferior: No', () => { p.ventaInferior = !vende; GUARDADO.guardar(); repintar(); }, false, 'Si lo pones en No, «Equipar y vender» solo equipa y nunca vende nada solo. Lo valioso nunca se vende.');
    const sel = document.createElement('select');
    for (const [k, t] of [['todo', 'Todo'], ['usables', 'Puedo usar'], ['mejoras', 'Mejoran mi equipo'], ['futuras', 'Para más adelante'], ['sobran', 'Sobrantes (basura)'], ['valiosas', 'Valiosas'], ['candado', 'Con candado']]) { const o = document.createElement('option'); o.value = k; o.textContent = t; sel.appendChild(o); }
    sel.value = filtroMochila; sel.onchange = () => { filtroMochila = sel.value; repintar(); }; barra.appendChild(sel);
    l.appendChild(barra);
    const pasa = it => ({ todo: () => true, usables: () => puede(it).ok, mejoras: () => puestas.has(it), futuras: () => fut.has(it), sobran: () => sobran.has(it), valiosas: () => valiosa(it), candado: () => !!it.k }[filtroMochila] || (() => true))();
    const orden = p.inventory.map((it, i) => ({ it, i })).filter(x => hechos(x.it) && pasa(x.it)).sort((a, b) => (puede(b.it).ok - puede(a.it).ok) || (puntaje(b.it) - puntaje(a.it)));
    if (!orden.length) { const d = document.createElement('div'); d.className = 'k-txt'; d.style.padding = '8px'; d.textContent = 'Nada con ese filtro.'; l.appendChild(d); }
    for (const { it } of orden) {
      const ck = puede(it), libres = def(it.id).sl - it.c.length, vender = valorVenta(it), idx = () => p.inventory.indexOf(it);
      const b = [['Equipar', () => { equipar(idx()); repintar(); }, !ck.ok]];
      b.push([it.k ? '🔒' : '🔓', () => { it.k = it.k ? 0 : 1; GUARDADO.guardar(); repintar(); }]);
      if (libres > 0 && Object.keys(p.cartas).length) b.push(['Carta', () => elegirCarta(it)]);
      if (G && G.ciudad) b.push([`Vender ${fmt(vender)} z`, () => { p.inventory.splice(idx(), 1); CUENTA.datos.zeny += vender; GUARDADO.guardar(); AUDIO.sfx('ef_coin.wav', 0.8); repintar(); }]);
      const marca = puestas.has(it) ? '⬆ mejora tu equipo · ' : sobran.has(it) ? '🗑 sobra · ' : valiosa(it) ? '★ valiosa · ' : fut.has(it) ? '⏳ para más adelante · ' : '';
      fila(l, it, marca + descr(it) + (ck.ok ? '' : ' · ✖ ' + ck.motivo), b);
    }
  }
  function pintarCartas(l, p) {
    const ids = Object.keys(p.cartas);
    if (!ids.length) { l.innerHTML = '<div class="k-txt" style="padding:8px">Aún no tienes cartas. Los monstruos las sueltan (muy rara vez): se quedan contigo y se insertan en las ranuras [ ] de tu equipo.</div>'; return; }
    for (const id of ids) {
      const d = document.createElement('div'); d.className = 'k-fila';
      d.innerHTML = '<img class="inv-ico" alt=""><div class="k-txt"><b></b><br><span></span></div>';
      d.querySelector('img').src = 'assets/ui/items/carta.png';
      d.querySelector('b').textContent = `${carta(id).nombre} ×${p.cartas[id]}`; d.querySelector('span').textContent = carta(id).desc;
      l.appendChild(d);
    }
  }
  function elegirCarta(it) {   // ¿qué carta insertar en esta pieza?
    const p = pj();
    PANEL.cerrar();
    PANEL.abrir({ titulo: `Insertar carta en ${nombre(it)}`, texto: `Ranuras libres: ${def(it.id).sl - it.c.length}. Una carta insertada no se puede sacar.`, cuerpo: c => {
      c.classList.add('lista-inv');
      const ids = Object.keys(p.cartas).filter(k => carta(k) && cabe(carta(k), def(it.id)));
      if (!ids.length) c.innerHTML = '<div class="k-txt" style="padding:8px">No tienes cartas que entren en esta pieza.</div>';
      for (const id of ids) {
        const d = document.createElement('div'); d.className = 'k-fila';
        d.innerHTML = '<img class="inv-ico" alt=""><div class="k-txt"><b></b><br><span></span></div><button>Insertar</button>';
        d.querySelector('img').src = 'assets/ui/items/carta.png';
        d.querySelector('b').textContent = `${carta(id).nombre} ×${p.cartas[id]}`; d.querySelector('span').textContent = carta(id).desc;
        d.querySelector('button').onclick = () => { if (insertar(it, id)) { AUDIO.sfx('ef_coin.wav', 0.8); PANEL.cerrar(); abrir(); } };
        c.appendChild(d);
      }
    }, cerrar: 'Volver', alCerrar: () => abrir() });
  }

  // ---- Tiendas de Prontera ----
  const R = (a, b) => { const l = []; for (let i = a; i <= b; i++) l.push(i); return l; };
  const STOCK = {
    armas: [1201, 1204, 1207, 1210, 1213, 1216, 1101, 1104, 1107, 1110, 1113, 1116, 1119, 1151, 1154, 1157, 1160, 1163, 1250, 1252, 1254, 1301, 1304, 1351, 1354, 1357, 1360, 1401, 1404, 1407, 1410, 1451, 1454, 1457, 1460, 1463,
            1501, 1504, 1507, 1510, 1513, 1516, 1519, 1522, 1601, 1604, 1607, 1610, 1613, 1701, 1704, 1707, 1710, 1713, 1550, 1551, 1552, 1801, 1803, 1805, 1901, 1903, 1905, 1950, 1952, 1954],
    armaduras: [2101, 2103, 2105, 2107, 2301, 2303, 2305, 2307, 2309, 2311, 2312, 2314, 2316, 2319, 2320, 2321, 2323, 2325, 2327, 2328, 2330, 2332, 2334, 2335, 2337, 2401, 2403, 2405, 2407, 2409, 2413, 2415, 2501, 2503, 2505],
    sombreros: [2201, 2203, 2205, 2208, 2210, 2211, 2213, 2214, 2215, 2216, 2218, 2220, 2222, 2224, 2226, 2228, 2230, 2232, 2234, 2240, 2249, 2250, 2601, 2602, 2603, 2604, 2605, 2607, 2608, 2610, 2611, 2615, 2616],
  };
  // 0.54: tandas nuevas. Las piezas originales de RO que no tenían ruta: las de precio normal entran a las tiendas; las que en RO son de misión o de MVP (precio simbólico)
  // caen de los jefes y MVP, de los más flojos a los más duros según su nivel.
  (function () {
    const ya = new Set(); for (const k in STOCK) STOCK[k].forEach(i => ya.add(i)); for (const s in DROPS_EQ) DROPS_EQ[s].forEach(x => ya.add(x[0]));
    const raros = [];
    for (const k of Object.keys(ITEMS_EQ).map(Number).sort((a, b) => a - b)) {
      const d = ITEMS_EQ[k]; if (k >= 100000 || ya.has(k) || !d.n) continue;
      if (d.p > 100) STOCK[d.t === 'arma' ? 'armas' : d.t === 'sombrero' || d.t === 'acc' ? 'sombreros' : 'armaduras'].push(k);
      else if (d.lv >= 20 && (d.a > 30 || d.d > 5 || d.mod) && !/^(Novice|Tourist)/.test(d.n)) raros.push(k);
    }
    if (typeof MONSTRUOS === 'undefined') return;
    const js = Object.keys(MONSTRUOS).filter(k => MONSTRUOS[k].jefe && DROPS_EQ[k] !== undefined || MONSTRUOS[k].jefe).sort((a, b) => MONSTRUOS[a].exp - MONSTRUOS[b].exp);
    raros.sort((a, b) => ITEMS_EQ[a].lv - ITEMS_EQ[b].lv);
    raros.forEach((id, i) => { const j = js[Math.min(js.length - 1, Math.floor(i * js.length / raros.length))]; const sp = MONSTRUOS[j].spr || j; (DROPS_EQ[sp] || (DROPS_EQ[sp] = [])).push([id, MONSTRUOS[j].mvp ? 5 : 8]); });
  })();
  const TITULO = { armas: 'Tienda de armas', armaduras: 'Tienda de armaduras', sombreros: 'Sombreros y accesorios' };
  let tiendaFiltro = '';
  function tienda(n, kind) {
    const p = asegurar(), lista = STOCK[kind].filter(id => def(id));
    if (!tiendaFiltro || tiendaFiltro === 'vender') { /* todas */ }
    const repintar2 = () => { PANEL.cerrar(); tienda(n, kind); };
    PANEL.abrir({ titulo: `${TITULO[kind]} · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: 'Pagas con tu zeny guardado. Vender te da solo una parte del valor.', cuerpo: c => {
      const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
      const subs = kind === 'armas' ? [...new Set(lista.map(id => def(id).s))] : kind === 'armaduras' ? ['escudo', 'armadura', 'capa', 'zapatos'] : ['sombrero', 'acc'];
      const nombreSub = k => SUB[k] || TIPO[k] || k;
      if (!subs.includes(tiendaFiltro) && tiendaFiltro !== 'vender') tiendaFiltro = subs[0];
      for (const k of [...subs, 'vender']) { const b = document.createElement('button'); b.textContent = k === 'vender' ? 'Vender' : nombreSub(k); if (k === tiendaFiltro) b.className = 'activo'; b.onclick = () => { tiendaFiltro = k; repintar2(); }; tabs.appendChild(b); }
      c.appendChild(tabs);
      const l = document.createElement('div'); l.className = 'lista-inv'; c.appendChild(l);
      if (tiendaFiltro === 'vender') {
        if (!p.inventory.length) l.innerHTML = '<div class="k-txt" style="padding:8px">No llevas nada para vender en la mochila.</div>';
        p.inventory.forEach((it, i) => { if (hechos(it)) { const v = valorVenta(it); fila(l, it, descr(it), [[`Vender ${fmt(v)} z`, () => { p.inventory.splice(i, 1); CUENTA.datos.zeny += v; GUARDADO.guardar(); AUDIO.sfx('ef_coin.wav', 0.8); repintar2(); }]]); } });
        return;
      }
      for (const id of lista.filter(id => (kind === 'armas' ? def(id).s : def(id).t) === tiendaFiltro).sort((a, b) => def(a).p - def(b).p)) {
        const it = nuevo(id), pr = precio(id) * 2, ck = puede(it);   // 0.54: comprar cuesta el doble del valor (vender sigue dando la mitad del valor)
        fila(l, it, descr(it) + (ck.ok ? '' : ' · ✖ ' + ck.motivo), [[`Comprar ${fmt(pr)} z`, () => {
          if (CUENTA.datos.zeny < pr) return aviso('No te alcanza el zeny');
          if (p.inventory.length >= MAX_MOCHILA) return aviso('La mochila está llena');
          CUENTA.datos.zeny -= pr; p.inventory.push(nuevo(id)); GUARDADO.guardar(); AUDIO.sfx('ef_coin.wav', 0.8); repintar2();
        }, CUENTA.datos.zeny < pr]]);
      }
    }, alCerrar: null });
  }

  // ---- Hollegren: refina cualquier pieza equipada ----
  function herrero(n) {
    const p = asegurar();
    const vol = () => { PANEL.cerrar(); herrero(n); };
    PANEL.abrir({ titulo: `Hollegren · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: 'Refino lo que lleves puesto. Hasta +4 es seguro; desde +5 puede fallar y la pieza vuelve a +0.', cuerpo: c => {
      c.classList.add('lista-inv');
      const vistos = [];
      for (const s of SLOTS) {
        const it = p.equipment[s]; if (!it || vistos.includes(it)) continue; vistos.push(it);
        const d = def(it.id), costo = costoRefino(s), maxi = it.r >= MAX_REF || !d.r;
        fila(c, it, d.r ? (maxi ? 'Refinamiento máximo' : `Probabilidad ${Math.round(PROB[it.r] * 100)}% · ${d.t === 'arma' ? '+3% de daño y ATK extra' : '+1 DEF'} por nivel`) : 'No se puede refinar',
          [[maxi ? '—' : `+${it.r + 1} · ${fmt(costo)} z`, () => {
            const ok = refinar(s); if (ok === null) return;
            AUDIO.sfx(ok ? 'bs_refine_success.wav' : 'bs_refine_failed.wav', 0.9); aviso(ok ? '¡Éxito! Brilla con más fuerza.' : '¡El refinamiento falló…', 2.5);
            vol();
          }, maxi || CUENTA.datos.zeny < costo]]);
      }
      if (!vistos.length) c.innerHTML = '<div class="k-txt" style="padding:8px">No llevas nada equipado.</div>';
    }, alCerrar: null });
  }
  function hud() { const b = $('h-eq'); if (b) b.classList.toggle('puntos', false); }
  return { SLOTS, abrir, tienda, herrero, equipar, quitar, asegurar, alCambiarClase, mods, soltar, recibir, recibirCarta, insertar, refinar, costoRefino, quitarRefinoArma,
           nombre, icono, descr, precio, FAMILIA, FAM_INFO, familia, ataqueFis, ataqueMag, puede, piezas, puntaje, planMejor, equiparMejor, planVenta, venderBasura, ventaOn, valiosa, limpieza, atkArma, claveClase, nuevo, sync, STOCK, MAX_MOCHILA, def, hud };
})();
