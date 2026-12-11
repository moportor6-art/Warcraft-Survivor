'use strict';
// Tu personaje por capas, como en RO: cuerpo de la clase + cabeza (peinado) + arma, recoloreados con las paletas originales.
const PERSONAJE = (() => {
  const D = window.PJ;
  const OFF = window.PJ_EQ ? (D.paletas.push(...window.PJ_EQ.paletas), D.paletas.length - window.PJ_EQ.paletas.length) : 0;   // las paletas de sombreros y escudos se suman a las del personaje
  const OFA = window.PJ_ARM ? (D.paletas.push(...window.PJ_ARM.paletas), D.paletas.length - window.PJ_ARM.paletas.length) : 0;   // 0.15.2: paletas de las armas visibles
  const TRANS = { lordknight: 'knight', highwizard: 'wizard', sniper: 'hunter', highpriest: 'priest', assassincross: 'assassin', whitesmith: 'blacksmith',
                   paladin: 'crusader', professor: 'sage', clown: 'bard', champion: 'monk', stalker: 'rogue', creator: 'alchemist',
                   // 0.36: terceras clases (usan las armas de su clase anterior)
                   runeknight: 'knight', royalguard: 'crusader', ranger: 'hunter', warlock: 'wizard', sorcerer: 'sage', archbishop: 'priest', mechanic: 'blacksmith', guillotine: 'assassin', shadowchaser: 'rogue', minstrel: 'bard', sura: 'monk', genetic: 'alchemist' };   // 0.20: trascendentes de las 2-2
  const BASE = { nombre: 'Novato', sexo: 'm', pelo: 2, colorPelo: 0, colorRopa: -1 };   // -1: ropa con su color original
  // La apariencia es del personaje activo (ro-guardado, 0.10.1); sin personaje elegido, la de por defecto
  const confPj = () => (GUARDADO.pj ? GUARDADO.pj.apariencia : null);
  const grises = {}, pintadas = new Map(), pals = {};
  let falla = false;   // si el navegador no deja leer píxeles (abrir el .html suelto en PC) se usan los sprites ya armados

  function paleta(i) {
    if (!pals[i]) { const b = atob(D.paletas[i]); const a = new Uint8Array(768); for (let k = 0; k < 768; k++) a[k] = b.charCodeAt(k); pals[i] = a; }
    return pals[i];
  }
  // Hoja de una capa pintada con una paleta (se hace una vez y se guarda)
  // 0.19 · Tintes: pinta solo los índices de la paleta que cambian entre variantes (la ropa o el pelo; la piel no), conservando las sombras
  const mascaras = {};
  function mascara(capa, lista) {
    let m = mascaras[capa.img]; if (m) return m;
    m = mascaras[capa.img] = new Uint8Array(256); const b = paleta(capa.pal);
    for (const p of lista || []) { const a = paleta(p); for (let i = 0; i < 256; i++) if (a[i * 3] !== b[i * 3] || a[i * 3 + 1] !== b[i * 3 + 1] || a[i * 3 + 2] !== b[i * 3 + 2]) m[i] = 1; }
    return m;
  }
  const tinteDe = (hex, capa, lista) => /^#[0-9a-f]{6}$/i.test(hex || '') ? { hex, m: mascara(capa, lista) } : null;
  function hoja(capa, pal, tinte) {
    const hd = typeof HD_PJ !== 'undefined' && HD_PJ.has(capa.img) && typeof CALIDAD !== 'undefined' && CALIDAD.activa();   // 0.48: capas ampliadas 2× (Calidad Mejorada)
    const k = (hd ? 'hd|' : '') + capa.img + '|' + pal + (tinte ? '|' + tinte.hex : '');
    let c = pintadas.get(k);
    if (c) return c;
    const ck = (hd ? 'hd|' : '') + capa.img;
    let g = grises[ck];
    if (!g) { g = grises[ck] = new Image(); g.src = (hd ? 'assets/hd/pj/' : 'assets/pj/') + capa.img; }
    if (!g.complete || !g.naturalWidth || falla) return null;
    c = document.createElement('canvas'); c.width = g.naturalWidth; c.height = g.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(g, 0, 0);
    let px;
    try { px = x.getImageData(0, 0, c.width, c.height); } catch (e) { falla = true; return null; }
    const d = px.data, p = paleta(pal), tn = tinte ? parseInt(tinte.hex.slice(1), 16) : 0, tr = tn >> 16, tg = (tn >> 8) & 255, tb = tn & 255;
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i];
      if (!v) { d[i + 3] = 0; continue; }
      d[i] = p[v * 3]; d[i + 1] = p[v * 3 + 1]; d[i + 2] = p[v * 3 + 2]; d[i + 3] = 255;
      if (tinte && tinte.m[v]) { const f = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 105; d[i] = Math.min(255, tr * f) * 0.9 + d[i] * 0.1; d[i + 1] = Math.min(255, tg * f) * 0.9 + d[i + 1] * 0.1; d[i + 2] = Math.min(255, tb * f) * 0.9 + d[i + 2] * 0.1; }
    }
    x.putImageData(px, 0, 0);
    c.k = hd ? 2 : 1;
    pintadas.set(k, c);
    return c;
  }
  const actual = () => confPj() || BASE;
  function capas(clase, c = actual()) {
    const ak = c.armaK && window.PJ_ARM && window.PJ_ARM.capas[c.armaK];   // 0.17.1: arma fija (mercenario)
    return { cuerpo: D.cuerpo[clase + '_' + c.sexo], cabeza: D.cabeza[c.sexo + '_' + c.pelo], arma: (ak && (ak.__o || (ak.__o = Object.assign({}, ak, { pal: ak.pal + OFA })))) || armaVisible(clase, c) || D.arma[clase + '_' + c.sexo] };
  }
  // 0.15.2: el arma equipada se ve en la mano (si la clase tiene sprite de ese tipo); si no, la clásica de la clase
  function armaVisible(clase, c) {
    const pj = GUARDADO.pj, A = window.PJ_ARM;
    if (!A || c !== confPj() || !pj || !pj.equipment || typeof ITEMS_EQ === 'undefined') return null;
    const it = pj.equipment.rightHand, d = it && ITEMS_EQ[it.id];
    if (!d || d.t !== 'arma' || (typeof EQUIPO !== 'undefined' && !EQUIPO.puede(it).ok)) return null;
    const k = A.capas[(TRANS[clase] || clase) + '_' + d.s + '_' + c.sexo];
    if (!k) return null;
    return k.__o || (k.__o = Object.assign({}, k, { pal: k.pal + OFA }));
  }
  // 0.13: sombreros y escudo equipados (solo en tu personaje; la vista previa de crear no los lleva)
  const vwDe = id => (window.VW_CUSTOM && window.VW_CUSTOM[id] !== undefined ? window.VW_CUSTOM[id] : ITEMS_EQ[id].vw);   // 0.33: vista de los ítems custom
  function visibles(clase, c) {
    const out = { sombreros: [], escudo: null }, E2 = window.PJ_EQ, pj = GUARDADO.pj;
    if (!E2 || c !== confPj() || !pj || !pj.equipment || typeof ITEMS_EQ === 'undefined') return out;
    const vistos = [];
    for (const sl of ['headLow', 'headMid', 'headTop']) {
      const it = pj.equipment[sl]; if (!it || vistos.includes(it) || !ITEMS_EQ[it.id] || (typeof EQUIPO !== 'undefined' && !EQUIPO.puede(it).ok)) continue; vistos.push(it);
      const g = E2.sombrero[vwDe(it.id) + '_' + c.sexo]; if (g) out.sombreros.push(g);
    }
    const sh = pj.equipment.leftHand;
    if (sh && ITEMS_EQ[sh.id] && (typeof EQUIPO === 'undefined' || EQUIPO.puede(sh).ok)) out.escudo = E2.escudo[(typeof EQUIPO !== 'undefined' ? EQUIPO.claveClase(clase) : clase) + '_' + vwDe(sh.id) + '_' + c.sexo] || null;
    return out;
  }
  // Dibuja el personaje con los pies en (x, y). Devuelve false si todavía no está listo (entonces se usa el sprite armado).
  function dibujar(ctx, clase, acc, dir, t, x, y, unaVez = false, E = 0.6, c = actual()) {
    const C = capas(clase, c);
    if (!C.cuerpo || !C.cabeza) return false;
    const palC = c.colorRopa >= 0 && C.cuerpo.ropa[c.colorRopa] !== undefined ? C.cuerpo.ropa[c.colorRopa] : C.cuerpo.pal;
    const hc = hoja(C.cuerpo, palC, tinteDe(c.tinteRopa, C.cuerpo, C.cuerpo.ropa)), hh = hoja(C.cabeza, C.cabeza.pelo[c.colorPelo] ?? C.cabeza.pal, tinteDe(c.tintePelo, C.cabeza, C.cabeza.pelo)), ha = C.arma && hoja(C.arma, C.arma.pal);
    if (!hc || !hh) return false;
    const fila = (C.cuerpo.acciones[acc] || C.cuerpo.acciones[0])[dir];
    if (!fila || !fila.length) return true;
    const ms = Math.max(acc === 1 ? 70 : 50, C.cuerpo.ms[acc] || 100);
    let i = Math.floor(t * 1000 / ms);
    i = unaVez ? Math.min(fila.length - 1, i) : i % fila.length;
    // Quieto (0) y sentado (2) no son animaciones en RO: sus 3 cuadros son la cabeza mirando al frente, a la izquierda
    // y a la derecha, y el cliente elige uno. Recorrerlos con el tiempo hacía que la cara se moviera sola.
    if (acc === 0 || acc === 2) i = 0;
    const b = C.cuerpo.cuadros[fila[i]];
    if (!b) return true;
    const pinta = (h, q, dx = 0, dy = 0) => { if (h && q) { const z = h.k || 1; ctx.drawImage(h, q[0] * z, q[1] * z, q[2] * z, q[3] * z, x + (dx - q[4]) * E, y + (dy - q[5]) * E, q[2] * E, q[3] * E); } };
    const deLista = (capa, h) => { if (!capa || !h) return null; const f = (capa.acciones[acc] || [])[dir]; return f && f.length ? capa.cuadros[f[i % f.length]] : null; };
    const qa = ha ? deLista(C.arma, ha) : null, qh = deLista(C.cabeza, hh);
    const detras = dir >= 2 && dir <= 5;   // de espaldas el arma queda detrás del cuerpo
    const vis = visibles(clase, c), hs = vis.escudo ? hoja(vis.escudo, vis.escudo.pal + OFF) : null, qs = hs ? deLista(vis.escudo, hs) : null;
    if (detras) { pinta(ha, qa); }
    if (hs && qs && dir >= 1 && dir <= 4) pinta(hs, qs);   // el escudo va en la mano izquierda: detrás del cuerpo cuando miras hacia ese lado
    pinta(hc, b);
    if (qh) pinta(hh, qh, b[6] - qh[6], b[7] - qh[7]);   // la cabeza se pega al cuello por su anclaje
    for (const g of vis.sombreros) {   // sombreros: abajo, medio y arriba, pegados a la cabeza
      const h2 = hoja(g, g.pal + OFF), q2 = h2 && deLista(g, h2);
      if (q2) pinta(h2, q2, b[6] - q2[6], b[7] - q2[7]);
    }
    if (!detras) pinta(ha, qa);
    if (hs && qs && !(dir >= 1 && dir <= 4)) pinta(hs, qs);
    return true;
  }
  function guardar(nuevo) {
    if (!GUARDADO.pj) return;
    GUARDADO.pj.apariencia = Object.assign({}, BASE, nuevo);
    GUARDADO.guardar();
  }
  const opciones = {
    peinados: Object.keys(D.cabeza).filter(k => k.startsWith('m_')).map(k => +k.slice(2)).sort((a, b) => a - b),
    coloresPelo: 9,
    coloresRopa: clase => D.cuerpo[clase + '_' + actual().sexo].ropa.length,
  };
  return { dibujar, guardar, opciones, visibles, capas, get conf() { return confPj(); }, get actual() { return actual(); }, BASE };
})();
