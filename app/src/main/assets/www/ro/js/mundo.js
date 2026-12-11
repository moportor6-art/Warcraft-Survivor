'use strict';
// MUNDO (0.25 · Mundo vivo): hora del día, clima y elemento de cada mapa. Texturas y sonidos originales de RO (data.grf).
//  · Hora del día: cada día dura 6 min; amanecer, día, atardecer y noche tiñen la pantalla. De noche los No-muertos, Demonios y Fantasmas
//    pegan +15% y dan +10% de exp; tu Sombra/Fantasma sube y tu Sagrado baja. Las mazmorras son interiores (luz fija).
//  · Clima: despejado, lluvia, tormenta (con rayos que caen sobre monstruos), niebla, tormenta de arena y nevada. Cada uno potencia
//    o debilita elementos de tus ataques. Cambia solo cada 45-100 s según el mundo.
//  · Elemento del mapa: tus ataques del mismo elemento rinden menos (el entorno lo absorbe) y los que lo superan en la tabla de RO, más.
const MUNDO = (() => {
  const DIA = 360, FADE = 6;
  const NOM_EL = { Neutral: 'Neutro', Water: 'Agua', Earth: 'Tierra', Fire: 'Fuego', Wind: 'Viento', Poison: 'Veneno', Holy: 'Sagrado', Dark: 'Sombra', Ghost: 'Fantasma', Undead: 'No-muerto' };
  const NOM_CLIMA = { despejado: 'Despejado', lluvia: 'Lluvia', tormenta: 'Tormenta', niebla: 'Niebla', arena: 'Tormenta de arena', nieve: 'Nevada' };
  // efecto de cada clima sobre el elemento de tus ataques (multiplicador)
  const MOD_CLIMA = {
    lluvia: { Water: 1.2, Fire: 0.8 }, tormenta: { Wind: 1.25, Water: 1.1, Fire: 0.75 }, arena: { Wind: 1.2, Earth: 1.1, Water: 0.85 },
    nieve: { Water: 1.2, Fire: 0.85 }, niebla: { Ghost: 1.15, Dark: 1.15, Holy: 0.9 },
  };
  // por mundo: elem (elemento del mapa), interior (sin ciclo de día), tinte [r,g,b] fijo, climas [clima, peso]
  const CFG = {
    prt_fild08: { climas: [['despejado', 55], ['lluvia', 25], ['niebla', 20]] },
    prt_sewb4:  { elem: 'Poison', interior: true, tinte: [150, 170, 140], climas: [['despejado', 70], ['niebla', 30]] },
    pay_fild08: { elem: 'Earth', climas: [['despejado', 35], ['lluvia', 30], ['niebla', 35]] },
    gef_fild10: { elem: 'Earth', climas: [['despejado', 45], ['lluvia', 20], ['tormenta', 15], ['niebla', 20]] },
    moc_fild17: { elem: 'Fire', climas: [['despejado', 55], ['arena', 45]] },
    glast_01:   { elem: 'Undead', interior: true, tinte: [120, 120, 160], climas: [['niebla', 60], ['despejado', 25], ['nieve', 15]] },
    moc_pryd01: { elem: 'Earth', interior: true, tinte: [190, 165, 120], climas: [['despejado', 55], ['arena', 45]] },
    pay_dun00:  { elem: 'Water', interior: true, tinte: [140, 150, 175], climas: [['despejado', 55], ['niebla', 45]] },
    gef_dun00:  { elem: 'Ghost', interior: true, tinte: [125, 120, 165], climas: [['despejado', 45], ['niebla', 55]] },
    cmd_fild01: { elem: 'Water', climas: [['despejado', 30], ['lluvia', 30], ['tormenta', 25], ['niebla', 15]] },
  };
  const cfg = () => (G && G.mundo && CFG[G.mundo.id]) || { climas: [['despejado', 1]] };

  // ---- texturas originales (assets/ui/clima) ----
  const IM = {};
  const img = n => { if (!IM[n]) { const i = new Image(); i.src = 'assets/ui/clima/' + n + '.png'; IM[n] = i; } return IM[n]; };
  const listo = n => { const i = img(n); return i.complete && i.naturalWidth > 0; };

  // ---- hora del día: [hora 0..1, r, g, b, noche 0..1] (multiplica la pantalla) ----
  const CLAVES = [[0, 70, 80, 150, 1], [0.2, 90, 100, 165, 0.8], [0.27, 255, 200, 170, 0.15], [0.34, 255, 255, 255, 0], [0.66, 255, 255, 255, 0],
                  [0.76, 255, 185, 140, 0.15], [0.84, 110, 100, 160, 0.75], [0.9, 70, 80, 150, 1], [1, 70, 80, 150, 1]];
  function luz(h) {
    for (let i = 1; i < CLAVES.length; i++) {
      const a = CLAVES[i - 1], b = CLAVES[i];
      if (h <= b[0]) { const k = (h - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k]; }
    }
    return [255, 255, 255, 0];
  }
  const hora = () => ((G.mv ? G.mv.hora0 : 0.4) + (G.t || 0) / DIA) % 1;
  const interior = () => !!cfg().interior;
  function estado() {   // lo que ve el juego: noche (0..1), clima activo y su intensidad
    const mv = G && G.mv; if (!mv) return { noche: 0, clima: 'despejado', k: 0, h: 0.4 };
    const c = cfg(), l = interior() ? [...(c.tinte || [150, 150, 150]), 0.5] : luz(hora());
    return { noche: l[3], rgb: l, clima: mv.clima, k: mv.k, h: hora() };
  }
  function nombreHora(h, nche) {
    if (interior()) return 'Interior';
    return nche > 0.6 ? 'Noche' : h < 0.34 ? 'Amanecer' : h < 0.66 ? 'Día' : 'Atardecer';
  }

  // ---- modificadores de juego ----
  function modElem(el) {
    if (!G || !G.mv || G.ciudad) return 1;
    el = el || 'Neutral'; const s = estado(); let m = 1;
    const cl = MOD_CLIMA[s.clima]; if (cl && cl[el]) m *= 1 + (cl[el] - 1) * s.k;
    if (!interior()) {
      if (el === 'Dark' || el === 'Ghost') m *= 1 + 0.15 * s.noche; else if (el === 'Holy') m *= 1 - 0.1 * s.noche + 0.1 * (1 - s.noche);
    }
    const E = cfg().elem;   // elemento del mapa: según la tabla de RO el mismo elemento rinde menos y el que lo supera, más
    if (E && el !== 'Neutral' && typeof COMBATE !== 'undefined') m *= 1 + (COMBATE.porElemento(el, E, 1) - 1) * 0.3;
    return m;
  }
  const NOCTURNO = new Set(['Undead', 'Demon', 'Ghost']);
  const esNocturno = e => { const r = typeof COMBATE !== 'undefined' && COMBATE.ro ? COMBATE.ro(e) : null; return r && (NOCTURNO.has(r.r) || NOCTURNO.has(r.e)); };
  const danoMon = e => (G && G.mv && !G.ciudad && estado().noche > 0.5 && esNocturno(e) ? 1.15 : 1);
  const expMon = e => (G && G.mv && !G.ciudad && estado().noche > 0.5 && esNocturno(e) ? 1.1 : 1);

  // ---- clima ----
  const elegirClima = lista => { let t = 0; for (const c of lista) t += c[1]; let r = Math.random() * t; for (const c of lista) { r -= c[1]; if (r <= 0) return c[0]; } return lista[0][0]; };
  function alEmpezar() {
    const c = cfg();
    G.mv = { hora0: Math.random(), clima: elegirClima(c.climas), prox: null, k: 1, cambio: 45 + Math.random() * 55, tc: 0, copos: [], rayos: [], flash: 0, sRayo: 6, sSon: 0 };
    if (G.mv.clima === 'despejado' && c.climas.length > 1 && Math.random() < 0.4) G.mv.clima = elegirClima(c.climas);
  }
  function fijar(clima) {   // para probar y para eventos
    if (!G.mv) alEmpezar(); G.mv.clima = clima; G.mv.prox = null; G.mv.k = 1; G.mv.tc = 0;
  }
  function actualizar(dt) {
    const mv = G.mv; if (!mv || G.ciudad) return;
    mv.tc += dt;
    if (mv.prox) {   // fundido: el clima viejo se apaga y entra el nuevo
      mv.k -= dt / FADE;
      if (mv.k <= 0) { mv.clima = mv.prox; mv.prox = null; mv.k = 0; mv.tc = 0; mv.cambio = 45 + Math.random() * 55; }
    } else if (mv.k < 1) mv.k = Math.min(1, mv.k + dt / FADE);
    else if (mv.tc > mv.cambio) { const n = elegirClima(cfg().climas); if (n !== mv.clima) mv.prox = n; else mv.tc = 0; }
    mv.flash = Math.max(0, mv.flash - dt * 2.2);
    const cl = mv.clima, k = mv.k;
    if (k > 0.3 && (cl === 'lluvia' || cl === 'tormenta' || cl === 'arena')) {   // ambiente sonoro original
      mv.sSon -= dt; if (mv.sSon <= 0) { mv.sSon = 9; AUDIO.sfx(cl === 'arena' ? 'storm.wav' : 'rainstorm.wav', cl === 'tormenta' ? 0.5 : 0.3); }
    }
    if (cl === 'tormenta' && k > 0.6) {   // rayos
      mv.sRayo -= dt;
      if (mv.sRayo <= 0) {
        mv.sRayo = 4 + Math.random() * 5;
        const cerca = G.enemigos.filter(e => e.vida > 0 && !e.m.jefe && !e.m.mvp && Math.hypot(e.x - G.P.x, e.y - G.P.y) < 520);
        const e = cerca.length ? cerca[(Math.random() * cerca.length) | 0] : null;
        const x = e ? e.x : G.P.x + (Math.random() - 0.5) * 600, y = e ? e.y : G.P.y + (Math.random() - 0.5) * 340;
        mv.rayos.push({ x, y, t: 0.35 }); mv.flash = 0.55; AUDIO.sfx('ef_thunderstorm.wav', 0.6);
        if (e) {
          const d = Math.max(1, Math.round(e.vidaMax * 0.12)); e.vida -= d; e.golpe = 0.15; e.aturdido = 0.6; e.agro = true;
          G.textos.push({ x: e.x, y: e.y - e.m.tam, v: d, t: 0.8, hab: true });
          if (e.vida <= 0) morir(e);
        }
      }
    }
    for (let i = mv.rayos.length - 1; i >= 0; i--) { mv.rayos[i].t -= dt; if (mv.rayos[i].t <= 0) mv.rayos.splice(i, 1); }
    // copos de nieve (pantalla)
    if (cl === 'nieve' && mv.copos.length < 70 && k > 0.2) mv.copos.push({ x: Math.random(), y: -0.05, v: 0.06 + Math.random() * 0.1, s: 0.12 + Math.random() * 0.2, ph: Math.random() * 6, im: 'nieve' + (1 + ((Math.random() * 3) | 0)) });
    for (let i = mv.copos.length - 1; i >= 0; i--) { const c = mv.copos[i]; c.y += c.v * dt; c.x += Math.sin(G.t * 1.3 + c.ph) * 0.02 * dt; if (c.y > 1.05 || (cl !== 'nieve' && c.y > 0.4 && Math.random() < dt)) mv.copos.splice(i, 1); }
  }

  // ---- dibujo (espacio de pantalla; px/py = jugador en pantalla; cx, cy, esc = cámara) ----
  function mosaico(c, n, tam, ox, oy, W, H, alfa, modo) {
    if (!listo(n)) return; const im = img(n);
    c.save(); c.globalAlpha = alfa; if (modo) c.globalCompositeOperation = modo;
    const x0 = -((((ox % tam) + tam) % tam)), y0 = -((((oy % tam) + tam) % tam));
    for (let y = y0; y < H; y += tam) for (let x = x0; x < W; x += tam) c.drawImage(im, x, y, tam, tam);
    c.restore();
  }
  function dibujar(c, W, H, px, py, cx, cy, esc) {
    const mv = G.mv; if (!mv || G.ciudad) return;
    const s = estado(), t = G.t, k = s.k, cl = s.clima;
    // clima
    if (cl === 'lluvia' || cl === 'tormenta') {
      const a = (cl === 'tormenta' ? 0.75 : 0.55) * k;
      mosaico(c, 'lluvia', 220, t * 90, -t * 700, W, H, a * 0.8); mosaico(c, 'lluvia', 150, t * 60 + 40, -t * 520 + 90, W, H, a * 0.6);
      c.fillStyle = `rgba(30,40,70,${0.18 * k})`; c.fillRect(0, 0, W, H);
    } else if (cl === 'nieve') {
      for (const f of mv.copos) { if (!listo(f.im)) continue; const im = img(f.im), w = im.naturalWidth * f.s, h = im.naturalHeight * f.s; c.globalAlpha = 0.85 * k; c.drawImage(im, f.x * W - w / 2, f.y * H - h / 2, w, h); }
      c.globalAlpha = 1; c.fillStyle = `rgba(200,220,255,${0.08 * k})`; c.fillRect(0, 0, W, H);
    } else if (cl === 'niebla') {
      for (let i = 0; i < 3; i++) {
        const n = 'niebla' + (1 + i); if (!listo(n)) continue; const sz = 420 + i * 110, vx = (12 + i * 7) * (i % 2 ? -1 : 1);
        c.save(); c.globalAlpha = 0.5 * k;
        for (let y = -sz + ((t * 6 * (i + 1)) % sz); y < H; y += sz) for (let x = -sz + ((((t * vx) % sz) + sz) % sz); x < W; x += sz) c.drawImage(img(n), x, y, sz, sz);
        c.restore();
      }
    } else if (cl === 'arena') {
      c.fillStyle = `rgba(206,160,88,${0.28 * k})`; c.fillRect(0, 0, W, H);
      mosaico(c, 'arena', 192, t * 520, t * 70, W, H, 0.7 * k); mosaico(c, 'arena', 128, t * 760 + 30, -t * 40, W, H, 0.5 * k);
      mosaico(c, 'polvo', 400, t * 160, t * 18, W, H, 0.18 * k);
    }
    // hora del día: tinte que multiplica, y la luz del jugador de noche
    const r = s.rgb;
    if (r && (r[0] < 250 || r[1] < 250 || r[2] < 250)) {
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${r[0] | 0},${r[1] | 0},${r[2] | 0})`; c.fillRect(0, 0, W, H); c.restore();
    }
    const oscuro = s.noche;
    if (oscuro > 0.25) {
      const R = 150 * esc + 90, g = c.createRadialGradient(px, py - 10, 8, px, py - 10, R);
      g.addColorStop(0, `rgba(255,225,160,${0.34 * oscuro})`); g.addColorStop(1, 'rgba(255,225,160,0)');
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(px - R, py - R, R * 2, R * 2); c.restore();
    }
    // rayos y destello
    for (const y of mv.rayos) {
      const sx = (y.x - cx) * esc, sy = (y.y - cy) * esc, a = Math.min(1, y.t / 0.2);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
      c.fillStyle = 'rgba(190,210,255,0.9)'; c.fillRect(sx - 2, 0, 4, sy);   // el rayo baja del cielo
      if (listo('rayo')) { const im = img('rayo'), w = im.naturalWidth * 2.4; c.drawImage(im, sx - w / 2, sy - w / 2, w, w); }
      c.restore();
    }
    if (mv.flash > 0) { c.fillStyle = `rgba(220,230,255,${mv.flash * 0.45})`; c.fillRect(0, 0, W, H); }
  }
  // montículo de un monstruo enterrado (usa la textura de polvo original)
  function monton(c, e) {
    if (!listo('polvo')) return; const im = img('polvo'), w = 34 + Math.sin(G.t * 3 + e.anim) * 2;
    c.save(); c.globalAlpha = 0.7; c.drawImage(im, e.x - w / 2, e.y - w / 3, w, w * 0.7); c.restore();
  }

  function hudTxt() {
    if (!G || !G.mv || G.ciudad) return '';
    const s = estado(), l = [], E = cfg().elem;
    const n = nombreHora(s.h, s.noche); l.push(`<span style="color:${s.noche > 0.6 ? '#9fb0ff' : '#ffe9a0'}">${n}</span>`);
    if (s.clima !== 'despejado' && s.k > 0.3) l.push(`<span style="color:#bfe0ff">${NOM_CLIMA[s.clima]}</span>`);
    if (E) l.push(`<span style="color:#d8c3a0">Tierra de ${NOM_EL[E] || E}</span>`);
    return l.join(' · ');
  }
  return { alEmpezar, actualizar, dibujar, monton, estado, modElem, danoMon, expMon, hudTxt, fijar, hora, interior, CFG, NOM_CLIMA, NOM_EL, MOD_CLIMA, DIA };
})();
