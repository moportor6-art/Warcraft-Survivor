'use strict';
// Sonido original de Warcraft III (audio-datos.js + assets/audio): música por mapa, efectos de cada habilidad,
// golpes, muertes de cada unidad, interfaz y voces en español de los personajes.
const AUDIO = (() => {
  const M = typeof AUDIO_META !== 'undefined' ? AUDIO_META : { musica: {}, sfx: {}, hab: {}, voces: {}, muertes: {} };
  let ctx = null, sfxG = null, vozG = null;
  const buf = new Map(), cargando = new Map(), ultimo = {};
  let musEl = null, musLista = [], musI = 0, musCual = null, musPrevia = null;
  let suspendido = false, dialogoAct = null, musBaja = false;

  function init() {
    if (ctx) { if (ctx.state === 'suspended' && !suspendido) ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfxG = ctx.createGain(); sfxG.connect(ctx.destination);
      vozG = ctx.createGain(); vozG.connect(ctx.destination);
      volumen();
      for (const k of ['nivel', 'oro', 'cofre', 'clic', 'destino', 'aviso']) for (const f of M.sfx[k] || []) cargar(f);
    } catch (e) { ctx = null; }
  }
  function volumen() {
    if (sfxG) { sfxG.gain.value = AJ.sfx ? AJ.volSfx * 0.9 : 0; vozG.gain.value = AJ.sfx ? AJ.volSfx * 1.1 : 0; }
    if (musEl) { musEl.volume = AJ.musica ? Math.min(1, AJ.volMus * 0.6) * (musBaja ? 0.3 : 1) : 0; if (!AJ.musica) musEl.pause(); else if (musEl.paused && musCual && !suspendido) musEl.play().catch(() => {}); }
  }
  function cargar(f) {
    if (!ctx || buf.has(f) || cargando.has(f)) return;
    cargando.set(f, true);
    fetch('assets/audio/' + f).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ctx.decodeAudioData(b)).then(a => { if (a) buf.set(f, a); }).catch(() => {}).finally(() => cargando.delete(f));
  }
  function sonar(lista, vol, salida, minMs, clave) {
    if (!ctx || !AJ.sfx || !lista || !lista.length) return;
    const ahora = performance.now(), k = clave || lista[0];
    if (ultimo[k] && ahora - ultimo[k] < (minMs || 60)) return;
    const f = lista[(Math.random() * lista.length) | 0];
    const b = buf.get(f);
    if (!b) { cargar(f); return; }   // la primera vez se carga; suena desde la siguiente
    ultimo[k] = ahora;
    const s = ctx.createBufferSource(); s.buffer = b;
    s.playbackRate.value = 0.96 + Math.random() * 0.08;
    const g = ctx.createGain(); g.gain.value = vol == null ? 1 : vol;
    s.connect(g); g.connect(salida || sfxG); s.start();
  }
  // Efectos con nombre (interfaz y algunos de combate)
  const ALIAS = { nivel: 'nivel', oro: 'oro', cofre: 'cofre', clic: 'clic', destino: 'destino', jefe: 'aviso', oveja: 'oveja', dano: 'golpe', objeto: 'objeto', secreto: 'secreto', mision: 'mision' };
  function sfx(n) {
    const k = ALIAS[n];
    if (!k) return;   // los sonidos de habilidades salen de hab(); recoger experiencia no suena en Warcraft III
    sonar(M.sfx[k], n === 'dano' ? 0.35 : n === 'clic' ? 0.6 : 0.9, null, n === 'dano' ? 250 : n === 'oro' ? 90 : 60);
  }
  function hab(id) { const k = M.hab[id]; if (k) sonar(M.sfx[k], 0.75, null, 70, 'h:' + k); }
  function muerte(look) { look = String(look).replace(/_cb$/, ''); const l = M.muertes[look]; if (l) sonar(l, 0.55, null, 140, 'muerte'); }
  // Voces en español: listo · si · que · ataque · grito · enfado
  const VOZ_DE = { arthas_rey: 'arthas_dk', medivh_vil: 'medivh', rey_exanime: 'arthas_dk' };   // formas que hablan como su base
  function voz(look, cat) {
    look = String(look).replace(/_cb$/, '');   // las skins hablan con la voz de su personaje
    const v = M.voces[look] || M.voces[VOZ_DE[look]]; if (!v) return false;
    const l = v[cat] || (cat === 'grito' ? v.ataque : cat === 'ataque' ? v.grito : null);
    if (!l) return false;
    sonar(l, 1, vozG, 1800, 'voz');
    return true;
  }
  function precargar(looks, habs) {
    if (!ctx) return;
    for (const lk of looks) { for (const l of Object.values(M.voces[lk] || {})) for (const f of l) cargar(f); for (const f of M.muertes[lk] || []) cargar(f); }
    for (const h of habs) for (const f of M.sfx[M.hab[h]] || []) cargar(f);
    for (const k of ['golpe', 'oveja']) for (const f of M.sfx[k] || []) cargar(f);
  }
  // Música: temas originales del mapa (se van alternando)
  function musicaInicia(cual) {
    if (musCual === cual && musEl && !musEl.paused) return;
    musCual = cual;
    musLista = (M.musica[cual] || []).slice();
    if (!musLista.length) { musicaPara(); return; }
    musI = (Math.random() * musLista.length) | 0;
    tocar();
  }
  function tocar() {
    if (!musEl) {
      musEl = new Audio();
      musEl.addEventListener('ended', () => { if (/^(victoria|derrota)/.test(musCual)) return; musI = (musI + 1) % musLista.length; tocar(); });
    }
    musEl.src = 'assets/audio/' + musLista[musI];
    musEl.loop = musLista.length === 1 && !/^(victoria|derrota)/.test(musCual);
    volumen();
    if (AJ.musica && !suspendido) musEl.play().catch(() => {});
  }
  function musicaPara() { if (musEl) musEl.pause(); musCual = null; musPrevia = null; }
  // Tema de jefe mientras dure el combate; luego vuelve el del mapa
  function musicaJefe(cual) {
    if (cual) { if (musCual !== cual) { musPrevia = musPrevia || musCual; musicaInicia(cual); } }
    else if (musPrevia) { const p = musPrevia; musPrevia = null; musicaInicia(p); }
  }
  // Diálogo de una cinemática: suena entero (sin variar el tono) y avisa al terminar. Devuelve false si no puede sonar.
  function dialogo(f, alTerminar) {
    dialogoPara();
    if (!ctx || !AJ.sfx) return false;
    const yo = { fin: alTerminar, src: null, parado: false };
    dialogoAct = yo;
    const tocarBuf = b => {
      if (yo.parado || dialogoAct !== yo) return;
      if (!b) { const f2 = yo.fin; yo.fin = null; f2 && f2(); return; }
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(vozG);
      s.onended = () => { if (dialogoAct === yo) dialogoAct = null; const f2 = yo.fin; yo.fin = null; if (!yo.parado && f2) f2(); };
      yo.src = s; s.start();
    };
    const ruta = 'cine/' + f + '.ogg';
    if (buf.has(ruta)) tocarBuf(buf.get(ruta));
    else fetch('assets/audio/' + ruta).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ctx.decodeAudioData(b)).then(a => { if (a) buf.set(ruta, a); tocarBuf(a || null); }).catch(() => tocarBuf(null));
    return true;
  }
  function dialogoPara() {
    if (!dialogoAct) return;
    const d = dialogoAct; dialogoAct = null; d.parado = true; d.fin = null;
    try { d.src && d.src.stop(); } catch (e) { /* ya paró */ }
  }
  function soltarDialogos() { for (const k of [...buf.keys()]) if (k.startsWith('cine/')) buf.delete(k); }
  function precargarDialogos(lista) { if (ctx) for (const f of lista) { const r = 'cine/' + f + '.ogg'; if (!buf.has(r)) cargar(r); } }
  // Música más baja mientras hablan los personajes
  function musicaBaja(si) { musBaja = si; volumen(); }
  function silencio(si) {
    suspendido = si;
    if (ctx) { if (si) ctx.suspend(); else ctx.resume(); }
    if (musEl) { if (si) musEl.pause(); else if (AJ.musica && musCual) musEl.play().catch(() => {}); }
  }
  return { init, sfx, hab, muerte, voz, precargar, volumen, musicaInicia, musicaPara, musicaJefe, silencio, dialogo, dialogoPara, precargarDialogos, soltarDialogos, musicaBaja, get ctx() { return ctx; } };
})();
