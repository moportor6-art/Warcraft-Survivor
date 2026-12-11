'use strict';
// Dibujo en canvas. Personajes y monstruos son de relleno hasta conectar los sprites del data.grf.
const RENDER = (() => {
  const lienzo = document.getElementById('lienzo'), ctx = lienzo.getContext('2d');
  const VISTA = 380;   // unidades del mundo visibles en vertical (igual en PC y en el teléfono)
  let W = 0, H = 0, esc = 1, dpr = 1;
  function ajustar() {
    dpr = Math.min(OPC.dprMax(), window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    esc = H / VISTA * Math.min(1.6, Math.max(0.7, OPC.datos.zoom || 1));
  }
  window.addEventListener('resize', ajustar); ajustar();
  OPC.alCambiar(k => { if (k === 'calidad' || k === 'zoom') ajustar(); });
  const CAM = { cx: 0, cy: 0 };
  const aMundo = (px, py) => ({ x: CAM.cx + px / esc, y: CAM.cy + py / esc });   // pantalla → mundo (0.29)
  const radioVista = () => Math.hypot(W, H) / 2 / esc;
  const radioCorto = () => Math.min(W, H) / 2 / esc;   // hasta aquí se ve seguro en cualquier dirección

  // ---- Sprites reales (hojas generadas por tools/hacer_sprites.py) ----
  const E = 0.6;   // 1 pixel de Ragnarok = 0.6 unidades del mundo
  const SPR = window.SPRITES || {}, HOJAS = {};
  for (const id in SPR) { HOJAS[id] = new Image(); HOJAS[id].src = 'assets/sprites/' + id + '.webp'; }
  const listo = id => SPR[id] && HOJAS[id].complete && HOJAS[id].naturalWidth > 0;
  // 0.30: con calidad Mejorada, la hoja ampliada 2× (assets/hd/sprites) en lugar de la original, cuando ya cargó
  const HOJAS_HD = {};
  function hojaDe(id) {
    if (typeof CALIDAD === 'undefined' || !CALIDAD.activa() || !CALIDAD.tiene('sprites/' + id)) return HOJAS[id];
    let h = HOJAS_HD[id]; if (!h) { h = HOJAS_HD[id] = new Image(); h.src = 'assets/hd/sprites/' + id + '.webp'; }
    return h.complete && h.naturalWidth > 0 ? h : HOJAS[id];
  }
  // Dirección de Ragnarok: 0 abajo, 1 abajo-izq, 2 izq, 3 arriba-izq, 4 arriba, 5 arriba-der, 6 der, 7 abajo-der
  const dirDe = (dx, dy) => (((Math.round((Math.atan2(dy, dx) * 180 / Math.PI - 90) / 45)) % 8) + 8) % 8;
  // Dibuja un cuadro; devuelve false si la hoja no está (entonces se usa el dibujo de relleno)
  function sprite(id, acc, dir, t, x, y, unaVez = false, brillo = false, esc = 1) {
    if (!listo(id)) return false;
    const S = SPR[id], A = S.acciones[acc] || S.acciones[0], fr = A[dir] || A[0];
    if (!fr || !fr.length) return true;
    const ms = Math.max(acc === 1 ? 70 : 50, S.ms[acc] || 100);
    let i = Math.floor(t * 1000 / ms);
    i = unaVez ? Math.min(fr.length - 1, i) : i % fr.length;
    if (fr[i] < 0) return true;
    const cu = S.cuadros[fr[i]]; if (!cu) return false;   // 0.51: tiempo negativo o cuadro fuera de rango (fallaba al azar al terminar un ataque)
    const [fx, fy, w, h, ox, oy] = cu;
    const k = E * esc;
    const hj = hojaDe(id), z = hj === HOJAS[id] ? 1 : hj.naturalWidth / HOJAS[id].naturalWidth;   // z = factor de la hoja ampliada (2)
    ctx.imageSmoothingEnabled = OPC.datos.nitidez !== 'nitida';
    ctx.drawImage(hj, fx * z, fy * z, w * z, h * z, x - ox * k, y - oy * k, w * k, h * k);
    if (brillo) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.6; ctx.drawImage(hj, fx * z, fy * z, w * z, h * z, x - ox * k, y - oy * k, w * k, h * k); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    return true;
  }
  // ---- Efectos de habilidades (horneados desde los .str de RO): luz que se suma ----
  const EF = window.EFECTOS || {}, HOJAS_EF = {};
  const srcEf = id => (typeof CALIDAD !== 'undefined' ? CALIDAD.ruta('assets/efectos/' + id + '.webp') : 'assets/efectos/' + id + '.webp');
  const PAG_EF = {};   // 0.52: efectos largos en varias hojas (id_1, id_2…) para que cada textura quepa en la GPU del celular
  const srcPag = (id, k) => srcEf(id + '_' + k);
  for (const id in EF) { HOJAS_EF[id] = new Image(); HOJAS_EF[id].src = srcEf(id); if (EF[id].pag > 1) PAG_EF[id] = Array.from({ length: EF[id].pag - 1 }, (_, k) => Object.assign(new Image(), { src: srcPag(id, k + 1) })); }
  const zEf = im => (im.src.indexOf('/assets/hd/') >= 0 ? 2 : 1);   // 0.39: la hoja ampliada 2× usa los mismos cuadros multiplicados por 2
  if (typeof OPC !== 'undefined') OPC.alCambiar(k => { if (k === 'calidadImg') for (const id in EF) { const n = srcEf(id); if (!HOJAS_EF[id].src.endsWith(n)) HOJAS_EF[id].src = n; (PAG_EF[id] || []).forEach((im, j) => { const m = srcPag(id, j + 1); if (!im.src.endsWith(m)) im.src = m; }); } });
  function areaEf(f) {   // superficie en pantalla (px²) del cuadro actual de un efecto
    const D = EF[f.ef]; if (!D) return 0;
    const q = D.cuadros[Math.min(D.cuadros.length - 1, Math.max(0, Math.floor((f.d - f.t) * 1000 / D.ms)))];
    if (!q || q[2] <= 1) return 0;
    let k = E * f.esc * esc; const lim = W * 0.8, mx = Math.max(q[2], q[3]) * k; if (mx > lim) k *= lim / mx; return q[2] * k * q[3] * k;
  }
  function cuadroEf(id, t, x, y, ev, bucle) {
    const D = EF[id];
    if (!D) return false;
    let i = Math.floor(t * 1000 / D.ms);
    i = bucle ? i % D.cuadros.length : Math.min(D.cuadros.length - 1, i);
    const [fx, fy, w, h, ox, oy, pg] = D.cuadros[i], im = pg ? PAG_EF[id][pg - 1] : HOJAS_EF[id];
    if (!im || !im.complete || !im.naturalWidth) return false;
    let k = E * ev; const z = zEf(im);
    if (w <= 1) return true;
    const lim = (W / esc) * 0.8, mx = Math.max(w, h) * k; if (mx > lim) k *= lim / mx;   // 0.52.2: tope visual (el área de daño no cambia)
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(im, fx * z, fy * z, w * z, h * z, x - ox * k, y - oy * k, w * k, h * k);
    ctx.globalCompositeOperation = 'source-over';
    return true;
  }
  // Duración de una acción (para las animaciones de muerte)
  function duracion(id, acc) {
    if (!SPR[id]) return 0;
    const S = SPR[id], fr = (S.acciones[acc] || [])[0] || [];
    return fr.length * Math.max(50, S.ms[acc] || 100) / 1000;
  }

  // 0.17.0: círculo mágico original de RO (magic_ring_a.bmp, luz aditiva) teñido del color de la habilidad o del aviso
  const RING = Object.assign(new Image(), { src: 'assets/efectos/magic_ring_a.webp' }), RING_TINTE = {};
  function anilloTinte(color) {
    if (RING_TINTE[color]) return RING_TINTE[color];
    if (!RING.complete || !RING.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.drawImage(RING, 0, 0, 256, 256); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, 256, 256);
    return (RING_TINTE[color] = c);
  }
  function circuloMagico(px, py, r, color, rot, alfa) {
    const im = anilloTinte(color); if (!im) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, Math.min(1, alfa));
    ctx.translate(px, py); ctx.scale(1, 0.55); ctx.rotate(rot); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore();
  }
  // 0.55: la sombra era un relleno de trazado por monstruo (320 por cuadro = ~20 ms en el 3er mapa); ahora es una elipse prehecha que se estampa con drawImage (se ve igual)
  let SOMBRA_IM = null;
  function sombraImg() {
    if (SOMBRA_IM) return SOMBRA_IM;
    const c = document.createElement('canvas'); c.width = 128; c.height = 52; const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(64, 26, 62, 24.8, 0, 0, 7); g.fill();
    return (SOMBRA_IM = c);
  }
  function sombra(x, y, w) { const s = w / 62; ctx.drawImage(sombraImg(), x - 64 * s, y - 26 * s, 128 * s, 52 * s); }
  function ojos(x, y, sep, r, dx, color = '#222') {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x - sep + dx * 2, y, r, 0, 7); ctx.arc(x + sep + dx * 2, y, r, 0, 7); ctx.fill();
  }

  function monstruo(e) {   // 0.51: Cloaking (translúcido) y Auto Guard (aura)
    if (e.cloakT > 0) ctx.globalAlpha = 0.28;
    monstruo0(e);
    ctx.globalAlpha = 1;
    if (e.guardiaT > 0 && !e.duel) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + Math.sin(G.t * 12) * 0.15; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(e.x, e.y - e.m.tam * 0.8, e.m.tam * 1.1, e.m.tam * 1.5, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
  }
  function monstruo0(e) {
    if (e.duel) { duelista(e); return; }   // 0.27: jugador de IA
    if (e.oculto) { MUNDO.monton(ctx, e); return; }   // 0.25: enterrado hasta que te acercas
    const m = e.m, t = m.tam, x = e.x, y = e.y, col = e.golpe > 0 ? '#ffffff' : m.color;
    sombra(x, y + 2, t * 0.9);
    // Acciones de monstruo en RO: 0 quieto, 1 andar, 2 atacar, 3 recibir daño, 4 morir
    const acc = e.golpe > 0 ? 3 : e.ataca > 0 ? 2 : e.reposo ? 0 : 1;
    if (sprite(e.spr, acc, dirDe(G.P.x - e.x, G.P.y - e.y), acc === 1 ? e.anim : acc === 2 ? 0.6 - e.ataca : 0.12 - e.golpe, x, y, acc !== 1, e.golpe > 0, m.escala || 1)) { extras(e); return; }
    const bote = Math.abs(Math.sin(e.anim * 6)) * t * 0.25;
    if (m.alas) {
      ctx.fillStyle = m.alas; const ab = Math.sin(e.anim * 14) * 0.4;
      ctx.beginPath(); ctx.ellipse(x - t * 0.9, y - t - bote, t * 0.6, t * 0.3, -0.5 + ab, 0, 7); ctx.ellipse(x + t * 0.9, y - t - bote, t * 0.6, t * 0.3, 0.5 - ab, 0, 7); ctx.fill();
    }
    ctx.fillStyle = col;
    switch (m.forma) {
      case 'gota': {
        const sq = Math.sin(e.anim * 6) * 0.12;
        ctx.beginPath(); ctx.ellipse(x, y - t * 0.7 - bote * 0.6, t * (1 + sq), t * (0.85 - sq), 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x - t * 0.4, y - t * 1.1 - bote * 0.6, t * 0.25, t * 0.15, -0.5, 0, 7); ctx.fill();
        ojos(x, y - t * 0.75 - bote * 0.6, t * 0.3, t * 0.12, e.dx);
        break;
      }
      case 'conejo': {
        ctx.beginPath(); ctx.ellipse(x - t * 0.35, y - t * 1.7 - bote, t * 0.18, t * 0.6, -0.15, 0, 7); ctx.ellipse(x + t * 0.35, y - t * 1.7 - bote, t * 0.18, t * 0.6, 0.15, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x, y - t * 0.7 - bote, t, t * 0.8, 0, 0, 7); ctx.fill();
        ojos(x, y - t * 0.8 - bote, t * 0.3, t * 0.11, e.dx);
        break;
      }
      case 'gusano': {
        for (let i = 2; i >= 0; i--) { ctx.beginPath(); ctx.arc(x - e.dx * i * t * 0.6, y - t * 0.55 - Math.sin(e.anim * 5 + i) * 2, t * (0.6 - i * 0.08), 0, 7); ctx.fill(); }
        ojos(x + e.dx * 2, y - t * 0.7, t * 0.18, t * 0.1, e.dx);
        break;
      }
      case 'insecto': {
        ctx.fillStyle = 'rgba(230,240,255,0.6)'; const ab = Math.sin(e.anim * 30) * 0.5;
        ctx.beginPath(); ctx.ellipse(x - t * 0.5, y - t * 1.5, t * 0.5, t * 0.25, -0.6 + ab, 0, 7); ctx.ellipse(x + t * 0.5, y - t * 1.5, t * 0.5, t * 0.25, 0.6 - ab, 0, 7); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - t, t * 0.9, t * 0.65, 0, 0, 7); ctx.fill();
        ojos(x + e.dx * t * 0.4, y - t * 1.1, t * 0.2, t * 0.12, e.dx, '#ff3b3b');
        break;
      }
      case 'bestia': {
        ctx.beginPath(); ctx.ellipse(x, y - t * 0.7, t * 1.1, t * 0.65, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(x + e.dx * t * 0.95, y - t * 0.95, t * 0.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + e.dx * t * 1.1, y - t * 1.05, t * 0.09, 0, 7); ctx.fill();
        break;
      }
      case 'demonio': {
        ctx.beginPath(); ctx.ellipse(x, y - t * 0.9, t * 0.75, t * 0.95, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#d8c9a8';
        ctx.beginPath(); ctx.moveTo(x - t * 0.35, y - t * 1.7); ctx.lineTo(x - t * 0.8, y - t * 2.4); ctx.lineTo(x - t * 0.15, y - t * 1.85);
        ctx.moveTo(x + t * 0.35, y - t * 1.7); ctx.lineTo(x + t * 0.8, y - t * 2.4); ctx.lineTo(x + t * 0.15, y - t * 1.85); ctx.fill();
        ojos(x, y - t * 1.4, t * 0.22, t * 0.1, e.dx, '#ff2a2a');
        ctx.strokeStyle = '#9a8f80'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + e.dx * t * 0.9, y - t * 2); ctx.lineTo(x + e.dx * t * 1.1, y); ctx.stroke();
        break;
      }
    }
    extras(e);
  }
  function extras(e) {
    const m = e.m, t = m.tam, x = e.x, y = e.y;
    if (e.veneno) { ctx.fillStyle = 'rgba(120,220,80,0.5)'; ctx.beginPath(); ctx.arc(x, y - t * 1.6, 3, 0, 7); ctx.fill(); }
    if (m.jefe || e.vida < e.vidaMax) {   // barrita de vida estilo RO
      const w = Math.max(24, t * 1.6);
      ctx.fillStyle = '#1b1b2e'; ctx.fillRect(x - w / 2 - 1, y + 4, w + 2, 5);
      ctx.fillStyle = m.jefe ? '#ff4a4a' : '#4af06a'; ctx.fillRect(x - w / 2, y + 5, w * Math.max(0, e.vida / e.vidaMax), 3);
    }
  }

  function npcDib(n) {   // NPC original de RO (0.10.3): quieto, mirando a su dirección, con su nombre cuando estás cerca
    sombra(n.x, n.y + 2, 9 * (n.esc || 1));
    if (n.aura) {   // 0.37: NPC llamativo (Guardián de los Mundos): aura dorada que pulsa y estrella flotante
      const p = 0.5 + 0.5 * Math.sin(G.t * 3), r = 34 + p * 6;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(n.x, n.y + 2, 4, n.x, n.y + 2, r * 1.5); gr.addColorStop(0, 'rgba(255,220,90,0.55)'); gr.addColorStop(1, 'rgba(255,160,40,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(n.x, n.y + 4, r * 1.5, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,120,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(n.x, n.y + 4, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = G.t * 1.2 + i * Math.PI / 3; ctx.fillStyle = 'rgba(255,240,160,0.9)'; ctx.beginPath(); ctx.arc(n.x + Math.cos(a) * r, n.y + 4 + Math.sin(a) * r * 0.45, 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    if (n.cam) {   // 0.40: caminante: aventurero original de RO (cuerpo + cabeza) con su paso y su dirección
      const c = n.cam, dir = c.dx || c.dy ? dirDe(c.dx, c.dy) : n.dir;
      PERSONAJE.dibujar(ctx, c.clase, c.anda > 0 ? 1 : 0, dir, c.anda > 0 ? c.anda : G.t, n.x, n.y, false, 0.6 * c.esc, c.cfg);
    } else sprite(n.sprite, 0, n.dir, 0, n.x, n.y, false, false, n.esc || 1);
    if (n.aura) {
      ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#ffe14a';
      const yy = n.y - 62 * (n.esc || 1) + Math.sin(G.t * 4) * 3; ctx.strokeText('★', n.x, yy); ctx.fillText('★', n.x, yy);
    }
    const d = Math.hypot(n.x - G.P.x, n.y - G.P.y);
    if (d < 170 || n === G.hablar || n.aura) {
      ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.fillStyle = n === G.hablar ? '#ffe14a' : '#fff'; ctx.strokeText(n.etq || n.nombre, n.x, n.y + 16); ctx.fillText(n.etq || n.nombre, n.x, n.y + 16);
    }
  }
  function mascota(m) {   // tu mascota: el sprite del monstruo, un poco más pequeño
    sombra(m.x, m.y + 2, 8);
    sprite(m.id, m.anda > 0 ? 1 : 0, dirDe(m.dx, m.dy), m.anda > 0 ? m.anda : G.t, m.x, m.y, false, false, 0.85);
  }
  function compañero(m) {   // 0.24: Homúnculo o Lobo con su sprite original
    const k = MONT.COMPAS[m.id]; if (!k) return;
    sombra(m.x, m.y + 2, 8);
    sprite(k.spr, m.ataca > 0 ? 2 : m.anda > 0 ? 1 : 0, dirDe(m.dx, m.dy), m.ataca > 0 ? 0.35 - m.ataca : m.anda > 0 ? m.anda : G.t, m.x, m.y, m.ataca > 0, false, 0.85);
  }
  // 0.17.1: el mercenario: personaje original de RO (cuerpo + cabeza + arma) con su propio aspecto
  const MERC_CFG = { arquero: { sexo: 'f', pelo: 9, colorPelo: 3, colorRopa: -1 }, lancero: { sexo: 'm', pelo: 4, colorPelo: 1, colorRopa: -1 }, espadachin: { sexo: 'm', pelo: 12, colorPelo: 5, colorRopa: -1 } };
  function mercenario(m) {
    const k = MERC[m.id]; sombra(m.x, m.y + 2, 10);
    let acc = 0, t = 0, unaVez = false, dir = dirDe(m.dx, m.dy);
    if (m.ataca > 0) { acc = 10; t = 0.35 - m.ataca; unaVez = true; } else if (m.anda > 0) { acc = 1; t = m.anda; }
    const cfg = Object.assign({}, MERC_CFG[m.id], { armaK: k.arma });
    PERSONAJE.dibujar(ctx, k.clase, acc, dir, t, m.x, m.y, unaVez, 0.6, cfg);
    ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#d8f0ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    ctx.strokeText('Mercenario', m.x, m.y + 18); ctx.fillText('Mercenario', m.x, m.y + 18);
  }
  // 0.27: aventureros del grupo, jugadores de IA (arena y Emperium) y el cristal del Emperium
  function grupoDib(m) {
    const k = m.gk; sombra(m.x, m.y + 2, 10);
    let acc = 0, t = 0, unaVez = false; const dir = dirDe(m.dx, m.dy);
    if (m.ataca > 0) { acc = 10; t = 0.35 - m.ataca; unaVez = true; } else if (m.anda > 0) { acc = 1; t = m.anda; }
    PERSONAJE.dibujar(ctx, k.clase, acc, dir, t, m.x, m.y, unaVez, 0.6, { sexo: k.sexo, pelo: k.pelo, colorPelo: k.colorPelo, colorRopa: -1, armaK: k.arma });
    ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#c8ffd0'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    ctx.strokeText(k.nombre, m.x, m.y + 18); ctx.fillText(k.nombre, m.x, m.y + 18);
  }
  function duelista(e) {
    const d = e.duel, x = e.x, y = e.y; sombra(x, y + 2, 11);
    const acc = e.golpe > 0 ? 6 : e.ataca > 0 ? 10 : e.reposo ? 0 : 1, dir = dirDe(G.P.x - x, G.P.y - y);
    PERSONAJE.dibujar(ctx, d.clase, acc, dir, acc === 1 ? e.anim : acc === 10 ? Math.max(0, 0.5 - e.ataca) : 0.12 - e.golpe, x, y, acc !== 1, 0.6, { sexo: d.sexo, pelo: d.pelo, colorPelo: d.colorPelo, colorRopa: -1, armaK: d.armaK });
    const w = 36, p = Math.max(0, e.vida / e.vidaMax);
    ctx.fillStyle = '#1b1b2e'; ctx.fillRect(x - w / 2 - 1, y - 40, w + 2, 6); ctx.fillStyle = '#ff6a6a'; ctx.fillRect(x - w / 2, y - 39, w * p, 4);
    ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd0d0'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    ctx.strokeText(d.nombre, x, y - 44); ctx.fillText(d.nombre, x, y - 44);
  }
  function emperium(em) {
    const x = em.x, y = em.y, p = Math.max(0, em.vida / em.vidaMax), pul = 0.75 + Math.sin(G.t * 3) * 0.25;
    sombra(x, y + 2, 16);
    const g = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, 70 * pul); g.addColorStop(0, p > 0.3 ? 'rgba(120,190,255,0.55)' : 'rgba(255,90,70,0.55)'); g.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - 80, y - 94, 160, 160); ctx.restore();
    sprite('emperium', 0, 0, G.t, x, y, false, false, 2.8);
    const w = 70; ctx.fillStyle = '#1b1b2e'; ctx.fillRect(x - w / 2 - 1, y - 62, w + 2, 7); ctx.fillStyle = p > 0.3 ? '#5ab4ff' : '#ff4a4a'; ctx.fillRect(x - w / 2, y - 61, w * p, 5);
    ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8f4ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeText('Emperium', x, y - 68); ctx.fillText('Emperium', x, y - 68);
  }
  const CARGA = [...[0, 1, 2, 3].map(i => `assets/ui/carga/${i}.webp`), ...Array.from({ length: 19 }, (_, i) => `assets/ui/menu/${i}.webp`)].map(s => { const im = new Image(); im.src = s; im.dataset.ruta = s; return im; });   // 0.32: + 19 ilustraciones oficiales en alta calidad
  const GUARDIA = 1;   // segundos en guardia después de atacar (antes 3)
  function jugador(P) {   // 0.51: el arma con cartas insertadas suelta un destello cada tanto
    jugador0(P);
    const w = GUARDADO.pj && GUARDADO.pj.equipment && GUARDADO.pj.equipment.rightHand, n = w && w.c ? w.c.length : 0;
    if (!n || G.fin) return;
    const ciclo = 2.6 - Math.min(1, n * 0.3), f = (G.t % ciclo) / 0.55;
    if (f >= 1) return;
    const lado = (P.fx || P.dx || 1) >= 0 ? 1 : -1, sx = P.x + lado * 15, sy = P.y - 24 - f * 6, s = Math.sin(f * Math.PI) * (7 + n * 2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(f * Math.PI);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, s * 1.6); g.addColorStop(0, 'rgba(255,248,200,0.9)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - s * 2, sy - s * 2, s * 4, s * 4);
    ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - s, sy); ctx.lineTo(sx + s, sy); ctx.moveTo(sx, sy - s * 1.2); ctx.lineTo(sx, sy + s * 1.2); ctx.stroke();
    ctx.restore();
  }
  function jugador0(P) {
    const x = P.x, y = P.y, cl = CLASES[P.clase], paso = Math.sin(P.anda * 12) * 2;
    if (P.inv > 0 && Math.floor(P.inv * 20) % 2) ctx.globalAlpha = 0.5;
    sombra(x, y + 2, 11);
    // Acciones de personaje en RO: 0 quieto, 1 andar, 4 en guardia (con el arma), 6 recibir daño, 8 muerto, 10 atacar con arma, 12 lanzar habilidad
    // Prioridad: muerto > daño > atacar > andar > guardia (1 s tras atacar, mirando al enemigo) > quieto.
    // Andar va antes que la guardia: si no, como las habilidades salen solas, el personaje se deslizaba en pose de ataque.
    let acc = 0, t = 0, dir = dirDe(P.dx, P.dy), unaVez = false;
    if (G.fin === 'derrota') { acc = 8; t = 1; }
    else if (P.herido > 0) { acc = 6; t = 0.25 - P.herido; unaVez = true; }
    else if (P.ataca > 0) { acc = P.atkAcc; if (acc === 12 && GUARDADO.pj && GUARDADO.pj.equipment && GUARDADO.pj.equipment.rightHand) acc = 10; t = (0.35 - P.ataca) * (acc === 10 ? 2.6 : 1); unaVez = true; dir = dirDe(P.fx, P.fy); }   // 0.42: el ataque con arma (9 cuadros de 100 ms) dura 0.35 s; antes solo se veían los 3 primeros
    else if (P.anda > 0) { acc = 1; t = P.anda; }
    else if (G.t - P.ultAtk < GUARDIA) { acc = 4; t = G.t - P.ultAtk; dir = dirDe(P.fx, P.fy); }
    else if (P.quieto > 1.5 && G.fin !== 'derrota') { acc = 2; t = 0; }   // 0.17.1: sentado (acción 2 de RO) mientras recuperas SP
    let yy = y;   // 0.24: montado en Peco Peco, el sprite original del ave va debajo y el personaje un poco más arriba
    if (typeof MONT !== 'undefined' && MONT.montado()) {
      sombra(x, y + 2, 15); sprite('pecopeco', P.anda > 0 ? 1 : 0, dirDe(P.dx, P.dy), P.anda > 0 ? P.anda : G.t, x, y, false, false, 1.0); yy = y - 15;
      if (acc === 2) acc = 0;
    }
    const listoPJ = PERSONAJE.dibujar(ctx, P.clase, acc, dir, t, x, yy, unaVez) || sprite(P.clase, acc, dir, t, x, yy, unaVez);
    if (P.escudo > 0) {   // Kyrie Eleison: burbuja de luz
      ctx.globalAlpha = 0.35 + Math.sin(G.t * 6) * 0.1; ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y - 24, 20, 30, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (G.D && P.vida !== undefined) {   // barras finas bajo los pies, como en RO: vida (verde) y SP (azul)
      const w = 34, bx = x - w / 2, by = y + 7;
      ctx.globalAlpha = 1; ctx.fillStyle = '#10141c'; ctx.fillRect(bx - 1, by - 1, w + 2, 8);
      ctx.fillStyle = '#3a1a1a'; ctx.fillRect(bx, by, w, 3);
      const hp = Math.max(0, Math.min(1, P.vida / G.D.vidaMax)); ctx.fillStyle = hp > 0.5 ? '#3fe05c' : hp > 0.25 ? '#e8d23a' : '#e8453a'; ctx.fillRect(bx, by, w * hp, 3);
      ctx.fillStyle = '#1a2a4a'; ctx.fillRect(bx, by + 4, w, 3);
      ctx.fillStyle = '#3a8cff'; ctx.fillRect(bx, by + 4, w * Math.max(0, Math.min(1, P.sp / (G.D.spMax || 1))), 3);
    }
    if (listoPJ) { ctx.globalAlpha = 1; return; }
    ctx.fillStyle = '#3a2a1e'; ctx.fillRect(x - 5, y - 7 + paso, 4, 8); ctx.fillRect(x + 1, y - 7 - paso, 4, 8);   // piernas
    ctx.fillStyle = P.golpe > 0 ? '#fff' : cl.color; ctx.beginPath(); ctx.roundRect(x - 8, y - 22, 16, 17, 4); ctx.fill();   // cuerpo
    ctx.fillStyle = '#f5d3ae'; ctx.beginPath(); ctx.arc(x, y - 30, 10, 0, 7); ctx.fill();                                  // cabeza
    ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.arc(x - P.dx * 2, y - 33, 10, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();  // pelo
    ojos(x, y - 29, 3.5, 1.6, P.dx);
    ctx.globalAlpha = 1;
  }

  // Dígitos de daño originales de RO (숫자.spr: 0-9, K, M), teñidos con el color de cada tipo de daño
  const NUMIMG = Object.assign(new Image(), { src: 'assets/ui/numeros.png' }), NUMTINTE = {};
  function hojaNum(color) {
    if (color === '#ffffff') return NUMIMG;
    if (NUMTINTE[color]) return NUMTINTE[color];
    const c = document.createElement('canvas'); c.width = NUMIMG.naturalWidth; c.height = NUMIMG.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(NUMIMG, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(NUMIMG, 0, 0);
    return (NUMTINTE[color] = c);
  }
  // Dibuja un número centrado en (x, y) con esc píxeles por píxel del glifo; devuelve false si aún no carga la fuente
  function numero(v, x, y, esc, color) {
    if (!NUMIMG.complete || !NUMIMG.naturalWidth || typeof NUM_RO === 'undefined') return false;
    const s = String(Math.round(v)), hoja = hojaNum(color), sep = esc * 0.8;
    let w = 0; for (const ch of s) w += NUM_RO.w[+ch] * esc + sep;
    let px = x - (w - sep) / 2;
    ctx.imageSmoothingEnabled = false;
    for (const ch of s) { const i = +ch, gw = NUM_RO.w[i]; ctx.drawImage(hoja, NUM_RO.x[i], 0, gw, NUM_RO.alto, px, y - NUM_RO.alto * esc, gw * esc, NUM_RO.alto * esc); px += gw * esc + sep; }
    ctx.imageSmoothingEnabled = true;
    return true;
  }
  const ICONOS = {};
  for (const [k, n] of [['exp', 'jellopy'], ['pocion', 'pocion'], ['caja', 'caja'], ['carta', 'carta'], ['pollo', 'pollo'], ['iman', 'iman'], ['bomba', 'bomba']]) { ICONOS[k] = new Image(); ICONOS[k].src = 'assets/ui/items/' + n + '.png'; }
  const ICOEQ = {};
  const iconoEq = id => ICOEQ[id] || (ICOEQ[id] = Object.assign(new Image(), { src: (typeof CALIDAD !== 'undefined' ? CALIDAD.ruta('assets/ui/items/eq/' + id + '.png') : 'assets/ui/items/eq/' + id + '.png') }));
  const ICOMAT = {}, iconoMat = id => ICOMAT[id] || (ICOMAT[id] = Object.assign(new Image(), { src: 'assets/ui/items/mat/' + id + '.png' }));
  function botin(b) {
    const ic = b.tipo === 'equipo' ? iconoEq(b.id) : b.tipo === 'mat' ? iconoMat(b.id) : ICONOS[b.tipo];
    if (ic.complete && ic.naturalWidth) {
      const t = (b.grande ? 22 : b.tipo === 'caja' || b.tipo === 'carta' || b.tipo === 'pollo' || b.tipo === 'iman' || b.tipo === 'bomba' ? 24 : b.tipo === 'equipo' || b.tipo === 'mat' ? 22 : 15), bote = Math.sin(G.t * 4 + b.x) * 1.5;
      if (b.tipo === 'carta' || b.tipo === 'equipo' || b.tipo === 'mat' || b.tipo === 'pollo' || b.tipo === 'iman' || b.tipo === 'bomba') { ctx.globalAlpha = 0.5 + Math.sin(G.t * 8) * 0.3; ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.arc(b.x, b.y - 12, 16, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }   // brillo de carta
      sombra(b.x, b.y + 1, t * 0.35);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(ic, b.x - t / 2, b.y - t + bote, t, t); ctx.imageSmoothingEnabled = true;
      return;
    }
    if (b.tipo === 'exp') {   // Jellopy
      const r = b.grande ? 7 : 4;
      ctx.fillStyle = b.grande ? '#7fe3ff' : '#cfefff'; ctx.strokeStyle = '#3d8fb3'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b.x, b.y - r * 1.4); ctx.lineTo(b.x + r, b.y); ctx.lineTo(b.x, b.y + r * 0.6); ctx.lineTo(b.x - r, b.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (b.tipo === 'pocion') {   // Poción roja
      ctx.fillStyle = '#e8343a'; ctx.beginPath(); ctx.arc(b.x, b.y - 4, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9a56a'; ctx.fillRect(b.x - 2, b.y - 12, 4, 4);
    } else {   // Caja azul antigua
      ctx.fillStyle = '#3a6fd8'; ctx.fillRect(b.x - 9, b.y - 14, 18, 14);
      ctx.fillStyle = '#ffd34a'; ctx.fillRect(b.x - 9, b.y - 9, 18, 3); ctx.fillRect(b.x - 2, b.y - 14, 4, 14);
    }
  }

  function efecto(f) {
    if (f.tipo === 'ro') { if (!f.omitir) cuadroEf(f.ef, f.d - f.t, f.x, f.y, f.esc, false); return; }
    const k = f.t / f.d;
    if (f.tipo === 'circulo') {   // círculo mágico al lanzar una habilidad de área: crece y se desvanece
      const k = 1 - f.t / f.d; circuloMagico(f.x, f.y, f.r * (0.55 + k * 0.5), f.color, G.t * 3, 0.5 * (1 - k * k)); return;
    }
    if (f.tipo === 'linea') {   // flecha del mercenario arquero: un trazo rápido hasta el blanco
      const k = f.t / f.d, hx = f.x + (f.x2 - f.x) * (1 - k), hy = f.y + (f.y2 - f.y) * (1 - k), a = Math.atan2(f.y2 - f.y, f.x2 - f.x);
      ctx.save(); ctx.strokeStyle = '#f2e6b0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx - Math.cos(a) * 14, hy - Math.sin(a) * 14); ctx.lineTo(hx, hy); ctx.stroke(); ctx.restore(); return;
    }
    if (f.tipo === 'rayos') {   // rayos de luz dorados que cruzan la pantalla al lanzar una habilidad
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < f.n; i++) {
        const a = f.ang + (i - f.n / 2) * 0.09 + Math.sin(i * 12.9) * 0.05, L = 700 + (i * 97) % 500, off = ((i * 53) % 90) - 45;
        const cx = f.x + Math.cos(a + 1.57) * off, cy = f.y + Math.sin(a + 1.57) * off * 0.6;
        const g = ctx.createLinearGradient(cx - Math.cos(a) * L, cy - Math.sin(a) * L, cx + Math.cos(a) * L, cy + Math.sin(a) * L);
        g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(0.5, `rgba(255,226,140,${0.55 * k})`); g.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1 + (i % 3);
        ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L); ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); ctx.stroke();
      }
      ctx.restore(); return;
    }
    if (f.tipo === 'resplandor') {   // buff: halo blanco que envuelve al personaje
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const r = 26 + (1 - k) * 22, g = ctx.createRadialGradient(f.x, f.y - 24, 4, f.x, f.y - 24, r);
      g.addColorStop(0, `rgba(255,255,255,${0.85 * k})`); g.addColorStop(0.55, `rgba(${f.rgb || '255,240,200'},${0.45 * k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(f.x, f.y - 24, r, r * 1.25, 0, 0, 7); ctx.fill(); ctx.restore(); return;
    }
    ctx.globalAlpha = Math.min(1, k * 1.5);
    ctx.strokeStyle = f.color || '#fff'; ctx.fillStyle = f.color || '#fff';
    if (f.tipo === 'anillo') { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y - 8, f.r * (1.1 - k * 0.5), 0, 7); ctx.stroke(); ctx.globalAlpha *= 0.25; ctx.fill(); }
    else if (f.tipo === 'arco') { ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, f.y - 12, f.r * (1 - k * 0.3), f.ang - f.abre / 2, f.ang + f.abre / 2); ctx.stroke(); }
    else if (f.tipo === 'tajo') { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(f.x - 10, f.y - 22 + k * 6); ctx.lineTo(f.x + 10, f.y - 6 - k * 6); ctx.stroke(); }
    else if (f.tipo === 'lluvia') {
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) { const a = i * 2.4, rr = f.r * ((i * 37) % 10) / 10; const px = f.x + Math.cos(a) * rr, py = f.y + Math.sin(a) * rr * 0.5; ctx.beginPath(); ctx.moveTo(px, py - 20 - k * 30); ctx.lineTo(px, py - k * 30); ctx.stroke(); }
      ctx.globalAlpha *= 0.2; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * 0.5, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function dibujar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!G) { ctx.fillStyle = '#10131d'; ctx.fillRect(0, 0, W, H); return; }
    const hudEl = document.getElementById('hud'); if (hudEl && (hudEl.style.visibility === 'hidden') === MAPA.listo) hudEl.style.visibility = MAPA.listo ? '' : 'hidden';   // 0.38: sin HUD ni avisos sobre la pantalla de carga
    if (!MAPA.listo) {   // pantalla de carga con la ilustración original de RO mientras se decodifica el mapa (la partida está detenida)
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const im = CARGA[MAPA.cargaIdx]; { const w = CALIDAD.ruta(im.dataset.ruta); if (im.getAttribute('src') !== w) im.src = w; }   // 0.48: ilustración ampliada con Calidad Mejorada
      if (im.complete && im.naturalWidth) {
        // 0.38: la ilustración entera (sin recortar) sobre una copia ampliada y desenfocada de sí misma que llena toda la pantalla
        const kc = Math.max(W / im.naturalWidth, H / im.naturalHeight), wc = im.naturalWidth * kc, hc = im.naturalHeight * kc;
        ctx.save(); try { ctx.filter = 'blur(18px) brightness(0.8)'; } catch (e) { /* sin filtro: queda sin desenfoque */ }
        ctx.drawImage(im, (W - wc) / 2 - 20, (H - hc) / 2 - 20, wc + 40, hc + 40); ctx.restore();
        const k = Math.min(W / im.naturalWidth, (H - 40) / im.naturalHeight); const w = im.naturalWidth * k, h = im.naturalHeight * k; ctx.drawImage(im, (W - w) / 2, (H - 40 - h) / 2, w, h);
      }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Cargando ' + G.mundo.nombre + '…', W / 2, H - 24);
      ctx.fillStyle = '#2a3354'; ctx.fillRect(W / 2 - 160, H - 16, 320, 7);
      ctx.fillStyle = '#7fb2ff'; ctx.fillRect(W / 2 - 160, H - 16, 320 * MAPA.progreso, 7);
      return;
    }
    const P = G.P, M = MAPA.datos, vw = W / esc, vh = H / esc;
    // la cámara sigue al jugador sin salirse del mapa
    const cx = Math.max(0, Math.min(M.ancho - vw, P.x - vw / 2)), cy = Math.max(0, Math.min(M.alto - vh, P.y - vh / 2));
    CAM.cx = cx; CAM.cy = cy;
    ctx.setTransform(dpr * esc, 0, 0, dpr * esc, -cx * esc * dpr, -cy * esc * dpr);
    MAPA.dibujarSuelo(ctx, cx, cy, vw, vh);

    for (const a of (G.avisos || [])) {   // avisos de los ataques de MVP: círculo o línea roja que se llena antes del golpe
      const k = 1 - a.t / a.d, pul = 0.5 + Math.sin(G.t * 14) * 0.15;
      ctx.save(); ctx.strokeStyle = `rgba(255,70,50,${0.55 + pul * 0.4})`; ctx.fillStyle = `rgba(255,50,40,${0.12 + pul * 0.1})`; ctx.lineWidth = 3;
      if (a.linea) {
        const dx = a.x2 - a.x, dy = a.y2 - a.y, l = Math.hypot(dx, dy) || 1;
        ctx.lineCap = 'round'; ctx.globalAlpha = 0.25 + k * 0.4; ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = a.w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + dx * k, a.y + dy * k); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(a.x, a.y, a.r, a.r * 0.55, 0, 0, 7); ctx.fill(); ctx.stroke();
        circuloMagico(a.x, a.y, a.r * 1.05, '#ff5a40', G.t * 1.4, 0.5 + k * 0.4);   // 0.17.0: círculo mágico original girando
        ctx.fillStyle = `rgba(255,90,60,${0.18 + k * 0.3})`; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.r * k, a.r * 0.55 * k, 0, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    for (const z of G.zonas) {   // muros de fuego, trampas y zonas
      if (z.trampa) {   // trampa armada: placa metálica que parpadea
        const on = z.edad >= z.arma && Math.floor(z.edad * 3) % 2;
        ctx.fillStyle = 'rgba(40,40,40,0.75)'; ctx.beginPath(); ctx.ellipse(z.x, z.y, 7, 4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = on ? '#ff5a3a' : '#9aa0a8'; ctx.beginPath(); ctx.arc(z.x, z.y - 1, 2.2, 0, 7); ctx.fill();
        continue;
      }
      if (z.circ) {   // zona: círculo tenue que se desvanece
        const k = Math.min(1, z.t / 0.6, z.edad / 0.3);
        ctx.globalAlpha = 0.22 * k; ctx.fillStyle = z.color || '#fff';
        ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.55, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = 0.6 * k; ctx.strokeStyle = z.color || '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
        continue;
      }
      if (z.ef) {   // el Fire Wall original: varias columnas de fuego a lo largo del muro
        const l = Math.hypot(z.x2 - z.x1, z.y2 - z.y1), n = Math.max(2, Math.round(l / 24));
        for (let i = 0; i <= n; i++) cuadroEf(z.ef, z.edad + i * 0.07, z.x1 + (z.x2 - z.x1) * i / n, z.y1 + (z.y2 - z.y1) * i / n + 6, z.esc, true);
        continue;
      }
      ctx.strokeStyle = z.color; ctx.lineCap = 'round';
      ctx.globalAlpha = 0.35; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(z.x1, z.y1); ctx.lineTo(z.x2, z.y2); ctx.stroke();
      ctx.globalAlpha = 0.9; ctx.lineWidth = 8 + Math.sin(G.t * 30) * 3; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    for (const b of G.botin) botin(b);

    // Monstruos y jugador ordenados por altura (los de abajo tapan a los de arriba)
    const margen = 60, vis = G.enemigos.filter(e => e.x > cx - margen && e.x < cx + W / esc + margen && e.y > cy - margen && e.y < cy + H / esc + margen * 2);
    if (OPC.datos.cadaveres) for (const c of G.cadaveres) sprite(c.id, 4, c.dir, c.t, c.x, c.y, true, false, c.esc);   // animación de muerte
    vis.push(P);
    if (G.mascota) vis.push(G.mascota);
    if (G.mercE) vis.push(G.mercE);
    if (G.compaE) vis.push(G.compaE);
    if (G.grupoE) for (const m of G.grupoE) vis.push(m);   // 0.27
    if (G.sinred && G.sinred.emp && G.sinred.emp.vidaMax) vis.push({ empe: G.sinred.emp, y: G.sinred.emp.y });
    if (G.npcs) for (const n of G.npcs) if (n.x > cx - 60 && n.x < cx + vw + 60 && n.y > cy - 40 && n.y < cy + vh + 120) vis.push({ npc: n, y: n.y });
    for (const o of MAPA.objetosVisibles(cx, cy, vw, vh)) vis.push({ obj: o, y: o[7] });   // árboles, rocas, murallas
    vis.sort((a, b) => a.y - b.y);
    for (const e of vis) e === P ? jugador(P) : e === G.mascota ? mascota(e) : e === G.mercE ? mercenario(e) : e === G.compaE ? compañero(e) : e.gk ? grupoDib(e) : e.empe ? emperium(e.empe) : e.npc ? npcDib(e.npc) : e.obj ? MAPA.dibujarObjeto(ctx, e.obj) : monstruo(e);

    if (typeof EMO !== 'undefined') EMO.dibujar(ctx);   // 0.19: emoticonos sobre la cabeza
    if (G.nav && typeof NAV !== 'undefined') NAV.dibujar(ctx, P, G.t);
    for (const p of G.proyectiles) {
      if (p.sprite && sprite(p.sprite, 0, dirDe(p.vx, p.vy), p.edad, p.x, p.y + 10)) continue;   // el halcón
      if (p.vuelo && cuadroEf(p.vuelo, p.edad, p.x, p.y + 10, p.escVuelo, true)) continue;
      if (p.flecha) {   // flecha: asta con punta brillante en la dirección del vuelo
        const l = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / l, uy = p.vy / l;
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - ux * 16, p.y - uy * 16); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 7); ctx.fill();
        continue;
      }
      ctx.fillStyle = p.color; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(p.x - p.vx * 0.02, p.y - p.vy * 0.02, p.r * 1.6, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    for (const p of (G.proyMon || [])) {   // flechas y magia de los monstruos a distancia
      if (p.flecha) {
        const l = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / l, uy = p.vy / l;
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - ux * 14, p.y - uy * 14); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = '#e8d9a0'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = p.color; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.r * 1.7, 0, 7); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
    }
    // 0.52: tope de superficie de efectos aditivos por cuadro (varios Storm Gust/Meteor/Lord evolucionados a la vez llenaban la pantalla 6-8 veces y bajaban a 12 FPS): se atienden primero los más nuevos
    const tope = W * H * 1.0 * (window.FXESC || 1); let presup = tope;
    for (let i = G.fx.length - 1; i >= 0; i--) {
      const f = G.fx[i]; if (f.tipo !== 'ro') continue;
      const a = areaEf(f); if (a > presup && presup < tope) f.omitir = true; else { f.omitir = false; presup -= a; }
    }
    for (const f of G.fx) efecto(f);
    if (G.clasico && !G.sinred) {   // 0.29: marca del destino y anillo del objetivo
      ctx.save(); ctx.lineWidth = 1.6; const q = G.t * 4;
      if (G.destino) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(G.destino.x, G.destino.y, 9 + Math.sin(q) * 1.5, 5, 0, 0, 7); ctx.stroke(); }
      const o = G.objetivo; if (o && o.vida > 0) { ctx.strokeStyle = 'rgba(255,90,90,0.95)'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 4, (o.m.tam || 12) + 5 + Math.sin(q) * 1.5, ((o.m.tam || 12) + 5) * 0.5, 0, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
    if (typeof MUNDO !== 'undefined') { ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); MUNDO.dibujar(ctx, W, H, (P.x - cx) * esc, (P.y - cy) * esc, cx, cy, esc); if (typeof TEMPO !== 'undefined') TEMPO.dibujar(ctx, W, H); if (typeof SINRED !== 'undefined') SINRED.dibujar(ctx, W, H); ctx.restore(); }   // 0.25: hora del día y clima

    // Números de daño estilo RO
    ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
    const numeros = OPC.datos.numeros;
    for (const x of G.textos) {
      if (!numeros && typeof x.v === 'number' && !x.propio && !x.cura) continue;   // opción: sin números de daño a monstruos
      ctx.globalAlpha = Math.min(1, x.t * 2);
      if (typeof x.v === 'number') {   // daño con la fuente original: más grande cuanto más pega, con "salto" al aparecer
        const col = x.cura ? '#8dff9f' : x.propio ? '#ff6a6a' : x.crit ? '#ffe14a' : x.deb ? '#ffb04a' : x.res ? '#a8c4e8' : x.hab ? '#fff3a0' : '#ffffff';
        const nace = Math.max(0, x.t - (x.d0 || 0.8) + 0.18) / 0.18, pop = 1 + nace * 0.7;
        const esc = (x.propio ? 1.8 : 1.9 + Math.min(2.2, Math.max(0, Math.log10(Math.max(1, x.v)) - 1) * 0.55) + (x.crit ? 0.9 : 0)) * pop;
        if (numero(x.v, x.x, x.y, esc, col)) continue;
      }
      if (x.hab && typeof x.v === 'string') {   // nombre de la habilidad: cajita oscura como en RO
        ctx.font = 'bold 11px sans-serif'; const tw = ctx.measureText(x.v).width + 12;
        ctx.fillStyle = 'rgba(15,18,30,0.78)'; ctx.beginPath(); ctx.roundRect(x.x - tw / 2, x.y - 12, tw, 16, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = x.estado || '#ffffff'; ctx.fillText(x.v, x.x, x.y); ctx.lineWidth = 3; ctx.strokeStyle = '#000';
        continue;
      }
      ctx.font = `bold ${x.hab ? 13 : x.crit ? 15 : x.deb ? 13 : 11}px sans-serif`;
      ctx.fillStyle = x.estado ? x.estado : x.deb ? '#ff9a3c' : x.res ? '#9ab8d8' : x.hab ? '#fff3a0' : x.cura ? '#7dff9a' : x.propio ? '#ff5a5a' : x.miss ? '#cfcfcf' : x.crit ? '#ffe14a' : '#ffffff';
      ctx.strokeText(x.v, x.x, x.y); ctx.fillText(x.v, x.x, x.y);
    }
    ctx.globalAlpha = 1;
  }
  // Miniatura animada de un personaje (para elegir clase): cuadro de la acción quieto, mirando al frente
  function miniatura(cv, id, t = 0, conf, acc = 0, dir = 0) {
    const c = cv.getContext('2d'), S = SPR[id];
    c.clearRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = false;
    // tu personaje (con su peinado, colores y arma); si no se puede, el sprite armado
    const esc = Math.min(1.6, cv.height / 110);
    if (PERSONAJE.dibujar(c, id, acc, dir, t, cv.width / 2, cv.height - 6, false, esc, conf)) return;
    if (!listo(id)) return;
    const fr = S.acciones[0][0], f = S.cuadros[fr[Math.floor(t * 2) % fr.length]];
    if (!f) return;
    const [fx, fy, w, h, ox, oy] = f, k = Math.min(cv.width / w, (cv.height - 6) / h, 1.6);
    c.imageSmoothingEnabled = false;
    c.drawImage(HOJAS[id], fx, fy, w, h, cv.width / 2 - ox * k, cv.height - 4 - oy * k, w * k, h * k);   // los pies sobre el borde de abajo
  }
  function efectoEn(cv, id, t, esc = 1) {
    const c = cv.getContext('2d'), D = EF[id], im = HOJAS_EF[id];
    c.clearRect(0, 0, cv.width, cv.height);
    if (!D || !im.complete) return false;
    const i = Math.floor(t * 1000 / D.ms);
    if (i >= D.cuadros.length) return false;
    const [fx, fy, w, h, ox, oy] = D.cuadros[i];
    c.globalCompositeOperation = 'lighter';
    const z = zEf(im);
    c.drawImage(im, fx * z, fy * z, w * z, h * z, cv.width / 2 - ox * esc, cv.height * 0.8 - oy * esc, w * esc, h * esc);
    c.globalCompositeOperation = 'source-over';
    return true;
  }
  return { aMundo, dibujar, radioVista, radioCorto, duracion, dirDe, miniatura, efectoEn };
})();
