'use strict';
// Cinemáticas de destino: escenas con los modelos originales y los diálogos en español (StarCraft).
// Se juegan sobre el mapa de la partida, con las barras negras de las cinemáticas del juego.
// Tocar la pantalla pasa a la siguiente frase; «Saltar» termina la escena.
//
// Cada escena: actores (posición respecto al héroe; 'yo' es el héroe) y pasos en orden.
//   { d: actor, voz: archivo, t: texto | [[segundo, texto | {n, t}], …], en: [[segundo, acción…]], hacer: [acción…] }
//   { esperar: segundos, hacer: [acción…], en: […] }
// Acciones: ['mover', a, x, y, vel?] · ['mirar', a, otro | ángulo] · ['anim', a, tipo] · ['muerto', a] · ['vivo', a]
//           ['look', a, look, color] · ['mostrar', a] · ['ocultar', a] · ['fx', 'destello' | 'sacudir' | 'oscuro' | 'anillo', color?, a?]
const DER = 0, IZQ = Math.PI, ABAJO = Math.PI / 2, ARRIBA = -Math.PI / 2;
// duración de cada audio (segundos): sirve si el sonido está apagado
const CINE_DUR = {};

const ESCENAS = {};   // (0.23) las escenas de Warcraft III se retiraron; las de StarCraft vienen en cine-sc.js

