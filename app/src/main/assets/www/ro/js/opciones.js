'use strict';
// Opciones del jugador (localStorage 'ro-opciones'): gráficos, FPS y sonido. El volumen viejo ('ro-vol') se migra aquí.
const OPC = (() => {
  const BASE = {
    calidad: 'alta',        // resolución del lienzo: alta (hasta 2x), media (1.5x), baja (1x)
    efectos: 'todos',       // todos | reducidos (menos efectos a la vez)
    cadaveres: true,        // animación de muerte de los monstruos
    numeros: true,          // números de daño sobre los monstruos
    verFps: false,          // contador de FPS en pantalla
    fps: 0,                 // 0 = sin límite (la frecuencia de la pantalla), 30 o 60
    musica: 0.6, efectosVol: 0.8, monstruosVol: 0.8,
    fondoApp: false,        // seguir sonando al minimizar la app
    auto: false,            // elegir solo las mejoras al subir de nivel (sin pausar)
    meta: '',               // clase meta (perfil de build): id de METAS o '' = según tu clase
    joy: 'normal',          // tamaño del joystick: chico | normal | grande
    ui: 'auto',             // tamaño de la interfaz: auto (según la pantalla) o 1, 1.25, 1.5, 2
    arcana: '',             // 0.19: arcana elegida para la salida
    maldicion: 0,           // 0.16.2: nivel de Maldición (0-5): más dificultad, más recompensa
    autoCamino: false,      // 0.16: la guía de Navegación hace caminar solo al personaje
    vibracion: 'normal',    // vibración (solo Android): apagada | suave | normal | fuerte
    calidadImg: 'clasica',  // 0.30: clasica (originales) | mejorada (ampliado 2× con Real-ESRGAN)
    mapas: 'normal',        // 0.31: calidad de mapas: normal | alta (re-render 1.5×)
    nitidez: 'suave',       // 0.31: sprites suaves o nítidos (píxel)
    fondo: 'azar',          // 0.32: fondo del menú: azar (19 ilustraciones oficiales) | original (pantalla de título)
    reiniciar: true,        // 0.39: al volver de una salida se reinician clase y niveles (se conserva el equipo)
    clasico: false,         // 0.29: modo clásico (clic para caminar y atacar, sin oleadas)
    teclas: false,          // ayuda de teclas en pantalla (PC)
    zoom: 1,                // 0.26: zoom de la cámara (0.7 lejos … 1.6 cerca): rueda, +/-, pellizco o Opciones
    texto: 'normal',        // 0.26: tamaño del texto de las ventanas: pequeno | normal | grande | enorme
  };
  let o = Object.assign({}, BASE);
  try {
    const viejo = JSON.parse(localStorage.getItem('ro-vol') || 'null');   // volumen de las versiones anteriores
    if (viejo) { if (viejo.musica !== undefined) o.musica = viejo.musica; if (viejo.efectos !== undefined) o.efectosVol = o.monstruosVol = viejo.efectos; }
    Object.assign(o, JSON.parse(localStorage.getItem('ro-opciones') || '{}'));
  } catch (e) { /* nada */ }
  if (typeof o.fondo === 'boolean') { o.fondoApp = o.fondo; o.fondo = 'azar'; }   // 0.39: antes compartían nombre el sonido en segundo plano y el fondo del menú
  const avisos = [];
  function poner(k, v) {
    o[k] = v;
    try { localStorage.setItem('ro-opciones', JSON.stringify(o)); } catch (e) { /* nada */ }
    for (const f of avisos) f(k, v);
  }
  // Clase meta y Auto son del personaje (0.10.1): al elegir personaje se cargan; al cambiarlos se guardan en él
  function dePersonaje(pj) { o.meta = pj.meta || ''; o.auto = !!pj.auto; }
  avisos.push((k, v) => { if ((k === 'meta' || k === 'auto') && typeof GUARDADO !== 'undefined' && GUARDADO.pj) { GUARDADO.pj[k] = v; GUARDADO.guardar(); } });
  const VIB = { suave: 0.5, normal: 1, fuerte: 1.6 };
  let ultVib = 0;
  function vibrar(ms) {   // 0.15.2: solo en la APK (BRNative); en PC no hace nada
    const f = VIB[o.vibracion]; if (!f || typeof BRNative === 'undefined' || !BRNative.vibrar) return;
    const t = Date.now(); if (t - ultVib < 80) return; ultVib = t;
    try { BRNative.vibrar(Math.round(ms * f)); } catch (e) { /* nada */ }
  }
  // 0.39: presets de calidad gráfica; «personalizado» = ningún preset coincide con los ajustes sueltos
  const PRESETS = {
    rendimiento: { calidad: 'baja', efectos: 'reducidos', fps: 30, calidadImg: 'clasica', mapas: 'normal', nitidez: 'suave', desc: 'Para celulares modestos o para ahorrar batería: resolución baja, pocos efectos, 30 FPS y recursos originales.' },
    equilibrado: { calidad: 'alta', efectos: 'todos', fps: 0, calidadImg: 'clasica', mapas: 'normal', nitidez: 'suave', desc: 'Lo recomendado para empezar: resolución alta, todos los efectos y recursos originales de RO.' },
    mejorada: { calidad: 'alta', efectos: 'todos', fps: 0, calidadImg: 'mejorada', mapas: 'normal', nitidez: 'suave', desc: 'Sprites, íconos y cartas ampliados 2× con IA. Se ve más nítido; carga un poco más.' },
    maxima: { calidad: 'alta', efectos: 'todos', fps: 0, calidadImg: 'mejorada', mapas: 'alta', nitidez: 'suave', desc: 'Todo en lo más alto: imágenes mejoradas y mapas a 1.5×. Pide un celular potente.' },
  };
  const presetActual = () => Object.keys(PRESETS).find(k => ['calidad', 'efectos', 'fps', 'calidadImg', 'mapas', 'nitidez'].every(c => o[c] === PRESETS[k][c])) || 'personalizado';
  function aplicarPreset(k) { const p = PRESETS[k]; if (!p) return; for (const c of ['calidad', 'efectos', 'fps', 'calidadImg', 'mapas', 'nitidez']) poner(c, p[c]); }
  const DPR = { alta: 2, media: 1.5, baja: 1 };
  return {
    get datos() { return o; },
    poner, dePersonaje, vibrar, PRESETS, presetActual, aplicarPreset,
    alCambiar: f => avisos.push(f),
    dprMax: () => DPR[o.calidad] || 2,
    maxEfectos: () => (o.efectos === 'reducidos' ? 35 : 90),
  };
})();
