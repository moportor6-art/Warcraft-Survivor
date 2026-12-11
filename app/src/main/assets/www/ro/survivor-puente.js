'use strict';
// Puente de Ragnarok Survivor dentro de Warcraft Survivor (0.24). Lo copia tools/ragnarok/traer.sh en www/ro/
// y lo carga lo primero de ro/index.html: no editar la copia de ro/, sino tools/ragnarok/survivor-puente.js.
//  · «Salir» del menú de Ragnarok y el botón atrás de Android en su menú vuelven al menú de StarCraft / Diablo II
//    en lugar de cerrar la app.
//  · Un botón «◀ StarCraft · Diablo» en el menú principal de Ragnarok hace lo mismo.
//  · Todo lo demás (guardado 'ro-*', opciones, actualizador, exportar/importar) es el de Ragnarok tal cual.
(() => {
  window.RO_EN_SURVIVOR = true;
  let saliendo = false;
  const volver = () => {
    if (saliendo) return; saliendo = true;
    try { if (window.juegoSilencio) window.juegoSilencio(true); } catch (e) { /* nada */ }
    location.href = '../index.html';
  };
  // «Salir» → «¿Seguro?» → sí: vuelve al Survivor
  document.addEventListener('click', e => {
    if (e.target && e.target.closest && e.target.closest('#salir-si')) { e.preventDefault(); e.stopImmediatePropagation(); volver(); }
  }, true);
  window.addEventListener('load', () => {
    // atrás de Android: lo decide Ragnarok (pausa, cerrar ventanas…); cuando él cerraría la app, se vuelve al Survivor
    const deRO = window.psBack;
    window.psBack = () => { const r = deRO ? deRO() : 'exit'; if (r === 'exit') { volver(); return 'ok'; } return r; };
    const b = document.createElement('button');
    b.id = 'survivor-volver'; b.type = 'button'; b.textContent = '◀ StarCraft · Diablo';
    b.style.cssText = 'position:fixed;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:9000;'
      + 'width:auto;height:auto;min-width:0;margin:0;padding:5px 12px;font:bold 12px sans-serif;color:#1c2a5c;background:linear-gradient(#ffffff,#d8dcea);'
      + 'border:1px solid #7f8bb8;border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,.4);display:none';
    b.onclick = volver;
    document.body.appendChild(b);
    const menu = document.getElementById('menu');
    const ver = () => { b.style.display = menu && getComputedStyle(menu).display !== 'none' ? 'block' : 'none'; };
    ver(); setInterval(ver, 400);
  });
})();