const CINE = (() => {
  const $ = id => document.getElementById(id);
  let E = null, ultima = null;   // escena en curso y la anterior (para encadenar el desenlace)
  const ret = $('cine-retrato'), rx = ret.getContext('2d');
  const imgs = new Map();
  function img(src) { let im = imgs.get(src); if (!im) { im = new Image(); im.src = src; imgs.set(src, im); } return im.complete && im.naturalWidth ? im : null; }
  function voces(id) { const l = []; for (const p of ESCENAS[id].pasos) if (p.voz) l.push(p.voz); return l; }
  function looks(id) { const s = ESCENAS[id], l = []; for (const a of Object.values(s.actores || {})) if (a.look) l.push(a.look); for (const p of s.pasos) for (const ac of [...(p.hacer || []), ...(p.en || []).flatMap(e => e.slice(1))]) if (ac[0] === 'look') l.push(ac[2]); return l; }
  function puede(id) { return !!ESCENAS[id] && AJ.cine !== false && !!G; }
  // Precarga lo de una escena (y de sus desenlaces) para que no haya esperas al llegar el momento
  function precargar(ids, conVoces) {
    for (const id of ids) { if (!ESCENAS[id]) continue; ARTE.precargar(looks(id)); if (conVoces) AUDIO.precargarDialogos(voces(id)); }
  }

  function reproducir(id, alTerminar) {
    const s = ESCENAS[id];
    if (!s || !G) { alTerminar && alTerminar(); return; }
    const p = G.p;
    // una escena «de» otra sigue con sus actores donde se quedaron
    let actores;
    if (s.de && E && E.id === s.de) actores = E.actores;
    else if (s.de && ultima && ultima.id === s.de) actores = ultima.actores;
    else {
      const base = s.de ? ESCENAS[s.de] : s;
      actores = {};
      for (const [k, a] of Object.entries(base.actores || {})) {
        actores[k] = { k, x: p.x + a.x, y: p.y + a.y, ang: a.ang ?? ABAJO, look: k === 'yo' ? (p.lookAct || p.look) : a.look, n: k === 'yo' ? PJ[p.pj].n : a.n, esc: a.esc || 1,
          img: a.img, brillo: a.brillo, fijo: a.fijo, oculto: !!a.oculto, alfa: a.alfa ?? 1, aparece: a.oculto ? 0 : 1, muerto: !!a.muerto, tipo: a.muerto ? 'death' : 'stand', t0: a.muerto ? -100 : 0, dest: null, vel: 85, flash: 0 };
      }
      const yo = actores.yo; if (yo) { yo.esc = p.crece || 1; }
    }
    const lugar = s.lugar || (s.de && ESCENAS[s.de].lugar) || '';
    E = { id, s, actores, i: -1, paso: null, tPaso: 0, t: 0, fin: alTerminar, listo: false, sub: null, enHechos: 0, cerrando: 0,
      zoom: s.de && ultima ? ultima.zoom : 1, cam: s.de && ultima ? ultima.cam : { x: p.x, y: p.y }, destello: 0, destC: '#fff', sacudir: 0, oscuro: s.oscuro || (s.de && ESCENAS[s.de].oscuro) || 0, anillos: [], lugar };
    G.pausa = true; G.modal = 'cine';
    ENTRADA.soltar();
    $('cine').classList.add('ver'); document.body.classList.add('en-cine'); $('cine-lugar').textContent = lugar; $('cine-lugar').classList.toggle('ver', !!lugar && !s.de);
    $('cine-caja').classList.remove('ver');
    AUDIO.musicaBaja(true);
    precargar([id], true);
    // los desenlaces de esta escena también (para que no haya espera tras elegir)
    precargar(Object.keys(ESCENAS).filter(k => ESCENAS[k].de === id), true);
    siguiente();
  }
  function terminar() {
    if (!E) return;
    AUDIO.dialogoPara(); AUDIO.musicaBaja(false);
    if (!Object.keys(ESCENAS).some(k => ESCENAS[k].de === E.id)) AUDIO.soltarDialogos();
    const f = E.fin; ultima = E; E = null;
    $('cine').classList.remove('ver'); document.body.classList.remove('en-cine'); $('cine-caja').classList.remove('ver'); $('cine-lugar').classList.remove('ver');
    if (G) { G.pausa = false; G.modal = null; }
    if (f) f();
  }
  function saltar() {
    if (!E) return;
    // aplica los cambios de aspecto pendientes (para que el desenlace quede bien si se encadena otra escena)
    AUDIO.dialogoPara();
    terminar();
  }

  // ─── Acciones ───
  const A = n => E.actores[n];
  function angA(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
  function accion(ac) {
    const [tipo, n] = ac, a = A(n);
    switch (tipo) {
      case 'mover': if (a) { a.dest = [G.p.x + ac[2], G.p.y + ac[3]]; a.vel = ac[4] || 85; a.tipo = 'walk'; a.t0 = E.t; a.ang = angA(a, { x: a.dest[0], y: a.dest[1] }); } break;
      case 'mirar': if (a) a.ang = typeof ac[2] === 'number' ? ac[2] : (A(ac[2]) ? angA(a, A(ac[2])) : a.ang); break;
      case 'anim': if (a) { if (ac[2] === 'death') { a.muerto = true; a.tipo = 'death'; a.t0 = E.t; break; } a.tipo = ac[2]; a.t0 = E.t; a.unaVez = true; a.durAnim = ARTE.duracion(a.look, ac[2]) || 1; } break;
      case 'muerto': if (a) { a.muerto = true; a.tipo = 'death'; a.t0 = E.t; a.dest = null; } break;
      case 'vivo': if (a) { a.muerto = false; a.tipo = 'stand'; a.t0 = E.t; } break;
      case 'look': if (a) { a.look = ac[2]; a.flash = 0.6; a.alfa = 1; ARTE.precargar([ac[2]]); if (ac[3]) E.anillos.push({ x: a.x, y: a.y, t: 0, c: ac[3] }); AUDIO.sfx('destino'); } break;
      case 'mostrar': if (a) { a.oculto = false; a.aparece = 0; } break;
      case 'ocultar': if (a) a.oculto = true; break;
      case 'fx':
        if (n === 'destello') { E.destello = 1; E.destC = ac[2] || '#fff'; }
        else if (n === 'sacudir') E.sacudir = 0.6;
        else if (n === 'oscuro') E.oscuro = 0.35;
        else if (n === 'anillo') { const b = A(ac[3]) || A('yo'); if (b) E.anillos.push({ x: b.x, y: b.y, t: 0, c: ac[2] || '#fff' }); }
        break;
    }
  }
  function siguiente() {
    if (!E) return;
    // lo que quedara pendiente del paso anterior se hace ya
    if (E.paso && E.paso.en) for (let k = E.enHechos; k < E.paso.en.length; k++) for (const ac of E.paso.en[k].slice(1)) accion(ac);
    AUDIO.dialogoPara();
    E.i++;
    const p = E.s.pasos[E.i];
    if (!p) { E.cerrando = 0.45; E.paso = null; $('cine-caja').classList.remove('ver'); return; }
    E.paso = p; E.tPaso = 0; E.listo = false; E.enHechos = 0; E.sub = null;
    for (const ac of p.hacer || []) accion(ac);
    if (p.d) {
      const quien = A(p.d) || {};
      E.habla = p.d; E.nombre = p.n || quien.n || ''; E.lookHabla = quien.look;
      E.dur = p.voz ? (CINE_DUR[p.voz] || 4) : Math.max(2.5, textoLargo(p.t) * 0.065);
      const suena = !!p.voz && AUDIO.dialogo(p.voz, () => { if (E && E.paso === p) E.listo = true; });
      E.sinVoz = !suena;
      ponerSub(p, 0);
      $('cine-caja').classList.add('ver');
    } else {
      E.dur = p.esperar || 0.5; E.sinVoz = true;
    }
  }
  function textoLargo(t) { return typeof t === 'string' ? t.length : t.map(x => typeof x[1] === 'string' ? x[1] : x[1].t).join(' ').length; }
  function ponerSub(p, tt) {
    let txt = p.t, quien = null;
    if (Array.isArray(p.t)) { txt = ''; for (const [t0, v] of p.t) if (tt >= t0 - 0.05 || !txt) { if (typeof v === 'string') { txt = v; quien = null; } else { txt = v.t; quien = v; } } }
    const k = txt + '|' + (quien ? quien.n : '');
    if (E.sub === k) return;
    E.sub = k;
    const n = quien ? quien.n : E.nombre, look = quien && A(quien.a) ? A(quien.a).look : E.lookHabla;
    if (quien && A(quien.a)) E.habla = quien.a; else if (p.d) E.habla = p.d;
    $('cine-n').textContent = n; $('cine-t').textContent = txt; E.lookRet = look;
    const caja = $('cine-t'); caja.classList.remove('nuevo'); void caja.offsetWidth; caja.classList.add('nuevo');
  }

  // ─── Bucle ───
  function actualizar(dt) {
    if (!E) return;
    E.t += dt;
    E.zoom += (1.45 - E.zoom) * Math.min(1, dt * 1.6);
    E.destello = Math.max(0, E.destello - dt * 1.6);
    E.sacudir = Math.max(0, E.sacudir - dt);
    for (const r of E.anillos) r.t += dt;
    E.anillos = E.anillos.filter(r => r.t < 1.2);
    // cámara: entre el héroe y quien habla
    const yo = A('yo'), h = A(E.habla);
    let cxm = 0, cym = 0, nn = 0;
    for (const a of Object.values(E.actores)) if (!a.oculto && !a.img) { cxm += a.x; cym += a.y; nn++; }
    if (nn) { cxm /= nn; cym /= nn; }
    if (h && !h.oculto) { cxm = cxm * 0.6 + h.x * 0.4; cym = cym * 0.6 + h.y * 0.4; }
    if (!nn && yo) { cxm = yo.x; cym = yo.y; }
    E.cam.x += (cxm - E.cam.x) * Math.min(1, dt * 1.2); E.cam.y += (cym - 15 - E.cam.y) * Math.min(1, dt * 1.2);
    for (const a of Object.values(E.actores)) {
      a.flash = Math.max(0, a.flash - dt);
      if (!a.oculto) a.aparece = Math.min(1, a.aparece + dt * 1.8);
      if (a.dest) {
        const dx = a.dest[0] - a.x, dy = a.dest[1] - a.y, d = Math.hypot(dx, dy), v = a.vel * dt;
        if (d <= v) { a.x = a.dest[0]; a.y = a.dest[1]; a.dest = null; if (a.tipo === 'walk') { a.tipo = 'stand'; a.t0 = E.t; } }
        else { a.x += dx / d * v; a.y += dy / d * v; a.ang = Math.atan2(dy, dx); }
      } else if (a.unaVez && a.tipo !== 'stand' && !a.muerto && E.t - a.t0 > a.durAnim) { a.tipo = 'stand'; a.unaVez = false; a.t0 = E.t; }
    }
    if (E.cerrando) { E.cerrando -= dt; if (E.cerrando <= 0) terminar(); return; }
    const p = E.paso; if (!p) return;
    E.tPaso += dt;
    if (p.en) while (E.enHechos < p.en.length && E.tPaso >= p.en[E.enHechos][0]) { for (const ac of p.en[E.enHechos].slice(1)) accion(ac); E.enHechos++; }
    if (p.d) ponerSub(p, E.tPaso);
    const acabado = E.sinVoz ? E.tPaso >= E.dur : (E.listo || E.tPaso > (CINE_DUR[p.voz] || 30) + 4);
    if (acabado) {
      if (!E.espera) E.espera = p.d ? 0.45 : 0.01;
      E.espera -= dt;
      if (E.espera <= 0) { E.espera = 0; siguiente(); }
    }
  }
  function dibujar() {
    if (!E || !G) return;
    const x = cx;
    x.setTransform(1, 0, 0, 1, 0, 0);
    const z = ZOOM * E.zoom, k = DPR * z, ancho = VW / z, alto = VH / z;
    const sx = E.sacudir > 0 ? (Math.random() - 0.5) * 10 * E.sacudir : 0, sy = E.sacudir > 0 ? (Math.random() - 0.5) * 10 * E.sacudir : 0;
    const x0 = E.cam.x - ancho / 2 + sx, y0 = E.cam.y - alto / 2 + sy;
    x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    if (!MAPA.dibujarSuelo(x, x0, y0, ancho, alto, G.mapa.id)) { x.fillStyle = x.createPattern(ARTE.suelo(G.mapa), 'repeat'); x.fillRect(x0 - 2, y0 - 2, ancho + 4, alto + 4); }
    // anillos en el suelo
    for (const r of E.anillos) { const f = r.t / 1.2; x.strokeStyle = r.c; x.globalAlpha = (1 - f) * 0.9; x.lineWidth = 5 * (1 - f) + 1; x.beginPath(); x.ellipse(r.x, r.y, 20 + f * 150, (20 + f * 150) * 0.55, 0, 0, Math.PI * 2); x.stroke(); }
    x.globalAlpha = 1;
    const lista = MAPA.objetos(x0, y0, ancho, alto, Object.values(E.actores).filter(a => !a.oculto || a.aparece > 0)).sort((a, b) => a.y - b.y);
    for (const a of lista) {
      if (a.obj) { MAPA.dibujarObjeto(x, a, 1); continue; }
      if (a.oculto) continue;
      const al = a.aparece * a.alfa;
      if (a.img) {   // objeto: un ícono que flota y brilla
        const im = img(a.img); if (!im) continue;
        const fl = Math.sin(E.t * 2.2) * 4;
        x.globalAlpha = 0.45 * al; x.fillStyle = a.brillo || '#fff'; x.beginPath(); x.arc(a.x, a.y - 34 + fl, 22 + Math.sin(E.t * 4) * 2, 0, Math.PI * 2); x.fill();
        x.globalAlpha = 0.3 * al; x.fillStyle = '#000'; x.beginPath(); x.ellipse(a.x, a.y, 14, 5, 0, 0, Math.PI * 2); x.fill();
        x.globalAlpha = al; x.drawImage(im, a.x - 15, a.y - 49 + fl, 30, 30); x.globalAlpha = 1;
        continue;
      }
      if (AJ.sombras && !a.fijo) { x.globalAlpha = 0.28 * al; x.fillStyle = '#000'; x.beginPath(); x.ellipse(a.x, a.y, 15 * a.esc, 6 * a.esc, 0, 0, Math.PI * 2); x.fill(); }
      x.globalAlpha = al;
      const tipo = a.muerto ? 'death' : a.tipo;
      const op = { unaVez: a.muerto || !!a.unaVez, blanco: a.flash > 0.25 };
      ARTE.sprite(x, a.look, tipo, E.t - a.t0, a.ang, a.x, a.y, a.esc * (ESC_LOOK[a.look] || 1), op);
      x.globalAlpha = 1;
    }
    // pantalla: oscuro, destello y viñeta
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (E.oscuro) { x.fillStyle = 'rgba(0,10,30,' + E.oscuro + ')'; x.fillRect(0, 0, VW, VH); }
    if (E.destello > 0) { x.globalAlpha = Math.min(1, E.destello) * 0.75; x.fillStyle = E.destC; x.fillRect(0, 0, VW, VH); x.globalAlpha = 1; }
    const g = x.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    // entra desde negro (mientras cargan el mapa y los modelos) y sale fundiendo
    const negro = Math.max(E.s.de ? 0 : 1 - E.t / 0.9, E.cerrando > 0 ? 1 - E.cerrando / 0.45 : 0);
    if (negro > 0) { x.fillStyle = 'rgba(0,0,0,' + Math.min(1, negro) + ')'; x.fillRect(0, 0, VW, VH); }
    retrato();
  }
  // dónde queda la cabeza (fracción desde arriba hasta los pies) en los modelos que no siguen la regla general
  const RET_FOCO = { mannoroth: 0.25, rey_exanime: 0.3, illidan_demonio: 0.38, kelthuzad: 0.35, medico_brujo: 0.4 };
  // Retrato animado de quien habla (como el de la interfaz de Warcraft III)
  function retrato() {
    const W = ret.width, H = ret.height;
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, W, H);
    const look = E.lookRet;
    const R = typeof RETRATOS_SC !== 'undefined' && RETRATOS_SC[look];
    if (R) {   // StarCraft: el retrato animado original; habla mientras suena su voz
      const im = img('assets/cine/sc/' + look + '.webp'); if (!im) return;
      const habla = E.paso && E.paso.d && (E.sinVoz ? E.tPaso < E.dur : !E.listo);
      const k = Math.floor(E.t * 10), f = habla && R.t ? R.f + (k % R.t) : k % R.f;
      const s = Math.min(W / R.w, H / R.h);
      rx.imageSmoothingEnabled = !!R.hd;
      rx.drawImage(im, (f % (R.c || 1e9)) * R.w, Math.floor(f / (R.c || 1e9)) * R.h, R.w, R.h, (W - R.w * s) / 2, (H - R.h * s) / 2, R.w * s, R.h * s);
      rx.imageSmoothingEnabled = true;
      rx.strokeStyle = '#2a8ad0'; rx.lineWidth = 3; rx.strokeRect(1.5, 1.5, W - 3, H - 3);
      return;
    }
    if (!look || typeof SPRITES_META === 'undefined' || !SPRITES_META[look]) return;
    const m = SPRITES_META[look].anims, st = m[Object.keys(m).find(n => /^stand/i.test(n)) || Object.keys(m)[0]];
    // la cabeza suele quedar a ~45 % entre el borde de arriba y los pies: se centra ahí, de cerca
    const foco = RET_FOCO[look] ?? 0.45, s = 1.7 * H / st.oy, esc = s / ARTE.ESC_SPR;
    rx.imageSmoothingQuality = 'high';
    ARTE.sprite(rx, look, 'stand', E.t, ABAJO - 0.5, W / 2 - (st.w / 2 - st.ox) * s, H * 0.4 + st.oy * (1 - foco) * s, esc, { sinCruce: true });
  }
  function activa() { return !!E; }
  // tocar la pantalla: pasa a la siguiente frase
  $('cine').addEventListener('pointerdown', ev => { if (!E || ev.target.id === 'cine-saltar') return; ev.preventDefault(); if (E.paso && E.paso.d && E.tPaso > 0.35) siguiente(); });
  $('cine-saltar').addEventListener('click', ev => { ev.stopPropagation(); AUDIO.sfx('clic'); saltar(); });
  return { reproducir, saltar, siguiente, actualizar, dibujar, activa, puede, precargar, get escena() { return E && E.id; } };
})();
