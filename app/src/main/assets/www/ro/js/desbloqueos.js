'use strict';
// Desbloqueos y arcanas (0.19.0)
//  · Mundos: cada uno se abre al superar otro (o si ya tienes récord en él, para no quitarle nada a un guardado viejo).
//  · Ranuras de personaje 4-6 y 7-9: se abren con los logros acumulados de tu cuenta (una ranura con personaje siempre está abierta).
//  · Arcanas: una por salida, se abren con un logro y dan una ventaja con su precio.
const DESB = (() => {
  const REQ_MUNDO = { prt_sewb4: 'prt_fild08', pay_fild08: 'prt_fild08', gef_fild10: 'pay_fild08', moc_fild17: 'gef_fild10', glast_01: 'moc_fild17', moc_pryd01: 'moc_fild17', pay_dun00: 'pay_fild08', gef_dun00: 'gef_fild10', cmd_fild01: 'pay_fild08' };
  const RANURAS = [[3, 5], [6, 15]];   // [primera ranura que cierra, logros de la cuenta que la abren]: 4-6 con 5, 7-9 con 15
  const ARCANAS = {
    sol:        { nombre: 'I · El Sol',        logro: 'muertes1000', mods: { dano: 0.2, vidaPct: -0.1 },        desc: '+20% daño, −10% vida' },
    luna:       { nombre: 'II · La Luna',      logro: 'nivel60',     mods: { expPct: 0.3, vel: -0.05 },         desc: '+30% exp, −5% movimiento' },
    estrella:   { nombre: 'III · La Estrella', logro: 'mundos_todos',mods: { crit: 0.12, esquiva: 0.05 },       desc: '+12% crítico, +5% esquiva' },
    torre:      { nombre: 'IV · La Torre',     logro: 'mvp10',       mods: { vidaPct: 0.25, vel: -0.08 },       desc: '+25% vida, −8% movimiento' },
    justicia:   { nombre: 'V · La Justicia',   logro: 'clase2',      mods: { reduc: 0.1, aspd: -0.05 },         desc: '+10% reducción de daño, −5% velocidad de ataque' },
    fortuna:    { nombre: 'VI · La Fortuna',   logro: 'muertes100',  mods: { botin: 0.3, zenyPct: 0.2 },        desc: '+30% botín, +20% zeny' },
    emperatriz: { nombre: 'VII · La Emperatriz', logro: 'nivel99',   mods: { area: 0.25, spPct: 0.2 },          desc: '+25% área, +20% SP' },
    muerte:     { nombre: 'XIII · La Muerte',  logro: 'ciclo2',      mods: { dano: 0.35, aspd: 0.15 },          desc: '+35% daño, +15% velocidad de ataque… y el Segador llega 4 min antes', segador: -240 },
  };
  // 0.21: clases extra (salen del Novato como una 1ª clase): se abren con un logro de cualquiera de tus personajes
  const CLASE_REQ = { supernovice: 'nivel30', taekwon: 'muertes1000', soullinker: 'mvp10', ninja: 'mundos_todos', gunslinger: 'ciclo2' };
  const pj = () => GUARDADO.pj;
  const logrado = id => !!(pj() && pj().logros && pj().logros[id]);
  const nombreLogro = id => { const l = LOGROS.L.find(x => x.id === id); return l ? l.nombre : id; };
  const nombreMundo = id => (MUNDOS.find(m => m.id === id) || {}).nombre || id;

  function mundoAbierto(id) {
    const req = REQ_MUNDO[id]; if (!req || !pj()) return true;
    const rec = pj().records || {};
    return !!((rec[req] && rec[req].gano) || rec[id]);
  }
  const requisitoMundo = id => REQ_MUNDO[id] ? 'Supera ' + nombreMundo(REQ_MUNDO[id]) : '';

  function logrosCuenta() {
    const s = new Set();
    for (const p of GUARDADO.datos.characters) if (p && p.logros) for (const k in p.logros) if (p.logros[k]) s.add(k);
    return s.size;
  }
  function ranuraAbierta(i) {
    if (GUARDADO.datos.characters[i]) return true;
    let n = 0; for (const [desde, req] of RANURAS) if (i >= desde && logrosCuenta() < req) n = req;
    return !n;
  }
  function requisitoRanura(i) {
    for (const [desde, req] of RANURAS.slice().reverse()) if (i >= desde) return `Reúne ${req} logros entre tus personajes (${logrosCuenta()}/${req})`;
    return '';
  }

  const logroCuenta = id => GUARDADO.datos.characters.some(p => p && p.logros && p.logros[id]);
  const claseAbierta = k => !CLASE_REQ[k] || logroCuenta(CLASE_REQ[k]);
  const requisitoClase = k => CLASE_REQ[k] ? `Logro «${nombreLogro(CLASE_REQ[k])}» en cualquiera de tus personajes` : '';
  const disponibles = () => Object.keys(ARCANAS).filter(k => logrado(ARCANAS[k].logro));
  function activa() { const k = OPC.datos.arcana; return k && ARCANAS[k] && logrado(ARCANAS[k].logro) ? k : ''; }
  const mods = () => { const k = G && G.arc; return k && ARCANAS[k] ? ARCANAS[k].mods : {}; };
  const segadorAdelanto = () => (G && G.arc && ARCANAS[G.arc] && ARCANAS[G.arc].segador) || 0;

  return { CLASE_REQ, claseAbierta, requisitoClase, REQ_MUNDO, ARCANAS, mundoAbierto, requisitoMundo, ranuraAbierta, requisitoRanura, logrosCuenta, disponibles, activa, mods, segadorAdelanto, nombreLogro, logrado };
})();
