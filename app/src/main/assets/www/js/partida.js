'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  GUARDAR Y SALIR (0.22)
//  · «Guardar y salir» en la pausa guarda la partida tal cual (héroe, habilidades, objetos, pociones, inventario y
//    árbol de Diablo II, enemigos, jefes, campamentos, misiones, reloj, oro, muertes…) y vuelve al menú.
//  · «Continuar partida» en el menú la retoma donde se dejó. Una partida guardada por ranura, como en Diablo II.
//  · También se guarda sola al minimizar la app y cada minuto, por si el teléfono la cierra.
//  · Al ganar, morir o abandonar, la partida guardada se borra.
//  El estado se serializa como un grafo: se conservan las referencias entre objetos (un enemigo y su campamento,
//  un área y su habilidad…) y los datos fijos del juego (PJ, H, EN, MAPAS…) se guardan como enlace, no como copia.
// ═══════════════════════════════════════════════════════════════════════════
const PARTIDA = (() => {
  const CLAVE = 'wcs_partida', VERSION = 2;   // (0.23) v2: sin los mapas de Warcraft III cambian los índices de MAPAS
  // tablas fijas del juego: lo que apunte a ellas se guarda como «enlace»
  const FIJAS = ['PJ', 'H', 'EN', 'OBJ', 'MAPAS', 'MAPAS_META', 'MAPAS_D2', 'MAPAS_SC', 'FRANQ', 'JEFES', 'ITEMS', 'TIENDAS', 'EVENTOS_MAPA', 'DIFICULTADES', 'MEJORAS', 'SKINS', 'INVOC', 'RAZAS',
    'D2_BASES', 'D2_UNICOS', 'D2_CONJUNTOS', 'D2_ENGARCES', 'D2_AFIJOS', 'D2_AFIJOS_M', 'D2_RAROS', 'D2_POCIONES', 'D2_HECHIZOS', 'D2_CLASES', 'D2_CUBO', 'D2_DIALOGOS', 'ESCENAS'];
  let fijas = null;
  function registro() {
    if (fijas) return fijas;
    fijas = new Map();
    const ver = (o, ruta, prof) => {
      if (!o || typeof o !== 'object' || fijas.has(o) || prof > 4) return;
      fijas.set(o, ruta);
      if (ArrayBuffer.isView(o)) return;
      for (const k of Object.keys(o)) { const v = o[k]; if (v && typeof v === 'object') ver(v, ruta.concat(k), prof + 1); }
    };
    for (const n of FIJAS) { let t; try { t = (0, eval)(n); } catch (e) { continue; } ver(t, [n], 0); }
    // árboles, rocas y edificios del mapa: los que se destruyen siguen siendo los mismos
    return fijas;
  }
  // ── serializar ──
  function serializar(raiz) {
    const fj = registro(), ids = new Map(), nodos = [];
    const objMapa = new Map(MAPA.todos().map((o, i) => [o, i]));
    const enc = v => {
      if (v === null || v === undefined) return v === null ? null : { $u: 1 };
      const t = typeof v;
      if (t === 'number') return Number.isFinite(v) ? v : { $n: String(v) };
      if (t === 'string' || t === 'boolean') return v;
      if (t !== 'object') return { $u: 1 };   // funciones: no se guardan
      if (ids.has(v)) return { $r: ids.get(v) };
      if (objMapa.has(v)) return { $m: objMapa.get(v) };
      if (fj.has(v)) return { $s: fj.get(v) };
      if (typeof Image !== 'undefined' && (v instanceof Image || v instanceof HTMLCanvasElement || v instanceof Node)) return { $u: 1 };
      const id = nodos.length; ids.set(v, id); nodos.push(null);
      let n;
      if (Array.isArray(v)) n = { a: v.map(enc) };
      else if (v instanceof Set) n = { set: [...v].map(enc) };
      else if (v instanceof Map) n = { map: [...v].map(([k, x]) => [enc(k), enc(x)]) };
      else if (ArrayBuffer.isView(v)) n = { ta: v.constructor.name, v: Array.from(v) };
      else { const o = {}; for (const k of Object.keys(v)) { const x = enc(v[k]); if (!(x && x.$u)) o[k] = x; } n = { o }; }
      nodos[id] = n;
      return { $r: id };
    };
    enc(raiz);
    return nodos;
  }
  // ── deserializar ──
  function deserializar(nodos) {
    const objs = MAPA.todos();
    const sal = nodos.map(n => n.a ? [] : n.set ? new Set() : n.map ? new Map() : n.ta ? null : {});
    const dec = v => {
      if (v === null || typeof v !== 'object') return v;
      if ('$r' in v) return sal[v.$r];
      if ('$s' in v) { let o = (0, eval)(v.$s[0]); for (let i = 1; i < v.$s.length; i++) o = o == null ? o : o[v.$s[i]]; return o; }
      if ('$m' in v) return objs[v.$m];
      if ('$n' in v) return Number(v.$n);
      if ('$u' in v) return undefined;
      return v;
    };
    nodos.forEach((n, i) => { if (n.ta) sal[i] = new (window[n.ta] || Float64Array)(n.v); });
    nodos.forEach((n, i) => {
      const o = sal[i];
      if (n.a) for (const x of n.a) o.push(dec(x));
      else if (n.set) for (const x of n.set) o.add(dec(x));
      else if (n.map) for (const [k, x] of n.map) o.set(dec(k), dec(x));
      else if (n.o) for (const k of Object.keys(n.o)) o[k] = dec(n.o[k]);
    });
    return sal[0];
  }
  // ── leer / escribir ──
  function leer() { try { const s = localStorage.getItem(CLAVE); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function hay() { const s = leer(); return !!(s && s.v === VERSION && PJ[s.pj] && MAPAS[s.mapaIdx]); }
  function resumen() { const s = leer(); return s && s.res; }
  function borrar() { try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ } }
  function puede() { return !!(G && !G.fin && G.p && G.p.vida > 0 && !(typeof CINE !== 'undefined' && CINE.activa())); }
  function guardar(silencio) {
    if (!puede()) return false;
    if (silencio === true) { const s = leer(); if (s && s.id !== G.idGuardado) return false; }   // el guardado automático no pisa otra partida guardada
    const modal = G.modal, pausa = G.pausa;
    try {
      G.idGuardado = G.idGuardado || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const ext = {
        templos: typeof D2TEMPLO !== 'undefined' ? D2TEMPLO.lista : null,
        tienda: typeof D2TIENDA !== 'undefined' ? D2TIENDA.estado : null,
        sigId: typeof D2OBJ !== 'undefined' ? D2OBJ.sigId : 1,
        ocultos: MAPA.todos().map((o, i) => o.oculto ? i : -1).filter(i => i >= 0),
      };
      const fx = G.fx, nums = G.nums; G.fx = []; G.nums = [];   // lo puramente visual no hace falta
      const nodos = serializar({ G, ext });
      G.fx = fx; G.nums = nums;
      const t = Math.floor(G.t);
      const s = { v: VERSION, id: G.idGuardado, pj: G.pj, mapaIdx: G.mapaIdx, modo: G.modo, fecha: Date.now(), nodos,
        res: { n: G.p.titulo, look: G.p.look, pj: G.pj, mapa: G.mapa.n, fq: G.mapa.fq, nivel: G.p.nivel, t: String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), kills: G.kills } };
      localStorage.setItem(CLAVE, JSON.stringify(s));
      if (!silencio) UI.anunciar('Partida guardada', G.p.titulo + ' · ' + G.mapa.n);
      return true;
    } catch (e) {
      console.warn('No se pudo guardar la partida', e);
      if (!silencio) UI.anunciar('No se pudo guardar', String(e && e.message || e).slice(0, 80));
      return false;
    } finally { G.modal = modal; G.pausa = pausa; }
  }
  // «Guardar y salir»: guarda y vuelve al menú sin cobrar la partida (se cobra al terminarla)
  function guardarYSalir() {
    if (!guardar('salir')) { UI.anunciar('No se pudo guardar', 'Inténtalo de nuevo'); return false; }
    UI.cerrarModal('pausa');
    AUDIO.musicaJefe(null);
    for (const id of ['d2tienda', 'd2inv', 'd2cubo', 'd2arbol', 'd2stats', 'tienda']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
    UI.menu();
    UI.anunciar('Partida guardada', 'Continúala desde el menú');
    return true;
  }
  // «Continuar partida»
  function continuar() {
    const s = leer(); if (!s || s.v !== VERSION || !PJ[s.pj] || !MAPAS[s.mapaIdx]) { borrar(); return false; }
    AUDIO.init();
    const cineAntes = AJ.cine; AJ.cine = false;   // nada de vídeos ni diálogos de inicio al retomar
    try { nuevaPartida(s.pj, s.mapaIdx, s.modo); } finally { AJ.cine = cineAntes; }
    PERFIL.partidas = Math.max(0, PERFIL.partidas - 1); guardarPerfil();   // no es una partida nueva
    let r;
    try { r = deserializar(s.nodos); } catch (e) { console.warn(e); UI.anunciar('Partida dañada', 'No se pudo cargar'); borrar(); UI.menu(); return false; }
    const ng = r.G, ext = r.ext || {};
    // ventanas que estaban abiertas al guardar: la subida de nivel se vuelve a ofrecer; el resto se cierra
    if (ng.modal === 'subida') ng.colaSubidas = (ng.colaSubidas || 0) + 1;
    ng.modal = null; ng.pausa = false; ng.fin = false; ng.fx = ng.fx || []; ng.nums = ng.nums || [];
    G = ng;
    G.p.inmune = Math.max(G.p.inmune || 0, 2);   // un respiro al volver
    // estado de los módulos que vive fuera de G
    EVENTOS.ponerEstado(G.ev || null);
    if (typeof D2TEMPLO !== 'undefined') D2TEMPLO.lista = ext.templos || [];
    if (typeof D2TIENDA !== 'undefined') D2TIENDA.estado = ext.tienda || null;
    if (typeof D2OBJ !== 'undefined' && ext.sigId) D2OBJ.sigId = ext.sigId;
    const objs = MAPA.todos(); for (const i of ext.ocultos || []) if (objs[i]) MAPA.quitarObjeto(objs[i]);
    ARTE.precargar([...new Set(G.en.map(e => e.lookAct || e.look).concat(G.al.map(a => a.look)).filter(Boolean))]);
    recalcular();
    UI.tema(G.mapa.fq); UI.pantalla(null); UI.botonTienda(null);
    if (G.jefe && G.jefe.vida > 0) { const d = JEFES[G.jefe.jefe] || {}; AUDIO.musicaJefe(G.mapa.fq === 'ragnarok' ? G.mapa.id : G.mapa.fq === 'starcraft' ? 'jefe_sc' : G.mapa.fq === 'diablo' ? (d.final && AUDIO_META.musica['jefe_' + G.mapa.id] ? 'jefe_' + G.mapa.id : 'jefe_d2') : 'jefe_sc'); }
    UI.anunciar('Partida reanudada', G.p.titulo + ' · ' + G.mapa.n + ' · ' + s.res.t);
    return true;
  }
  // al terminar la partida (ganar, morir o abandonar) se borra la guardada, si es esta
  function alTerminar() { const s = leer(); if (s && G && (s.id === G.idGuardado)) borrar(); }
  // guardado automático: al minimizar la app y cada minuto de juego
  let ultAuto = 0;
  function auto(dt) {
    if (!G || G.fin) return;
    ultAuto += dt;
    if (ultAuto >= 60 && !G.modal) { ultAuto = 0; guardar(true); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && puede() && (!G.modal || G.modal === 'pausa')) guardar(true); });
  return { guardar, guardarYSalir, continuar, hay, resumen, borrar, alTerminar, auto, serializar, deserializar };
})();
