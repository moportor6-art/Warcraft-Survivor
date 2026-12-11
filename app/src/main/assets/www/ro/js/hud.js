'use strict';
// Editor del HUD (0.15.3): mover, escalar (también ancho y alto por separado), girar, dar opacidad y ocultar cada pieza del HUD.
// Un perfil por dispositivo (táctil / PC), preajustes (Zurdo, Compacto, Grande, Transparente) y 3 diseños propios. Se guarda en ro-opciones (OPC.datos.hud).
// Posiciones en % de la pantalla (x, y), así sirven en cualquier tamaño. Se aplican con las propiedades CSS translate / rotate / scale / filter.
const HUDED = (() => {
  const $ = id => document.getElementById(id);
  const ELEMS = [
    ['h-izq', 'Estado (HP, SP, Exp)'], ['h-atajos', 'Habilidades'], ['h-items', 'Ítems F1-F8'], ['h-tiempo', 'Tiempo'], ['h-der', 'Zeny, muertes y pausa'],
    ['h-mini', 'Minimapa'], ['h-bt', 'Botones (Nav, Inv, Equip…)'], ['h-jefe', 'Barra del jefe'], ['h-exp-barra', 'Barra de experiencia'], ['h-hablar', 'Botón Hablar'],
    ['h-navinfo', 'Guía de Navegación'], ['h-est', 'Estados alterados'], ['h-mision', 'Misiones activas'], ['h-emo', 'Emoticonos (botón y barra)'], ['h-vel', 'Velocidad del juego (x1 a x10)'], ['h-aviso', 'Avisos'], ['h-banner', 'Banner de zona'], ['h-obtenido', 'Objetos obtenidos'],
    ['joy', 'Joystick'], ['fps', 'Contador de FPS'],
  ];
  const DEF = { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1, v: 1 };
  const disp = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'tactil' : 'pc');
  function leer() {
    let h = OPC.datos.hud;
    if (!h || typeof h !== 'object') h = {};
    h.tactil = h.tactil || {}; h.pc = h.pc || {}; h.mios = h.mios || {}; if (h.rejilla === undefined) h.rejilla = true;
    return h;
  }
  let hud = leer(), editando = false, perfilEd = disp(), sel = 'h-izq', deshacer = [], snap = '', pend = 0, tocando = false;
  const val = (id, p = hud[perfilEd]) => Object.assign({}, DEF, p[id]);
  const guardar = () => { clearTimeout(pend); pend = setTimeout(() => OPC.poner('hud', hud), 250); };

  function aplicar(perfil = hud[disp()]) {
    for (const [id] of ELEMS) {
      const el = $(id); if (!el) continue;
      const v = val(id, perfil), esJoy = id === 'joy', z = esJoy ? 1 : (parseFloat(getComputedStyle(el).zoom) || 1);
      el.style.translate = esJoy || (!v.x && !v.y) ? '' : `${(v.x * innerWidth / 100 / z).toFixed(1)}px ${(v.y * innerHeight / 100 / z).toFixed(1)}px`;
      el.style.rotate = v.r ? v.r + 'deg' : '';
      el.style.scale = esJoy || (v.s === 1 && v.sx === 1 && v.sy === 1) ? '' : `${(v.s * v.sx).toFixed(3)} ${(v.s * v.sy).toFixed(3)}`;
      el.style.filter = v.o < 1 ? `opacity(${v.o})` : '';
      el.classList.toggle('hud-off', !v.v);
    }
    setTimeout(() => window.dispatchEvent(new Event('hud-cambio')));
  }
  const escalaJoy = () => { const v = val('joy', hud[disp()]); return v.s; };

  // ─── Cambios ───
  function cambiar(id, c) {
    const p = hud[perfilEd], v = Object.assign(val(id), c);
    v.s = Math.min(3, Math.max(0.2, v.s)); v.sx = Math.min(2.5, Math.max(0.3, v.sx)); v.sy = Math.min(2.5, Math.max(0.3, v.sy));
    v.o = Math.min(1, Math.max(0.1, v.o)); v.x = Math.min(100, Math.max(-100, v.x)); v.y = Math.min(100, Math.max(-100, v.y));
    v.r = ((v.r + 180) % 360 + 360) % 360 - 180;
    const o = {}; for (const k in DEF) if (v[k] !== DEF[k]) o[k] = +(+v[k]).toFixed(3);
    if (Object.keys(o).length) p[id] = o; else delete p[id];
    aplicar(p); refrescar(); guardar();
  }
  const empujar = () => { deshacer.push(JSON.stringify(hud[perfilEd])); if (deshacer.length > 60) deshacer.shift(); };
  function deshaz() {
    if (!deshacer.length) return;
    hud[perfilEd] = JSON.parse(deshacer.pop()); aplicar(hud[perfilEd]); refrescar(); guardar();
  }
  function reiniciarTodo() { empujar(); hud[perfilEd] = {}; aplicar(hud[perfilEd]); refrescar(); guardar(); }

  // ─── Preajustes ───
  const PRE = {
    zurdo() {   // espeja a la izquierda/derecha lo que está en un costado
      const p = {}; aplicar(p); const W = innerWidth;
      for (const [id] of ELEMS) {
        const el = $(id); if (!el || id === 'joy') continue; const r = el.getBoundingClientRect(); if (!r.width) continue;
        const cx = (r.left + r.right) / 2; if (Math.abs(cx - W / 2) > 0.15 * W) p[id] = { x: +((W - 2 * cx) / W * 100).toFixed(2) };
      }
      return p;
    },
    compacto() { const p = {}; for (const [id] of ELEMS) if (!['joy', 'h-exp-barra', 'h-aviso', 'h-banner'].includes(id)) p[id] = { s: 0.8 }; return p; },
    grande() { const p = {}; for (const id of ['h-bt', 'h-atajos', 'h-items', 'h-der', 'h-mini']) p[id] = { s: 1.25 }; p.joy = { s: 1.25 }; return p; },
    transparente() { const p = {}; for (const id of ['h-izq', 'h-atajos', 'h-items', 'h-bt', 'h-mini', 'h-der']) p[id] = { o: 0.6 }; return p; },
    predeterminado() { return {}; },
  };
  function preajuste(n) { empujar(); hud[perfilEd] = PRE[n](); aplicar(hud[perfilEd]); refrescar(); guardar(); }
  function guardarSlot(n) { hud.mios[n] = JSON.parse(JSON.stringify(hud[perfilEd])); guardar(); aviso(`Diseño ${n} guardado`); }
  function cargarSlot(n) { if (!hud.mios[n]) { aviso(`El diseño ${n} está vacío`); return; } empujar(); hud[perfilEd] = JSON.parse(JSON.stringify(hud.mios[n])); aplicar(hud[perfilEd]); refrescar(); guardar(); aviso(`Diseño ${n} cargado`); }

  // ─── Panel ───
  const SL = [   // [clave, texto, mín, máx, paso, a pantalla, de pantalla, unidad]
    ['s', 'Tamaño', 20, 300, 1, v => v * 100, v => v / 100, '%'], ['sx', 'Ancho', 30, 250, 1, v => v * 100, v => v / 100, '%'], ['sy', 'Alto', 30, 250, 1, v => v * 100, v => v / 100, '%'],
    ['r', 'Giro', -180, 180, 1, v => v, v => v, '°'], ['o', 'Opacidad', 10, 100, 1, v => v * 100, v => v / 100, '%'],
    ['x', 'Posición X', -100, 100, 0.5, v => v, v => v, '%'], ['y', 'Posición Y', -100, 100, 0.5, v => v, v => v, '%'],
  ];
  let panel = null, msgT = 0;
  function aviso(t) { const m = $('hp-msg'); if (!m) return; m.textContent = t; clearTimeout(msgT); msgT = setTimeout(() => { m.textContent = ''; }, 2200); }
  function construir() {
    if (panel) return;
    panel = document.createElement('div'); panel.id = 'hud-panel';
    panel.innerHTML = `<div class="hp-cab"><b>Editar HUD</b><span id="hp-msg"></span><button id="hp-pos" title="Mover el panel arriba/abajo">⇅</button><button id="hp-min" title="Minimizar">▾</button></div>
<div class="hp-cuerpo">
 <label class="hp-fila hp-el">Elemento <select id="hp-el">${ELEMS.map(e => `<option value="${e[0]}">${e[1]}</option>`).join('')}</select></label>
 ${SL.map(s => `<label class="hp-fila">${s[1]} <input type="range" id="hp-${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}"><output id="ho-${s[0]}"></output></label>`).join('')}
 <div class="hp-fila hp-btns"><button data-giro="-90">⟲ 90°</button><button data-giro="-15">⟲ 15°</button><button data-giro="0">0°</button><button data-giro="15">15° ⟳</button><button data-giro="90">90° ⟳</button></div>
 <label class="hp-fila">Visible <input type="checkbox" id="hp-v"></label>
 <div class="hp-fila hp-btns"><button id="hp-reset-el">Reiniciar este</button><button id="hp-undo">Deshacer</button><button id="hp-reset">Restablecer todo</button></div>
 <label class="hp-fila">Perfil <select id="hp-perfil"><option value="tactil">Táctil (celular)</option><option value="pc">PC</option></select></label>
 <label class="hp-fila">Preajuste <select id="hp-pre"><option value="predeterminado">Predeterminado</option><option value="zurdo">Zurdo (espejo)</option><option value="compacto">Compacto</option><option value="grande">Botones grandes</option><option value="transparente">Transparente</option></select><button id="hp-pre-ok">Aplicar</button></label>
 <label class="hp-fila">Mis diseños <select id="hp-slot"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select><button id="hp-gua">Guardar</button><button id="hp-car">Cargar</button></label>
 <label class="hp-fila">Imán a la cuadrícula <input type="checkbox" id="hp-rej"></label>
 <p class="hp-ayuda">Arrastra una pieza para moverla · dos dedos: tamaño y giro · rueda del ratón: tamaño (Mayús: giro) · flechas: afinar.</p>
 <div class="hp-fila hp-btns"><button id="hp-cancel">Cancelar</button><button id="hp-ok">Listo</button></div>
</div>`;
    document.body.appendChild(panel);
    $('hp-el').onchange = e => { seleccionar(e.target.value); };
    for (const s of SL) {
      const i = $('hp-' + s[0]);
      i.oninput = () => { if (!tocando) { empujar(); tocando = true; } cambiar(sel, { [s[0]]: s[6](+i.value) }); };
      i.onchange = () => { tocando = false; };
    }
    $('hp-v').onchange = e => { empujar(); cambiar(sel, { v: e.target.checked ? 1 : 0 }); };
    panel.querySelectorAll('[data-giro]').forEach(b => { b.onclick = () => { empujar(); const g = +b.dataset.giro; cambiar(sel, { r: g === 0 ? 0 : val(sel).r + g }); }; });
    $('hp-reset-el').onclick = () => { empujar(); cambiar(sel, DEF); };
    $('hp-undo').onclick = deshaz; $('hp-reset').onclick = () => { if (confirm('¿Restablecer todo el HUD de este perfil?')) reiniciarTodo(); };
    $('hp-perfil').onchange = e => { perfilEd = e.target.value; deshacer = []; aplicar(hud[perfilEd]); refrescar(); };
    $('hp-pre-ok').onclick = () => preajuste($('hp-pre').value);
    $('hp-gua').onclick = () => guardarSlot($('hp-slot').value); $('hp-car').onclick = () => cargarSlot($('hp-slot').value);
    $('hp-rej').onchange = e => { hud.rejilla = e.target.checked; guardar(); };
    $('hp-min').onclick = () => { panel.classList.toggle('min'); $('hp-min').textContent = panel.classList.contains('min') ? '▴' : '▾'; };
    $('hp-pos').onclick = () => panel.classList.toggle('arriba');
    $('hp-ok').onclick = () => cerrar(true); $('hp-cancel').onclick = () => cerrar(false);
  }
  function refrescar() {
    if (!panel) return;
    const v = val(sel), esJoy = sel === 'joy';
    $('hp-el').value = sel; $('hp-perfil').value = perfilEd; $('hp-rej').checked = !!hud.rejilla; $('hp-v').checked = !!v.v;
    for (const s of SL) {
      const i = $('hp-' + s[0]), n = s[5](v[s[0]]); i.value = n; $('ho-' + s[0]).textContent = (+n.toFixed(1)) + s[7];
      i.disabled = esJoy && ['x', 'y', 'sx', 'sy'].includes(s[0]);
    }
  }
  function seleccionar(id) {
    sel = id;
    for (const [i] of ELEMS) { const el = $(i); if (el) el.classList.toggle('hud-sel', i === id); }
    refrescar();
  }

  // ─── Arrastre con dedo, ratón o dos dedos ───
  const ptrs = new Map(); let arr = null, pinza = null;
  const hoy = () => (document.body.classList.contains('hud-editando') && editando);
  document.addEventListener('pointerdown', e => {
    if (!hoy() || e.target.closest('#hud-panel')) return;
    e.preventDefault(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const el = e.target.closest('.hud-ed');
    if (ptrs.size === 1 && el) { seleccionar(el.id); empujar(); const v = val(el.id); arr = { x0: e.clientX, y0: e.clientY, vx: v.x, vy: v.y }; }
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], v = val(sel);
      pinza = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, an: Math.atan2(b.y - a.y, b.x - a.x), s: v.s, r: v.r }; arr = null; empujar();
    }
  }, true);
  document.addEventListener('pointermove', e => {
    if (!hoy() || !ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinza && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      cambiar(sel, { s: pinza.s * Math.hypot(a.x - b.x, a.y - b.y) / pinza.d, r: Math.round(pinza.r + (Math.atan2(b.y - a.y, b.x - a.x) - pinza.an) * 180 / Math.PI) });
    } else if (arr && sel !== 'joy') {
      const paso = hud.rejilla ? 1 : 0.1;
      let x = arr.vx + (e.clientX - arr.x0) / innerWidth * 100, y = arr.vy + (e.clientY - arr.y0) / innerHeight * 100;
      x = Math.round(x / paso) * paso; y = Math.round(y / paso) * paso;
      cambiar(sel, { x, y });
      const r = $(sel).getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;   // que el centro no se salga de la pantalla
      if (cx < 0 || cx > innerWidth || cy < 0 || cy > innerHeight) cambiar(sel, { x: x - (cx < 0 ? cx : cx > innerWidth ? cx - innerWidth : 0) / innerWidth * 100, y: y - (cy < 0 ? cy : cy > innerHeight ? cy - innerHeight : 0) / innerHeight * 100 });
    }
  }, true);
  const suelta = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinza = null; if (!ptrs.size) arr = null; };
  document.addEventListener('pointerup', suelta, true); document.addEventListener('pointercancel', suelta, true);
  document.addEventListener('wheel', e => {
    if (!hoy() || e.target.closest('#hud-panel')) return;
    e.preventDefault(); empujar(); const v = val(sel);
    if (e.shiftKey) cambiar(sel, { r: v.r + (e.deltaY > 0 ? -5 : 5) }); else cambiar(sel, { s: v.s * (e.deltaY > 0 ? 0.95 : 1.05) });
  }, { passive: false, capture: true });
  window.addEventListener('keydown', e => {
    if (!hoy()) return;
    if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '') && !['Escape'].includes(e.code)) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape') { cerrar(true); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (d && sel !== 'joy') { e.preventDefault(); empujar(); const v = val(sel), k = e.shiftKey ? 2 : 0.5; cambiar(sel, { x: v.x + d[0] * k, y: v.y + d[1] * k }); }
  }, true);

  // ─── Abrir y cerrar ───
  function abrir() {
    if (editando) return;
    editando = true; hud = leer(); snap = JSON.stringify(hud); perfilEd = disp(); deshacer = []; ptrs.clear(); arr = pinza = null;
    construir(); document.body.classList.add('hud-editando'); panel.classList.remove('min');
    for (const [id] of ELEMS) { const el = $(id); if (el) el.classList.add('hud-ed'); }
    aplicar(hud[perfilEd]); seleccionar(sel);
    if (typeof G !== 'undefined' && G) { const h = $('hud'); h.classList.remove('ciudad'); }
  }
  function cerrar(guardado) {
    if (!editando) return;
    editando = false; clearTimeout(pend);
    if (!guardado) { hud = JSON.parse(snap); }
    OPC.poner('hud', hud);
    document.body.classList.remove('hud-editando');
    for (const [id] of ELEMS) { const el = $(id); if (el) el.classList.remove('hud-ed', 'hud-sel'); }
    if (typeof G !== 'undefined' && G && G.ciudad) $('hud').classList.add('ciudad');
    aplicar(hud[disp()]);
  }

  aplicar(); window.addEventListener('resize', () => aplicar(editando ? hud[perfilEd] : hud[disp()]));
  OPC.alCambiar(k => { if (k === 'ui') aplicar(editando ? hud[perfilEd] : hud[disp()]); });
  return { abrir, cerrar, cambiar, aplicar, preajuste, ELEMS, escalaJoy, get editando() { return editando; }, get datos() { return hud; }, get perfil() { return perfilEd; }, val };
})();
