'use strict';
// Controles: joystick táctil (aparece donde pones el dedo), teclado (WASD/flechas), ratón (arrastrar) y mando.
const ENTRADA = (() => {
  const teclas = {};
  const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const base = document.getElementById('joy'), pomo = document.getElementById('joy-pomo');
  const RADIOS = { chico: 40, normal: 52, grande: 68 };
  let R = 52;
  function tamJoy() {   // tamaño del joystick (opción): el círculo y el pomo se ajustan
    R = (RADIOS[OPC.datos.joy] || 52) * (typeof HUDED !== 'undefined' ? HUDED.escalaJoy() : 1);
    base.style.width = base.style.height = 2 * R + 'px';
    const p = Math.round(R * 0.77); pomo.style.width = pomo.style.height = p + 'px'; pomo.style.left = pomo.style.top = (R - p / 2 - 2) + 'px';
  }
  tamJoy(); OPC.alCambiar(k => { if (k === 'joy') tamJoy(); }); window.addEventListener('hud-cambio', tamJoy);
  const enJuego = () => G && !G.pausa && !G.fin && !G.modal;
  window.addEventListener('keydown', e => { teclas[e.code] = true; });   // Esc, P, Enter y 1-3 los maneja ui.js
  window.addEventListener('keyup', e => { teclas[e.code] = false; });
  function poner(x, y) {
    joy.ox = x; joy.oy = y; joy.dx = joy.dy = 0;
    base.style.display = 'block'; base.style.left = (x - R) + 'px'; base.style.top = (y - R) + 'px';
    pomo.style.transform = 'translate(0px,0px)';
  }
  function mover(x, y) {
    let dx = x - joy.ox, dy = y - joy.oy;
    const l = Math.hypot(dx, dy);
    if (l > R) {   // el joystick sigue al dedo si se pasa del borde
      joy.ox += dx - dx / l * R; joy.oy += dy - dy / l * R;
      base.style.left = (joy.ox - R) + 'px'; base.style.top = (joy.oy - R) + 'px';
      dx = dx / l * R; dy = dy / l * R;
    }
    joy.dx = dx / R; joy.dy = dy / R;
    pomo.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  let toque = null;   // 0.29: toque corto = clic del modo clásico
  const clicClasico = (x, y) => { if (typeof clasicoClic === 'function' && G && G.clasico) { const q = RENDER.aMundo(x, y); clasicoClic(q.x, q.y); } };
  function soltar() { joy.id = null; joy.dx = joy.dy = 0; base.style.display = 'none'; }
  const capa = document.getElementById('juego');
  capa.addEventListener('touchstart', e => {
    if (enJuego() && joy.id === null) { const t = e.changedTouches[0]; joy.id = t.identifier; poner(t.clientX, t.clientY); toque = { x: t.clientX, y: t.clientY, t: performance.now(), mov: 0 }; }
    e.preventDefault();
  }, { passive: false });
  capa.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { if (toque) toque.mov = Math.max(toque.mov, Math.hypot(t.clientX - toque.x, t.clientY - toque.y)); mover(t.clientX, t.clientY); } e.preventDefault(); }, { passive: false });
  const fin = e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { if (toque && e.type === 'touchend' && toque.mov < 14 && performance.now() - toque.t < 260) clicClasico(toque.x, toque.y); toque = null; soltar(); } };
  capa.addEventListener('touchend', fin); capa.addEventListener('touchcancel', fin);
  // 0.26: zoom de la cámara con la rueda, las teclas + / − y el pellizco de dos dedos
  const ZOOM_MIN = 0.7, ZOOM_MAX = 1.6;
  const zoom = z => OPC.poner('zoom', Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100);
  window.addEventListener('wheel', e => { if (!enJuego()) return; zoom(OPC.datos.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (!enJuego() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd') zoom(OPC.datos.zoom + 0.1);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoom(OPC.datos.zoom - 0.1);
  });
  let pellizco = null;
  const dedos = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  capa.addEventListener('touchstart', e => { if (e.touches.length === 2 && enJuego()) { soltar(); pellizco = { d0: dedos(e.touches), z0: OPC.datos.zoom }; } });
  capa.addEventListener('touchmove', e => { if (pellizco && e.touches.length === 2) zoom(pellizco.z0 * dedos(e.touches) / pellizco.d0); });
  const finPellizco = e => { if (e.touches.length < 2) pellizco = null; };
  capa.addEventListener('touchend', finPellizco); capa.addEventListener('touchcancel', finPellizco);
  let raton = false;
  capa.addEventListener('mousedown', e => { if (!enJuego()) return; raton = true; poner(e.clientX, e.clientY); toque = { x: e.clientX, y: e.clientY, t: performance.now(), mov: 0 }; });
  window.addEventListener('mousemove', e => { if (raton) { if (toque) toque.mov = Math.max(toque.mov, Math.hypot(e.clientX - toque.x, e.clientY - toque.y)); mover(e.clientX, e.clientY); } });
  window.addEventListener('mouseup', () => { if (raton) { raton = false; if (toque && toque.mov < 8 && performance.now() - toque.t < 400) clicClasico(toque.x, toque.y); toque = null; soltar(); } });

  let pausaMando = false;
  function dir() {
    let x = 0, y = 0;
    if (teclas.KeyA || teclas.ArrowLeft) x -= 1;
    if (teclas.KeyD || teclas.ArrowRight) x += 1;
    if (teclas.KeyW || teclas.ArrowUp) y -= 1;
    if (teclas.KeyS || teclas.ArrowDown) y += 1;
    if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    if (joy.dx || joy.dy) { const l = Math.hypot(joy.dx, joy.dy); return l < 0.15 ? { x: 0, y: 0 } : { x: joy.dx / Math.max(1, l), y: joy.dy / Math.max(1, l) }; }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of pads) {
      if (!g) continue;
      const b = g.buttons, start = !!(b[9] && b[9].pressed);
      if (start && !pausaMando) UI.pausa();
      pausaMando = start;
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.2) return { x: ax, y: ay };
      if (b[12] && b[12].pressed) y -= 1; if (b[13] && b[13].pressed) y += 1; if (b[14] && b[14].pressed) x -= 1; if (b[15] && b[15].pressed) x += 1;
      if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    }
    return { x: 0, y: 0 };
  }
  return { dir, soltar };
})();
