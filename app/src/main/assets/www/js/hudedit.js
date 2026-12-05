'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  EDITOR DE HUD (0.13.3): cada elemento del HUD (Warcraft, StarCraft y Diablo) se registra con su caja;
//  en el modo edición se puede mover, escalar y cambiar la opacidad de cada uno. Se guarda en los ajustes.
//  Elementos del canvas: HUDE.ini(ctx, id, nombre, [x, y, w, h]) … HUDE.fin(ctx)
//  Botones HTML (pausa, definitiva, tienda, joystick): se aplican con transform / opacity.
// ═══════════════════════════════════════════════════════════════════════════
const HUDE = (() => {
  const $ = id => document.getElementById(id);
  const reg = new Map();   // id → { n, r: [x, y, w, h] sin transformar }
  let editando = false, sel = null, arrastre = null;
  const HTML = [['btn-pausa', 'Botón de pausa'], ['btn-ult', 'Botón de la definitiva'], ['btn-tienda', 'Botón de tienda'], ['joy', 'Joystick']];
  const L = id => { const h = AJ.hud || {}; return Object.assign({ x: 0, y: 0, s: 1, o: 1 }, h[id] || {}); };
  function poner(id, v) { AJ.hud = AJ.hud || {}; AJ.hud[id] = Object.assign(L(id), v); }
  // ── elementos del canvas ──
  function ini(x, id, n, r) {
    reg.set(id, { n, r, t: performance.now() });
    const l = L(id), cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    x.save(); x.translate(cx + l.x, cy + l.y); x.scale(l.s, l.s); x.translate(-cx, -cy);
    x.globalAlpha *= l.o;
  }
  function fin(x) { x.restore(); }
  // punto de la pantalla → coordenadas del elemento sin transformar (para tocar sus botones)
  function punto(id, sx, sy) {
    const e = reg.get(id); if (!e) return [sx, sy];
    const l = L(id), r = e.r, cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    return [(sx - cx - l.x) / l.s + cx, (sy - cy - l.y) / l.s + cy];
  }
  function caja(id) {
    const e = reg.get(id); if (!e) return null;
    const l = L(id), r = e.r, cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    return [cx + l.x - r[2] * l.s / 2, cy + l.y - r[3] * l.s / 2, r[2] * l.s, r[3] * l.s];
  }
  // ── botones HTML ──
  function aplicarHtml() {
    for (const [id] of HTML) {
      const el = $(id); if (!el) continue;
      const l = L(id);
      el.style.transform = l.x || l.y || l.s !== 1 ? `translate(${l.x}px, ${l.y}px) scale(${l.s})` : '';
      el.style.opacity = l.o < 1 ? l.o : '';
    }
  }
  function registrarHtml() {
    for (const [id, n] of HTML) {
      const el = $(id); if (!el || el.offsetParent === null && getComputedStyle(el).display === 'none') { reg.delete(id); continue; }
      const t = el.style.transform; el.style.transform = '';
      const b = el.getBoundingClientRect(); el.style.transform = t;
      if (b.width && b.height) reg.set(id, { n, r: [b.left, b.top, b.width, b.height], html: true, t: performance.now() });
    }
  }
  // ── modo edición ──
  function crear() {
    if ($('hud-ed')) return;
    const d = document.createElement('div'); d.id = 'hud-ed';
    d.innerHTML = `<div id="hud-ed-barra"><b id="hud-ed-n">Toca un elemento del HUD</b>
      <label>Tamaño <input type="range" id="hud-ed-s" min="0.5" max="2" step="0.05"></label>
      <label>Opacidad <input type="range" id="hud-ed-o" min="0.15" max="1" step="0.05"></label>
      <button class="btn gris chico" id="hud-ed-r1">Restablecer</button><button class="btn gris chico" id="hud-ed-rt">Restablecer todo</button>
      <button class="btn chico" id="hud-ed-ok">Listo</button></div>
      <div id="hud-ed-ayuda">Arrastra para mover · usa las barras para tamaño y opacidad</div>`;
    document.body.appendChild(d);
    d.addEventListener('pointerdown', abajo); d.addEventListener('pointermove', mover); d.addEventListener('pointerup', () => { arrastre = null; }); d.addEventListener('pointercancel', () => { arrastre = null; });
    $('hud-ed-s').oninput = e => { if (sel) { poner(sel, { s: +e.target.value }); aplicarHtml(); } };
    $('hud-ed-o').oninput = e => { if (sel) { poner(sel, { o: +e.target.value }); aplicarHtml(); } };
    $('hud-ed-r1').onclick = () => { if (sel && AJ.hud) { delete AJ.hud[sel]; aplicarHtml(); barra(); } };
    $('hud-ed-rt').onclick = () => { AJ.hud = {}; aplicarHtml(); barra(); };
    $('hud-ed-ok').onclick = salir;
  }
  function barra() {
    const e = sel && reg.get(sel);
    $('hud-ed-n').textContent = e ? e.n : 'Toca un elemento del HUD';
    const l = L(sel); $('hud-ed-s').value = l.s; $('hud-ed-o').value = l.o;
    $('hud-ed-s').disabled = $('hud-ed-o').disabled = $('hud-ed-r1').disabled = !e;
    // la barra se aparta del elemento elegido (arriba o abajo)
    const c = sel && caja(sel), b = $('hud-ed-barra');
    const abajo = c && c[1] + c[3] / 2 < VH / 2;
    b.style.top = abajo ? 'auto' : '6px'; b.style.bottom = abajo ? '6px' : 'auto';
  }
  function vigentes() { const t = performance.now(); return [...reg.entries()].filter(([, e]) => t - e.t < 1500); }
  function abajo(ev) {
    if (ev.target.closest('#hud-ed-barra')) return;
    const sx = ev.clientX, sy = ev.clientY;
    let mejor = null, area = Infinity;
    for (const [id] of vigentes()) { const c = caja(id); if (c && sx >= c[0] - 6 && sx <= c[0] + c[2] + 6 && sy >= c[1] - 6 && sy <= c[1] + c[3] + 6 && c[2] * c[3] < area) { area = c[2] * c[3]; mejor = id; } }
    sel = mejor; barra();
    if (mejor) { const l = L(mejor); arrastre = { sx, sy, x: l.x, y: l.y }; }
    ev.preventDefault();
  }
  function mover(ev) {
    if (!arrastre || !sel) return;
    poner(sel, { x: Math.round(arrastre.x + ev.clientX - arrastre.sx), y: Math.round(arrastre.y + ev.clientY - arrastre.sy) });
    aplicarHtml();
  }
  function entrar() {
    if (!G) return;
    crear(); editando = true; sel = null;
    UI.cerrarModal('pausa'); G.pausa = true; G.modal = 'hud';
    for (const [id] of HTML) { const el = $(id); if (el && id === 'joy') el.classList.add('hud-ver'); }
    registrarHtml(); $('hud-ed').style.display = 'block'; barra();
  }
  function salir() {
    editando = false; arrastre = null; $('hud-ed').style.display = 'none';
    const j = $('joy'); if (j) j.classList.remove('hud-ver');
    guardarAjustes(); aplicarHtml();
    if (G) { G.modal = null; UI.botonPausa(); }
  }
  // dibuja las cajas de los elementos en el modo edición
  function dibujar(x) {
    if (!editando) return;
    registrarHtml();
    x.save(); x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, VW, VH);
    for (const [id, e] of vigentes()) {
      const c = caja(id); if (!c) continue;
      x.setLineDash(id === sel ? [] : [6, 4]); x.lineWidth = id === sel ? 3 : 1.5;
      x.strokeStyle = id === sel ? '#ffe060' : 'rgba(255,255,255,.8)'; x.strokeRect(c[0], c[1], c[2], c[3]);
      if (id === sel) { x.fillStyle = 'rgba(255,224,96,.12)'; x.fillRect(c[0], c[1], c[2], c[3]); }
      x.setLineDash([]); x.font = '10px sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(e.n, c[0] + 2, c[1] - 3);
    }
    x.restore();
  }
  document.addEventListener('DOMContentLoaded', aplicarHtml);
  if (document.readyState !== 'loading') setTimeout(aplicarHtml, 0);
  return { ini, fin, punto, caja, entrar, salir, dibujar, aplicarHtml, editando: () => editando };
})();
