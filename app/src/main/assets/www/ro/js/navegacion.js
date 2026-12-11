'use strict';
// Minimapa y Navegación (0.10.4): minimapa en el HUD con puntos, y una lista de destinos con flecha guía por el camino real.
// Flechas, anillos e íconos originales de navigation_interface3 y minimap/ (tools/hacer_navegacion.py); la lista usa las ventanas de RO ya incluidas.
const NAV = (() => {
  const CAT = ['Servicios', 'Comerciantes', 'Cambio de clase', 'Modo sin red', 'Casino y eventos', 'Salidas', 'Otros'];
  const imgs = {};
  // El minimapa original trae el fondo en magenta: se pasa a transparente una sola vez
  const imagen = id => {
    if (!imgs[id]) { const i = new Image(); i.src = `assets/ui/minimapas/${id}.webp`; imgs[id] = { i, cv: null }; }
    const o = imgs[id];
    if (!o.cv && o.i.complete && o.i.naturalWidth) {
      const cv = document.createElement('canvas'); cv.width = o.i.naturalWidth; cv.height = o.i.naturalHeight;
      const c = cv.getContext('2d'); c.drawImage(o.i, 0, 0);
      try {
        const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
        for (let k = 0; k < p.length; k += 4) if (p[k] > 200 && p[k + 1] < 60 && p[k + 2] > 200) p[k + 3] = 0;
        c.putImageData(d, 0, 0);
      } catch (e) { /* si el navegador no deja leer los píxeles, se dibuja tal cual */ }
      o.cv = cv;
    }
    return o.cv;
  };
  const COLOR = { kafra: '#5fe08a', vendedor: '#ffd84a', herrero: '#6fc6ff', estilista: '#6fc6ff', instructor: '#6fc6ff', mascotas: '#6fc6ff', montura: '#6fc6ff', alquimia: '#6fc6ff', maestro: '#c58aff', grupo: '#ff9a6a', arena: '#ff9a6a', woe: '#ff9a6a', ranking: '#ff9a6a', casino: '#ffd84a', eventos: '#ff9fd0', proximamente: '#9aa3b5' };

  function destinos() {   // [{ nombre, cat, x, y }]
    const l = [], pts = MAPA.datos.puntos || {};
    if (G.ciudad) {
      for (const n of G.npcs || []) l.push({ nombre: n.etq || n.nombre, cat: n.cat || 'Otros', x: n.x, y: n.y, n });
      const C = CIUDADES[G.ciudad];
      for (const p of C.puertas) if (pts[p.punto]) l.push({ nombre: p.nombre, cat: 'Salidas', x: pts[p.punto][0], y: pts[p.punto][1], puerta: true });
      for (const p of C.cerradas) if (pts[p.punto]) l.push({ nombre: p.nombre + ' (Próximamente)', cat: 'Salidas', x: pts[p.punto][0], y: pts[p.punto][1] });
    } else {
      const R = REGRESOS[G.mapa], q = R && pts[R.punto];
      if (q) l.push({ nombre: R.nombre, cat: 'Salidas', x: q[0], y: q[1] });
    }
    return l;
  }
  function ir(d, auto) {
    if (!MAPA.irA(d.x, d.y)) { G.aviso = { txt: 'No hay camino hasta ahí', t: 2, chico: true }; return; }
    G.nav = { nombre: d.nombre, x: d.x, y: d.y, npc: d.n || null, puerta: !!d.puerta, auto: !!auto };
    PANEL.cerrar();
  }

  // ---- 0.16: siguiente objetivo (misión activa → su mundo; si no, el próximo mundo sin superar por orden de dificultad) ----
  const ordenMundos = () => MUNDOS.map((m, i) => [m, i]).sort((a, b) => a[0].dif - b[0].dif || a[1] - b[1]).map(x => x[0]);
  function objetivo() {
    const pj = GUARDADO.pj; if (!pj) return null;
    const act = (pj.misiones && pj.misiones.activas) || {};
    for (const id in act) {
      const m = SERV.MISIONES.find(x => x.id === id);
      if (m && m.mundo && act[id] < m.n && DESB.mundoAbierto(m.mundo)) { const w = MUNDOS.find(w => w.id === m.mundo); if (w) return { mundo: w.id, nombre: w.nombre, motivo: 'Misión: ' + m.nombre }; }
    }
    const rec = pj.records || {}, o = ordenMundos();
    const w = o.find(w => !(rec[w.id] && rec[w.id].gano) && DESB.mundoAbierto(w.id));
    if (w) return { mundo: w.id, nombre: w.nombre, motivo: 'Siguiente mundo por dificultad' };
    const u = o[o.length - 1]; return { mundo: u.id, nombre: u.nombre, motivo: 'Todos superados: repite el más difícil' };
  }
  // Destino (puerta de la ciudad, o portal de regreso si estás en otro mundo) para llegar al objetivo
  function destinoObjetivo(ob0) {
    const ob = ob0 || objetivo(); if (!ob) return null;
    const pts = MAPA.datos.puntos || {};
    if (G.ciudad) {
      const p = CIUDADES[G.ciudad].puertas.find(p => p.mundo === ob.mundo), q = p && pts[p.punto];
      return q ? { ob, d: { nombre: p.nombre, x: q[0], y: q[1], puerta: true } } : { ob, d: null, txt: 'Ese mundo no tiene puerta aquí: elígelo en el menú de pausa' };
    }
    if (G.mapa === ob.mundo) return { ob, d: null, txt: 'Ya estás en el mundo del objetivo: ¡a pelear!' };
    const R = REGRESOS[G.mapa], q = R && pts[R.punto];
    return q ? { ob, d: { nombre: R.nombre + ' (rumbo a ' + ob.nombre + ')', x: q[0], y: q[1] } } : { ob, d: null, txt: 'Termina esta salida y vuelve a Prontera para ir a ' + ob.nombre };
  }
  // 0.18.0: guía hacia el mundo de una misión del tablón (o, si no tiene mundo, al siguiente objetivo)
  function irMision(m, auto) {
    const w = m && m.mundo && MUNDOS.find(x => x.id === m.mundo);
    if (!w) return irObjetivo(auto);
    irObjetivo(auto, { mundo: w.id, nombre: w.nombre, motivo: 'Misión: ' + m.nombre });
  }
  function irObjetivo(auto, ob0) {
    const r = destinoObjetivo(ob0); if (!r) return;
    if (!r.d) { G.aviso = { txt: r.txt, t: 3, chico: true }; return; }
    ir(r.d, auto === undefined ? !!OPC.datos.autoCamino : auto);
  }
  // Un paso de la caminata automática: dirección unitaria por el camino real hacia el destino
  function pasoAuto() {
    const N = G && G.nav; if (!N) return { x: 0, y: 0 };
    const q = MAPA.rumboNav(G.P.x, G.P.y) || [N.x, N.y], dx = q[0] - G.P.x, dy = q[1] - G.P.y, l = Math.hypot(dx, dy);
    return l < 2 ? { x: 0, y: 0 } : { x: dx / l, y: dy / l };
  }
  function cancelar() { G.nav = null; MAPA.limpiarNav(); }
  function recalcular() { if (G && G.nav) MAPA.irA(G.nav.x, G.nav.y); }

  let catSel = 'Servicios';
  function abrir() {
    if (!G || G.modal) return;
    const l = destinos(); if (!l.length) return;
    const cats = CAT.filter(c => l.some(d => d.cat === c)); if (!cats.includes(catSel)) catSel = cats[0];
    PANEL.abrir({ navOrig: true, titulo: 'Navegación', texto: 'Elige un destino: te guiará una flecha por el camino.', cuerpo: c => {
      const tabs = document.createElement('div'); tabs.className = 'k-tabs'; tabs.style.justifyContent = 'center';
      for (const k of cats) { const b = document.createElement('button'); b.textContent = k; b.classList.toggle('activo', k === catSel); b.onclick = () => { catSel = k; PANEL.cerrar(); abrir(); }; tabs.appendChild(b); }
      const R = destinoObjetivo();
      if (R) {
        const f = document.createElement('div'); f.className = 'k-fila'; f.style.borderColor = '#ffd84a';
        f.innerHTML = '<div class="k-txt"><b></b><br><span></span></div><button>Guiar</button><button>Caminar solo</button>';
        f.querySelector('b').textContent = '★ Siguiente objetivo: ' + R.ob.nombre; f.querySelector('span').textContent = R.ob.motivo + (R.d ? '' : ' · ' + R.txt);
        const [b1, b2] = f.querySelectorAll('button'); b1.onclick = () => irObjetivo(false); b2.onclick = () => irObjetivo(true); c.appendChild(f);
      }
      { const mm = document.createElement('button'); mm.className = 'k-mm'; mm.innerHTML = '<img src="assets/ui/navegacion/btn_worldmap_normal.png" alt=""> Mapa Mundial (M)'; mm.onclick = () => { PANEL.cerrar(); MUNDI.abrir(); }; c.appendChild(mm); }
      c.appendChild(tabs);
      const caja = document.createElement('div'); caja.className = 'lista-inv';
      const pos = G.P;
      for (const d of l.filter(d => d.cat === catSel).sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y))) {
        const f = document.createElement('div'); f.className = 'k-fila';
        f.innerHTML = '<div class="k-txt"><b></b><br><span></span></div><button>Ir</button>';
        f.querySelector('b').textContent = d.nombre; f.querySelector('span').textContent = `a ${Math.round(Math.hypot(d.x - pos.x, d.y - pos.y) / 19.2)} m`;
        f.querySelector('button').onclick = () => ir(d); caja.appendChild(f);
      }
      c.appendChild(caja);
    }, opciones: G.nav ? [{ txt: G.nav.auto ? 'Dejar de caminar solo' : 'Caminar solo', fn: () => { G.nav.auto = !G.nav.auto; PANEL.cerrar(); } }, { txt: 'Quitar guía', fn: () => { cancelar(); PANEL.cerrar(); } }] : [] });
  }

  // Cada 0.1 s desde el HUD / cada cuadro desde la ciudad: llegada al destino
  function actualizar() {
    const N = G && G.nav; if (!N) return;
    if (Math.hypot(G.P.x - N.x, G.P.y - N.y) < (N.puerta ? 22 : 70)) {
      G.aviso = { txt: 'Llegaste: ' + N.nombre, t: 2, chico: true };
      const n = N.npc; cancelar();
    }
  }

  // Piezas originales de la Navegación de RO (navigation_interface3): flechas de 8 direcciones, anillos del destino y su ícono
  const PIEZAS = {};
  for (const n of ['flecha0', 'flecha1', 'flecha2', 'flecha3', 'flecha4', 'flecha5', 'flecha6', 'flecha7', 'anillo1', 'anillo2', 'anillo3', 'anillo4', 'ico_destination', 'mini_player_1', 'mini_boss_1']) {
    const i = new Image(); i.src = `assets/ui/navegacion/${n}.png`; PIEZAS[n] = i;
  }
  const lista = n => PIEZAS[n] && PIEZAS[n].complete && PIEZAS[n].naturalWidth ? PIEZAS[n] : null;
  const dirDe = (dx, dy) => { const a = Math.atan2(dy, dx); return (((Math.round((a - Math.PI / 2) / (Math.PI / 4)) * -1) % 8) + 8) % 8; };   // 0 S, 1 SO, 2 O, 3 NO, 4 N, 5 NE, 6 E, 7 SE
  // Camino de flechas originales sobre el suelo, desde el jugador hasta el destino (los primeros pasos), y los anillos en el destino
  function dibujar(ctx, P, t) {
    const N = G.nav; if (!N || !MAPA.hayNav()) return;
    let x = P.x, y = P.y;
    const pts = [];
    for (let i = 0; i < 9; i++) {
      const q = MAPA.rumboNav(x, y); if (!q) break;
      const dx = q[0] - x, dy = q[1] - y; if (Math.hypot(dx, dy) < 4) break;
      const L = Math.hypot(dx, dy), paso = 34;   // una flecha cada ~34 px
      pts.push({ x: x + dx / L * paso, y: y + dy / L * paso, dx, dy }); x += dx / L * paso; y += dy / L * paso;
      if (Math.hypot(N.x - x, N.y - y) < 50) break;
    }
    pts.forEach((p, i) => {
      const im = lista('flecha' + dirDe(p.dx, p.dy)); if (!im) return;
      ctx.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.sin(t * 7 - i * 0.7));   // la luz corre hacia el destino
      ctx.drawImage(im, p.x - 16, p.y - 16 + 6);
    });
    ctx.globalAlpha = 1;
    const k = 1 + Math.floor(t * 6) % 4, an = lista('anillo' + k), ic = lista('ico_destination');   // anillo que late y el ícono de destino
    if (an) { ctx.globalAlpha = 0.9; ctx.drawImage(an, N.x - 54, N.y - 54 + 4); ctx.globalAlpha = 1; }
    if (ic) ctx.drawImage(ic, N.x - 7, N.y - 66 + Math.sin(t * 6) * 4, ic.naturalWidth, ic.naturalHeight);
  }

  // ---- Minimapa del HUD ----
  function minimapa() {
    const cv = $('h-mini'); if (!cv || !G) return;
    const c = cv.getContext('2d'), S = cv.width, M = MAPA.datos, im = imagen(G.mapa);
    c.clearRect(0, 0, S, S);
    if (im) c.drawImage(im, 0, 0, S, S); else { c.fillStyle = '#1c2438'; c.fillRect(0, 0, S, S); }
    if (!M) return;
    const px = x => x / M.ancho * S, py = y => y / M.alto * S;
    const punto = (x, y, col, r = 2.5) => { c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.arc(px(x), py(y), r, 0, 7); c.fill(); c.stroke(); };
    const pts = M.puntos || {};
    if (G.ciudad) {
      for (const n of G.npcs || []) if (n.rol !== 'proximamente') punto(n.x, n.y, COLOR[n.rol] || '#9aa3b5', 2.3);
      for (const p of CIUDADES[G.ciudad].puertas) if (pts[p.punto]) punto(pts[p.punto][0], pts[p.punto][1], '#ff4a4a', 3.5);
    } else {
      const R = REGRESOS[G.mapa]; if (R && pts[R.punto]) punto(pts[R.punto][0], pts[R.punto][1], '#ff4a4a', 3.5);
      if (G.jefe && G.jefe.vida > 0) { const bi = lista('mini_boss_1'); if (bi) c.drawImage(bi, px(G.jefe.x) - 8, py(G.jefe.y) - 8, 16, 16); else punto(G.jefe.x, G.jefe.y, '#ff8a2a', 3.5); }
    }
    if (G.nav) { c.strokeStyle = '#ffd84a'; c.lineWidth = 2; c.beginPath(); c.arc(px(G.nav.x), py(G.nav.y), 5 + (Math.sin(G.t * 6) + 1), 0, 7); c.stroke(); }
    const P = G.P, pi = lista('mini_player_1');
    if (pi) c.drawImage(pi, px(P.x) - 7, py(P.y) - 7, 14, 14); else punto(P.x, P.y, (Math.floor(performance.now() / 300) % 2) ? '#fff' : '#ffe14a', 3.5);
  }
  function hud() {
    minimapa();
    const N = G && G.nav, el = $('h-navinfo');
    el.style.display = N ? 'flex' : 'none';
    if (N) { const d = MAPA.distNav(G.P.x, G.P.y); $('h-navtxt').textContent = `${N.nombre} · ${d < 0 ? '—' : Math.round(d / 19.2) + ' m'}`; }
  }
  return { abrir, cancelar, recalcular, actualizar, dibujar, hud, destinos, ir, objetivo, destinoObjetivo, irObjetivo, irMision, pasoAuto };
})();
