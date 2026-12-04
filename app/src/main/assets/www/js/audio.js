'use strict';
// Sonido hecho por código (Web Audio): golpes, disparos, hechizos, subida de nivel, jefes y música ambiental.
const AUDIO = (() => {
  let ctx = null, master = null, sfxG = null, musG = null, ruido = null;
  let musica = null;
  const ult = {};   // límite de repeticiones por efecto
  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.connect(ctx.destination);
      sfxG = ctx.createGain(); sfxG.connect(master);
      musG = ctx.createGain(); musG.connect(master);
      const n = ctx.sampleRate;
      ruido = ctx.createBuffer(1, n, n);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      volumen();
      cargarMuestra('oveja', 'assets/sonido/oveja.wav');
    } catch (e) { ctx = null; }
  }
  function volumen() {
    if (!ctx) return;
    sfxG.gain.value = AJ.sfx ? AJ.volSfx : 0;
    musG.gain.value = AJ.musica ? AJ.volMus * 0.5 : 0;
  }
  function tono(f, dur, tipo, vol, f2, ret) {
    const t = ctx.currentTime + (ret || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || 'square'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + dur + 0.02);
  }
  function soplo(dur, vol, fq, q, f2, ret) {
    const t = ctx.currentTime + (ret || 0);
    const s = ctx.createBufferSource(); s.buffer = ruido;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(fq, t); fl.Q.value = q || 1;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(sfxG); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const SFX = {
    tajo:    () => soplo(0.12, 0.25, 1800, 1.5, 500),
    golpe:   () => { soplo(0.08, 0.18, 600, 1); tono(140, 0.08, 'triangle', 0.12, 70); },
    disparo: () => tono(900, 0.07, 'square', 0.05, 400),
    flecha:  () => soplo(0.09, 0.12, 3000, 2, 1500),
    fuego:   () => soplo(0.3, 0.2, 400, 0.7, 1200),
    hielo:   () => { tono(1800, 0.2, 'sine', 0.06, 2600); soplo(0.25, 0.1, 5000, 3); },
    rayo:    () => { soplo(0.18, 0.25, 2500, 0.6, 400); tono(80, 0.2, 'sawtooth', 0.06, 40); },
    nova:    () => { soplo(0.4, 0.3, 300, 0.8, 80); tono(90, 0.3, 'sine', 0.2, 40); },
    luz:     () => { tono(660, 0.4, 'sine', 0.08); tono(990, 0.4, 'sine', 0.06, null, 0.06); tono(1320, 0.5, 'sine', 0.05, null, 0.12); },
    invocar: () => { tono(200, 0.35, 'sawtooth', 0.06, 500); soplo(0.4, 0.12, 900, 1.5, 300); },
    muerte:  () => soplo(0.15, 0.1, 300, 1, 100),
    xp:      () => tono(1200 + Math.random() * 300, 0.05, 'sine', 0.04, 1800),
    oro:     () => { tono(1600, 0.06, 'square', 0.04); tono(2200, 0.08, 'square', 0.035, null, 0.05); },
    nivel:   () => [523, 659, 784, 1046].forEach((f, i) => tono(f, 0.22, 'triangle', 0.12, null, i * 0.08)),
    dano:    () => { tono(220, 0.15, 'sawtooth', 0.1, 90); },
    jefe:    () => { tono(110, 1.2, 'sawtooth', 0.15, 82); tono(55, 1.4, 'square', 0.1, 41); soplo(1.2, 0.15, 200, 0.6); },
    destino: () => [196, 233, 294, 392].forEach((f, i) => tono(f, 0.9, 'sawtooth', 0.07, null, i * 0.18)),
    cofre:   () => [784, 988, 1175, 1568].forEach((f, i) => tono(f, 0.18, 'square', 0.06, null, i * 0.07)),
    victoria:() => [392, 523, 659, 784, 1046].forEach((f, i) => tono(f, 0.5, 'triangle', 0.12, null, i * 0.15)),
    derrota: () => [392, 330, 262, 196].forEach((f, i) => tono(f, 0.5, 'triangle', 0.12, null, i * 0.2)),
    clic:    () => tono(700, 0.04, 'square', 0.04),
    oveja:   () => { const b = muestras.oveja; if (b) return reproducir(b); for (let i = 0; i < 6; i++) tono(420 + (i % 2) * 30, 0.09, 'sawtooth', 0.08, 380, i * 0.09); },
  };
  // muestras reales (wav del juego) si existen
  const muestras = {};
  function cargarMuestra(n, url) {
    if (!ctx) return;
    fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ctx.decodeAudioData(b)).then(a => { if (a) muestras[n] = a; }).catch(() => {});
  }
  function reproducir(b) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(sfxG); s.start(); }
  function sfx(n) {
    if (!ctx || !AJ.sfx) return;
    const ahora = performance.now();
    if (ult[n] && ahora - ult[n] < 55) return;
    ult[n] = ahora;
    try { SFX[n] && SFX[n](); } catch (e) { /* nada */ }
  }
  // Música ambiental: acordes graves y una melodía modal que cambia según el mapa
  const ESCALAS = { lordaeron: [0, 2, 4, 7, 9], stratholme: [0, 1, 3, 7, 8], vallefresno: [0, 2, 3, 7, 9], rasganorte: [0, 2, 3, 5, 7], hyjal: [0, 1, 4, 6, 7], menu: [0, 2, 4, 7, 9] };
  function musicaInicia(cual) {
    if (!ctx) return;
    musicaPara();
    const base = cual === 'menu' ? 110 : cual === 'hyjal' ? 98 : cual === 'stratholme' ? 92 : 104;
    const esc = ESCALAS[cual] || ESCALAS.menu;
    let paso = 0;
    const tick = () => {
      if (!AJ.musica) return;
      const t = ctx.currentTime;
      if (paso % 8 === 0) {   // acorde
        const raiz = esc[(paso / 8) % 2 ? 3 : 0];
        for (const iv of [0, 7, 12]) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle'; o.frequency.value = base * Math.pow(2, (raiz + iv) / 12) / 2;
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.8); g.gain.linearRampToValueAtTime(0.0001, t + 3.8);
          o.connect(g); g.connect(musG); o.start(t); o.stop(t + 4);
        }
      }
      if (Math.random() < 0.55) {   // melodía
        const n = esc[(Math.random() * esc.length) | 0] + (Math.random() < 0.3 ? 12 : 0);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = base * 2 * Math.pow(2, n / 12);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.9);
        o.connect(g); g.connect(musG); o.start(t); o.stop(t + 1);
      }
      paso++;
    };
    musica = setInterval(tick, 500); tick();
  }
  function musicaPara() { if (musica) clearInterval(musica); musica = null; }
  function silencio(si) { if (!ctx) return; if (si) ctx.suspend(); else ctx.resume(); }
  return { init, sfx, volumen, musicaInicia, musicaPara, silencio, get ctx() { return ctx; } };
})();
