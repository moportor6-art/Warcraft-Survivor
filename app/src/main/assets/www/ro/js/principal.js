'use strict';
// Arranque y bucle principal.
let ultimoT = performance.now(), fpsN = 0, fpsT = 0;
const fpsCaja = document.getElementById('fps');
function bucle(ahora) {
  requestAnimationFrame(bucle);
  // Límite de FPS (opción): 30 o 60 se salta cuadros; sin límite = la frecuencia de la pantalla
  const lim = OPC.datos.fps;
  if (lim && ahora - ultimoT < 1000 / lim - 2) return;
  const dt = Math.min(0.05, (ahora - ultimoT) / 1000);
  ultimoT = ahora;
  fpsN++;
  if (ahora - fpsT >= 500) {
    const fps = fpsN * 1000 / (ahora - fpsT); fpsCaja.textContent = Math.round(fps) + ' FPS'; fpsN = 0; fpsT = ahora;
    // 0.52: si la pantalla se llena de efectos y los FPS caen, se reduce solo la superficie de efectos aditivos que se dibuja (el daño no cambia); al recuperarse vuelve a subir
    const meta = lim || 60;   // por debajo de ~50 FPS (o 25 con el límite en 30) empieza a recortar
    if (G && !G.pausa && !document.hidden) window.FXESC = fps < meta * 0.6 ? Math.max(0.2, (window.FXESC || 1) * 0.7) : fps < meta * 0.85 ? Math.max(0.2, (window.FXESC || 1) * 0.9) : Math.min(1, (window.FXESC || 1) + 0.1);
  }
  fpsCaja.style.display = OPC.datos.verFps ? 'block' : 'none';
  if (G && !G.pausa && !G.fin && !G.modal && MAPA.listo) {   // espera a que el mapa termine de cargar
    const n = G.ciudad ? 1 : (G.velJuego || 1);   // 0.51: x2/x4/x5/x10 = varios pasos de simulación por cuadro (mismo dt, nada se salta)
    for (let i = 0; i < n && G && !G.pausa && !G.fin && !G.modal; i++) actualizar(dt);
  }
  RENDER.dibujar();
  UI.hud(dt);
}
requestAnimationFrame(bucle);
// 0.51: botones de velocidad del juego (para pruebas y para pasar rápido los tramos tranquilos)
for (const b of document.querySelectorAll('#h-vel button')) b.addEventListener('click', e => { e.stopPropagation(); if (G) G.velJuego = +b.dataset.v; });
setInterval(() => { for (const b of document.querySelectorAll('#h-vel button')) b.classList.toggle('on', +b.dataset.v === ((G && G.velJuego) || 1)); }, 200);

// Botón atrás de Android: en partida pausa; en una ventana vuelve al menú; en el menú pregunta si salir
window.psBack = () => {
  if (G && !G.fin) { if (G.modal === 'opciones') UI.volverOpciones(); else if (G.modal === 'panel') PANEL.cerrar(); else if (G.modal === 'kafra' || G.modal === 'estilista' || G.modal === 'mundos') UI.ver(null) || (G.modal = null); else if (!G.modal || G.modal === 'pausa') UI.pausa(); return 'ok'; }
  if (G && G.fin) { UI.menu(); return 'ok'; }
  for (const id of ['opciones', 'seleccion', 'crear', 'mundos', 'kafra', 'salir']) if ($(id).style.display === 'flex') { UI.menu(); return 'ok'; }
  return 'exit';
};
// Al minimizar la app: pausa
window.juegoSilencio = si => { if (!si || !OPC.datos.fondoApp) AUDIO.silencio(si); if (si && G && !G.fin && !G.modal) UI.pausa(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.fin && !G.modal) UI.pausa(); });

UI.menu();
try { NATIVO && NATIVO.updBooted(); } catch (e) { /* nada */ }   // el actualizador sabe que esta versión arrancó bien
