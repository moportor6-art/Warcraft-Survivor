'use strict';
// Arranque y bucle principal.
function medirBordes() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;width:var(--sa-l);height:var(--sa-b);visibility:hidden';
  document.body.appendChild(d); const r = d.getBoundingClientRect(); window.SA_L = r.width || 0; window.SA_B = r.height || 0;
  d.style.width = 'var(--sa-r)'; d.style.height = 'var(--sa-t)'; const r2 = d.getBoundingClientRect(); window.SA_R = r2.width || 0; window.SA_T = r2.height || 0; d.remove();
}
ajustarPantalla(); medirBordes();
window.addEventListener('resize', medirBordes);

let ultimoT = performance.now(), acumulado = 0;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  const lim = AJ.fps ? 1000 / AJ.fps : 0;
  acumulado += ahora - ultimoT;
  ultimoT = ahora;
  if (lim && acumulado < lim - 1) return;
  const dt = Math.min(0.05, acumulado / 1000);
  acumulado = lim ? acumulado % lim : 0;
  if (!G) return;
  if (CINE.activa()) { CINE.actualizar(dt); if (CINE.activa()) { CINE.dibujar(); return; } }
  if (!G.pausa && !G.fin) actualizar(dt);
  dibujar();
}
requestAnimationFrame(bucle);

// Botón atrás de Android: en partida pausa; en una ventana la cierra; en el menú, pregunta si salir
window.psBack = () => {
  if (CINE.activa()) { CINE.saltar(); return 'ok'; }
  if (G && !G.fin) {
    if (G.modal === 'pausa') { UI.botonPausa(); return 'ok'; }
    if (!G.modal) { UI.botonPausa(); return 'ok'; }
    return 'ok';
  }
  for (const id of ['preparar', 'altar', 'opciones', 'notas']) if (document.getElementById(id).style.display === 'flex') { UI.menu(); return 'ok'; }
  if (document.getElementById('salir').style.display === 'flex') { document.getElementById('salir').style.display = 'none'; return 'ok'; }
  return 'exit';
};
// Al minimizar la app: pausa y silencio
window.juegoSilencio = si => { AUDIO.silencio(si); if (si && G && !G.fin && !G.modal) UI.botonPausa(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.fin && !G.modal) UI.botonPausa(); });

migrarSinWarcraft();   // (0.23)
UI.menu();
UI.aplicarFps();
try { NATIVO && NATIVO.updBooted(); } catch (e) { /* nada */ }   // el actualizador sabe que esta versión arrancó bien
