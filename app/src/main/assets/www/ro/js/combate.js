'use strict';
// Combate de RO (0.14): elementos, tamaño, raza y DEF/MDEF de los monstruos (rAthena, js/combate-datos.js), penalización por tamaño del arma,
// estados alterados del jugador (con curas), flechas con elemento y monstruos de ataque a distancia.
const COMBATE = (() => {
  // ---- Elementos: tabla de nivel 1 de RO (ataque × defensa), en %; los niveles altos se acentúan ----
  const EL = ['Neutral', 'Water', 'Earth', 'Fire', 'Wind', 'Poison', 'Holy', 'Dark', 'Ghost', 'Undead'];
  const NOM_EL = { Neutral: 'Neutro', Water: 'Agua', Earth: 'Tierra', Fire: 'Fuego', Wind: 'Viento', Poison: 'Veneno', Holy: 'Sagrado', Dark: 'Sombra', Ghost: 'Fantasma', Undead: 'No-muerto' };
  const TABLA = {
    Neutral: [100, 100, 100, 100, 100, 100, 100, 100, 70, 100],
    Water:   [100, 25, 100, 150, 50, 100, 75, 100, 100, 100],
    Earth:   [100, 100, 25, 50, 150, 125, 75, 100, 100, 100],
    Fire:    [100, 50, 150, 25, 100, 100, 75, 100, 100, 125],
    Wind:    [100, 150, 50, 100, 25, 100, 75, 100, 100, 100],
    Poison:  [100, 100, 125, 125, 125, 0, 75, 50, 100, 50],
    Holy:    [100, 100, 100, 100, 100, 100, 0, 125, 100, 150],
    Dark:    [100, 100, 100, 100, 100, 50, 125, 0, 100, 0],
    Ghost:   [70, 100, 100, 100, 100, 100, 75, 125, 150, 100],
    Undead:  [100, 100, 100, 100, 100, 50, 100, 100, 100, 0],
  };
  function porElemento(atk, def, nivel) {
    const b = (TABLA[atk] || TABLA.Neutral)[Math.max(0, EL.indexOf(def))] / 100, n = Math.max(1, nivel || 1) - 1;
    return b < 1 ? Math.max(0, 1 - (1 - b) * (1 + n * 0.25)) : b > 1 ? 1 + (b - 1) * (1 + n * 0.35) : 1;
  }
  const ELEM_HAB = { firebolt: 'Fire', coldbolt: 'Water', firewall: 'Fire', stormgust: 'Water', meteor: 'Fire', vermilion: 'Wind', luz: 'Holy', ruwach: 'Holy', magnus: 'Holy',
                     sanctuary: 'Holy', blitz: 'Wind', claymore: 'Fire', landmine: 'Earth', envenenar: 'Poison', venomdust: 'Poison', piedra: 'Earth' };
  const elementoHab = id => ELEM_HAB[id] || 'Neutral';
  const DEF = { Neutral: 1, d: 0 };
  const ro = e => MOB_RO[e.spr] || { e: 'Neutral', l: 1, t: 'Medium', r: 'Formless', d: 0, m: 0, a: 1 };
  const NOM_RAZA = { Formless: 'Amorfo', Undead: 'No-muerto', Brute: 'Bestia', Plant: 'Planta', Insect: 'Insecto', Fish: 'Pez', Demon: 'Demonio', Demihuman: 'Humanoide', Angel: 'Ángel', Dragon: 'Dragón' };
  const NOM_TAM = { Small: 'Pequeño', Medium: 'Mediano', Large: 'Grande' };
  const info = e => { const r = ro(e); return `${NOM_EL[r.e] || r.e} ${r.l} · ${NOM_RAZA[r.r] || r.r} · ${NOM_TAM[r.t] || r.t}`; };

  // ---- Tamaño: cada tipo de arma pega distinto según el tamaño del monstruo (RO pre-renewal: pequeño/mediano/grande, %) ----
  const TAM_ARMA = { Dagger: [100, 75, 50], '1hSword': [75, 100, 75], '2hSword': [75, 75, 100], '1hSpear': [75, 75, 100], '2hSpear': [75, 75, 100], '1hAxe': [50, 75, 100], '2hAxe': [50, 75, 100],
                     Mace: [75, 100, 100], Staff: [100, 100, 100], '2hStaff': [100, 100, 100], Bow: [100, 100, 75], Katar: [75, 100, 75], Knuckle: [100, 100, 75], Book: [100, 100, 50],
                     Whip: [75, 100, 50], Musical: [75, 100, 75] };
  const TAM_IDX = { Small: 0, Medium: 1, Large: 2 };
  const armaActiva = () => (typeof EQUIPO !== 'undefined' ? EQUIPO.piezas().find(i => ITEMS_EQ[i.id].t === 'arma') : null);

  // Multiplicador total de un golpe (elemento, tamaño del arma, raza, tamaño, DEF del monstruo). rel = lo que hizo el elemento.
  function golpe(e, fis, ef) {
    const r = ro(e), D = G.D, m = D.mod || {};
    if (G.P.est && G.P.est.ceguera > 0 && Math.random() < 0.3) return { fallo: true };
    const rel = porElemento(ef.el || 'Neutral', r.e, r.l);
    let mult = rel * (typeof MUNDO !== 'undefined' ? MUNDO.modElem(ef.el) : 1);   // 0.25: hora, clima y elemento del mapa
    if (fis) {
      const w = armaActiva(), t = w && TAM_ARMA[ITEMS_EQ[w.id].s];
      if (t) mult *= t[TAM_IDX[r.t] || 1] / 100;
      mult *= 1 - Math.min(0.7, r.d * 0.006);
    } else mult *= 1 - Math.min(0.7, r.m * 0.004);
    mult *= 1 + (m['atk_' + (ef.el || 'Neutral')] || 0) + ((e.m.jefe || e.m.mvp) ? (m.jefe || 0) : 0);   // 0.51: daño del elemento propio y contra jefes
    mult *= 1 + (m['raza_' + r.r] || 0) + (m['tam_' + r.t] || 0) + (m['ele_' + r.e] || 0);
    return { mult, rel };
  }

  // ---- Estados alterados del jugador ----
  const ESTADOS = {
    veneno:    { nombre: 'Veneno', dur: 12, color: '#b36bff', res: 'vit' },
    aturdir:   { nombre: 'Aturdido', dur: 1.5, color: '#ffd84a', res: 'vit' },
    congelar:  { nombre: 'Congelado', dur: 2.5, color: '#7fd8ff', res: 'vit' },
    silencio:  { nombre: 'Silencio', dur: 6, color: '#cfcfcf', res: 'int' },
    maldicion: { nombre: 'Maldición', dur: 8, color: '#8a4fd0', res: 'int' },
    ceguera:   { nombre: 'Ceguera', dur: 8, color: '#9aa0b0', res: 'int' },
  };
  // Qué estados provocan los monstruos (inspirado en sus habilidades de RO) y con qué probabilidad por golpe
  const MOB_EST = {
    poison_spore: [['veneno', 0.3]], poporing: [['veneno', 0.15]], scorpion: [['veneno', 0.2]], golden_bug: [['veneno', 0.2]], horn: [['veneno', 0.1]],
    savage: [['aturdir', 0.08]], bigfoot: [['aturdir', 0.08]], high_orc: [['aturdir', 0.1]], ork_warrior: [['aturdir', 0.08]], ork_hero: [['aturdir', 0.15]], eddga: [['aturdir', 0.15]], osiris: [['aturdir', 0.1]],
    condor: [['ceguera', 0.12]], rocker: [['ceguera', 0.08]], wraith: [['ceguera', 0.1], ['maldicion', 0.12]], phreeoni: [['ceguera', 0.1]],
    ghoul: [['maldicion', 0.15]], mummy: [['maldicion', 0.15]], evil_druid: [['maldicion', 0.2], ['silencio', 0.15]], dark_lord: [['maldicion', 0.25], ['congelar', 0.1]],
    raydric: [['silencio', 0.1]], khalitzburg: [['silencio', 0.1]], bloody_knight: [['congelar', 0.1]], moonlight: [['congelar', 0.08]], baphomet: [['aturdir', 0.12]],
  };
  const est = () => (G.P.est || (G.P.est = {}));
  function infligir(tipo, prob, dur, mvp) {
    const E = ESTADOS[tipo], a = G.D.a; if (!E || G.fin) return false;
    const res = Math.min(mvp ? 0.5 : 0.8, (a[E.res] || 0) / 100 + a.luk / 200);
    if (Math.random() >= prob * (1 - res)) return false;
    const s = est(); s[tipo] = Math.max(s[tipo] || 0, dur || E.dur);
    G.textos.push({ x: G.P.x, y: G.P.y - 56, v: '¡' + E.nombre + '!', t: 1.1, hab: true, estado: E.color });
    return true;
  }
  function alGolpear(e) {   // un monstruo te acertó: puede dejarte un estado
    const l = MOB_EST[e.spr]; if (!l) return;
    for (const [t, p] of l) if (infligir(t, p * (e.m.jefe ? 1.3 : 1))) break;
  }
  function curar(lista) {
    const s = est(); let n = 0;
    for (const t of lista) if (s[t] > 0) { delete s[t]; n++; }
    return n;
  }
  function actualizar(dt) {   // cada cuadro: veneno, temporizadores
    const P = G.P, s = P.est; if (!s) return;
    for (const t in s) { s[t] -= dt; if (s[t] <= 0) delete s[t]; }
    if (s.veneno > 0 && P.vida > 1) P.vida = Math.max(1, P.vida - G.D.vidaMax * 0.015 * dt);   // como en RO: el veneno no mata
  }
  const inmovil = () => { const s = G.P.est; return !!s && (s.aturdir > 0 || s.congelar > 0); };
  const silenciado = () => { const s = G.P.est; return !!s && s.silencio > 0; };
  const factorVel = () => { const s = G.P.est; return s && s.maldicion > 0 ? 0.7 : 1; };
  function hudTxt() {
    const s = G.P.est || {}, l = [];
    for (const t in s) if (s[t] > 0) l.push(`<span style="color:${ESTADOS[t].color}">${ESTADOS[t].nombre} ${Math.ceil(s[t])}</span>`);
    const a = flechaActiva();
    if (usaArco()) l.push(`<span style="color:#ffe9a0">Flechas ${a ? a.n : 0}</span>`);
    if (typeof MUNDO !== 'undefined') { const w = MUNDO.hudTxt(); if (w) l.push(w); }
    return l.join(' · ');
  }

  // ---- Flechas: las habilidades de arco gastan 1 flecha cada 4 disparos; sin flechas pegan la mitad ----
  const FLECHAS = { flecha: ['Neutral', 25], flecha_plata: ['Holy', 30], flecha_fuego: ['Fire', 30], flecha_acero: ['Neutral', 35], flecha_cristal: ['Water', 30],
                    flecha_viento: ['Wind', 30], flecha_piedra: ['Earth', 30], flecha_veneno: ['Poison', 30] };
  const HAB_FLECHA = ['doble', 'lluvia', 'carga'];
  const esFlecha = id => HAB_FLECHA.includes(id);
  const bolsa = () => CUENTA.datos.inventario || (CUENTA.datos.inventario = {});
  function flechaActiva() {
    const b = bolsa(); let id = CUENTA.datos.flecha;
    if (!id || !FLECHAS[id] || !(b[id] > 0)) id = Object.keys(FLECHAS).find(k => b[k] > 0);   // si se acabó la elegida, usa otra
    return id ? { id, n: b[id], el: FLECHAS[id][0], mult: 1 + FLECHAS[id][1] * 0.004 } : null;
  }
  const usaArco = () => { const w = armaActiva(); return !!w && ITEMS_EQ[w.id].s === 'Bow'; };
  function municion(id) {   // para usarHabilidad: null si no es habilidad de flechas o no llevas arco
    if (!esFlecha(id) || !usaArco()) return null;
    const a = flechaActiva();
    if (a) return { mult: a.mult, el: a.el };
    if ((G.sinFlechas || 0) <= G.t) { G.sinFlechas = G.t + 8; G.textos.push({ x: G.P.x, y: G.P.y - 50, v: 'Sin flechas', t: 1.2, miss: true }); }
    return { mult: 0.5, el: 'Neutral' };
  }
  function alUsar(id) { if (esFlecha(id) && usaArco()) gastarFlecha(); }
  function asegurar() {   // primera vez con un arco: un carcaj de flechas de regalo
    const c = CUENTA.datos;
    if (usaArco() && !c.flechasDadas) { c.flechasDadas = true; bolsa().flecha = (bolsa().flecha || 0) + 300; GUARDADO.guardar(); }
  }
  function gastarFlecha() {
    G.disparos = (G.disparos || 0) + 1; if (G.disparos % 4) return;
    const a = flechaActiva(); if (!a) return;
    bolsa()[a.id]--; if (!bolsa()[a.id]) GUARDADO.guardar();
  }

  // ---- Monstruos de ataque a distancia (arqueros y magos) ----
  const RANGO = { orc_archer: { rango: 300, cd: 1.7, mag: false, k: 1.0, color: '#d9c27a' }, evil_druid: { rango: 330, cd: 2.2, mag: true, k: 1.2, color: '#b36bff' },
                  dark_lord: { rango: 380, cd: 2.4, mag: true, k: 0.9, color: '#6a2fb0' },
                  // 0.46: rango real de rAthena (celdas) → píxeles ≈ celdas × 19 × 0.6; arqueros con flecha, el resto con proyectil mágico
                  goblin_archer: { rango: 280, cd: 1.8, mag: false, k: 1.0, color: '#d9c27a' }, kobold_archer: { rango: 280, cd: 1.7, mag: false, k: 1.0, color: '#d9c27a' },
                  raydric_archer: { rango: 300, cd: 1.6, mag: false, k: 1.1, color: '#c9b27a' }, wootan_shooter: { rango: 310, cd: 2.0, mag: false, k: 1.0, color: '#d9a27a', est: ['aturdir', 0.1] },
                  stone_shooter: { rango: 310, cd: 2.2, mag: false, k: 1.2, color: '#9a8a7a', est: ['aturdir', 0.15] }, gargoyle: { rango: 290, cd: 1.9, mag: false, k: 1.0, color: '#8aa0d0' },
                  penomena: { rango: 220, cd: 2.0, mag: true, k: 0.9, color: '#9a5ad0', est: ['veneno', 0.3] }, evil_cloud_hermit: { rango: 330, cd: 2.4, mag: true, k: 1.0, color: '#b0b0c8' },
                  // 0.47: resto de los de rango de rAthena
                  mandragora: { rango: 140, cd: 2.0, mag: true, k: 0.9, color: '#7ac05a' }, hydra: { rango: 220, cd: 2.2, mag: true, k: 0.9, color: '#5aa0d0', est: ['veneno', 0.15] },
                  rotar_zairo: { rango: 330, cd: 1.8, mag: false, k: 1.0, color: '#aac0e8' }, cruiser: { rango: 240, cd: 2.0, mag: false, k: 1.0, color: '#c0c0c8' },
                  mole: { rango: 290, cd: 2.0, mag: false, k: 1.0, color: '#b09a7a' }, megalith: { rango: 300, cd: 2.4, mag: false, k: 1.3, color: '#a0a0a0', est: ['aturdir', 0.1] },
                  antique_firelock: { rango: 340, cd: 2.2, mag: false, k: 1.3, color: '#e0d090' }, live_peach_tree: { rango: 230, cd: 2.2, mag: false, k: 1.0, color: '#e0a0a0' },
                  parasite: { rango: 260, cd: 2.0, mag: true, k: 0.9, color: '#c070b0', est: ['veneno', 0.2] }, drosera: { rango: 230, cd: 2.0, mag: false, k: 1.0, color: '#80c060' },
                  kavac: { rango: 290, cd: 1.8, mag: false, k: 1.2, color: '#a0c0f0' }, gazeti: { rango: 340, cd: 2.2, mag: true, k: 1.1, color: '#6ab0f0' },
                  beholder: { rango: 200, cd: 2.2, mag: true, k: 1.2, color: '#c0a070' }, seeker: { rango: 200, cd: 2.2, mag: true, k: 1.2, color: '#a080d0' },
                  nepenthes: { rango: 230, cd: 2.2, mag: true, k: 1.0, color: '#9060c0', est: ['veneno', 0.25] }, ragged_zombie: { rango: 290, cd: 2.2, mag: false, k: 1.2, color: '#a0b090' } };
  const rango = e => RANGO[e.spr] || null;
  function disparar(e, rg) {
    const P = G.P, a = Math.atan2(P.y - e.y, P.x - e.x), v = rg.mag ? 230 : 320;
    (G.proyMon || (G.proyMon = [])).push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.6, dano: e.dano * rg.k, mag: rg.mag, flecha: !rg.mag, color: rg.color, r: rg.mag ? 7 : 3, e, est: rg.est });
    AUDIO.sfx(AUDIO.sonidoDe(e.spr, 2), 0.4, 'monstruo');
  }
  function proyectiles(dt) {
    avisosAct(dt);
    const l = G.proyMon; if (!l || !l.length) return;
    const P = G.P;
    for (const p of l) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
      if (p.t > 0 && Math.hypot(P.x - p.x, P.y - 12 - p.y) < 18 + p.r) { herirJugador(p.dano, p.e, p.mag ? 'mag' : 'fis'); if (p.est) infligir(p.est[0], p.est[1], undefined, true); p.t = 0; if (p.mag) efecto('coldbolt', P.x, P.y, 0.5); }
    }
    G.proyMon = l.filter(p => p.t > 0);
  }

  // ---- Ataques de MVP (0.14.2): cada uno avisa con un círculo o una línea roja en el suelo y pega después; se puede esquivar caminando ----
  const A = (tipo, o) => Object.assign({ tipo, cd: 8, k: 1.3, dem: 1.1 }, o);
  const ATQ = {
    baphomet: [A('meteoros', { nom: 'Meteor Storm', n: 4, r: 70, k: 1.6, mag: true, fx: 'meteor1', esc: 0.7, son: 'wizard_meteor.wav', cd: 9, dem: 1.3 }),
               A('orbes', { nom: 'Dark Strike', n: 10, k: 0.9, mag: true, color: '#6a2fb0', est: ['maldicion', 0.4], cd: 7 }),
               A('invocar', { nom: 'Invocación', n: 3, cd: 14 })],
    golden_bug: [A('anillo', { nom: 'Magnetic Earth', r: 150, k: 1.3, fx: 'earthhit', esc: 1.3, son: 'ef_thunderstorm.wav', est: ['aturdir', 0.5] }),
                 A('orbes', { nom: 'Spark Shower', n: 8, k: 0.7, color: '#e8c23a', est: ['ceguera', 0.3], cd: 7 }),
                 A('invocar', { nom: 'Invocación', n: 3, cd: 14 })],
    moonlight: [A('carga', { nom: 'Lunar Dash', k: 1.3, cd: 7 }),
                A('anillo', { nom: 'Frost Moon', r: 140, k: 1.2, mag: true, fx: 'icecrash', esc: 1, son: 'ef_icearrow.wav', est: ['maldicion', 0.6] }),
                A('invocar', { nom: 'Invocación', n: 3, cd: 14 })],
    eddga: [A('carga', { nom: 'Tiger Charge', k: 1.6, est: ['aturdir', 0.3], cd: 7 }),
            A('anillo', { nom: 'Roar', r: 180, k: 1.0, fx: 'earthhit', esc: 1.4, son: 'ef_bash.wav', est: ['aturdir', 0.7] }),
            A('meteoros', { nom: 'Fire Pillar', n: 3, r: 60, k: 1.4, mag: true, fx: 'firehit2', esc: 1.2, son: 'ef_firewall.wav' })],
    orc_lord: [A('anillo', { nom: 'Earthquake', r: 200, k: 1.5, fx: 'earthhit', esc: 1.7, son: 'ef_bash.wav', est: ['aturdir', 0.5], dem: 1.3 }),
               A('carga', { nom: 'Orc Rush', k: 1.5, cd: 7 }),
               A('invocar', { nom: 'Orc Warriors', n: 4, cd: 14 })],
    ork_hero: [A('anillo', { nom: 'Magnum Break', r: 160, k: 1.7, fx: 'firehit1', esc: 1.4, son: 'ef_magnumbreak.wav' }),
               A('carga', { nom: 'Bash Charge', k: 1.8, cd: 7 }),
               A('anillo', { nom: 'Roar', r: 220, k: 0.8, fx: 'earthhit', esc: 1.8, son: 'ef_bash.wav', est: ['aturdir', 0.6], cd: 10, dem: 1.4 })],
    osiris: [A('orbes', { nom: 'Curse Bolt', n: 6, k: 1.0, mag: true, color: '#8a4fd0', est: ['maldicion', 0.6], cd: 7 }),
             A('meteoros', { nom: 'Sand Storm', n: 3, r: 90, k: 1.1, fx: 'windhit', esc: 1.4, son: 'ef_thunderstorm.wav', est: ['ceguera', 0.6] }),
             A('invocar', { nom: 'Mummies', n: 3, cd: 14 })],
    phreeoni: [A('carga', { nom: 'Blind Dash', k: 1.5, est: ['ceguera', 0.5], cd: 7 }),
               A('meteoros', { nom: 'Poison Cloud', n: 3, r: 100, k: 0.8, fx: 'venomdust', esc: 1.1, son: 'assasin_venomdust.wav', est: ['veneno', 0.8] }),
               A('anillo', { nom: 'Wind Burst', r: 170, k: 1.2, fx: 'windhit', esc: 1.6, son: 'ef_thunderstorm.wav' })],
    pharaoh: [A('meteoros', { nom: 'Sand Storm', n: 4, r: 90, k: 1.2, fx: 'windhit1', esc: 1.5, son: 'ef_thunderstorm.wav', est: ['ceguera', 0.6] }),
              A('orbes', { nom: 'Curse Bolt', n: 8, k: 1.0, mag: true, color: '#8a4fd0', est: ['maldicion', 0.6], cd: 7 }),
              A('anillo', { nom: 'Pharaoh Wrath', r: 190, k: 1.6, mag: true, fx: 'earthhit', esc: 1.6, son: 'ef_bash.wav', est: ['aturdir', 0.5], dem: 1.3, cd: 10 }),
              A('invocar', { nom: 'Mummies', n: 4, cd: 14 })],
    doppelganger: [A('carga', { nom: 'Shadow Dash', k: 1.6, est: ['ceguera', 0.4], cd: 6 }),
                   A('orbes', { nom: 'Dark Orbs', n: 10, k: 0.9, mag: true, color: '#5a2a8a', est: ['silencio', 0.4], cd: 7 }),
                   A('anillo', { nom: 'Doppel Slash', r: 170, k: 1.5, fx: 'firehit1', esc: 1.3, son: 'ef_magnumbreak.wav' }),
                   A('invocar', { nom: 'Illusiones', n: 3, cd: 14 })],
    dracula: [A('meteoros', { nom: 'Blood Rain', n: 5, r: 75, k: 1.5, mag: true, fx: 'firehit2', esc: 1.2, son: 'ef_firewall.wav', cd: 9, dem: 1.2 }),
              A('orbes', { nom: 'Vampire Bats', n: 12, k: 0.8, mag: true, color: '#7a1a3a', est: ['maldicion', 0.5], cd: 7 }),
              A('carga', { nom: 'Night Charge', k: 1.7, est: ['aturdir', 0.3], cd: 7 }),
              A('invocar', { nom: 'Bats', n: 4, cd: 14 })],
    drake: [A('carga', { nom: 'Ghost Charge', k: 1.5, cd: 6 }),
            A('meteoros', { nom: 'Spectral Cannon', n: 4, r: 70, k: 1.3, fx: 'firehit2', esc: 1.1, son: 'ef_firewall.wav', dem: 1.1 }),
            A('anillo', { nom: 'Pirate Wave', r: 180, k: 1.2, fx: 'earthhit', esc: 1.5, son: 'ef_bash.wav', est: ['aturdir', 0.4], cd: 9 }),
            A('invocar', { nom: 'Tripulación', n: 4, cd: 14 })],
    dark_lord: [A('meteoros', { nom: 'Meteor Storm', n: 5, r: 70, k: 1.7, mag: true, fx: 'meteor1', esc: 0.7, son: 'wizard_meteor.wav', cd: 9, dem: 1.3 }),
                A('anillo', { nom: 'Hell Judgment', r: 230, k: 2.0, mag: true, fx: 'lord', esc: 0.55, son: 'ef_thunderstorm.wav', est: ['silencio', 0.5], dem: 1.5, cd: 11 }),
                A('orbes', { nom: 'Curse', n: 12, k: 0.9, mag: true, color: '#6a2fb0', est: ['maldicion', 0.5], cd: 7 }),
                A('invocar', { nom: 'Dark Illusion', n: 4, cd: 15 })],
  };

  // 0.45: ataques de monstruos normales, tomados de mob_skill_db de rAthena (solo los de estado ataque/persecución con daño o estado).
  // Mismo sistema que los MVP (aviso rojo en el suelo, se esquiva caminando) pero con enfriamientos largos y solo cerca de ti.
  const NAT = (tipo, o) => A(tipo, Object.assign({ cd: 11, k: 1.1, dem: 1.0 }, o));
  const VENENO = NAT('meteoros', { nom: 'Poison', n: 1, r: 48, k: 0.8, fx: 'poison_mist', esc: 0.8, son: 'assasin_venomdust.wav', est: ['veneno', 0.2], cd: 12 });
  const GUARD = NAT('guardia', { nom: 'Auto Guard', cd: 14 }), CLOAK = NAT('ocultar', { nom: 'Cloaking', cd: 12 });   // 0.51: habilidades de defensa de monstruo
  Object.assign(ATQ, {
    mavka: [NAT('meteoros', { nom: 'Earth Spike', n: 3, r: 45, k: 1.3, mag: true, fx: 'earthhit', esc: 0.8 }), NAT('anillo', { nom: 'Ground Attack', r: 75, k: 1.1, fx: 'earthhit', esc: 0.8 }), NAT('anillo', { nom: 'Silence Attack', r: 70, k: 0.9, fx: 'spell', esc: 0.7, est: ['silencio', 0.5] }), NAT('curar', { nom: 'Heal', cd: 10 })],
    violy: [NAT('meteoros', { nom: 'Dark Strike', n: 4, r: 55, k: 1.3, mag: true, fx: 'firepillar', esc: 0.7, son: 'ef_firewall.wav' }), NAT('orbes', { nom: 'Dark Breath', n: 8, k: 1.0, mag: true, color: '#5a2a8a', cd: 10 }), NAT('meteoros', { nom: 'Curse Attack', n: 2, r: 50, k: 1.1, mag: true, fx: 'spell', esc: 0.7, est: ['maldicion', 0.5] }), NAT('meteoros', { nom: 'Lex Divina', n: 1, r: 60, k: 0.8, mag: true, fx: 'holyhit', esc: 0.8, est: ['silencio', 0.6] })],
    dimik: [NAT('carga', { nom: 'Piercing Attack', k: 1.4, cd: 10 }), GUARD, NAT('anillo', { nom: 'Combo Attack', r: 70, k: 1.2, fx: 'firehit1', esc: 0.7 }), NAT('anillo', { nom: 'Wind Attack', r: 80, k: 1.0, fx: 'windhit', esc: 0.8 })],
    dark_priest: [NAT('orbes', { nom: 'Dark Strike', n: 8, k: 1.0, mag: true, color: '#5a2a8a', est: ['maldicion', 0.4], cd: 10 }), NAT('meteoros', { nom: 'Lord of Vermilion', n: 4, r: 55, k: 1.3, mag: true, fx: 'thunderstorm', esc: 0.6, son: 'ef_thunderstorm.wav' }), NAT('curar', { nom: 'Heal', cd: 12 })],
    strouf: [NAT('meteoros', { nom: 'Lightning Bolt', n: 2, r: 42, k: 1.2, mag: true, fx: 'lightning', esc: 0.8, son: 'ef_thunderstorm.wav' }), NAT('meteoros', { nom: 'Frost Diver', n: 1, r: 50, k: 1.0, mag: true, fx: 'icecrash', esc: 0.8, son: 'ef_icearrow.wav', est: ['congelar', 0.5] })],
    anubis: [NAT('meteoros', { nom: 'Jupitel Thunder', n: 3, r: 40, k: 1.3, mag: true, fx: 'thunderstorm', esc: 0.6, son: 'ef_thunderstorm.wav' }), NAT('carga', { nom: 'Sonic Blow', k: 1.4, cd: 12 }), NAT('curar', { nom: 'Heal' })],
    merman: [NAT('carga', { nom: 'Pierce', k: 1.2, cd: 10 }), NAT('meteoros', { nom: 'Water Attack', n: 1, r: 50, k: 1.0, fx: 'icecrash', esc: 0.7 })],
    wraith: [NAT('orbes', { nom: 'Curse', n: 6, k: 0.8, mag: true, color: '#8a4fd0', est: ['maldicion', 0.4], cd: 12 }), NAT('meteoros', { nom: 'Blind', n: 1, r: 55, k: 0.7, mag: true, fx: 'spell', esc: 0.7, est: ['ceguera', 0.6] })],
    deviling: [NAT('meteoros', { nom: 'Dark Strike', n: 3, r: 50, k: 1.3, mag: true, fx: 'firepillar', esc: 0.7, son: 'ef_firewall.wav' }), NAT('invocar', { nom: 'Invocación', n: 2, cd: 16 })],
    angeling: [NAT('meteoros', { nom: 'Holy Attack', n: 2, r: 50, k: 1.1, mag: true, fx: 'holyhit', esc: 0.8 }), NAT('curar', { nom: 'Heal', cd: 9 }), NAT('invocar', { nom: 'Invocación', n: 2, cd: 16 })],
    raydric: [NAT('anillo', { nom: 'Magnum Break', r: 95, k: 1.3, fx: 'firehit1', esc: 0.9, son: 'ef_magnumbreak.wav' })],
    khalitzburg: [NAT('anillo', { nom: 'Splash Attack', r: 85, k: 1.2, fx: 'earthhit', esc: 0.9, son: 'ef_bash.wav', est: ['aturdir', 0.4] })],
    marc: [NAT('anillo', { nom: 'Stun Attack', r: 75, k: 1.1, fx: 'icecrash', esc: 0.8, est: ['aturdir', 0.5] })],
    munak: [NAT('anillo', { nom: 'Stun Attack', r: 75, k: 1.1, fx: 'earthhit', esc: 0.8, est: ['aturdir', 0.5] })],
    golem: [NAT('anillo', { nom: 'Stun Attack', r: 85, k: 1.2, fx: 'crashearth', esc: 0.7, est: ['aturdir', 0.5] }), GUARD],
    bigfoot: [NAT('anillo', { nom: 'Ground Attack', r: 75, k: 1.1, fx: 'earthhit', esc: 0.8, est: ['aturdir', 0.3] })],
    horn: [NAT('anillo', { nom: 'Ground Attack', r: 65, k: 1.0, fx: 'earthhit', esc: 0.7 })],
    muka: [NAT('anillo', { nom: 'Splash Attack', r: 70, k: 1.0, fx: 'earthhit', esc: 0.7 })],
    hode: [NAT('anillo', { nom: 'Ground Attack', r: 70, k: 1.1, fx: 'earthhit', esc: 0.7 }), CLOAK],
    requiem: [NAT('anillo', { nom: 'Stun Attack', r: 70, k: 1.0, fx: 'earthhit', esc: 0.7, est: ['aturdir', 0.4] })],
    isis: [NAT('carga', { nom: 'Critical Slash', k: 1.4, cd: 10 })],
    pasana: [NAT('carga', { nom: 'Bash', k: 1.5, cd: 10 }), NAT('anillo', { nom: 'Combo Attack', r: 70, k: 1.2, fx: 'firehit1', esc: 0.7 })],
    mummy: [NAT('carga', { nom: 'Combo Attack', k: 1.2, cd: 11 })],
    matyr: [NAT('carga', { nom: 'Sonic Blow', k: 1.4, cd: 10 })],
    ghoul: [VENENO], zombie: [VENENO], zombie_prisoner: [VENENO], poporing: [VENENO], scorpion: [VENENO], tarou: [VENENO],
    geographer: [NAT('curar', { nom: 'Heal', cd: 10 })],
    sand_man: [NAT('anillo', { nom: 'Sprinkle Sand', r: 80, k: 0.7, fx: 'windhit', esc: 0.8, est: ['ceguera', 0.6] }), CLOAK],
    giearth: [NAT('anillo', { nom: 'Sprinkle Sand', r: 80, k: 0.8, fx: 'windhit', esc: 0.8, est: ['ceguera', 0.6] })],
  });
  ATQ.frilldora = [NAT('carga', { nom: 'Back Stab', k: 1.3, cd: 10 }), CLOAK]; if (ATQ.doppelganger) ATQ.doppelganger.push(GUARD);   // 0.51
  const avisos = () => G.avisos || (G.avisos = []);
  function pega(x, y, r, dano, a) {   // el golpe cae: pega si sigues dentro del círculo
    const P = G.P; if (G.fin || Math.hypot(P.x - x, P.y - y) > r + 8) return;
    herirJugador(dano, null, a.mag ? 'mag' : 'fis');
    if (a.est) infligir(a.est[0], a.est[1], undefined, true);
  }
  function lanzar(e, a) {
    const P = G.P, dano = e.dano * a.k * (e.m.mvp ? 1 : 0.6);   // 0.50: los normales pegan al 60%
    G.textos.push({ x: e.x, y: e.y - e.m.tam - 34, v: a.nom + '!!', t: 1.5, hab: true });
    if (a.tipo === 'meteoros' || a.tipo === 'anillo') {
      const puntos = a.tipo === 'anillo' ? [[e.x, e.y]] : Array.from({ length: a.n }, (_, i) => i ? [P.x + azarMvp(-150, 150), P.y + azarMvp(-110, 110)] : [P.x, P.y]);
      puntos.forEach(([x, y], i) => avisos().push({ x, y, r: a.r, t: a.dem + i * 0.15, d: a.dem + i * 0.15, fn: () => {
        if (a.fx) efecto(a.fx, x, y, a.esc || 1); if (a.son && i === 0) AUDIO.sfx(a.son, 0.7);
        pega(x, y, a.r, dano, a);
      } }));
    } else if (a.tipo === 'orbes') {
      const base = Math.random() * 6.28, mag = !!a.mag;
      for (let i = 0; i < a.n; i++) {
        const an = base + i * 6.2832 / a.n, v = mag ? 200 : 230;
        (G.proyMon || (G.proyMon = [])).push({ x: e.x, y: e.y - 14, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 2.4, dano, mag, flecha: false, color: a.color, r: 7, e: null, est: a.est });
      }
      AUDIO.sfx('wizard_stormgust.wav', 0.5);
    } else if (a.tipo === 'carga') {
      const an = Math.atan2(P.y - e.y, P.x - e.x), L = 420;
      avisos().push({ linea: true, x: e.x, y: e.y, x2: e.x + Math.cos(an) * L, y2: e.y + Math.sin(an) * L, w: e.m.tam * 1.6, t: 0.9, d: 0.9, fn: () => {
        e.cvx = Math.cos(an) * 480; e.cvy = Math.sin(an) * 480; e.mvCargaT = 0.6; e.cargaA = a; AUDIO.sfx('charge.wav', 0.6);
      } });
    } else if (a.tipo === 'guardia') {   // 0.51: Auto Guard: bloquea casi todo el daño unos segundos
      e.guardiaT = 3.5; efecto('safetywall', e.x, e.y, 0.6); AUDIO.sfx('_heal_effect.wav', 0.3);
    } else if (a.tipo === 'ocultar') {   // 0.51: Cloaking: invisible mientras no estés cerca; el golpe lo revela
      e.cloakT = 6; efecto('pneuma1', e.x, e.y, 0.4);
    } else if (a.tipo === 'curar') {   // 0.45: cura a los monstruos de alrededor (Heal)
      for (const o of G.enemigos) if (o.vida > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 170) { o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * 0.2); efecto('recovery', o.x, o.y, 0.4); }
      AUDIO.sfx('_heal_effect.wav', 0.4);
    } else if (a.tipo === 'invocar') {
      const ids = [...new Set(G.mundo.oleadas.flatMap(o => o.ids))].filter(id => MONSTRUOS[id] && !MONSTRUOS[id].jefe);
      for (let i = 0; i < a.n && ids.length; i++) {
        const m = crearMonstruo(ids[Math.floor(Math.random() * ids.length)]);
        if (m) { const an = Math.random() * 6.28; m.x = e.x + Math.cos(an) * 60; m.y = e.y + Math.sin(an) * 60; if (!MAPA.libre(m.x, m.y)) { m.x = e.x; m.y = e.y; } efecto('recovery', m.x, m.y, 0.4); }
      }
    }
  }
  const azarMvp = (a, b) => a + Math.random() * (b - a);
  function mvp(e, dt) {   // devuelve true mientras el MVP embiste (el bucle principal no lo mueve)
    const L = ATQ[e.spr]; if (!L || G.fin) return false;
    const P = G.P;
    if (e.mvCargaT > 0) {
      e.mvCargaT -= dt; MAPA.mover(e, e.cvx * dt, e.cvy * dt);
      if (Math.hypot(P.x - e.x, P.y - e.y) < e.m.tam + 16 && !e.cargaGolpe) { e.cargaGolpe = true; pega(P.x, P.y, 4, e.dano * e.cargaA.k * (e.m.mvp ? 1 : 0.6), e.cargaA); }
      if (e.mvCargaT <= 0) e.cargaGolpe = false;
      return true;
    }
    if (e.guardiaT > 0) e.guardiaT -= dt;
    if (e.cloakT > 0) { e.cloakT -= dt; if (Math.hypot(P.x - e.x, P.y - e.y) < 90) e.cloakT = 0; }   // 0.51: se revela al acercarse
    const normal = !e.m.mvp;   // 0.45: los normales solo atacan cerca y sin llenar la pantalla de avisos
    if (Math.hypot(P.x - e.x, P.y - e.y) > (normal ? 420 : 650)) return false;
    e.cdA = (e.cdA === undefined ? (normal ? 4 + Math.random() * 6 : 3 + Math.random() * 3) : e.cdA) - dt;
    if (e.cdA > 0) return false;
    const a = L[Math.floor(Math.random() * L.length)], defensa = a.tipo === 'guardia' || a.tipo === 'ocultar';
    if (normal && !defensa && ((G.avisos || []).length > 6 || (G.natT || 0) > G.t)) { e.cdA = 0.6 + Math.random() * 0.6; return false; }   // 0.50: tope global de ataques de monstruos normales (1 cada 1.1 s)
    if (normal && !defensa) G.natT = G.t + 1.1;
    e.cdA = a.cd * (normal ? 1.4 : 1) * (0.85 + Math.random() * 0.3) / (1 + 0.1 * (G.ciclo || 0));
    lanzar(e, a);
    return false;
  }
  function avisosAct(dt) {
    const l = G.avisos; if (!l || !l.length) return;
    for (const a of l) { a.t -= dt; if (a.t <= 0) a.fn(); }
    G.avisos = l.filter(a => a.t > 0);
  }

  return { mvp, lanzar, ATQ, avisosAct, golpe, elementoHab, info, ro, infligir, alGolpear, curar, actualizar, inmovil, silenciado, factorVel, hudTxt, ESTADOS, FLECHAS, esFlecha, flechaActiva, gastarFlecha,
           rango, disparar, proyectiles, municion, alUsar, asegurar, usaArco, NOM_EL, NOM_RAZA, NOM_TAM, porElemento, TAM_ARMA, MOB_EST, RANGO };
})();
