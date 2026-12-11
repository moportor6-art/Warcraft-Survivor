'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  MAPA: los mapas originales horneados de StarCraft (starcraft-datos.js), Diablo II (diablo-mapas-datos.js) y, desde la 0.24,
//  Ragnarok Online (ragnarok-datos.js, sus losetas y hojas de objetos están en ro/assets/mapas/<id>/).
//  Suelo por losetas, rejilla de paso (acantilados, agua, árboles, edificios) y campo de flujo
//  para que los enemigos rodeen los obstáculos.
//  Coordenadas del juego: x = (wx - izquierda) · G ; y = (arriba - wy) · G · sen(56°)
// ═══════════════════════════════════════════════════════════════════════════
const MAPA = (() => {
  const G0 = 0.275;                      // píxeles del juego por unidad de Warcraft III (igual que los sprites)
  let G = G0, SC = false, RO = false;    // StarCraft, Diablo II y Ragnarok: px del juego por px del mapa (sin perspectiva)
  const SINP = Math.sin(56 * Math.PI / 180);
  const META = typeof MAPAS_META !== 'undefined' ? MAPAS_META : {};
  let M = null, rej = null, gw = 0, gh = 0, cw = 1, ch = 1, ancho = 0, alto = 0, comp = null;
  let flujo = null, fw = 0, fh = 0, flujoT = 0;
  let objs = [], cubos = new Map(), imgsObj = new Map(), idMapa = null;
  const losetas = new Map();

  function hay(id) { return !!META[id]; }
  function cargar(id) {
    M = META[id] || null; idMapa = id;
    losetas.clear();
    if (!M) return false;
    RO = !!M.ro; SC = !!M.sc || RO; G = SC ? M.g : G0;
    gw = M.gw; gh = M.gh;
    if (SC) { cw = ch = M.cel * G; ancho = M.ancho * G; alto = M.alto * G; }
    else { cw = 32 * G; ch = 32 * G * SINP; ancho = M.ancho * G; alto = M.alto * G * SINP; }
    const bin = atob(M.rejilla);
    rej = new Uint8Array(gw * gh);
    // fila 0 = arriba (la rejilla original empieza abajo)
    // rejilla proyectada (0.6+): ya viene en coordenadas de pantalla, con la altura del terreno; la antigua venía al revés
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; if (bin.charCodeAt(i >> 3) >> (i & 7) & 1) rej[(M.proyectada ? y : gh - 1 - y) * gw + x] = 1; }
    componentes();
    // árboles, rocas y edificios recortados del suelo: se dibujan ordenados con los personajes
    objs = []; cubos = new Map(); imgsObj = new Map();
    if (RO && M.objetosRO) {   // (0.24) Ragnarok: [hoja, x en la hoja, y, ancho, alto, x en el mapa, y, base]
      for (const q of M.objetosRO) {
        const o = { obj: true, ro: q, x: (q[5] + q[3] / 2) * G, y: q[7] * G, x0: q[5] * G, y0: q[6] * G, w: q[3] * G, h: q[4] * G };
        objs.push(o);
        const c = Math.floor(o.x / 256) + ',' + Math.floor(o.y / 256);
        (cubos.get(c) || cubos.set(c, []).get(c)).push(o);
      }
    } else if (M.objetos) {
      const t = M.objetos.tipos, p = M.objetos.pos;
      for (let i = 0; i < p.length; i += 4) {
        const o = { obj: true, t: p[i], x: p[i + 1] * G, y: p[i + 2] * G, s: p[i + 3] || 1 };
        const [w, h, ox, oy] = t[o.t], k = SC ? G * o.s : 0.5 * o.s;   // los recortes están a 0.55 px/unidad → 0.275 en el juego (StarCraft: 1 px = G)
        o.x0 = o.x - ox * k; o.y0 = o.y - oy * k; o.w = w * k; o.h = h * k;
        objs.push(o);
        const c = Math.floor(o.x / 256) + ',' + Math.floor(o.y / 256);
        (cubos.get(c) || cubos.set(c, []).get(c)).push(o);
      }
    }
    // campo de flujo: celdas de 2×2
    fw = Math.ceil(gw / 2); fh = Math.ceil(gh / 2);
    flujo = new Int32Array(fw * fh);
    return true;
  }
  // Componente conexa más grande (para empezar y para que los enemigos aparezcan donde se puede llegar)
  function componentes() {
    comp = new Int32Array(gw * gh).fill(-1);
    let mejor = -1, mejorN = 0, id = 0;
    const cola = new Int32Array(gw * gh);
    for (let s = 0; s < gw * gh; s++) {
      if (rej[s] || comp[s] >= 0) continue;
      let a = 0, b = 0; cola[b++] = s; comp[s] = id;
      while (a < b) {
        const c = cola[a++], x = c % gw, y = (c / gw) | 0;
        if (x > 0 && !rej[c - 1] && comp[c - 1] < 0) { comp[c - 1] = id; cola[b++] = c - 1; }
        if (x < gw - 1 && !rej[c + 1] && comp[c + 1] < 0) { comp[c + 1] = id; cola[b++] = c + 1; }
        if (y > 0 && !rej[c - gw] && comp[c - gw] < 0) { comp[c - gw] = id; cola[b++] = c - gw; }
        if (y < gh - 1 && !rej[c + gw] && comp[c + gw] < 0) { comp[c + gw] = id; cola[b++] = c + gw; }
      }
      if (b > mejorN) { mejorN = b; mejor = id; }
      id++;
    }
    M.principal = mejor;
  }
  const celda = (x, y) => { const cx = Math.floor(x / cw), cy = Math.floor(y / ch); return cx < 0 || cy < 0 || cx >= gw || cy >= gh ? -1 : cy * gw + cx; };
  function bloqueado(x, y) { if (!M) return false; const c = celda(x, y); return c < 0 || rej[c] === 1; }
  function alcanzable(x, y) { if (!M) return true; const c = celda(x, y); return c >= 0 && !rej[c] && comp[c] === M.principal; }
  // Libre con un margen (radio r) alrededor
  function libre(x, y, r) { if (!M) return true; return !bloqueado(x, y) && !bloqueado(x - r, y) && !bloqueado(x + r, y) && !bloqueado(x, y - r * 0.8) && !bloqueado(x, y + r * 0.8); }
  // Mueve deslizando por los bordes de los obstáculos
  function mover(e, dx, dy, r) {
    if (!M) { e.x += dx; e.y += dy; return; }
    r = Math.min(r || 8, 10);
    if (libre(e.x + dx, e.y, r)) e.x += dx;
    if (libre(e.x, e.y + dy, r)) e.y += dy;
    if (bloqueado(e.x, e.y)) desatascar(e);
  }
  function desatascar(e) {
    for (let rr = 4; rr < 200; rr += 4) for (let a = 0; a < 6.28; a += 0.6) { const x = e.x + Math.cos(a) * rr, y = e.y + Math.sin(a) * rr; if (alcanzable(x, y)) { e.x = x; e.y = y; return; } }
  }
  function inicio() {
    if (!M) return [0, 0];
    let x = SC ? M.inicio[0] * G : (M.inicio[0] - M.left) * G, y = SC ? M.inicio[1] * G : (M.top - M.inicio[1]) * G * SINP;
    if (!alcanzable(x, y) || !libre(x, y, 20)) {   // el punto de inicio del mapa no sirve: el claro más cercano al centro
      let mejor = null, md = 1e18;
      for (let cy = 4; cy < gh - 4; cy += 2) for (let cx = 4; cx < gw - 4; cx += 2) {
        const px = (cx + 0.5) * cw, py = (cy + 0.5) * ch;
        if (!alcanzable(px, py) || !libre(px, py, 40)) continue;
        const d = (px - ancho / 2) ** 2 + (py - alto / 2) ** 2;
        if (d < md) { md = d; mejor = [px, py]; }
      }
      if (mejor) [x, y] = mejor;
    }
    return [x, y];
  }
  // Punto donde aparece un enemigo: en un anillo alrededor del jugador y alcanzable
  function puntoAparicion(px, py, R) {
    if (!M) { const a = Math.random() * 6.283; return [px + Math.cos(a) * R, py + Math.sin(a) * R]; }
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * 6.283, rr = R * (0.85 + Math.random() * 0.35);
      const x = px + Math.cos(a) * rr, y = py + Math.sin(a) * rr * 0.85;
      if (alcanzable(x, y)) return [x, y];
    }
    for (let i = 0; i < 24; i++) {   // más cerca si no cabe
      const a = Math.random() * 6.283, rr = R * (0.4 + Math.random() * 0.4);
      const x = px + Math.cos(a) * rr, y = py + Math.sin(a) * rr;
      if (alcanzable(x, y)) return [x, y];
    }
    return null;
  }
  // Campo de flujo desde el jugador (BFS sobre celdas de 2×2)
  function actualizarFlujo(px, py, dt) {
    if (!M) return;
    flujoT -= dt;
    if (flujoT > 0) return;
    flujoT = 0.35;
    flujo.fill(-1);
    const fx = Math.floor(px / (cw * 2)), fy = Math.floor(py / (ch * 2));
    if (fx < 0 || fy < 0 || fx >= fw || fy >= fh) return;
    const libreF = (x, y) => { const a = (y * 2) * gw + x * 2; return !rej[a] || (x * 2 + 1 < gw && !rej[a + 1]) || (y * 2 + 1 < gh && !rej[a + gw]); };
    const cola = new Int32Array(fw * fh);
    let a = 0, b = 0;
    const s = fy * fw + fx; flujo[s] = 0; cola[b++] = s;
    const lim = 140;   // no hace falta más allá de la pantalla
    while (a < b) {
      const c = cola[a++], x = c % fw, y = (c / fw) | 0, d = flujo[c];
      if (d > lim) break;
      if (x > 0 && flujo[c - 1] < 0 && libreF(x - 1, y)) { flujo[c - 1] = d + 1; cola[b++] = c - 1; }
      if (x < fw - 1 && flujo[c + 1] < 0 && libreF(x + 1, y)) { flujo[c + 1] = d + 1; cola[b++] = c + 1; }
      if (y > 0 && flujo[c - fw] < 0 && libreF(x, y - 1)) { flujo[c - fw] = d + 1; cola[b++] = c - fw; }
      if (y < fh - 1 && flujo[c + fw] < 0 && libreF(x, y + 1)) { flujo[c + fw] = d + 1; cola[b++] = c + fw; }
    }
  }
  // Dirección hacia el jugador siguiendo el flujo (o null si no hay camino conocido)
  const VEC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function direccion(x, y) {
    if (!M) return null;
    const fx = Math.floor(x / (cw * 2)), fy = Math.floor(y / (ch * 2));
    if (fx < 0 || fy < 0 || fx >= fw || fy >= fh) return null;
    const d0 = flujo[fy * fw + fx];
    if (d0 <= 1) return null;   // muy cerca o sin camino: ir directo
    let mejor = null, md = d0;
    for (const [vx, vy] of VEC) {
      const nx = fx + vx, ny = fy + vy;
      if (nx < 0 || ny < 0 || nx >= fw || ny >= fh) continue;
      const d = flujo[ny * fw + nx];
      if (d >= 0 && d < md) { md = d; mejor = [vx, vy]; }
    }
    if (!mejor) return null;
    const tx = (fx + mejor[0] + 0.5) * cw * 2 - x, ty = (fy + mejor[1] + 0.5) * ch * 2 - y, l = Math.hypot(tx, ty) || 1;
    return [tx / l, ty / l];
  }
  // Suelo: dibuja las losetas visibles (se cargan cuando hacen falta y se sueltan las lejanas)
  function dibujarSuelo(ctx, x0, y0, w, h, id) {
    if (!M) return false;
    const esc = G / M.k, T = M.T * esc;
    const i0 = Math.max(0, Math.floor(x0 / T)), i1 = Math.min(M.nx - 1, Math.floor((x0 + w) / T));
    const j0 = Math.max(0, Math.floor(y0 / T)), j1 = Math.min(M.ny - 1, Math.floor((y0 + h) / T));
    ctx.fillStyle = '#000'; ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    if (SC && !M.hd && !RO) ctx.imageSmoothingEnabled = false;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = i + '_' + j;
      let im = losetas.get(k);
      if (!im) { im = new Image(); im.decoding = 'async'; im.src = (RO ? 'ro/assets/mapas/' + M.src : 'assets/mapas/' + id) + '/' + k + '.webp'; im.uso = 0; losetas.set(k, im); }
      im.uso = performance.now();
      if (im.complete && im.naturalWidth) ctx.drawImage(im, i * T, j * T, T + 0.6, T + 0.6);
    }
    if (SC && !M.hd) ctx.imageSmoothingEnabled = true;
    // también precarga el anillo de alrededor y suelta lo que lleva mucho sin verse
    if (losetas.size > 40) {
      const ahora = performance.now();
      for (const [k, im] of losetas) if (ahora - im.uso > 8000) { im.src = ''; losetas.delete(k); }
    }
    return true;
  }
  // Objetos (árboles, edificios…) que se ven en un rectángulo; los de abajo pueden subir hasta 260 px
  function objetos(x0, y0, w, h, lista) {
    if (!M || !objs.length) return lista;
    for (let cy = Math.floor(y0 / 256); cy <= Math.floor((y0 + h + 260) / 256); cy++) for (let cx = Math.floor((x0 - 150) / 256); cx <= Math.floor((x0 + w + 150) / 256); cx++) {
      const l = cubos.get(cx + ',' + cy); if (!l) continue;
      for (const o of l) if (!o.oculto && o.x0 < x0 + w && o.x0 + o.w > x0 && o.y0 < y0 + h && o.y0 + o.h > y0) lista.push(o);
    }
    return lista;
  }
  function dibujarObjeto(ctx, o, alfa) {
    if (o.ro) {   // (0.24) Ragnarok: el objeto es un trozo de una de sus hojas
      const q = o.ro; let im = imgsObj.get('h' + q[0]);
      if (!im) { im = new Image(); im.decoding = 'async'; im.src = 'ro/assets/mapas/' + M.src + '/h' + q[0] + '.webp'; imgsObj.set('h' + q[0], im); }
      if (!im.complete || !im.naturalWidth) return;
      if (alfa != null && alfa < 1) ctx.globalAlpha = alfa;
      ctx.drawImage(im, q[1], q[2], q[3], q[4], o.x0, o.y0, o.w, o.h);
      if (alfa != null && alfa < 1) ctx.globalAlpha = 1;
      return;
    }
    let im = imgsObj.get(o.t);
    if (!im) { im = new Image(); im.decoding = 'async'; im.src = 'assets/mapas/' + idMapa + '/o' + o.t + '.webp'; imgsObj.set(o.t, im); }
    if (!im.complete || !im.naturalWidth) return;
    if (SC && !M.hd) ctx.imageSmoothingEnabled = false;
    if (alfa != null && alfa < 1) { ctx.globalAlpha = alfa; ctx.drawImage(im, o.x0, o.y0, o.w, o.h); ctx.globalAlpha = 1; }
    else ctx.drawImage(im, o.x0, o.y0, o.w, o.h);
    if (SC && !M.hd) ctx.imageSmoothingEnabled = true;
  }
  function limites() { return M ? [0, 0, ancho, alto] : null; }
  // El objeto (edificio, árbol…) más cercano a un punto (para enlazar las unidades del mapa con su dibujo)
  function objetoCerca(x, y, r) {
    let mejor = null, md = r * r;
    for (let cy = Math.floor((y - r) / 256); cy <= Math.floor((y + r) / 256); cy++) for (let cx = Math.floor((x - r) / 256); cx <= Math.floor((x + r) / 256); cx++) {
      const l = cubos.get(cx + ',' + cy); if (!l) continue;
      for (const o of l) { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < md) { md = d; mejor = o; } }
    }
    return mejor;
  }
  // Un edificio destruido deja de dibujarse y libera su suelo
  function quitarObjeto(o) {
    o.oculto = true;
    if (!M) return;
    const x0 = Math.floor((o.x - o.w * 0.32) / cw), x1 = Math.floor((o.x + o.w * 0.32) / cw), y0 = Math.floor((o.y - o.h * 0.25) / ch), y1 = Math.floor((o.y + o.h * 0.05) / ch);
    for (let y = Math.max(1, y0); y <= Math.min(gh - 2, y1); y++) for (let x = Math.max(1, x0); x <= Math.min(gw - 2, x1); x++) rej[y * gw + x] = 0;
  }
  const unidades = () => (M && M.unidades) || [];
  // (0.21) minimapa horneado: assets/mapas/<id>/mini.webp cubre todas las losetas (nx·T × ny·T)
  function mini() {
    if (!M) return null;
    if (RO) return { id: idMapa, src: 'ro/assets/ui/minimapas/' + M.src + '.webp', w: ancho, h: alto, ancho, alto };
    const e = G / M.k; return { id: idMapa, src: 'assets/mapas/' + idMapa + '/mini.webp', w: M.nx * M.T * e, h: M.ny * M.T * e, ancho, alto };
  }
  return { todos: () => objs, mini, objetoCerca, quitarObjeto, unidades, objetos, dibujarObjeto, hay, cargar, bloqueado, alcanzable, libre, mover, inicio, puntoAparicion, actualizarFlujo, direccion, dibujarSuelo, limites, desatascar, get activo() { return !!M; }, get sc() { return SC && !RO; }, get ro() { return RO; }, get d2() { return !!(M && M.d2); }, get G() { return G; } };
})();
