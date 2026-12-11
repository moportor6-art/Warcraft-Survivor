'use strict';
// Progresión entre partidas (se guarda en el teléfono): zeny, mejoras de la Kafra, refinamiento del arma, mascotas y Renacer.
const CUENTA = (() => {
  const BASE = { zeny: 0, mejoras: {}, refino: 0, mascotas: [], mascota: null, renacer: 0, inventario: {} };
  // El progreso es del personaje activo (ro-guardado, 0.10.1): al elegir otro personaje, 'c' pasa a ser el suyo
  let c = GUARDADO.pj ? GUARDADO.pj.cuenta : Object.assign({}, BASE);
  GUARDADO.alElegir(pj => { c = pj.cuenta; });
  const guardar = () => GUARDADO.guardar();

  // Servicios de la Kafra: mejoras permanentes (cada nivel cuesta más)
  const MEJORAS = {
    vida:      { nombre: 'Bendición de vida',    max: 10, base: 300, mods: { vidaPct: 0.05 },  desc: '+5% de vida máxima por nivel.' },
    fuerza:    { nombre: 'Entrenamiento',        max: 10, base: 350, mods: { dano: 0.04 },     desc: '+4% de todo el daño por nivel.' },
    rapidez:   { nombre: 'Agilidad de combate',  max: 10, base: 350, mods: { aspd: 0.03 },     desc: '+3% de velocidad de ataque por nivel.' },
    botas:     { nombre: 'Botas de viaje',       max: 5,  base: 300, mods: { vel: 0.03 },      desc: '+3% de velocidad de movimiento por nivel.' },
    suerte:    { nombre: 'Trébol de la suerte',  max: 5,  base: 400, mods: { crit: 0.01 },     desc: '+1% de crítico por nivel.' },
    iman:      { nombre: 'Bolsa grande',         max: 5,  base: 250, mods: { iman: 0.12 },     desc: '+12% de radio para recoger por nivel.' },
    saber:     { nombre: 'Libro de saber',       max: 10, base: 400, mods: { expPct: 0.06 },   desc: '+6% de experiencia por nivel.' },
    codicia:   { nombre: 'Contrato de Kafra',    max: 5,  base: 500, mods: { zenyPct: 0.1 },   desc: '+10% de zeny por nivel.' },
    cambio:    { nombre: 'Pergamino de cambio',  max: 3,  base: 800, mods: { rerolls: 1 },     desc: 'Cambiar las opciones al subir de nivel: 1 vez más por partida.' },
    yggdrasil: { nombre: 'Hoja de Yggdrasil',    max: 1,  base: 6000, mods: { revivir: 1 },    desc: 'Revives una vez por partida con media vida.' },
  };
  const costo = id => Math.round(MEJORAS[id].base * Math.pow((c.mejoras[id] || 0) + 1, 1.6));
  function comprar(id) {
    const n = c.mejoras[id] || 0, p = costo(id);
    if (n >= MEJORAS[id].max || c.zeny < p) return false;
    c.zeny -= p; c.mejoras[id] = n + 1; guardar(); return true;
  }

  // Refinar el arma (+1 a +10): hasta +4 es seguro; desde +5 puede romperse y vuelve a +0, como en RO
  const PROB = [1, 1, 1, 1, 0.8, 0.6, 0.4, 0.3, 0.2, 0.1];
  // Desde la 0.12 el refinamiento es de la pieza equipada (EQUIPO): aquí quedan la tabla y los atajos que usa la Kafra
  const costoRefino = () => EQUIPO.costoRefino('rightHand');
  function refinar() { return EQUIPO.refinar('rightHand'); }

  // Mascotas: te acompañan y dan bonos (solo una a la vez)
  const MASCOTAS = {
    poring:        { nombre: 'Poring',            precio: 1500, mods: { luk: 3, iman: 0.2 }, desc: '+3 SUE, +20% radio para recoger' },
    lunatic:       { nombre: 'Lunatic',           precio: 2000, mods: { crit: 0.03 },        desc: '+3% de crítico' },
    spore:         { nombre: 'Spore',             precio: 2500, mods: { vit: 4 },            desc: '+4 VIT' },
    smokie:        { nombre: 'Smokie',            precio: 3000, mods: { agi: 3, vel: 0.05 }, desc: '+3 AGI, +5% movimiento' },
    savage:        { nombre: 'Savage Babe',       precio: 3500, mods: { str: 4 },            desc: '+4 FUE' },
    desert_wolf_b: { nombre: 'Baby Desert Wolf',  precio: 5000, mods: { dano: 0.08 },        desc: '+8% de todo el daño' },
  };
  function adoptar(id) {
    if (c.mascotas.includes(id) || c.zeny < MASCOTAS[id].precio) return false;
    c.zeny -= MASCOTAS[id].precio; c.mascotas.push(id); c.mascota = id; guardar(); return true;
  }
  function llevar(id) { c.mascota = c.mascota === id ? null : id; guardar(); }

  // Renacer: con 3 mundos superados. Las mejoras y el refinamiento vuelven a 0; a cambio, bonos para siempre
  // y la 2ª clase pasa a ser su clase trascendente (Lord Knight, High Wizard…). Hasta 3 veces.
  const MUNDOS_PARA_RENACER = 3;
  const puedeRenacer = () => c.renacer < 3 && MUNDOS.filter(m => (leerRecords()[m.id] || {}).gano).length >= MUNDOS_PARA_RENACER;
  function renacer() {
    if (!puedeRenacer()) return false;
    c.renacer++; c.mejoras = {}; c.refino = 0; EQUIPO.quitarRefinoArma(); guardar(); return true;
  }

  // Bonos de la cuenta para la partida
  function mods() {
    const m = {};
    const sumar = (o, k = 1) => { for (const x in o) m[x] = (m[x] || 0) + o[x] * k; };
    for (const id in c.mejoras) sumar(MEJORAS[id].mods, c.mejoras[id]);
    if (c.mascota && MASCOTAS[c.mascota]) sumar(MASCOTAS[c.mascota].mods);
    if (c.renacer) sumar({ vidaPct: 0.25, dano: 0.1, expPct: 0.1 }, c.renacer);
    return m;
  }
  function ganar(z) { c.zeny += Math.round(z); guardar(); }

  return { MEJORAS, MASCOTAS, PROB, costo, comprar, refinar, costoRefino, adoptar, llevar, renacer, puedeRenacer, MUNDOS_PARA_RENACER,
           mods, ganar, get datos() { return c; } };
})();
