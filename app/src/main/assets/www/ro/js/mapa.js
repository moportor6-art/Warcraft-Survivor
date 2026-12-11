'use strict';
// Mapa real (generado con tools/hacer_mapa.py): suelo en mosaicos, objetos con profundidad, colisión y caminos.
const MAPA = (() => {
  let M = null, id = null, col = null, hojas = [];
  const mosaicos = new Map();   // "i_j" -> imagen ya decodificada
  // Todo el mapa (suelo y hojas de objetos) se carga y se decodifica UNA vez al entrar, con pantalla de carga.
  // Antes se cargaba a pedazos mientras caminabas y se soltaba: en Payon y la Aldea Orca eso trababa el juego.
  let total = 0, hechos = 0, cargaIdx = 0;
  const hdDe = n => (OPC.datos.mapas === 'alta' && window.MAPAS_HD && window.MAPAS_HD[n]) || 0;
  function preparar(src, poner) {
    total++;
    const im = new Image(); im.src = src;
    const fin = v => { if (v) poner(v); hechos++; };
    im.decode().then(() => (window.createImageBitmap ? createImageBitmap(im) : im)).then(fin, () => fin(im.complete && im.naturalWidth ? im : null));
  }
  let hdK = 0;   // 0.31: factor de los mosaicos y hojas en alta definición (0 = normal)
  function cargar(nuevo) {
    if (id === nuevo && hdK === hdDe(nuevo)) return;
    id = nuevo; M = window.MAPAS[nuevo]; hdK = hdDe(nuevo);
    for (const b of mosaicos.values()) if (b.close) b.close();   // suelta el mapa anterior
    for (const b of hojas) if (b && b.close) b.close();
    mosaicos.clear();
    const bin = atob(M.col.bits), n = M.col.w * M.col.h;
    col = new Uint8Array(n);
    for (let i = 0; i < n; i++) col[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    total = hechos = 0; cargaIdx = (Math.random() * 23) | 0;   // ilustración original de carga (basepic/loading00-03)
    const este = nuevo;
    hojas = new Array(M.hojas).fill(null);
    for (let h = 0; h < M.hojas; h++) preparar(`assets/mapas/${nuevo}/${hdK ? 'hd/' : ''}h${h}.webp`, b => { if (id === este) hojas[h] = b; });
    for (let j = 0; j < M.filas; j++) for (let i = 0; i < M.cols; i++) preparar(`assets/mapas/${nuevo}/${hdK ? 'hd/' : ''}${i}_${j}.webp`, b => { if (id === este) mosaicos.set(i + '_' + j, b); });
  }
  const libre = (x, y) => {
    const cx = Math.floor(x / M.col.paso), cy = Math.floor(y / M.col.paso);
    return cx >= 0 && cy >= 0 && cx < M.col.w && cy < M.col.h && col[cx + cy * M.col.w] === 1;
  };

  // Campo de distancias hacia el jugador (BFS en una zona alrededor), para que los monstruos rodeen árboles y acantilados
  const R = 90, LADO = R * 2 + 1;
  const dist = new Int32Array(LADO * LADO), cola = new Int32Array(LADO * LADO);
  let ox = 0, oy = 0, campoT = 0;
  function campo(px, py) {
    const p = M.col.paso; ox = Math.floor(px / p) - R; oy = Math.floor(py / p) - R;
    dist.fill(-1);
    let ini = 0, fin = 0;
    const s = R + R * LADO; dist[s] = 0; cola[fin++] = s;
    while (ini < fin) {
      const k = cola[ini++], x = k % LADO, y = (k / LADO) | 0, d = dist[k] + 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= LADO || ny >= LADO) continue;
        const nk = nx + ny * LADO;
        if (dist[nk] >= 0) continue;
        const gx = nx + ox, gy = ny + oy;
        if (gx < 0 || gy < 0 || gx >= M.col.w || gy >= M.col.h || !col[gx + gy * M.col.w]) continue;
        if (dx && dy && (!col[(x + ox + dx) + (y + oy) * M.col.w] || !col[(x + ox) + (y + oy + dy) * M.col.w])) continue;   // sin cortar esquinas
        dist[nk] = d; cola[fin++] = nk;
      }
    }
  }
  function actualizarCampo(dt, px, py) { if ((campoT -= dt) <= 0) { campoT = 0.25; campo(px, py); } }
  const distEn = (x, y) => {
    const cx = Math.floor(x / M.col.paso) - ox, cy = Math.floor(y / M.col.paso) - oy;
    return cx < 0 || cy < 0 || cx >= LADO || cy >= LADO ? -1 : dist[cx + cy * LADO];
  };
  // Dirección para llegar al jugador desde (x, y); null si está fuera de la zona (entonces va en línea recta)
  function rumbo(x, y) {
    const p = M.col.paso, cx = Math.floor(x / p) - ox, cy = Math.floor(y / p) - oy;
    if (cx < 1 || cy < 1 || cx >= LADO - 1 || cy >= LADO - 1) return null;
    const d0 = dist[cx + cy * LADO];
    if (d0 >= 0 && d0 <= 1) return null;   // ya está al lado: directo
    // Sin camino (lo empujaron a una orilla o a un rincón): busca la celda con camino más cercana, hasta 2 celdas
    let mejor = d0 < 0 ? Infinity : d0, bx = 0, by = 0;
    const alc = d0 < 0 ? 2 : 1;
    for (let dy = -alc; dy <= alc; dy++) for (let dx = -alc; dx <= alc; dx++) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= LADO || ny >= LADO) continue;
      const d = dist[nx + ny * LADO];
      if (d >= 0 && d < mejor) { mejor = d; bx = dx; by = dy; }
    }
    if (!bx && !by) return null;
    // apunta al centro de la casilla vecina
    const tx = (cx + bx + ox + 0.5) * p - x, ty = (cy + by + oy + 0.5) * p - y, l = Math.hypot(tx, ty) || 1;
    return { x: tx / l, y: ty / l };
  }
  // Mover con colisión, probando cada eje por separado para deslizarse por las orillas
  function mover(e, dx, dy) {
    if (libre(e.x + dx, e.y)) e.x += dx;
    if (libre(e.x, e.y + dy)) e.y += dy;
  }

  // ---- Dibujo ----
  function dibujarSuelo(ctx, x0, y0, w, h) {
    ctx.fillStyle = '#1d3a4a'; ctx.fillRect(x0, y0, w, h);
    const T = M.tam, i0 = Math.max(0, Math.floor(x0 / T)), j0 = Math.max(0, Math.floor(y0 / T));
    const i1 = Math.min(M.cols - 1, Math.floor((x0 + w) / T)), j1 = Math.min(M.filas - 1, Math.floor((y0 + h) / T));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const im = mosaicos.get(i + '_' + j);
      if (im) ctx.drawImage(im, i * T, j * T, T + 0.5, T + 0.5);   // +0.5 para que no se vean costuras
    }
  }
  // Objetos visibles, para ordenarlos junto con personajes y monstruos por su base
  function objetosVisibles(x0, y0, w, h) {
    const l = [];
    for (const o of M.objetos) if (o[5] < x0 + w && o[5] + o[3] > x0 && o[6] < y0 + h && o[6] + o[4] > y0) l.push(o);
    return l;
  }
  function dibujarObjeto(ctx, o) {
    const im = hojas[o[0]];
    if (!im) return;
    if (hdK) ctx.drawImage(im, Math.round(o[1] * hdK), Math.round(o[2] * hdK), Math.round(o[3] * hdK), Math.round(o[4] * hdK), o[5], o[6], o[3], o[4]);
    else ctx.drawImage(im, o[1], o[2], o[3], o[4], o[5], o[6], o[3], o[4]);
  }

  // ---- Navegación (0.10.4): campo de distancias de todo el mapa hacia un destino, para la flecha guía ----
  let nav = null, navId = null;
  function celdaLibreCerca(x, y) {   // la celda caminable más cercana a (x, y) en px
    const p = M.col.paso, cx0 = Math.floor(x / p), cy0 = Math.floor(y / p);
    for (let r = 0; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const cx = cx0 + dx, cy = cy0 + dy;
      if (cx >= 0 && cy >= 0 && cx < M.col.w && cy < M.col.h && col[cx + cy * M.col.w]) return [cx, cy];
    }
    return null;
  }
  function puntoLibre(x, y) { const c = celdaLibreCerca(x, y), p = M.col.paso; return c ? [(c[0] + 0.5) * p, (c[1] + 0.5) * p] : [x, y]; }
  function irA(x, y) {
    const c = celdaLibreCerca(x, y); if (!c) { nav = null; return false; }
    const W = M.col.w, H = M.col.h, d = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H);
    let ini = 0, fin = 0; d[c[0] + c[1] * W] = 0; q[fin++] = c[0] + c[1] * W;
    while (ini < fin) {
      const k = q[ini++], px = k % W, py = (k / W) | 0, dd = d[k] + 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nk = nx + ny * W; if (d[nk] >= 0 || !col[nk]) continue;
        if (dx && dy && (!col[px + dx + py * W] || !col[px + (py + dy) * W])) continue;
        d[nk] = dd; q[fin++] = nk;
      }
    }
    nav = d; navId = id; return true;
  }
  function limpiarNav() { nav = null; }
  const hayNav = () => !!nav && navId === id;
  function distNav(x, y) {   // distancia por el camino, en px (-1 si no hay camino)
    if (!hayNav()) return -1;
    const c = celdaLibreCerca(x, y); if (!c) return -1;
    const v = nav[c[0] + c[1] * M.col.w]; return v < 0 ? -1 : v * M.col.paso;
  }
  function rumboNav(x, y) {   // punto unos pasos más cerca del destino siguiendo el camino real
    if (!hayNav()) return null;
    const W = M.col.w, H = M.col.h, p = M.col.paso, c = celdaLibreCerca(x, y); if (!c) return null;
    let cx = c[0], cy = c[1];
    for (let i = 0; i < 7; i++) {
      let mejor = nav[cx + cy * W], bx = cx, by = cy;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const v = nav[nx + ny * W]; if (v >= 0 && v < mejor) { mejor = v; bx = nx; by = ny; }
      }
      if (bx === cx && by === cy) break; cx = bx; cy = by;
    }
    return [(cx + 0.5) * p, (cy + 0.5) * p];
  }

  return { irA, limpiarNav, hayNav, distNav, rumboNav, puntoLibre, cargar, libre, mover, rumbo, distEn, actualizarCampo, dibujarSuelo, objetosVisibles, dibujarObjeto,
           get datos() { return M; }, get listo() { return hechos >= total; }, get progreso() { return total ? hechos / total : 1; }, get cargaIdx() { return cargaIdx; }, get hd() { return hdK; } };
})();
