'use strict';
// Guardado por personaje (0.10.1): 9 ranuras, almacén compartido y respaldo. Clave 'ro-guardado'.
// Cada personaje guarda su apariencia, su progreso (zeny, mejoras Kafra, refinamiento, mascotas, Renacer), récords,
// clase meta y Auto. Los campos de nivel base/Job, atributos, habilidades y equipo quedan listos para las 0.10.5-0.13.
const GUARDADO = (() => {
  const CLAVE = 'ro-guardado', RANURAS = 9, VERSION = 10;
  const vacio = () => ({ version: VERSION, characters: new Array(RANURAS).fill(null), sharedStorage: [], settings: {}, activo: -1 });
  const leerJSON = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function nuevoPersonaje(apariencia, extra = {}) {
    return Object.assign({
      id: nuevoId(), created: Date.now(),
      apariencia: Object.assign({ nombre: 'Novato', sexo: 'm', pelo: 2, colorPelo: 0, colorRopa: -1 }, apariencia),
      cuenta: { zeny: 0, mejoras: {}, refino: 0, mascotas: [], mascota: null, renacer: 0, inventario: {} },
      records: {}, meta: '', auto: false, repartir: 'auto',
      // para las versiones que siguen (nivel permanente, Status, Skill, equipo)
      class: 'novice', baseLevel: 1, jobLevel: 1, exp: 0, jobExp: 0,
      stats: { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }, statPoints: 0, skills: {}, skillPoints: 0,
      equipment: { rightHand: null, leftHand: null, armor: null, garment: null, shoes: null, accessory1: null, accessory2: null, headTop: null, headMid: null, headLow: null },
      inventory: [], cartas: {}, location: 'prontera', logros: {}, contadores: {},
    }, extra);
  }
  // Completa lo que falte (guardados de versiones anteriores o importados a medias)
  const CLASES_VALIDAS = c => typeof c === 'string' && (typeof CLASES === 'undefined' || !!CLASES[c]);   // CLASES (datos.js) se carga después de este archivo
  function normalizar(d) {
    const o = Object.assign(vacio(), d || {});
    const lista = Array.isArray(o.characters) ? o.characters.slice(0, RANURAS) : [];
    while (lista.length < RANURAS) lista.push(null);
    o.characters = lista.map(p => {
      if (!p || typeof p !== 'object') return null;
      const base = nuevoPersonaje(p.apariencia);
      const r = Object.assign(base, p);
      r.apariencia = Object.assign(base.apariencia, p.apariencia || {});
      r.cuenta = Object.assign({ zeny: 0, mejoras: {}, refino: 0, mascotas: [], mascota: null, renacer: 0, inventario: {} }, p.cuenta || {});
      r.records = p.records || {}; r.logros = (p.logros && typeof p.logros === 'object') ? p.logros : {}; r.contadores = (p.contadores && typeof p.contadores === 'object') ? p.contadores : {};
      r.equipment = Object.assign(base.equipment, p.equipment || {}); r.inventory = Array.isArray(p.inventory) ? p.inventory : []; r.cartas = (p.cartas && typeof p.cartas === 'object') ? p.cartas : {};
      r.stats = Object.assign({ str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }, p.stats || {});
      r.baseLevel = Math.max(1, Math.min(99, +r.baseLevel || 1)); r.exp = Math.max(0, +r.exp || 0); r.statPoints = Math.max(0, +r.statPoints || 0);
      r.jobLevel = Math.max(1, Math.min(70, +r.jobLevel || 1)); r.jobExp = Math.max(0, +r.jobExp || 0); r.skillPoints = Math.max(0, +r.skillPoints || 0); r.skills = (r.skills && typeof r.skills === 'object') ? r.skills : {};
      if (!CLASES_VALIDAS(r.class)) r.class = 'novice';
      return r;
    });
    if (!(o.activo >= 0 && o.characters[o.activo])) o.activo = -1;
    o.version = VERSION;
    return o;
  }
  // Migración desde la 0.9: el personaje y la cuenta de antes pasan a la ranura 1 (las claves viejas no se borran)
  function migrar() {
    const pj = leerJSON('ro-pj'), cuenta = leerJSON('ro-cuenta');
    let recs = leerJSON('ro-records') || {};
    if (!recs.prt_fild08) { const viejo = leerJSON('ro-record'); if (viejo) recs.prt_fild08 = viejo; }
    if (!pj && !cuenta && !Object.keys(recs).length) return null;
    let o = {};
    try { o = JSON.parse(localStorage.getItem('ro-opciones') || '{}'); } catch (e) { o = {}; }
    const d = vacio();
    d.characters[0] = nuevoPersonaje(pj || {}, { records: recs, meta: o.meta || '', auto: !!o.auto });
    if (cuenta) Object.assign(d.characters[0].cuenta, cuenta);
    d.migrado = Date.now();
    return d;
  }

  let d = leerJSON(CLAVE);
  if (d) { try { localStorage.setItem(CLAVE + '-respaldo', JSON.stringify(d)); } catch (e) { /* nada */ } }   // copia de la versión anterior, por si algo sale mal
  d = normalizar(d || migrar());
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* nada */ } }
  guardar();

  const avisos = [];
  function elegir(i) {
    if (!d.characters[i]) return false;
    d.activo = i; guardar();
    for (const f of avisos) f(d.characters[i]);
    return true;
  }
  function crear(i, apariencia) {
    if (i < 0 || i >= RANURAS || d.characters[i]) return false;
    d.characters[i] = nuevoPersonaje(apariencia); guardar();
    return true;
  }
  function borrar(i) {
    if (!d.characters[i]) return false;
    d.characters[i] = null;
    if (d.activo === i) d.activo = -1;
    guardar(); return true;
  }
  // Respaldo: texto JSON con todo (los 9 personajes y el almacén)
  const exportar = () => JSON.stringify({ juego: 'Ragnarok Survivor', exportado: new Date().toISOString(), guardado: d }, null, 1);
  function importar(texto) {
    let o;
    try { o = JSON.parse(texto); } catch (e) { return 'El archivo no es un guardado válido.'; }
    const g = o && (o.guardado || o);
    if (!g || !Array.isArray(g.characters)) return 'El archivo no es un guardado de Ragnarok Survivor.';
    try { localStorage.setItem(CLAVE + '-respaldo', JSON.stringify(d)); } catch (e) { /* nada */ }
    d = normalizar(g); d.activo = -1; guardar();
    return null;
  }

  return {
    RANURAS, guardar, elegir, crear, borrar, exportar, importar, nuevoPersonaje,
    alElegir: f => avisos.push(f),
    get datos() { return d; },
    get pj() { return d.activo >= 0 ? d.characters[d.activo] : null; },
    get activo() { return d.activo; },
  };
})();
