'use strict';
// Música (BGM original de Ragnarok) y efectos (.wav originales del data.grf). Nada de sonidos hechos por código.
const AUDIO = (() => {
  const O = OPC.datos;   // volúmenes en las opciones del jugador ('ro-opciones')
  const musica = new Audio(); musica.loop = true;
  let ctxA = null, actual = null, callado = false;
  const buffers = {}, ultimo = {};
  function cargar(nombre) {
    if (!ctxA || buffers[nombre] !== undefined) return;
    buffers[nombre] = null;
    fetch('assets/wav/' + nombre).then(r => r.arrayBuffer()).then(a => ctxA.decodeAudioData(a)).then(b => { buffers[nombre] = b; }).catch(() => { /* sin ese sonido */ });
  }
  // El navegador solo deja sonar después de tocar la pantalla
  function iniciar() {
    if (!ctxA) {
      try { ctxA = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      for (const id in (window.SPRITES || {})) for (const a of SPRITES[id].sonidos) for (const s of a[0] || []) if (s) cargar(s);
    }
    if (ctxA.state === 'suspended' && !callado) ctxA.resume();
    if (actual && musica.paused && !callado) musica.play().catch(() => { /* nada */ });
  }
  window.addEventListener('pointerdown', iniciar); window.addEventListener('keydown', iniciar);
  function tema(n) {
    if (actual === n) return;
    actual = n; musica.src = 'assets/bgm/' + n + '.mp3'; musica.volume = O.musica;
    if (!callado) musica.play().catch(() => { /* espera el primer toque */ });
  }
  // tipo 'monstruo': usa el volumen de monstruos; lo demás (habilidades, interfaz), el de efectos
  function sfx(nombre, v = 1, tipo) {
    const base = tipo === 'monstruo' ? O.monstruosVol : O.efectosVol;
    if (!nombre || !ctxA || callado || base <= 0) return;
    const ahora = performance.now();
    if (ultimo[nombre] && ahora - ultimo[nombre] < 90) return;   // con cientos de monstruos, no repetir el mismo sonido encima
    ultimo[nombre] = ahora;
    const b = buffers[nombre];
    if (b === undefined) return cargar(nombre);
    if (!b) return;
    const s = ctxA.createBufferSource(), g = ctxA.createGain();
    s.buffer = b; g.gain.value = base * v; s.connect(g).connect(ctxA.destination); s.start();
  }
  function sonidoDe(id, acc) {
    const S = window.SPRITES && SPRITES[id], fila = S && S.sonidos[acc] && S.sonidos[acc][0];
    return fila ? fila.find(Boolean) || null : null;
  }
  function silencio(si) {
    callado = si;
    if (si) { musica.pause(); if (ctxA) ctxA.suspend(); } else iniciar();
  }
  OPC.alCambiar(k => { if (k === 'musica') musica.volume = O.musica; });
  return { tema, sfx, sonidoDe, silencio };
})();
