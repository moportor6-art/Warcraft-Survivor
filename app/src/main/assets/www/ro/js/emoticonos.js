'use strict';
// Emoticonos originales de RO (0.19): un botón con el último usado que despliega la barra con todos; al elegir uno
// sale sobre tu personaje (y tu mercenario y mascota te siguen el juego). Alt+1…9 lanzan los primeros nueve.
// El botón y la barra son una pieza del editor del HUD ('h-emo').
const EMO = (() => {
  const $ = id => document.getElementById(id);
  const D = () => window.EMOS;
  const hoja = Object.assign(new Image(), { src: 'assets/ui/emoticonos.png' });
  const dur = id => { const d = D(); return d ? d.acciones[id].length * d.ms[id] / 1000 : 0; };
  let ultimo = 3, abierta = false;
  try { const u = JSON.parse(localStorage.getItem('ro-emo-ultimo')); if (Number.isInteger(u)) ultimo = u; } catch (e) { /* sin almacenamiento */ }
  function cuadro(id, i) {   // [x, y, w, h, ox, oy] del cuadro i del emoticono id
    const d = D(); const f = d.acciones[id]; const k = f[Math.min(f.length - 1, Math.max(0, i))];
    return k >= 0 ? d.cuadros[k] : null;
  }
  // Pinta un emoticono (cuadro i) con el origen en (x, y) y escala e
  function pintar(c, id, i, x, y, e = 1) {
    const q = cuadro(id, i); if (!q || !hoja.complete) return;
    c.drawImage(hoja, q[0], q[1], q[2], q[3], x - q[4] * e, y - q[5] * e, q[2] * e, q[3] * e);
  }
  function icono(cv, id) {   // miniatura centrada y reducida para caber en el botón
    const d = D(), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    const f = d.acciones[id]; let q = null, mejor = 0;   // el cuadro más grande de la animación
    for (let i = 0; i < f.length; i++) { const z = cuadro(id, i); if (z && z[2] * z[3] > mejor) { mejor = z[2] * z[3]; q = z; } }
    if (!q) return;
    const e = Math.min(1, (cv.width - 4) / q[2], (cv.height - 4) / q[3]);
    c.imageSmoothingEnabled = false;
    c.drawImage(hoja, q[0], q[1], q[2], q[3], (cv.width - q[2] * e) / 2, (cv.height - q[3] * e) / 2, q[2] * e, q[3] * e);
  }
  function lanzar(id) {
    if (!D() || !G || !D().acciones[id]) return;
    ultimo = id; try { localStorage.setItem('ro-emo-ultimo', JSON.stringify(id)); } catch (e) { /* sin almacenamiento */ }
    G.P.emo = { id, t0: G.t };
    if (G.mercE) G.mercE.emo = { id, t0: G.t + 0.35 };
    if (G.mascota) G.mascota.emo = { id, t0: G.t + 0.6 };
    pieza(); plegar();
  }
  function dibujar(c) {   // sobre la cabeza de cada uno
    if (!D() || !G) return;
    for (const [en, dy] of [[G.P, 74], [G.mercE, 74], [G.mascota, 46]]) {
      const m = en && en.emo; if (!m) continue;
      const t = G.t - m.t0, d = dur(m.id);
      if (t < 0) continue;
      if (t > d + 0.7) { en.emo = null; continue; }
      const al = t > d ? 1 - (t - d) / 0.7 : 1;
      c.save(); c.globalAlpha = al; pintar(c, m.id, Math.floor(t * 1000 / D().ms[m.id]), en.x, en.y - dy, 0.9); c.restore();
    }
  }
  function plegar() { abierta = false; const b = $('emo-barra'); if (b) b.style.display = 'none'; }
  function pieza() { const cv = $('emo-btn-cv'); if (cv && D()) icono(cv, ultimo); }
  function iniciar() {
    if (!D() || !$('h-emo') || $('emo-barra').children.length) return;
    const barra = $('emo-barra');
    for (let i = 0; i < D().acciones.length; i++) {
      const b = document.createElement('button'), cv = document.createElement('canvas'); cv.width = cv.height = 34; b.appendChild(cv); b.title = 'Emoticono ' + (i + 1) + (i < 9 ? ' (Alt+' + (i + 1) + ')' : '');
      b.onclick = e => { e.stopPropagation(); lanzar(i); }; barra.appendChild(b);
      hoja.complete ? icono(cv, i) : hoja.addEventListener('load', () => icono(cv, i), { once: true });
    }
    $('emo-btn').onclick = () => { abierta = !abierta; barra.style.display = abierta ? 'grid' : 'none'; };
    hoja.complete ? pieza() : hoja.addEventListener('load', pieza, { once: true });
  }
  document.addEventListener('DOMContentLoaded', iniciar); if (document.readyState !== 'loading') iniciar();
  addEventListener('keydown', e => {
    if (!e.altKey || !/^Digit[1-9]$/.test(e.code) || !G || G.modal) return;
    e.preventDefault(); lanzar(+e.code.slice(5) - 1);
  });
  return { lanzar, dibujar, plegar, get ultimo() { return ultimo; }, get abierta() { return abierta; }, total: () => (D() ? D().acciones.length : 0) };
})();
