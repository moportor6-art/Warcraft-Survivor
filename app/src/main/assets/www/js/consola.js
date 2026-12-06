'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  CONSOLAS ORIGINALES (0.21)
//  · Warcraft III: la consola de piedra de cada raza (UI/Console/<Raza>UITile01-04) con sus proporciones reales
//    (la textura de 1600 px se estira como en el juego: los huecos del minimapa y del retrato quedan cuadrados),
//    y la barra superior con sus botones y recursos.
//    Minimapa · retrato animado · vida y maná bajo el retrato · ficha del héroe (nivel, experiencia, objetos)
//    · inventario de 6 casillas (pociones) · tarjeta de órdenes 4×3 (habilidades y, abajo a la derecha, la definitiva).
//  · StarCraft: el panel de cada raza de StarCraft Remastered (izquierda, centro y derecha, como en panorámico):
//    minimapa · pantalla central (nombre, rango, vida, energía, experiencia con la barra de progreso original,
//    las 6 casillas de consumibles y los objetos) · retrato · tarjeta de órdenes 3×3.
//  Se puede mover, escalar y cambiar la opacidad en el editor de HUD, y desactivar en Opciones (HUD clásico).
// ═══════════════════════════════════════════════════════════════════════════
const CONSOLA = (() => {
  const RAZA_WC = { humano: 'humano', orco: 'orco', nomuerto: 'nomuerto', legion: 'nomuerto', elfo: 'elfo', taberna: 'humano' };
  const RAZA_SC = { terran: 'terran', zerg: 'zerg', protoss: 'protoss' };
  // huecos de la consola de Warcraft III (px de la textura recortada 1600×328)
  const WC = {
    humano: { port: [431, 105, 149, 160], t1: [431, 272, 150, 23], t2: [431, 301, 150, 23], info: [602, 95, 406, 233] },
    orco: { port: [433, 115, 144, 152], t1: [435, 274, 142, 21], t2: [435, 301, 142, 20], info: [610, 96, 390, 232] },
    nomuerto: { port: [434, 106, 144, 159], t1: [439, 273, 134, 22], t2: [439, 300, 134, 23], info: [609, 93, 389, 235] },
    elfo: { port: [435, 98, 144, 168], t1: [437, 274, 140, 22], t2: [437, 301, 141, 20], info: [609, 79, 395, 249] },
  };
  const WC_MINI = [20, 92, 276, 221], WC_CARD = { x: [1233, 1321, 1408, 1495], y: [62, 149, 236], w: 79, h: 79 }, WC_INV = { x: [1028, 1108], y: [100, 177, 254], w: 69, h: 68 };
  const WC_W = 1600, WC_H = 328, WC_ASP = 1.24;   // la consola se estira en vertical como en el juego (minimapa cuadrado)
  const WC_TOP = { izq: [10, 180, 350, 520], der: [920, 1090, 1260, 1430], w: 160, y: 2, h: 38, orn: [720, 880] };
  // paneles de StarCraft Remastered (HD2): tamaños y huecos de cada pieza
  const SC = {
    terran: { L: [985, 350], C: [578, 256], R: [1143, 350], mini: [221, 85, 259, 257], scr: [23, 59, 505, 196], port: [483, 216, 103, 118], card: { x: [660, 752, 845], y: [105, 185, 265], w: 73, h: 70 }, c: '#38c838' },
    protoss: { L: [976, 362], C: [586, 256], R: [1128, 360], mini: [225, 99, 254, 256], scr: [12, 60, 524, 192], port: [465, 222, 120, 128], card: { x: [633, 728, 823], y: [107, 190, 273], w: 88, h: 78 }, c: '#40a8ff' },
    zerg: { L: [992, 394], C: [578, 256], R: [1150, 336], mini: [207, 125, 275, 261], scr: [39, 58, 481, 197], port: [485, 195, 110, 115], card: { x: [665, 758, 850], y: [92, 172, 252], w: 75, h: 70 }, c: '#e0a020' },
  };
  const imgs = new Map();
  function img(f) { let im = imgs.get(f); if (!im) { im = new Image(); im.src = f; imgs.set(f, im); } return im.complete && im.naturalWidth ? im : null; }
  const U = 'assets/ui/consola/';
  function tipo() {
    if (!G || !G.p || G.p.d2 || G.modo === 'sheeptag' || AJ.consola === false) return null;
    const d = PJ[G.p.pj]; if (!d) return null;
    const fq = fqDe(G.p.pj);
    if (fq === 'starcraft') return RAZA_SC[d.raza] ? ['sc', RAZA_SC[d.raza]] : ['sc', 'terran'];
    if (fq === 'warcraft') return ['wc', RAZA_WC[d.raza] || 'humano'];
    return null;
  }
  const activa = () => !!tipo();
  let zonas = [], alto = 0, altoArriba = 0;
  const caja = (x, r, c, f) => { x.fillStyle = f || 'rgba(0,0,0,.85)'; x.fillRect(r[0], r[1], r[2], r[3]); if (c) { x.strokeStyle = c; x.lineWidth = 1; x.strokeRect(r[0] + 0.5, r[1] + 0.5, r[2] - 1, r[3] - 1); } };
  function texto(x, t, px, py, tam, c, al, max) {
    x.font = 'bold ' + Math.max(7, tam).toFixed(1) + 'px FrizQT, sans-serif'; x.textAlign = al || 'center'; x.textBaseline = 'middle';
    x.lineWidth = Math.max(2, tam / 5); x.strokeStyle = '#000'; x.fillStyle = c || '#fff';
    if (max) { let s = t; while (s.length > 3 && x.measureText(s).width > max) s = s.slice(0, -2); if (s !== t) t = s + '…'; }
    x.strokeText(t, px, py); x.fillText(t, px, py); x.textBaseline = 'alphabetic';
  }
  // ── minimapa: el mapa horneado, los enemigos, los jefes, el héroe y lo que se ve en pantalla ──
  function minimapa(x, r) {
    const [rx, ry, rw, rh] = r; caja(x, r, null, '#000');
    const m = MAPA.mini(); if (!m) return;
    const s = Math.min(rw / m.ancho, rh / m.alto), ox = rx + (rw - m.ancho * s) / 2, oy = ry + (rh - m.alto * s) / 2;
    const im = img('assets/mapas/' + m.id + '/mini.webp');
    x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    if (im) x.drawImage(im, 0, 0, im.naturalWidth * m.ancho / m.w, im.naturalHeight * m.alto / m.h, ox, oy, m.ancho * s, m.alto * s);
    const P = (wx, wy) => [ox + wx * s, oy + wy * s];
    for (const e of G.en) {
      if (e.vida <= 0 || e.critter) continue;
      const [px, py] = P(e.x, e.y);
      if (e.jefe) { x.fillStyle = '#ff40ff'; x.fillRect(px - 2.5, py - 2.5, 5, 5); }
      else { x.fillStyle = e.edifMapa ? '#c04040' : '#ff2020'; x.fillRect(px - 1, py - 1, 2, 2); }
    }
    for (const a of G.al) { if (a.vida <= 0) continue; const [px, py] = P(a.x, a.y); x.fillStyle = '#20ff20'; x.fillRect(px - 1, py - 1, 2, 2); }
    const [hx, hy] = P(G.p.x, G.p.y);
    x.fillStyle = '#fff'; x.fillRect(hx - 2, hy - 2, 4, 4);
    const vw = VW / ZOOM, vh = VH / ZOOM, [cx0, cy0] = P(G.cam.x - vw / 2, G.cam.y - vh / 2);
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1; x.strokeRect(cx0, cy0, vw * s, vh * s);
    x.restore();
  }
  // ── retrato: el sprite del héroe, animado, de cintura para arriba ──
  function retrato(x, r) {
    const [rx, ry, rw, rh] = r, p = G.p, id = p.lookAct || p.look, M = ARTE.META[id];
    x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    const gr = x.createLinearGradient(0, ry, 0, ry + rh); gr.addColorStop(0, '#101820'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(rx, ry, rw, rh);
    if (M) {
      const n = Object.keys(M.anims).find(k => /stand/i.test(k)) || Object.keys(M.anims)[0], a = M.anims[n];
      if (M.px || fqDe(p.pj) === 'starcraft') {   // StarCraft: la unidad va centrada en su cuadro → se centra el cuadro
        const se = rh * 1.7 / a.h;
        ARTE.sprite(x, id, 'stand', G.t, Math.PI / 2, rx + rw / 2, ry + rh / 2 + (a.oy - a.h / 2) * se, se / (ARTE.ESC_SPR * (M.esc || 1)), { sinCruce: true });
      } else {   // Warcraft: de cintura para arriba
        const esc = rh * 1.25 / Math.max(20, a.oy) / (ARTE.ESC_SPR * (M.esc || 1));
        ARTE.sprite(x, id, 'stand', G.t, Math.PI / 2, rx + rw / 2, ry + rh * 1.22, esc, { sinCruce: true });
      }
    }
    if (p.golpeado > 0) { x.fillStyle = 'rgba(255,0,0,' + Math.min(0.35, p.golpeado) + ')'; x.fillRect(rx, ry, rw, rh); }
    x.restore();
  }
  // ── un icono de la tarjeta de órdenes (habilidad o definitiva) con su recarga como en el original ──
  function boton(x, r, im, carga, lvl, max, borde, ult) {
    const [bx, by, bw, bh] = r, s = Math.min(bw, bh), ix = bx + (bw - s) / 2, iy = by + (bh - s) / 2;
    x.fillStyle = '#000'; x.fillRect(ix, iy, s, s);
    if (im) x.drawImage(im, ix, iy, s, s);
    if (carga != null && carga < 1) {   // barrido de recarga (en sentido horario, oscuro)
      x.save(); x.beginPath(); x.rect(ix, iy, s, s); x.clip();
      x.fillStyle = 'rgba(0,0,0,.62)'; x.beginPath(); x.moveTo(ix + s / 2, iy + s / 2);
      x.arc(ix + s / 2, iy + s / 2, s, -Math.PI / 2 + carga * 6.283, -Math.PI / 2 + 6.283); x.closePath(); x.fill(); x.restore();
    }
    if (ult && carga >= 1) { x.strokeStyle = 'rgba(255,220,80,' + (0.6 + 0.4 * Math.sin(G.t * 6)) + ')'; x.lineWidth = Math.max(1.5, s / 14); x.strokeRect(ix + 1, iy + 1, s - 2, s - 2); }
    else if (borde) { x.strokeStyle = borde; x.lineWidth = 1; x.strokeRect(ix + 0.5, iy + 0.5, s - 1, s - 1); }
    if (max) for (let i = 0; i < max; i++) { x.fillStyle = i < lvl ? '#ffd040' : 'rgba(255,255,255,.25)'; x.fillRect(ix + 2 + i * ((s - 4) / max), iy + s - s * 0.09, (s - 4) / max - 1, s * 0.07); }
  }
  // habilidades visibles (sin las temporales) y la definitiva al final
  function ordenes() {
    const p = G.p, l = [];
    for (const h of p.habs) {
      if (h.temporal != null) continue;
      const d = H[h.id], pas = d.t === 'pasiva' || d.t === 'aura' || d.t === 'orbita';
      l.push({ im: ICO.img('hab', h.id), carga: pas ? null : 1 - h.t / Math.max(0.01, val(h, 'cd') * p.mCd), lvl: h.lvl, max: MAX_HAB, borde: h.prestado ? '#80c0ff' : pas ? '#808080' : '#c9a040', sinRec: p.rec && RECURSOS.coste(h) > p.rec.val });
    }
    return l;
  }
  function tarjeta(x, card, P, k) {
    const p = G.p, l = ordenes(), nc = card.x.length, n = nc * card.y.length;
    const huecos = p.ult ? n - 1 : n;
    for (let i = 0; i < Math.min(l.length, huecos); i++) {
      const o = l[i], r = P(card.x[i % nc], card.y[Math.floor(i / nc)], card.w, card.h);
      boton(x, r, o.im, o.carga, o.lvl, o.max, o.borde);
      if (o.sinRec) { x.fillStyle = 'rgba(0,30,120,.45)'; x.fillRect(r[0], r[1], r[2], r[3]); }   // sin maná / energía: azulado, como en el original
    }
    if (p.ult) {
      const r = P(card.x[nc - 1], card.y[card.y.length - 1], card.w, card.h);
      boton(x, r, ICO.img('hab', p.ult.id), p.ult.carga, 0, 0, '#ffd040', true);
      zonas.push({ r, f: () => lanzarUlt() });
    }
    return l.slice(huecos);   // las que no caben
  }
  function inventario(x, celdas, est) {
    const p = G.p;
    for (let i = 0; i < RECURSOS.CASILLAS; i++) {
      const r = celdas[i], c = p.poc && p.poc[i];
      if (est === 'sc') caja(x, r, SC[tipo()[1]].c, 'rgba(0,0,0,.9)');
      else { x.fillStyle = 'rgba(0,0,0,.82)'; x.fillRect(r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2); }
      if (!c) continue;
      const im = RECURSOS.icono(c.k); if (im) x.drawImage(im, r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4);
      texto(x, String(c.n), r[0] + r[2] - 3, r[1] + r[3] - r[3] * 0.18, r[3] * 0.36, '#fff', 'right');
      zonas.push({ r, f: () => { const t = p.pocT; p.pocT = 0; if (!RECURSOS.beber(i)) p.pocT = t; } });
    }
    if (p.pocT > 0) for (const r of celdas) { x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(r[0], r[1] + r[3] * (1 - p.pocT), r[2], r[3] * p.pocT); }
  }
  function objetos(x, l, rx, ry, w, s) {   // objetos (y habilidades que no caben) en fila
    const p = G.p; let ix = rx;
    const pinta = (im, lvl, max, c) => { if (ix + s > rx + w) return; boton(x, [ix, ry, s, s], im, null, lvl, max, c); ix += s + 2; };
    for (const o of l) pinta(o.im, o.lvl, o.max, o.borde);
    for (const [id, lv] of Object.entries(p.objs)) pinta(ICO.img('obj', id), lv, MAX_OBJ_NIVEL, '#a0a0a0');
    for (const [id, n] of EVENTOS.comprados()) pinta(ICO.img('item', id), Math.min(n, 3), 3, '#ffd040');
  }
  const sa = () => [Math.max(window.SA_L || 0, 0), Math.max(window.SA_R || 0, 0), Math.max(window.SA_B || 0, 0)];
  // ═══ Warcraft III ═══
  function hudWC(x, raza) {
    const p = G.p, L = WC[raza], [sl, sr, sb] = sa();
    const kx = clamp(Math.min((VW - sl - sr) / WC_W, VH * 0.3 / (WC_H * WC_ASP)), 0.15, 1.2), ky = kx * WC_ASP;
    const W = WC_W * kx, Hh = WC_H * ky, x0 = Math.round(sl + (VW - sl - sr - W) / 2), y0 = Math.round(VH - sb - Hh);
    alto = Hh + sb;
    const P = (nx, ny, nw, nh) => [x0 + nx * kx, y0 + ny * ky, (nw || 0) * kx, (nh || 0) * ky];
    HUDE.ini(x, 'consola', 'Consola de Warcraft III', [x0, y0, W, Hh]);
    // lo que va detrás de la consola (en los huecos)
    minimapa(x, P(...WC_MINI)); retrato(x, P(...L.port));
    caja(x, P(...L.t1), null, '#000'); caja(x, P(...L.t2), null, '#000');
    const inf = P(...L.info); caja(x, inf, null, 'rgba(0,0,0,.92)');
    const con = img(U + 'wc_' + raza + '.webp');
    if (con) x.drawImage(con, x0, y0, W, Hh); else { x.fillStyle = '#3a342c'; x.fillRect(x0, y0 + Hh * 0.3, W, Hh * 0.7); }
    // vida y maná bajo el retrato (verde y azul, como en el juego)
    const t1 = P(...L.t1), t2 = P(...L.t2), ft = t1[3] * 0.85;
    const fv = p.vida / p.vidaMax;
    texto(x, Math.ceil(p.vida) + ' / ' + Math.round(p.vidaMax), t1[0] + t1[2] / 2, t1[1] + t1[3] / 2, ft, fv > 0.6 ? '#20ff20' : fv > 0.3 ? '#ffff20' : '#ff3020');
    if (p.rec) texto(x, Math.floor(p.rec.val) + ' / ' + p.rec.max, t2[0] + t2[2] / 2, t2[1] + t2[3] / 2, ft, '#6090ff');
    // ficha del héroe
    const [ix, iy, iw, ih] = inf, f = ih / 10;
    texto(x, p.titulo, ix + iw / 2, iy + f * 1.1, f * 1.15, '#ffd200', 'center', iw - 8);
    const d = PJ[p.pj];
    texto(x, 'Nivel ' + p.nivel + ' · ' + (d.sub || (d.tipo === 'heroe' ? 'Héroe' : 'Unidad')), ix + iw / 2, iy + f * 2.4, f * 0.85, '#fff', 'center', iw - 8);
    const bx = ix + iw * 0.12, bw = iw * 0.76, by = iy + f * 3.3, bh = f * 0.75;   // experiencia (barra morada de los héroes)
    x.fillStyle = '#000'; x.fillRect(bx - 1, by - 1, bw + 2, bh + 2); x.strokeStyle = '#806020'; x.lineWidth = 1; x.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    const gx = x.createLinearGradient(0, by, 0, by + bh); gx.addColorStop(0, '#c070ff'); gx.addColorStop(1, '#5a1a90');
    x.fillStyle = gx; x.fillRect(bx, by, bw * clamp(p.xp / p.xpSig, 0, 1), bh);
    texto(x, 'Experiencia ' + Math.floor(p.xp) + ' / ' + Math.round(p.xpSig), ix + iw / 2, by + bh / 2, f * 0.62, '#fff');
    // estadísticas al estilo de la ficha (ataque, armadura, velocidad)
    const lin = [['Daño', (v => (v >= 0 ? '+' : '') + v + '%')(Math.round(((p.st && p.st.dano) || 0) * 100))], ['Armadura', String(Math.round(p.arm || 0))], ['Velocidad', String(Math.round(p.vel || 0))]];
    lin.forEach(([a, b], i) => { texto(x, a + ':', ix + iw * 0.08, iy + f * (4.75 + i * 0.95), f * 0.72, '#ffd890', 'left'); texto(x, b, ix + iw * 0.42, iy + f * (4.75 + i * 0.95), f * 0.72, '#fff', 'left'); });
    zonas = [];
    const sobra = tarjeta(x, WC_CARD, P, kx);
    objetos(x, sobra, ix + iw * 0.06, iy + f * 7.7, iw * 0.9, f * 1.9);
    inventario(x, [0, 1, 2, 3, 4, 5].map(i => P(WC_INV.x[i % 2], WC_INV.y[i >> 1], WC_INV.w, WC_INV.h)), 'wc');
    HUDE.fin(x);
    arribaWC(x, raza, kx, ky);
  }
  // barra superior de Warcraft III: botones a la izquierda, recursos a la derecha, adorno del día/noche en el centro
  let topZonas = [];
  function arribaWC(x, raza, kx, ky) {
    const im = img(U + 'wc_' + raza + '_arriba.webp'), [sl, sr] = sa();
    const kt = ky * 0.85, h = 100 * kt, oW = (WC_TOP.orn[1] - WC_TOP.orn[0]) * kt, cx = VW / 2;
    const iz = cx - oW / 2, de = cx + oW / 2;   // la parte izquierda y derecha se estiran hasta el borde; el adorno no se deforma
    altoArriba = WC_TOP.h * kt + 2;
    HUDE.ini(x, 'consola_arriba', 'Barra superior de Warcraft III', [0, 0, VW, altoArriba]);
    if (im) {
      x.drawImage(im, 0, 0, WC_TOP.orn[0], 100, 0, 0, iz, h);
      x.drawImage(im, WC_TOP.orn[0], 0, WC_TOP.orn[1] - WC_TOP.orn[0], 100, iz, 0, oW, h);
      x.drawImage(im, WC_TOP.orn[1], 0, WC_W - WC_TOP.orn[1], 100, de, 0, VW - de, h);
    }
    const fxI = iz / WC_TOP.orn[0], fxD = (VW - de) / (WC_W - WC_TOP.orn[1]);
    const seg = (lado, i) => lado ? [de + (WC_TOP.der[i] - WC_TOP.orn[1]) * fxD, WC_TOP.y * kt, WC_TOP.w * fxD, WC_TOP.h * kt] : [WC_TOP.izq[i] * fxI, WC_TOP.y * kt, WC_TOP.w * fxI, WC_TOP.h * kt];
    const ft = WC_TOP.h * kt * 0.5;
    topZonas = [];
    ['Misiones', 'Menú', 'Aliados', 'Registro'].forEach((n, i) => { const r = seg(0, i); if (r[0] + r[2] < sl) return; texto(x, n, r[0] + r[2] / 2, r[1] + r[3] / 2, ft, '#ffd200', 'center', r[2] - 4); if (i === 1) topZonas.push({ r, f: () => UI.botonPausa() }); });
    const t = Math.floor(G.t), reloj = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
    const der = [FRANQ[G.mapa.fq].icoMoneda + ' ' + Math.round(G.oroPartida), '☠ ' + G.kills, '⌛ ' + reloj, 'Nv ' + G.p.nivel];
    der.forEach((s, i) => { const r = seg(1, i); if (r[0] > VW - sr - 60) return; texto(x, s, r[0] + r[2] / 2, r[1] + r[3] / 2, ft, '#fff', 'center', r[2] - 4); });
    HUDE.fin(x);
  }
  // ═══ StarCraft ═══
  function hudSC(x, raza) {
    const p = G.p, L = SC[raza], [sl, sr, sb] = sa();
    const Hc = Math.max(L.L[1], L.C[1], L.R[1]), Wt = L.L[0] + L.C[0] + L.R[0];
    const s = clamp(Math.min((VW - sl - sr) / Wt, VH * 0.3 / Hc), 0.1, 1);
    const yb = VH - sb;   // las tres piezas se apoyan abajo
    const xl = sl, xr = VW - sr - L.R[0] * s, xc = Math.round((xl + L.L[0] * s + xr) / 2 - L.C[0] * s / 2);
    alto = Hc * s + sb;
    const PL = (nx, ny, nw, nh) => [xl + nx * s, yb - L.L[1] * s + ny * s, (nw || 0) * s, (nh || 0) * s];
    const PC = (nx, ny, nw, nh) => [xc + nx * s, yb - L.C[1] * s + ny * s, (nw || 0) * s, (nh || 0) * s];
    const PR = (nx, ny, nw, nh) => [xr + nx * s, yb - L.R[1] * s + ny * s, (nw || 0) * s, (nh || 0) * s];
    HUDE.ini(x, 'consola', 'Panel de StarCraft', [xl, yb - Hc * s, VW - sl - sr, Hc * s]);
    for (const [pz, P, w, h] of [['left', PL, ...L.L], ['center', PC, ...L.C], ['right', PR, ...L.R]]) {
      const im = img(U + 'sc_' + raza + '_' + pz + '.webp'); if (!im) continue;
      const [ax, ay] = P(0, 0); x.drawImage(im, ax, ay, w * s, h * s);
    }
    // las pantallas del panel son negras opacas: el minimapa y el retrato van encima
    minimapa(x, PL(...L.mini)); retrato(x, PR(...L.port));
    // pantalla central
    zonas = [];
    const [cx, cy, cw, ch] = PC(...L.scr), f = ch / 10, col = L.c;
    texto(x, p.titulo, cx + cw * 0.58, cy + f * 1.0, f * 1.05, '#fff', 'center', cw * 0.6);
    const d = PJ[p.pj];
    texto(x, (d.sub || 'Unidad') + ' · Nivel ' + p.nivel, cx + cw * 0.58, cy + f * 2.1, f * 0.8, '#c8c8c8', 'center', cw * 0.6);
    // retrato «alámbrico»: la silueta del héroe en verde, con su vida
    const ww = cw * 0.24, wr = [cx + cw * 0.03, cy + f * 0.4, ww, f * 4.4];
    x.save(); x.beginPath(); x.rect(...wr); x.clip();
    const id = p.lookAct || p.look, M = ARTE.META[id];
    if (M) { const n = Object.keys(M.anims).find(k => /stand/i.test(k)) || Object.keys(M.anims)[0], a = M.anims[n]; const fv = p.vida / p.vidaMax;
      ARTE.sprite(x, id, 'stand', 0, Math.PI / 2, wr[0] + ww / 2, wr[1] + wr[3] * 0.95, wr[3] * 0.85 / Math.max(20, a.oy) / (ARTE.ESC_SPR * (M.esc || 1)), { sinCruce: true, filtro: 'grayscale(1) brightness(.8) sepia(1) hue-rotate(' + (fv > 0.6 ? 60 : fv > 0.3 ? 10 : -40) + 'deg) saturate(6)' }); }
    x.restore();
    texto(x, Math.ceil(p.vida) + '/' + Math.round(p.vidaMax), wr[0] + ww / 2, cy + f * 5.25, f * 0.8, p.vida / p.vidaMax > 0.3 ? '#40ff40' : '#ff4040');
    if (p.rec) texto(x, Math.floor(p.rec.val) + '/' + p.rec.max, wr[0] + ww / 2, cy + f * 6.15, f * 0.8, '#d060ff');
    // experiencia con la barra de progreso original
    const b0 = img(U + 'sc_' + raza + '_barra0.webp'), b1 = img(U + 'sc_' + raza + '_barra1.webp');
    const bx = cx + cw * 0.33, bw = cw * 0.52, bh = bw * 18 / 216, by = cy + f * 3.05, fr = clamp(p.xp / p.xpSig, 0, 1);
    if (b0) x.drawImage(b0, bx, by, bw, bh); else { x.fillStyle = '#222'; x.fillRect(bx, by, bw, bh); }
    if (b1) x.drawImage(b1, 0, 0, 216 * fr, 18, bx, by, bw * fr, bh); else { x.fillStyle = col; x.fillRect(bx, by, bw * fr, bh); }
    texto(x, 'Experiencia', cx + cw * 0.58, by + bh + f * 0.55, f * 0.68, '#c8c8c8');
    // las 6 casillas de consumibles (como la cola de producción)
    const cs = Math.min(f * 2.2, cw * 0.62 / 6.4), cy0 = cy + f * 7.45 - cs / 2, cx0 = cx + cw * 0.33;
    inventario(x, [0, 1, 2, 3, 4, 5].map(i => [cx0 + i * (cs + cs * 0.12), cy0, cs, cs]), 'sc');
    const sobra = tarjeta(x, L.card, PR, s);
    objetos(x, sobra, cx + cw * 0.03, cy + ch - f * 1.85, cw * 0.28, f * 1.6);
    HUDE.fin(x);
    altoArriba = 0; topZonas = [];
  }
  // dibuja la consola si corresponde; devuelve true si el HUD de abajo ya está pintado
  function hud(x) {
    const t = tipo(); if (!t) { alto = altoArriba = 0; zonas = []; topZonas = []; if (altoCss) { altoCss = 0; document.body.style.setProperty('--con-h', '0px'); } return false; }
    x.save(); x.imageSmoothingEnabled = true;
    if (t[0] === 'wc') hudWC(x, t[1]); else hudSC(x, t[1]);
    x.restore();
    if (alto !== altoCss) { altoCss = alto; document.body.style.setProperty('--con-h', Math.round(alto) + 'px'); }
    return true;
  }
  let altoCss = -1;
  function tocar(sx, sy) {
    if (!activa()) return false;
    for (const [id, l] of [['consola', zonas], ['consola_arriba', topZonas]]) {
      if (!l.length) continue;
      const [px, py] = HUDE.punto(id, sx, sy);
      const z = l.find(z => px >= z.r[0] && px <= z.r[0] + z.r[2] && py >= z.r[1] && py <= z.r[1] + z.r[3]);
      if (z) { z.f(); return true; }
    }
    return false;
  }
  return { activa, hud, tocar, tipo, get alto() { return alto; }, get arriba() { return altoArriba; } };
})();
