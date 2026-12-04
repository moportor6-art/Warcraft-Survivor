'use strict';
// Controles: joystick táctil (aparece donde pones el dedo, en la mitad izquierda), teclado y mando.
const ENTRADA = (() => {
  const teclas = {};
  const joy = { activo: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const base = document.getElementById('joy'), pomo = document.getElementById('joy-pomo');
  const R = 52;
  window.addEventListener('keydown', e => {
    teclas[e.code] = true;
    if (e.code === 'Escape' || e.code === 'KeyP') UI.botonPausa();
    if ((e.code === 'Space' || e.code === 'KeyE') && G) lanzarUlt();
  });
  window.addEventListener('keyup', e => { teclas[e.code] = false; });
  function enJuego() { return G && !G.pausa && !G.fin; }
  function poner(x, y) {
    joy.ox = x; joy.oy = y;
    base.style.display = 'block'; base.style.left = (x - R) + 'px'; base.style.top = (y - R) + 'px';
    pomo.style.transform = 'translate(0px,0px)';
  }
  function mover(x, y) {
    let dx = x - joy.ox, dy = y - joy.oy;
    const l = Math.hypot(dx, dy);
    if (l > R) { if (AJ.joyFijo) { dx = dx / l * R; dy = dy / l * R; } else { joy.ox += dx - dx / l * R; joy.oy += dy - dy / l * R; base.style.left = (joy.ox - R) + 'px'; base.style.top = (joy.oy - R) + 'px'; dx = dx / l * R; dy = dy / l * R; } }
    joy.dx = dx / R; joy.dy = dy / R;
    pomo.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  const capa = document.getElementById('juego');
  capa.addEventListener('touchstart', e => {
    if (!enJuego()) return;
    for (const t of e.changedTouches) if (typeof tocarPantalla === 'function' && tocarPantalla(t.clientX, t.clientY)) { e.preventDefault(); return; }
    for (const t of e.changedTouches) {
      if (joy.activo) break;
      joy.activo = true; joy.id = t.identifier; poner(t.clientX, t.clientY); joy.dx = joy.dy = 0;
    }
    e.preventDefault();
  }, { passive: false });
  capa.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) if (t.identifier === joy.id) mover(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });
  const fin = e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.activo = false; joy.id = null; joy.dx = joy.dy = 0; base.style.display = 'none'; } };
  capa.addEventListener('touchend', fin); capa.addEventListener('touchcancel', fin);
  // ratón (para probar en PC): arrastrar
  let raton = false;
  capa.addEventListener('mousedown', e => { if (!enJuego()) return; if (typeof tocarPantalla === 'function' && tocarPantalla(e.clientX, e.clientY)) return; raton = true; poner(e.clientX, e.clientY); });
  window.addEventListener('mousemove', e => { if (raton) mover(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (raton) { raton = false; joy.dx = joy.dy = 0; base.style.display = 'none'; } });
  function soltar() { joy.activo = false; joy.id = null; joy.dx = joy.dy = 0; raton = false; base.style.display = 'none'; }
  let ultMando = false;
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
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      const b = g.buttons;
      const u = b[0] && b[0].pressed || b[3] && b[3].pressed;
      if (u && !ultMando && G) lanzarUlt();
      ultMando = !!u;
      if (b[9] && b[9].pressed && !G.pausa) UI.botonPausa();
      if (Math.hypot(ax, ay) > 0.2) return { x: ax, y: ay };
      if (b[12] && b[12].pressed) y -= 1; if (b[13] && b[13].pressed) y += 1; if (b[14] && b[14].pressed) x -= 1; if (b[15] && b[15].pressed) x += 1;
      if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    }
    return { x: 0, y: 0 };
  }
  return { dir, soltar };
})();
