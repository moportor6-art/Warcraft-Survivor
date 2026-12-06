'use strict';
// Dibujo de la partida en el canvas: suelo, decorado, entidades, efectos y HUD.
let patronSuelo = null, patronDe = null;
const HUD_ICOS = new Map();

function hashDeco(i, j) { let h = (i * 374761393 + j * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

function dibujar() {
  if (!G) return;
  const p = G.p, x = cx;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.imageSmoothingEnabled = true;
  const sx = G.sacudir > 0 ? rnd(-4, 4) * G.sacudir * 3 : 0, sy = G.sacudir > 0 ? rnd(-4, 4) * G.sacudir * 3 : 0;
  const k = DPR * ZOOM;
  const ancho = VW / ZOOM, alto = VH / ZOOM;
  const lim = MAPA.limites();
  if (lim) { G.cam.x = clamp(G.cam.x, Math.min(ancho / 2, lim[2] / 2), Math.max(lim[2] - ancho / 2, lim[2] / 2)); G.cam.y = clamp(G.cam.y, Math.min(alto / 2, lim[3] / 2), Math.max(lim[3] - alto / 2, lim[3] / 2)); }
  const camX = G.cam.x + sx, camY = G.cam.y + sy;
  const x0 = camX - ancho / 2, y0 = camY - alto / 2;
  x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  // suelo: el mapa original de Warcraft III (o, si no está horneado, el dibujado por código)
  if (MAPA.dibujarSuelo(x, x0, y0, ancho, alto, G.mapa.id)) { /* nada más */ } else {
  if (patronDe !== G.mapa.id) { patronSuelo = x.createPattern(ARTE.suelo(G.mapa), 'repeat'); patronDe = G.mapa.id; }
  x.fillStyle = patronSuelo; x.fillRect(x0 - 2, y0 - 2, ancho + 4, alto + 4);
  // decorado (por trozos de 260)
  const T = 260, deco = G.mapa.deco;
  for (let i = Math.floor((x0 - 60) / T); i <= Math.floor((x0 + ancho + 60) / T); i++) for (let j = Math.floor((y0 - 40) / T); j <= Math.floor((y0 + alto + 120) / T); j++) {
    const n = 1 + ((hashDeco(i, j) * 4) | 0);
    for (let q = 0; q < n; q++) {
      const h1 = hashDeco(i * 7 + q, j * 13 - q), h2 = hashDeco(i * 31 - q, j * 3 + q * 5), h3 = hashDeco(i + q * 17, j - q * 11);
      const px = i * T + h1 * T, py = j * T + h2 * T;
      if (Math.abs(px) < 90 && Math.abs(py) < 90) continue;   // libre el punto de inicio
      const c = ARTE.deco(deco[(h3 * deco.length) | 0], (h3 * 3) | 0);
      x.drawImage(c, px - c.ox, py - c.oy, c.width / 2, c.height / 2);
    }
  }
  }
  // suelo: auras, peligros y áreas
  for (const a of G.auras) {
    const f = Math.min(1, a.t / 0.4);
    x.globalAlpha = 0.22 * f; x.fillStyle = a.c; x.beginPath(); x.ellipse(a.x, a.y, a.r, a.r * 0.8, 0, 0, 6.283); x.fill();
    x.globalAlpha = 0.6 * f; x.strokeStyle = a.c; x.lineWidth = 2; x.stroke();
    if (a.tornado && ARTE.tieneSprite('fx_tornado')) { x.globalAlpha = f; ARTE.sprite(x, 'fx_tornado', 'stand', G.t, Math.PI / 2, a.x, a.y, Math.max(0.6, a.r / 60), {}); x.globalAlpha = 1; continue; }
    if (a.id && FX_AURA[a.id] && ARTE.tieneSprite(FX_AURA[a.id])) { x.globalAlpha = f; ARTE.sprite(x, FX_AURA[a.id], 'stand', G.t, Math.PI / 2, a.x, a.y, Math.max(0.8, a.r / 70), {}); x.globalAlpha = 1; continue; }
    if (a.tornado) { for (let i = 0; i < 5; i++) { x.globalAlpha = 0.5 * f; x.beginPath(); x.ellipse(a.x, a.y - 20 - i * 18, a.r * (0.3 + i * 0.12), a.r * 0.12, G.t * 4 + i, 0, 6.283); x.stroke(); } }
    x.globalAlpha = 1;
  }
  for (const z of G.peligros) {
    x.globalAlpha = 0.25 + 0.25 * Math.sin(G.t * 20); x.fillStyle = z.c; x.beginPath(); x.ellipse(z.x, z.y, z.r, z.r * 0.8, 0, 0, 6.283); x.fill();
    x.globalAlpha = 0.9; x.strokeStyle = z.c; x.lineWidth = 2; x.stroke(); x.globalAlpha = 1;
  }
  for (const a of G.areas) if (a.puestas && !a.hecha && a.retraso > 0) for (const q of a.puestas) {
    x.globalAlpha = 0.3; x.strokeStyle = a.c; x.lineWidth = 2; x.beginPath(); x.ellipse(q.x, q.y, a.r * (1 - a.t / a.retraso), a.r * 0.8 * (1 - a.t / a.retraso), 0, 0, 6.283); x.stroke(); x.globalAlpha = 1;
  }
  if (p.hot) { x.globalAlpha = 0.18; x.fillStyle = p.hot.c; x.beginPath(); x.ellipse(p.x, p.y, p.hot.r || 80, (p.hot.r || 80) * 0.8, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
  // auras continuas del jugador
  for (const h of p.habs) if (H[h.id].t === 'aura') {
    const r = val(h, 'r') * p.mArea;
    x.globalAlpha = 0.12 + 0.05 * Math.sin(G.t * 6); x.fillStyle = H[h.id].c; x.beginPath(); x.ellipse(p.x, p.y, r, r * 0.8, 0, 0, 6.283); x.fill(); x.globalAlpha = 1;
  }
  // recogidos
  for (const g of G.gemas) {
    if (g.tipo === 'pocion' || g.tipo === 'objd2') { if (D2.dibujarGema(x, g)) continue; }
    if (g.tipo === 'pocwc') { RECURSOS.dibujarSuelo(x, g); continue; }
    if (g.x < x0 - 20 || g.x > x0 + ancho + 20 || g.y < y0 - 20 || g.y > y0 + alto + 20) continue;
    if (g.tipo === 'xp') {
      const c = g.v >= 10 ? '#ff5050' : g.v >= 3 ? '#50e070' : '#60a0ff', s = g.v >= 10 ? 6 : g.v >= 3 ? 5 : 4;
      x.fillStyle = c; x.beginPath(); x.moveTo(g.x, g.y - s * 1.4); x.lineTo(g.x + s, g.y); x.lineTo(g.x, g.y + s * 1.2); x.lineTo(g.x - s, g.y); x.fill();
      x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(g.x - 1, g.y - s, 2, s * 0.8);
    } else if (G.mapa.fq === 'starcraft' && (g.tipo === 'oro' || g.tipo === 'cofre') && ARTE.tieneSprite(g.tipo === 'oro' ? 'pk_mineral' : 'pk_disco')) {   // minerales y discos de datos de StarCraft
      const b = g.tipo === 'cofre' ? Math.sin(G.t * 5) * 2 : 0;
      if (g.tipo === 'cofre') { x.globalAlpha = 0.35 + 0.2 * Math.sin(G.t * 6); x.fillStyle = '#80e0ff'; x.beginPath(); x.ellipse(g.x, g.y + 4, 16, 7, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
      ARTE.sprite(x, g.tipo === 'oro' ? 'pk_mineral' : 'pk_disco', 'stand', G.t, Math.PI / 2, g.x, g.y + b, g.tipo === 'oro' ? 0.8 : 1.1, {});
    } else if (g.tipo !== 'xp' && ICO.img('otros', g.tipo)) {   // oro, comida, imán y cofres con su ícono original
      const im = ICO.img('otros', g.tipo), s = g.tipo === 'cofre' ? 22 : g.tipo === 'oro' ? 13 : 16, b = g.tipo === 'cofre' ? Math.sin(G.t * 5) * 2 : 0;
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(g.x, g.y + s * 0.45, s * 0.55, s * 0.22, 0, 0, 6.283); x.fill();
      x.drawImage(im, g.x - s / 2, g.y - s / 2 + b, s, s); x.strokeStyle = g.tipo === 'cofre' ? '#ffd040' : '#000'; x.lineWidth = 1; x.strokeRect(g.x - s / 2, g.y - s / 2 + b, s, s);
    } else if (g.tipo === 'oro') {
      x.fillStyle = '#ffd040'; x.beginPath(); x.ellipse(g.x, g.y, 5, 4, 0, 0, 6.283); x.fill(); x.fillStyle = '#b08010'; x.fillRect(g.x - 1, g.y - 2, 2, 4);
    } else if (g.tipo === 'comida') {
      x.fillStyle = '#c05030'; x.beginPath(); x.ellipse(g.x, g.y, 7, 5, 0.5, 0, 6.283); x.fill(); x.fillStyle = '#f0e0c0'; x.fillRect(g.x + 4, g.y - 4, 5, 2);
    } else if (g.tipo === 'iman') {
      x.strokeStyle = '#ff4040'; x.lineWidth = 3; x.beginPath(); x.arc(g.x, g.y, 6, Math.PI, 0); x.stroke();
    } else if (g.tipo === 'cofre') {
      const b = Math.sin(G.t * 5) * 2;
      x.fillStyle = '#8a5a2a'; x.fillRect(g.x - 10, g.y - 14 + b, 20, 13); x.fillStyle = '#ffd040'; x.fillRect(g.x - 10, g.y - 10 + b, 20, 2); x.fillRect(g.x - 2, g.y - 12 + b, 4, 5);
    }
  }
  EVENTOS.dibujarSuelo(x);
  if (typeof D2TIENDA !== 'undefined') D2TIENDA.dibujar(x);   // (0.18) mercader de Santuario
  if (typeof D2TEMPLO !== 'undefined') D2TEMPLO.dibujar(x);   // (0.19) templos
  // entidades ordenadas por altura
  const lista = [];
  const visible = (e, m) => e.x > x0 - m && e.x < x0 + ancho + m && e.y > y0 - m && e.y < y0 + alto + m * 2;
  for (const e of G.en) if (visible(e, 80)) lista.push(e);
  for (const a of G.al) if (visible(a, 80)) lista.push(a);
  for (const f of G.granjas || []) if (visible(f, 80)) lista.push(f);
  for (const o of G.ovejas || []) if (visible(o, 80)) lista.push(o);
  MAPA.objetos(x0, y0, ancho, alto, lista);
  if (G.obj) for (const o of G.obj.cosas) if (o.vida > 0 && !o.tomado && visible(o, 120)) lista.push(o);
  lista.push(p);
  // Inmolación de Illidan: las llamas verdes originales a sus pies
  if (p.habs.some(h => h.id === 'inmolacion')) { x.globalAlpha = 0.85; ARTE.sprite(x, 'fx_inmolacion', 'stand', G.t, Math.PI / 2, p.x, p.y + 6, 1.6, {}); x.globalAlpha = 1; }
  D2.dibujarDebajo(x);   // auras de Diablo II a los pies
  for (const h of p.habs) { const lk = FX_AURA[h.id]; if (lk && !H[h.id].ult) ARTE.sprite(x, lk, 'stand', G.t, Math.PI / 2, p.x, p.y + 4, 1, { alfa: 0.85 }); }
  lista.sort((a, b) => a.y - b.y);
  for (const e of lista) {
    if (e.obj) {   // árbol o edificio del mapa: si tapa al héroe, se vuelve medio transparente
      const tapa = p.y < e.y && p.x > e.x0 && p.x < e.x0 + e.w && p.y - 30 < e.y0 + e.h && p.y > e.y0;
      MAPA.dibujarObjeto(x, e, tapa ? 0.45 : 1);
      continue;
    }
    if (e.objetivo) {   // objetivo de misión (crisálida, emisores, cristales, científico, evacuación)
      dibujarObjetivo(x, e);
      continue;
    }
    if (e.granja) {   // granja del Sheep Tag
      ARTE.sprite(x, 'granja', 'stand', G.t, Math.PI / 2, e.x, e.y + 10, 0.7, { blanco: e.golpe > 0.05 });
      if (e.vida < e.vidaMax) barra(x, e.x, e.y - 40, 30, e.vida / e.vidaMax, '#e0c060');
      continue;
    }
    if (e.critter) {  // oveja suelta
      ARTE.sprite(x, G.critter || 'oveja', e.mov ? 'walk' : 'stand', G.t + e.t, e.ang, e.x, e.y, e.toques >= 5 ? 1.15 : 1, { blanco: e.quieta > 0.6 && e.toques > 0 });
      continue;
    }
    if (e.edifMapa) continue;   // edificio enemigo: ya se dibuja como parte del mapa
    const esc = (e.esc || 1) * (e === p ? p.crece : 1);
    const poli = e !== p && e.poli > 0;
    const lookE = e === p ? lookSkin(p.lookAct || p.look, p.pj) : poli ? (e.poliF || 'oveja') : e.look;   // skin del jugador (Cartooned)
    const spr = ARTE.tieneSprite(lookE);
    const escS = (poli ? (e.jefe ? 2 : 1.15) * (e.poliF === 'rana' ? 1.4 : 1) : (e.escS || (e === p || e.def ? 1 : 0.85)) * (e === p ? p.crece : 1)) * (!poli && ESC_LOOK[lookE] && (e === p || e.def) ? ESC_LOOK[lookE] : 1);
    if (AJ.sombras && !spr) { x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(e.x, e.y, e.r * 1.1 * (e === p ? 1 : 1), e.r * 0.45, 0, 0, 6.283); x.fill(); }
    if (e === p) {
      const L = LOOKS[p.look];
      if (L && L.aura) { x.globalAlpha = 0.25 + 0.1 * Math.sin(G.t * 4); x.fillStyle = L.aura; x.beginPath(); x.ellipse(p.x, p.y - 2, 22 * esc, 9 * esc, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
      if (p.inmune > 0) { x.globalAlpha = 0.35; x.strokeStyle = '#fff6a0'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y - 16 * esc, 24 * esc, 0, 6.283); x.stroke(); x.globalAlpha = (Math.sin(G.t * 30) > 0 ? 0.6 : 1); }
      if (p.torb) { x.save(); x.translate(p.x, p.y - 14); x.rotate(G.t * 20); x.strokeStyle = p.torb.c; x.lineWidth = 3; x.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(0, 0, p.torb.r * (0.4 + i * 0.25), i * 2, i * 2 + 1.6); x.stroke(); } x.restore(); }
      // al moverse no se corta el paso: el ataque solo se ve quieto (el torbellino sí gira caminando)
      // el ataque se ve también caminando (más rápido); el paso va al ritmo de lo que de verdad avanza
      let an = p.anim && (!p.mov || p.anim.tipo === 'channel' || p.anim.alPaso) ? p.anim : null;
      if (p.torb && ARTE.META[lookE] && Object.keys(ARTE.META[lookE].anims).some(n => /spin/i.test(n))) an = { tipo: 'spin', t: G.t, vel: 1 };   // Torbellino: la animación de giro del modelo
      const anda = p.mov && (p.velReal || 0) > 15;
      if (p.invis) x.globalAlpha = 0.3 + 0.08 * Math.sin(G.t * 7);   // invisible: casi transparente, como el camuflaje original
      if (!spr || !ARTE.sprite(x, lookE, an ? an.tipo : anda ? 'walk' : 'stand', an ? an.t : G.t, p.ang, p.x, p.y, escS, { alt: p.alt, vel: an ? an.vel : anda ? ritmoPaso(lookE, p.velReal) : 1, unaVez: !!an && an.tipo !== 'channel', variante: an ? an.variante : 0, blanco: p.golpeado > 0.1 }))
        ARTE.dibujar(x, p.look, p.x, p.y, p.fr, p.izq, esc, p.golpeado > 0.1);
      // (0.17) brillo del arma como en MU Online: la capa del arma, con el color de su rareza
      const br = p.d2 && spr && D2OBJ.brillo();
      if (br && ARTE.tieneSprite(lookE + '_arma')) {
        x.save(); x.globalCompositeOperation = 'lighter';
        const pulso = 0.75 + 0.25 * Math.sin(G.t * 4);
        ARTE.sprite(x, lookE + '_arma', an ? an.tipo : anda ? 'walk' : 'stand', an ? an.t : G.t, p.ang, p.x, p.y, escS, { alt: p.alt, vel: an ? an.vel : anda ? ritmoPaso(lookE, p.velReal) : 1, unaVez: !!an && an.tipo !== 'channel', variante: an ? an.variante : 0,
          filtro: `drop-shadow(0 0 ${br.r}px ${br.c}) drop-shadow(0 0 ${br.r * 2}px ${br.c}) brightness(${br.b})`, alfa: br.a * pulso });
        x.restore();
      }
      x.globalAlpha = 1;
    } else if (e.def) {   // aliado
      if (e.tipo === 'imagen') x.globalAlpha = 0.6;
      const aa = e.anim && !e.mov ? e.anim : null;
      if (!spr || !ARTE.sprite(x, e.look, aa ? aa.tipo : e.mov || e.def.vuela ? 'walk' : 'stand', aa ? aa.t : G.t + (e.x % 7), e.ang ?? Math.PI / 2, e.x, e.y, e.esc || 1, { vel: aa ? aa.vel : ritmoPaso(e.look, e.vel || 150), unaVez: !!aa, variante: aa ? aa.variante : 0, filtro: e.def.filtro, alfa: e.def.alfa }))
        ARTE.dibujar(x, e.look || 'esqueleto', e.x, e.y, e.fr, e.izq, e.esc || 1, false);
      x.globalAlpha = 1;
      if (e.vidaMax > 150 && !e.def.invulnerable) barra(x, e.x, e.y - 40 * (e.esc || 1) - (LOOKS[e.look] && LOOKS[e.look].tam || 1) * 10, 24, e.vida / e.vidaMax, '#60d060');
    } else {
      if (e.elite) { x.globalAlpha = 0.35 + 0.15 * Math.sin(G.t * 6); x.fillStyle = '#ffd040'; x.beginPath(); x.ellipse(e.x, e.y, e.r * 1.5, e.r * 0.6, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
      if (e.jefe) { x.strokeStyle = '#ff3030'; x.lineWidth = 3; x.beginPath(); x.ellipse(e.x, e.y, e.r * 1.4, e.r * 0.55, 0, 0, 6.283); x.stroke(); }
      if (e.carga && e.carga.aviso > 0) { x.strokeStyle = 'rgba(255,60,60,.7)'; x.lineWidth = e.r; x.beginPath(); x.moveTo(e.x, e.y); x.lineTo(e.x + e.carga.vx * 0.9, e.y + e.carga.vy * 0.9); x.stroke(); }
      if (e.furia) { x.globalAlpha = 0.4 + 0.2 * Math.sin(G.t * 12); x.fillStyle = '#ff2020'; x.beginPath(); x.ellipse(e.x, e.y, e.r * 1.8, e.r * 0.8, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
      if (spr) {
        if (e.invisible) x.globalAlpha = 0.35 + 0.15 * Math.sin(G.t * 3 + e.x);   // templario tétrico: casi invisible
        if (e.furia) { x.save(); x.filter = 'sepia(1) saturate(6) hue-rotate(-30deg)'; }
        if (!ARTE.sprite(x, lookE, e.anim && !poli ? e.anim.tipo : e.stun > 0 && !poli ? 'stand' : 'walk', e.anim ? e.anim.t : G.t + (e.vidaMax % 3), e.ang ?? Math.PI / 2, e.x, e.y, escS, { vel: e.anim ? e.anim.vel : ritmoPaso(lookE, e.vel * (e.lento && e.lento.t > 0 ? 1 - e.lento.f : 1)), unaVez: !!e.anim, variante: e.anim ? e.anim.variante : 0, blanco: e.flash > 0, filtro: e.furia ? null : e.filtro }))
          ARTE.dibujar(x, e.look, e.x, e.y, e.fr | 0, e.izq, esc, e.flash > 0);
        if (e.furia) x.restore();
        x.globalAlpha = 1;
      } else {
        if (e.vuela) x.translate(0, -10);
        ARTE.dibujar(x, e.look, e.x, e.y, e.fr | 0, e.izq, esc, e.flash > 0);
        if (e.vuela) x.translate(0, 10);
      }
      if (e.stun > 0) { x.fillStyle = '#ffe060'; for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2.1; x.beginPath(); x.arc(e.x + Math.cos(a) * 8, e.y - 36 * esc + Math.sin(a) * 3, 2, 0, 6.283); x.fill(); } }
      if (e.lento && e.lento.t > 0) { x.globalAlpha = 0.35; x.fillStyle = '#a0d8ff'; x.beginPath(); x.ellipse(e.x, e.y, e.r, e.r * 0.4, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
      if (e.elite) barra(x, e.x, e.y - 48 * esc, 30, e.vida / e.vidaMax, '#ffd040');
    }
  }
  EVENTOS.dibujarEncima(x);
  D2.dibujarEncima(x);
  // órbitas
  for (const o of G.orbes) {
    const lk = FX_ORBITA[o.h.id];
    if (lk && ARTE.tieneSprite(lk) && ARTE.sprite(x, lk, 'walk', G.t + o.i * 0.3, Math.atan2(o.y + 10 - p.y, o.x - p.x) + Math.PI / 2, o.x, o.y + 12, lk === 'o_halcon' ? 0.45 : lk === 'o_langosta' ? 0.7 : 0.8, {})) continue;
    x.fillStyle = o.c; x.globalAlpha = 0.35; x.beginPath(); x.arc(o.x, o.y, 9, 0, 6.283); x.fill(); x.globalAlpha = 1;
    x.beginPath(); x.arc(o.x, o.y, 4.5, 0, 6.283); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(o.x - 1, o.y - 1, 1.6, 0, 6.283); x.fill();
  }
  // ondas
  for (const o of G.ondas) {
    const fo = FX_ONDA[o.id];
    if (fo && ARTE.tieneSprite(fo[0])) {
      if (fo[2]) { if ((o.marca = (o.marca || 0) + 1) % 3 === 0) fxSpr(fo[0], o.x, o.y, fo[1], 0.5); }   // deja su rastro (Empalar, Lanzallamas, Púas)
      else ARTE.sprite(x, fo[0], 'stand', G.t, o.ang, o.x, o.y + 6, fo[1], {});
      continue;
    }
    x.save(); x.translate(o.x, o.y - 6); x.rotate(o.ang); x.globalAlpha = 0.55 * (1 - o.rec / o.largo); x.fillStyle = o.c;
    x.beginPath(); x.ellipse(0, 0, 22, o.ancho / 2, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; x.restore();
  }
  // proyectiles
  for (const b of G.pr) {
    if (b.fx && ARTE.tieneSprite(b.fx) && ARTE.sprite(x, b.fx, 'stand', G.t, Math.atan2(b.vy, b.vx), b.x, b.y + 8, Math.max(0.8, Math.sqrt(b.r / 5)), {})) continue;
    x.globalAlpha = 0.35; x.fillStyle = b.c; x.beginPath(); x.arc(b.x, b.y, b.r * 2, 0, 6.283); x.fill(); x.globalAlpha = 1;
    x.beginPath(); x.arc(b.x, b.y, b.r, 0, 6.283); x.fill();
    x.strokeStyle = b.c; x.lineWidth = b.r * 0.8; x.globalAlpha = 0.5; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); x.stroke(); x.globalAlpha = 1;
  }
  for (const b of G.pe) { if (b.fx && ARTE.tieneSprite(b.fx) && ARTE.sprite(x, b.fx, 'stand', G.t, Math.atan2(b.vy, b.vx), b.x, b.y + 8, 0.9, {})) continue; x.fillStyle = b.c; x.globalAlpha = 0.4; x.beginPath(); x.arc(b.x, b.y, b.r * 1.8, 0, 6.283); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 6.283); x.fill(); }
  // efectos
  for (const f of G.fx) {
    const q = f.t / f.dur;
    if (f.tipo === 'tajo') {
      // con el modelo original ya se ve el golpe: el arco es solo una estela fina
      x.strokeStyle = f.c; x.lineWidth = f.fino ? 2.6 * q + 0.6 : 7 * q + 1; x.globalAlpha = f.fino ? q * 0.55 : q; x.lineCap = 'round';
      x.beginPath(); x.arc(f.x, f.y, f.r * (0.7 + 0.3 * (1 - q)), f.ang - f.ancho / 2 + (1 - q) * 0.4, f.ang + f.ancho / 2 * (1 - q * 0.3)); x.stroke(); x.globalAlpha = 1;
    } else if (f.tipo === 'rayo' && f.tex && texRayo(f.tex)) {   // (0.13.1) rayo con su textura original (LightningData)
      const im = texRayo(f.tex), dx = f.x2 - f.x, dy = f.y2 - f.y, l = Math.hypot(dx, dy) || 1;
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, q * 1.6); x.translate(f.x, f.y); x.rotate(Math.atan2(dy, dx));
      const hh = 24;
      for (let k = 0; k < 2; k++) x.drawImage(im, 0, 0, im.width, im.height, 0, -hh / 2 + (k ? rnd(-3, 3) : rnd(-1, 1)), l, hh);
      x.restore();
    } else if (f.tipo === 'cae') {   // flechas que caen del cielo (Lluvia de Flechas)
      ARTE.sprite(x, f.look, 'stand', G.t, Math.PI / 2, f.x, f.y - 150 * q, 1, {});
    } else if (f.tipo === 'rayo') {
      x.strokeStyle = f.c; x.lineWidth = 3 * q + 1; x.globalAlpha = q; x.beginPath(); x.moveTo(f.x, f.y);
      const n = 6; for (let i = 1; i < n; i++) x.lineTo(f.x + (f.x2 - f.x) * i / n + rnd(-8, 8), f.y + (f.y2 - f.y) * i / n + rnd(-8, 8));
      x.lineTo(f.x2, f.y2); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1; x.stroke(); x.globalAlpha = 1;
    } else if (f.tipo === 'boom') {
      x.globalAlpha = q * 0.55; x.fillStyle = f.c; x.beginPath(); x.ellipse(f.x, f.y, f.r * (1.1 - q * 0.3), f.r * 0.8 * (1.1 - q * 0.3), 0, 0, 6.283); x.fill();
      x.globalAlpha = q; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(f.x, f.y - 4, f.r * 0.3 * q, f.r * 0.25 * q, 0, 0, 6.283); x.fill();
      if (/estrella|volcan|lluvia|estampida/.test(f.id || '')) { x.strokeStyle = f.c; x.lineWidth = 3; x.globalAlpha = q; x.beginPath(); x.moveTo(f.x + 40 * q, f.y - 160 * q); x.lineTo(f.x, f.y); x.stroke(); }
      x.globalAlpha = 1;
    } else if (f.tipo === 'anillo') {
      x.strokeStyle = f.c; x.lineWidth = 6 * q + 1; x.globalAlpha = q; x.beginPath(); x.ellipse(f.x, f.y, f.r * (1 - q * 0.7), f.r * 0.8 * (1 - q * 0.7), 0, 0, 6.283); x.stroke(); x.globalAlpha = 1;
    } else if (f.tipo === 'brillo') {
      x.fillStyle = f.c; x.globalAlpha = q;
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + f.dur, r = 14 + (1 - q) * 22; x.beginPath(); x.arc(f.x + Math.cos(a) * r, f.y - 16 + Math.sin(a) * r * 0.7 - (1 - q) * 20, 2.5, 0, 6.283); x.fill(); }
      x.globalAlpha = 1;
    } else if (f.tipo === 'muerte') {
      if (ARTE.tieneSprite(f.look)) { x.globalAlpha = Math.min(1, f.t / 0.5); ARTE.sprite(x, f.look, 'death', f.dur - f.t, f.ang, f.x, f.y, f.esc || 1, { unaVez: true }); x.globalAlpha = 1; }
      else { x.globalAlpha = q * 0.8; ARTE.dibujar(x, f.look, f.x, f.y + (1 - q) * 4, 0, f.izq, (f.esc || 1) * (0.6 + q * 0.4), false); x.globalAlpha = 1; }
    } else if (f.tipo === 'spr') {   // efecto original de Warcraft III
      x.globalAlpha = Math.min(1, q * 4);
      ARTE.sprite(x, f.look, 'stand', (f.dur - f.t) * f.vel, Math.PI / 2, f.x, f.y, f.esc, { unaVez: true }); x.globalAlpha = 1;
    } else if (f.tipo === 'vuela') {   // la oveja voladora se va al cielo
      const k = 1 - q; x.globalAlpha = Math.min(1, q * 2);
      ARTE.sprite(x, f.look, 'walk', k * 3, -Math.PI / 4, f.x + k * 120, f.y - k * 260, 1 + k * 0.5, {}); x.globalAlpha = 1;
    } else if (f.tipo === 'texto') {
      x.globalAlpha = q; x.fillStyle = f.c; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillText(f.s, f.x, f.y - (1 - q) * 10); x.globalAlpha = 1;
    }
  }
  // números
  x.textAlign = 'center';
  for (const n of G.nums) {
    x.globalAlpha = Math.min(1, n.t * 3);
    x.font = (n.crit ? 'bold 15px ' : 'bold 11px ') + 'sans-serif';
    x.fillStyle = n.c || (n.crit ? '#ffd040' : '#ffffff'); x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 2.5;
    x.strokeText(n.v, n.x, n.y); x.fillText(n.v, n.x, n.y);
  }
  x.globalAlpha = 1;
  // vida del jugador debajo
  barra(x, p.x, p.y + 8, 36, p.vida / p.vidaMax, p.vida / p.vidaMax < 0.3 ? '#ff4040' : '#50d050');
  RECURSOS.barraMundo(x, p);
  // flechas hacia los objetivos de la misión
  if (G.obj) for (const o of G.obj.cosas) if (o.vida > 0 && !o.tomado && !o.oculto && !visible(o, -20)) {
    const a = Math.atan2(o.y - camY, o.x - camX);
    const ex = camX + Math.cos(a) * (ancho / 2 - 30), ey = camY + Math.sin(a) * (alto / 2 - 30);
    x.save(); x.translate(ex, ey); x.rotate(a); x.fillStyle = o.aliado ? '#60ff80' : '#60d0ff'; x.globalAlpha = 0.6 + 0.3 * Math.sin(G.t * 5); x.beginPath(); x.moveTo(14, 0); x.lineTo(-8, -9); x.lineTo(-8, 9); x.fill(); x.restore();
  }
  // flechas hacia el jefe si no se ve
  if (G.jefe && G.jefe.vida > 0 && !visible(G.jefe, -20)) {
    const a = Math.atan2(G.jefe.y - camY, G.jefe.x - camX);
    const ex = camX + Math.cos(a) * (ancho / 2 - 30), ey = camY + Math.sin(a) * (alto / 2 - 30);
    x.save(); x.translate(ex, ey); x.rotate(a); x.fillStyle = '#ff3030'; x.beginPath(); x.moveTo(14, 0); x.lineTo(-8, -9); x.lineTo(-8, 9); x.fill(); x.restore();
  }
  hud();
  HUDE.dibujar(x);
}

// Velocidad del ciclo de caminar según lo rápido que se mueve (así los pies no patinan)
function ritmoPaso(look, vel) {
  const M = ARTE.META[look], ref = M && M.px ? 140 : 100;
  return clamp(vel / ref, 0.55, 2.4);
}
function dibujarObjetivo(x, o) {
  const pulso = 0.5 + 0.5 * Math.sin(G.t * 4);
  if (o.tipo === 'evac') {   // punto de evacuación
    x.globalAlpha = 0.25 + 0.2 * pulso; x.fillStyle = '#60ff80'; x.beginPath(); x.ellipse(o.x, o.y, o.r, o.r * 0.8, 0, 0, 6.283); x.fill();
    x.globalAlpha = 0.9; x.strokeStyle = '#60ff80'; x.lineWidth = 3; x.stroke(); x.globalAlpha = 1;
    ARTE.sprite(x, 'baliza', 'stand', G.t, Math.PI / 2, o.x, o.y, 1.2, {});
    return;
  }
  if (o.aliado) { x.globalAlpha = 0.3; x.strokeStyle = '#60ff80'; x.lineWidth = 2; x.beginPath(); x.ellipse(o.x, o.y, o.r * 1.3, o.r * 0.6, 0, 0, 6.283); x.stroke(); x.globalAlpha = 1; }
  else if (o.tipo !== 'cristal') { x.globalAlpha = 0.5 + 0.3 * pulso; x.strokeStyle = '#ff5050'; x.lineWidth = 3; x.beginPath(); x.ellipse(o.x, o.y, o.r * 1.3, o.r * 0.6, 0, 0, 6.283); x.stroke(); x.globalAlpha = 1; }
  else { x.globalAlpha = 0.3 + 0.3 * pulso; x.fillStyle = '#80e0ff'; x.beginPath(); x.ellipse(o.x, o.y + 4, 22, 9, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; }
  ARTE.sprite(x, o.look, o.mov ? 'walk' : 'stand', G.t + (o.x % 5), o.ang ?? Math.PI / 2, o.x, o.y, o.esc || 1, { blanco: o.golpe > 0.05 });
  if (o.vidaMax && o.tipo !== 'cristal') barra(x, o.x, o.y - o.r - 18, 46, o.vida / o.vidaMax, o.aliado ? '#60d060' : '#e05050');
}

function barra(x, px, py, w, f, c) {
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px - w / 2 - 1, py - 1, w + 2, 5);
  x.fillStyle = c; x.fillRect(px - w / 2, py, w * clamp(f, 0, 1), 3);
}

const _texRayo = new Map();
function texRayo(n) { let im = _texRayo.get(n); if (!im) { im = new Image(); im.src = 'assets/ui/rayos/' + n + '.webp'; _texRayo.set(n, im); } return im.complete && im.naturalWidth ? im : null; }
function hud() {
  const x = cx, p = G.p;
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sa = window.SA_L || 0;
  // barra de experiencia arriba (Diablo II tiene la suya en el panel)
  const conA = CONSOLA.activa(), T0 = conA ? CONSOLA.arriba : 0;   // (0.21) consola original: la experiencia va en la ficha y arriba está su barra
  if (!p.d2 && !conA) {
    HUDE.ini(x, 'xp', 'Barra de experiencia', [0, 0, VW, 9]);
    x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(0, 0, VW, 9);
    x.fillStyle = '#4aa0ff'; x.fillRect(0, 0, VW * (p.xp / p.xpSig), 9);
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 0, VW * (p.xp / p.xpSig), 3);
    HUDE.fin(x);
  }
  x.font = 'bold 13px FrizQT, sans-serif'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 3;
  const t = Math.floor(G.t), tx = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  const sl = 10 + sa;
  HUDE.ini(x, 'titulo', 'Nivel, personaje y misiones', [sl - 4, 12 + T0, 270, 34 + 14 * 5]);
  x.save(); x.translate(0, T0);
  x.strokeText('Nv ' + p.nivel, sl, 26); x.fillText('Nv ' + p.nivel, sl, 26);
  // título del personaje
  x.textAlign = 'left'; x.font = '11px FrizQT, sans-serif'; x.fillStyle = '#ffd890';
  x.strokeText(p.titulo, sl, 41); x.fillText(p.titulo, sl, 41);
  EVENTOS.dibujarHud(x, sl);
  x.restore();
  HUDE.fin(x);
  if (!(conA && CONSOLA.tipo()[0] === 'wc')) {   // en Warcraft el reloj, el oro y las muertes van en la barra superior
  HUDE.ini(x, 'tiempo', 'Reloj', [VW / 2 - 34, 12, 68, 24]);
  x.font = 'bold 18px FrizQT, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff';
  x.strokeText(tx, VW / 2, 30); x.fillText(tx, VW / 2, 30);
  HUDE.fin(x);
  x.font = 'bold 13px FrizQT, sans-serif'; x.textAlign = 'right';
  const der = VW - 64;
  const txt = '☠ ' + G.kills + '   ' + FRANQ[G.mapa.fq].icoMoneda + ' ' + Math.round(G.oroPartida);
  const anT = x.measureText(txt).width;
  HUDE.ini(x, 'contador', 'Muertes y moneda', [der - anT - 4, 12, anT + 8, 20]);
  x.fillStyle = '#fff'; x.strokeText(txt, der, 26); x.fillText(txt, der, 26);
  HUDE.fin(x);
  }
  // objetivo de la misión
  if (G.obj && G.obj.texto) {
    x.font = 'bold 12px FrizQT, sans-serif'; x.textAlign = 'center'; x.fillStyle = G.obj.hecho ? '#80ff80' : '#9fe0ff';
    const ty = (G.jefe && G.jefe.vida > 0 ? 78 : 50) + T0, aw = x.measureText('◆ ' + G.obj.texto).width;
    HUDE.ini(x, 'objetivo', 'Objetivo de la misión', [VW / 2 - aw / 2 - 4, ty - 14, aw + 8, 20]);
    x.strokeText('◆ ' + G.obj.texto, VW / 2, ty); x.fillText('◆ ' + G.obj.texto, VW / 2, ty);
    HUDE.fin(x);
  }
  // barra del jefe
  if (G.jefe && G.jefe.vida > 0) {
    const w = Math.min(420, VW * 0.5), bx = VW / 2 - w / 2;
    HUDE.ini(x, 'jefe', 'Vida del jefe', [bx - 2, 36 + T0, w + 4, 30]);
    x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(bx - 2, 38 + T0, w + 4, 12);
    x.fillStyle = '#c02020'; x.fillRect(bx, 40 + T0, w * G.jefe.vida / G.jefe.vidaMax, 8);
    x.font = 'bold 11px FrizQT, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeText(G.jefe.nombre, VW / 2, 62 + T0); x.fillText(G.jefe.nombre, VW / 2, 62 + T0);
  }
  if (p.d2 && D2.hud(x)) { document.getElementById('btn-ult').style.display = 'none'; return; }   // (0.13) panel de Diablo II
  if (CONSOLA.hud(x)) { document.getElementById('btn-ult').style.display = 'none'; return; }   // (0.21) consolas de Warcraft III y StarCraft
  // iconos de habilidades y objetos (abajo a la izquierda)
  let ix = sl, iy = VH - 34;
  const nIco = p.habs.filter(h => h.temporal == null).length + Object.keys(p.objs).length + EVENTOS.comprados().length;
  HUDE.ini(x, 'habs', 'Habilidades y objetos', [sl, iy, Math.max(30, nIco * 28 + 6), 26]);
  const pinta = (ico, lvl, max, c, carga, im) => {
    x.fillStyle = 'rgba(10,8,4,.72)'; x.fillRect(ix, iy, 26, 26);
    if (im) x.drawImage(im, ix + 1, iy + 1, 24, 24);   // ícono original de Warcraft III
    else { x.font = '15px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(ico, ix + 13, iy + 19); }
    if (carga != null && carga < 1) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(ix, iy, 26, 26 * (1 - carga)); }
    x.strokeStyle = c || '#c9a040'; x.lineWidth = 1; x.strokeRect(ix + 0.5, iy + 0.5, 25, 25);
    for (let i = 0; i < max; i++) { x.fillStyle = i < lvl ? '#ffd040' : 'rgba(255,255,255,.2)'; x.fillRect(ix + 2 + i * (22 / max), iy + 23, 22 / max - 1, 2); }
    ix += 28;
  };
  for (const h of p.habs) { const d = H[h.id]; if (h.temporal != null) continue; pinta(d.ico, h.lvl, MAX_HAB, h.prestado ? '#80c0ff' : null, d.t === 'pasiva' || d.t === 'aura' || d.t === 'orbita' ? null : 1 - h.t / Math.max(0.01, val(h, 'cd') * p.mCd), ICO.img('hab', h.id)); }
  ix += 6;
  for (const [id, l] of Object.entries(p.objs)) pinta(OBJ[id].ico, l, MAX_OBJ_NIVEL, '#a0a0a0', null, ICO.img('obj', id));
  for (const [id, n] of EVENTOS.comprados()) pinta('◆', Math.min(n, 3), 3, '#ffd040', null, ICO.img('item', id));   // objetos comprados en las tiendas
  HUDE.fin(x);
  RECURSOS.hud(x, sl);   // (0.20) maná / energía y pociones
  // botón de la definitiva
  const btn = document.getElementById('btn-ult');
  if (p.ult) {
    btn.style.display = 'flex';
    const c = p.ult.carga;
    btn.style.setProperty('--c', (c * 100).toFixed(1) + '%');
    btn.classList.toggle('lista', c >= 1);
    if (btn.dataset.ult !== p.ult.id) { btn.dataset.ult = p.ult.id; const f = ICO.archivo('hab', p.ult.id); btn.firstChild.innerHTML = f ? `<img src="${f}" alt="">` : H[p.ult.id].ico; }
  } else btn.style.display = 'none';
}
