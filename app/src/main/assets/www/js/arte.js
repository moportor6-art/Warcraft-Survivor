'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  ARTE: personajes, enemigos y decorado dibujados por código.
//  Cada "look" se pinta una vez por cuadro de animación y se guarda en caché.
//  Los sprites originales (StarCraft, Diablo II) sustituyen a estas figuras; quedan solo como reserva.
// ═══════════════════════════════════════════════════════════════════════════

// f: h humanoide · b bestia · a araña · v volador · e elemental · c centauro
// cab: normal · hocico · pez · calavera · casco · capucha · tauren · oso · demonio · insecto
const LOOKS = {   // (0.23) sin las figuras de Warcraft III: solo una genérica por si falta el sprite de algo
  generico: { f: 'h', piel: '#c8b8a0', ropa: '#4a5a6a', ropa2: '#a0a8b0', cab: 'casco', casco: '#8090a0', arma: 'espada' },
};

const ARTE = (() => {
  const SC = 2;                // resolución interna de la caché
  const cache = new Map();
  const sprites = {};
  for (const [id, src] of Object.entries(SPRITES)) { const im = new Image(); im.src = src; sprites[id] = im; }

  const P = Math.PI;
  function oscur(c, f) {   // oscurece/aclara un color #rrggbb
    const n = parseInt(c.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, r * f)); g = Math.max(0, Math.min(255, g * f)); b = Math.max(0, Math.min(255, b * f));
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function circ(x, c, y, r) { x.beginPath(); x.arc(c, y, r, 0, P * 2); x.fill(); }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }

  function arma(x, L, hx, hy, sw) {
    const a = L.arma; if (!a) return;
    x.save(); x.translate(hx, hy); x.rotate(-0.6 + sw * 0.25);
    x.lineCap = 'round';
    if (a === 'espada' || a === 'katana' || a === 'runa') {
      x.fillStyle = a === 'runa' ? '#b0e0ff' : '#e8eef8';
      x.beginPath(); x.moveTo(-1.5, 0); x.lineTo(1.5, 0); x.lineTo(a === 'katana' ? 0.5 : 1.2, -22); x.lineTo(0, -25); x.lineTo(-1.2, -22); x.fill();
      if (a === 'runa') { x.fillStyle = '#60c0ff'; for (let i = 0; i < 4; i++) x.fillRect(-0.6, -5 - i * 4.5, 1.2, 2); }
      x.fillStyle = '#c0a040'; x.fillRect(-4.5, -1, 9, 2.5); x.fillStyle = '#5a3a20'; x.fillRect(-1, 1, 2, 5);
    } else if (a === 'martillo') {
      x.fillStyle = '#7a5a30'; x.fillRect(-1.2, -18, 2.4, 24);
      x.fillStyle = '#c8c8d0'; rr(x, -6, -24, 12, 8, 2); x.fillStyle = '#ffd040'; x.fillRect(-1.5, -24, 3, 8);
    } else if (a === 'hacha' || a === 'pico') {
      x.fillStyle = '#7a5a30'; x.fillRect(-1.2, -20, 2.4, 26);
      x.fillStyle = '#c8c8d0'; x.beginPath();
      if (a === 'pico') { x.moveTo(-8, -18); x.quadraticCurveTo(0, -23, 8, -18); x.lineTo(0, -20); x.fill(); }
      else { x.moveTo(1, -20); x.quadraticCurveTo(12, -16, 10, -6); x.lineTo(1, -10); x.fill(); }
    } else if (a === 'garrote' || a === 'totem') {
      x.fillStyle = a === 'totem' ? '#a07040' : '#6a4a2a'; rr(x, -2.5, -22, 5, 28, 2); x.beginPath(); x.ellipse(0, -21, 4.5, 6, 0, 0, P * 2); x.fill();
      if (a === 'totem') { x.fillStyle = '#e0c060'; x.fillRect(-3, -18, 6, 2); x.fillStyle = '#c03030'; x.fillRect(-3, -14, 6, 2); }
    } else if (a === 'baston') {
      x.fillStyle = '#6a4a2a'; x.fillRect(-1, -24, 2, 32);
      if (L.orbe) { x.fillStyle = L.orbe; x.shadowColor = L.orbe; x.shadowBlur = 6; circ(x, 0, -26, 3.8); x.shadowBlur = 0; }
    } else if (a === 'lanza' || a === 'gancho') {
      x.fillStyle = '#7a5a30'; x.fillRect(-1, -26, 2, 34); x.fillStyle = '#d0d8e0';
      x.beginPath(); x.moveTo(-2.5, -25); x.lineTo(0, -33); x.lineTo(2.5, -25); x.fill();
    } else if (a === 'arco') {
      x.strokeStyle = '#8a6a3a'; x.lineWidth = 2; x.beginPath(); x.arc(-4, -8, 12, -1.1, 1.1); x.stroke();
      x.strokeStyle = '#e0e0e0'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(1, -18.5); x.lineTo(1, 2.5); x.stroke();
    } else if (a === 'gujas' || a === 'guja') {
      x.strokeStyle = L.ropa2 || '#a0ffa0'; x.lineWidth = 2.5; x.beginPath(); x.arc(0, -10, 9, -2.2, 0.8); x.stroke();
      if (a === 'gujas') { x.beginPath(); x.arc(0, -10, 9, 0.9, 3.6); x.stroke(); }
      x.fillStyle = '#5a3a20'; x.fillRect(-1, -12, 2, 6);
    } else if (a === 'fusil') {
      x.rotate(0.9); x.fillStyle = '#6a4a2a'; x.fillRect(-4, -2, 10, 4); x.fillStyle = '#707078'; x.fillRect(4, -1.2, 14, 2.4);
    } else if (a === 'garras') {
      x.strokeStyle = '#e8e0d0'; x.lineWidth = 1.3; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(i * 2, 0); x.lineTo(i * 3 + 2, -8); x.stroke(); }
    } else if (a === 'llave') {
      x.fillStyle = '#b0b0b8'; x.fillRect(-1.2, -16, 2.4, 20); x.beginPath(); x.arc(0, -17, 4, 0, P * 2); x.fill(); x.fillStyle = '#000'; x.fillRect(-1.5, -22, 3, 4);
    } else if (a === 'puno') {
      x.fillStyle = L.piel; circ(x, 0, -2, 4.5);
    }
    x.restore();
  }

  // Humanoide visto de 3/4, mirando a la derecha; pies en (0,0); fr: 0..3 (caminar)
  function humanoide(x, L, fr) {
    const t = L.tam || 1, an = L.ancho || 1;
    const sw = Math.sin(fr * P / 2);
    const bob = Math.abs(sw) * 1.2;
    x.save(); x.scale(t, t);
    if (L.flota) x.translate(0, -4 - sw);
    if (L.alpha) x.globalAlpha = L.alpha;
    const torsoY = -17 - (L.encorvado ? -2 : 0) - bob;
    // alas y capa (detrás)
    if (L.alas) {
      x.fillStyle = L.alas;
      for (const s of [-1, 1]) {
        x.beginPath(); x.moveTo(-2, torsoY + 2); x.lineTo(-14 * an + s * 2, torsoY - 12 - sw * 3); x.lineTo(-20 * an, torsoY - 2); x.lineTo(-16 * an, torsoY + 4); x.lineTo(-11 * an, torsoY + 2); x.lineTo(-6, torsoY + 8); x.fill();
        x.globalAlpha *= 0.8;
      }
      x.globalAlpha = L.alpha || 1;
    }
    if (L.cola) { x.strokeStyle = L.cola; x.lineWidth = 3; x.beginPath(); x.moveTo(-3, -9); x.quadraticCurveTo(-14, -6 + sw * 2, -16, -14); x.stroke(); }
    if (L.capa) { x.fillStyle = L.capa; x.beginPath(); x.moveTo(-4 * an, torsoY); x.lineTo(4 * an - 3, torsoY); x.lineTo(-2, -2); x.lineTo(-9 * an - sw, -1); x.fill(); }
    if (L.jinete) {   // goblin encima (alquimista)
      x.fillStyle = L.jinete; circ(x, -2, torsoY - 14, 4); x.fillStyle = '#5a4a3a'; rr(x, -5, torsoY - 11, 7, 7, 2);
    }
    // piernas / túnica / cola de naga
    if (L.sinPiernas) {
      x.fillStyle = L.cola || L.piel; x.beginPath(); x.moveTo(-4, torsoY + 10); x.quadraticCurveTo(-6 + sw * 3, -2, 4, 0); x.lineTo(5, -3); x.quadraticCurveTo(2, torsoY + 12, 4, torsoY + 8); x.fill();
    } else if (L.tunica) {
      x.fillStyle = oscur(L.ropa, 0.85); x.beginPath(); x.moveTo(-4.5 * an, torsoY + 6); x.lineTo(4.5 * an, torsoY + 6); x.lineTo(6.5 * an + sw, 0); x.lineTo(-6.5 * an + sw, 0); x.fill();
      x.fillStyle = L.ropa2; x.fillRect(-6 * an + sw, -1.5, 12.5 * an, 1.5);
    } else if (L.cabra) {
      x.fillStyle = oscur(L.piel, 0.7);
      for (const s of [-1, 1]) { x.save(); x.translate(s * 2.5, torsoY + 8); x.rotate(sw * 0.4 * s); x.beginPath(); x.moveTo(-2, 0); x.lineTo(2, 0); x.lineTo(3, 5); x.lineTo(-1, 9); x.lineTo(1, 9); x.lineTo(-2, 0); x.fill(); x.restore(); }
    } else {
      const pc = L.huesos ? L.piel : oscur(L.ropa, 0.6);
      for (const s of [-1, 1]) {
        x.save(); x.translate(s * 2.4 * an, torsoY + 7); x.rotate(sw * 0.45 * s);
        x.fillStyle = pc; x.fillRect(-1.8 * an, 0, 3.6 * an, 9 + bob); x.fillStyle = '#3a2a1a'; x.fillRect(-2 * an, 8 + bob, 4.5 * an, 2.5);
        x.restore();
      }
    }
    // brazo de atrás + escudo
    x.fillStyle = oscur(L.piel, 0.8); x.fillRect(-6.5 * an, torsoY + 1, 3, 9);
    if (L.escudo) { x.fillStyle = L.escudo; x.strokeStyle = '#d0d8e0'; x.lineWidth = 1; x.beginPath(); x.moveTo(-9 * an, torsoY); x.lineTo(-2 * an, torsoY); x.lineTo(-2 * an, torsoY + 8); x.lineTo(-5.5 * an, torsoY + 12); x.lineTo(-9 * an, torsoY + 8); x.closePath(); x.fill(); x.stroke(); }
    if (L.brazos4) { x.fillStyle = oscur(L.piel, 0.75); x.fillRect(-7 * an, torsoY + 5, 3, 7); }
    // torso
    x.fillStyle = L.huesos ? L.piel : L.ropa; rr(x, -5 * an, torsoY, 10 * an, 11, 3);
    if (L.huesos) { x.fillStyle = '#8a8478'; for (let i = 0; i < 3; i++) x.fillRect(-4 * an, torsoY + 2 + i * 3, 8 * an, 1); }
    if (L.puntos) { x.strokeStyle = '#602020'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-4, torsoY + 3); x.lineTo(4, torsoY + 8); x.stroke(); }
    if (L.tatuajes) { x.strokeStyle = L.tatuajes; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-3, torsoY + 2); x.lineTo(0, torsoY + 6); x.lineTo(3, torsoY + 2); x.stroke(); }
    if (!L.huesos) { x.fillStyle = L.ropa2; x.fillRect(-5 * an, torsoY + 7, 10 * an, 1.8); }
    if (L.barril) { x.fillStyle = '#8a5a2a'; rr(x, -9 * an, torsoY + 1, 5, 7, 1.5); }
    // hombreras
    if (L.cab === 'casco' || L.ropa2 && !L.tunica && !L.huesos) { x.fillStyle = L.ropa2; circ(x, -4.5 * an, torsoY + 1.5, 2.5); circ(x, 4.5 * an, torsoY + 1.5, 2.5); }
    // cabeza
    const hy = torsoY - 5;
    cabeza(x, L, hy, an);
    // brazo de delante + arma
    x.fillStyle = L.piel; x.fillRect(3.5 * an, torsoY + 1, 3, 8);
    arma(x, L, 5 * an, torsoY + 9, sw);
    if (L.halo) { x.strokeStyle = '#fff6a0'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(0, hy - 8, 6, 2, 0, 0, P * 2); x.stroke(); }
    x.restore();
  }

  function cabeza(x, L, hy, an) {
    const c = L.cab || 'normal';
    const piel = L.piel;
    if (c === 'arbol') {
      x.fillStyle = L.ropa2; circ(x, 0, hy - 4, 9); circ(x, -6, hy, 6); circ(x, 6, hy, 6);
      x.fillStyle = '#ffe060'; circ(x, 2, hy + 1, 1.2); circ(x, -2, hy + 1, 1.2); return;
    }
    if (c === 'tauren' || c === 'oso') {
      x.fillStyle = c === 'oso' && L.pelo ? L.pelo : piel; circ(x, 0, hy, 6.2);
      x.fillStyle = c === 'oso' ? piel : oscur(piel, 1.15); x.beginPath(); x.ellipse(4.5, hy + 1.5, 3.6, 3, 0, 0, P * 2); x.fill();
      x.fillStyle = '#1a1a1a'; circ(x, 7.5, hy + 0.5, 1.1);
      if (c === 'oso') { x.fillStyle = L.pelo || '#3a2a1a'; circ(x, -3, hy - 5, 2.4); circ(x, 3, hy - 5, 2.4); x.fillStyle = '#1a1a1a'; circ(x, 2.5, hy - 1.5, 1.6); }
    } else if (c === 'hocico') {
      x.fillStyle = piel; circ(x, 0, hy, 5); x.beginPath(); x.ellipse(5, hy + 1.5, 4.5, 2.6, 0, 0, P * 2); x.fill();
      x.fillStyle = oscur(piel, 0.7); x.beginPath(); x.moveTo(-3, hy - 3); x.lineTo(-1, hy - 9); x.lineTo(1, hy - 3); x.fill();
      x.fillStyle = '#1a1a1a'; circ(x, 9, hy + 1, 1);
    } else if (c === 'pez') {
      x.fillStyle = piel; x.beginPath(); x.ellipse(1, hy + 1, 7, 6, 0, 0, P * 2); x.fill();
      x.fillStyle = L.ropa2; x.beginPath(); x.moveTo(-4, hy - 4); x.lineTo(0, hy - 10); x.lineTo(3, hy - 4); x.fill();
      x.fillStyle = '#fff'; circ(x, 4, hy - 1, 2.2); x.fillStyle = '#000'; circ(x, 4.6, hy - 1, 1); x.fillStyle = '#c03030'; x.fillRect(4, hy + 3, 4, 1.5);
      return;
    } else if (c === 'calavera') {
      x.fillStyle = L.huesos ? piel : '#e8e4d8'; circ(x, 0, hy, 5.5); x.fillRect(-2, hy + 3, 6, 3);
      x.fillStyle = '#2a2a2a'; circ(x, 1.5, hy - 0.5, 1.6); circ(x, 4.2, hy - 0.5, 1.3);
    } else if (c === 'demonio') {
      x.fillStyle = piel; circ(x, 0, hy, 5.5); x.beginPath(); x.ellipse(4, hy + 2, 3, 2.5, 0, 0, P * 2); x.fill();
    } else if (c === 'mascara') {
      x.fillStyle = piel; circ(x, 0, hy, 5.5); x.fillStyle = '#e8dcc0'; rr(x, 1, hy - 4, 6, 8, 2); x.fillStyle = '#c02020'; x.fillRect(2, hy - 1, 4, 1);
    } else {
      x.fillStyle = piel; circ(x, 0, hy, 5.5);
      x.fillStyle = oscur(piel, 0.9); circ(x, 4.5, hy + 1, 1.8);
    }
    if (L.orejas) { x.fillStyle = piel; x.beginPath(); x.moveTo(-2, hy - 1); x.lineTo(-10, hy - 6); x.lineTo(-3, hy + 2); x.fill(); }
    if (L.pelo && c !== 'oso' && c !== 'tauren') {
      x.fillStyle = L.pelo; x.beginPath(); x.arc(0, hy - 0.5, 5.8, P * 0.95, P * 2.05); x.fill(); x.fillRect(-5.8, hy - 1, 3, 7);
    }
    if (L.barba) { x.fillStyle = L.barba; x.beginPath(); x.moveTo(-1, hy + 2); x.lineTo(6, hy + 2); x.lineTo(3, hy + 10); x.lineTo(-1, hy + 7); x.fill(); }
    if (c === 'casco') {
      x.fillStyle = L.casco; x.beginPath(); x.arc(0, hy - 0.5, 6.2, P, P * 2); x.fill(); x.fillRect(-6.2, hy - 1, 3, 5);
      x.fillStyle = oscur(L.casco, 0.7); x.fillRect(-6.2, hy - 1.5, 12.4, 1.4);
    }
    if (c === 'capucha') {
      x.fillStyle = L.capucha; x.beginPath(); x.arc(0, hy, 7, P * 0.6, P * 2.1); x.lineTo(5, hy + 6); x.lineTo(-6, hy + 6); x.fill();
      x.fillStyle = '#100810'; circ(x, 3, hy + 1, 3.4);
    }
    if (L.cuernos) {
      x.strokeStyle = L.cuernos; x.lineWidth = 2.2; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-2, hy - 4); x.quadraticCurveTo(-6, hy - 12, -1, hy - 14); x.stroke();
      x.beginPath(); x.moveTo(2, hy - 4); x.quadraticCurveTo(6, hy - 11, 4, hy - 15); x.stroke();
    }
    if (L.corona) { x.fillStyle = L.corona; x.beginPath(); x.moveTo(-6, hy - 4); for (let i = 0; i < 5; i++) { x.lineTo(-6 + i * 3 + 1.5, hy - 11 - (i % 2) * 3); x.lineTo(-6 + i * 3 + 3, hy - 5); } x.fill(); }
    if (L.venda) { x.fillStyle = '#2a2a2a'; x.fillRect(-1, hy - 2.5, 7.5, 2.4); }
    if (L.gafas) { x.fillStyle = '#80c0ff'; circ(x, 3.5, hy - 1, 2); }
    if (L.colmillos) { x.fillStyle = '#fff'; x.fillRect(4.5, hy + 2.5, 1, 2); x.fillRect(6, hy + 2.5, 1, 2); }
    if (L.vela) { x.fillStyle = '#f0e0b0'; x.fillRect(-1, hy - 10, 2, 5); x.fillStyle = '#ffd040'; circ(x, 0, hy - 11, 1.6); }
    // ojos
    if (c !== 'pez' && c !== 'calavera' && !L.venda && c !== 'mascara') { x.fillStyle = L.ojos || '#1a1a1a'; circ(x, 3.2, hy - 1, 1.05); }
    else if (L.ojos && (c === 'calavera')) { x.fillStyle = L.ojos; circ(x, 1.5, hy - 0.5, 1); circ(x, 4.2, hy - 0.5, 0.8); }
    if (L.ojos && L.venda) { x.fillStyle = L.ojos; x.fillRect(2, hy - 2, 3, 1.4); }
  }

  function bestia(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t); if (L.alpha) x.globalAlpha = L.alpha;
    x.fillStyle = oscur(L.piel, 0.7);
    for (const [px, s] of [[-7, 1], [6, -1]]) { x.save(); x.translate(px, -7); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 7); x.restore(); }
    x.fillStyle = L.piel; x.beginPath(); x.ellipse(0, -10 - Math.abs(sw), 11, 6, 0, 0, P * 2); x.fill();
    x.fillStyle = oscur(L.piel, 0.85);
    for (const [px, s] of [[-5, -1], [8, 1]]) { x.save(); x.translate(px, -7); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 7); x.restore(); }
    x.fillStyle = L.ropa2 || L.piel; x.beginPath(); x.moveTo(-10, -12); x.quadraticCurveTo(-17, -16 + sw * 2, -18, -10); x.lineTo(-10, -9); x.fill();
    x.fillStyle = L.piel; circ(x, 11, -15, 5); x.beginPath(); x.ellipse(15.5, -13.5, 4, 2.5, 0, 0, P * 2); x.fill();
    x.beginPath(); x.moveTo(8, -18); x.lineTo(9, -24); x.lineTo(12, -19); x.fill();
    x.fillStyle = L.ojos || '#1a1a1a'; circ(x, 13, -16, 1.1);
    if (L.puas) { x.strokeStyle = L.ropa2; x.lineWidth = 1; for (let i = -8; i <= 6; i += 3) { x.beginPath(); x.moveTo(i, -14); x.lineTo(i - 2, -21); x.stroke(); } }
    x.restore();
  }

  function arana(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t);
    x.strokeStyle = oscur(L.piel, 0.7); x.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const k = (i % 2 ? 1 : -1) * sw * 2;
      x.beginPath(); x.moveTo(-2 + i * 3, -9); x.lineTo(-9 + i * 5 + k, -16); x.lineTo(-12 + i * 6 + k, -1); x.stroke();
    }
    x.fillStyle = L.ropa || L.piel; x.beginPath(); x.ellipse(-7, -11, 9, 7, 0, 0, P * 2); x.fill();
    x.fillStyle = L.piel; x.beginPath(); x.ellipse(5, -12, 6, 5, 0, 0, P * 2); x.fill();
    x.strokeStyle = L.ropa2 || '#c0c0c0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(10, -12); x.lineTo(14, -9); x.moveTo(10, -14); x.lineTo(15, -15); x.stroke();
    x.fillStyle = L.ojos || '#ff4040'; circ(x, 8, -14, 1.1); circ(x, 9.5, -12.5, 0.9);
    x.restore();
  }

  function volador(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t); x.translate(0, -12 - sw * 2);
    x.fillStyle = L.ave ? L.ropa : oscur(L.piel, 0.8);
    for (const s of [1, -1]) { x.beginPath(); x.moveTo(-2, -4); x.lineTo(-8, -16 * s * 0.6 - 4 - sw * 6); x.lineTo(-18, -2 - sw * 3); x.lineTo(-6, 2); x.fill(); }
    x.fillStyle = L.piel; x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, P * 2); x.fill();
    if (L.dragon || L.ave) { x.beginPath(); x.moveTo(-8, 0); x.lineTo(-20, 3 + sw * 2); x.lineTo(-8, 3); x.fill(); }
    circ(x, 9, -3, L.dragon ? 5 : 4);
    if (L.dragon) { x.beginPath(); x.moveTo(12, -3); x.lineTo(19, -1); x.lineTo(12, 0); x.fill(); x.fillStyle = L.ropa; x.beginPath(); x.moveTo(7, -7); x.lineTo(5, -13); x.lineTo(9, -7); x.fill(); }
    if (L.ave) { x.fillStyle = '#ffd040'; x.beginPath(); x.moveTo(12, -3); x.lineTo(16, -2); x.lineTo(12, -1); x.fill(); }
    else if (!L.dragon) { x.fillStyle = oscur(L.piel, 0.6); x.beginPath(); x.moveTo(7, -6); x.lineTo(6, -11); x.lineTo(10, -6); x.fill(); }
    x.fillStyle = L.ojos || '#ff4040'; circ(x, 10.5, -3.5, 1.1);
    x.restore();
  }

  function elemental(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t);
    if (L.serp) {
      x.fillStyle = L.ropa; rr(x, -6, -6, 12, 6, 2);
      x.fillStyle = L.piel; x.beginPath(); x.moveTo(-3, -5); x.quadraticCurveTo(-6, -16, 2 + sw, -22); x.lineTo(6, -20); x.quadraticCurveTo(1, -14, 3, -5); x.fill();
      circ(x, 4, -21, 3.5); x.fillStyle = L.ojos; circ(x, 5.5, -22, 0.9); x.restore(); return;
    }
    x.translate(0, -sw);
    x.fillStyle = L.ropa; x.beginPath(); x.ellipse(0, -2, 8, 3, 0, 0, P * 2); x.fill();
    x.fillStyle = L.piel;
    if (L.roca) {
      rr(x, -8, -22, 16, 18, 4); circ(x, 0, -26, 6);
      x.fillStyle = L.ropa; rr(x, -13, -20, 5, 12, 2); rr(x, 8, -20, 5, 12, 2);
      x.strokeStyle = L.ropa2; x.lineWidth = 1; x.beginPath(); x.moveTo(-5, -18); x.lineTo(-1, -12); x.lineTo(4, -16); x.stroke();
      x.fillStyle = L.ropa2; x.globalAlpha = 0.8; circ(x, 0, -33 - sw * 2, 4); x.globalAlpha = 1;
    } else {
      x.beginPath(); x.moveTo(-7, -3); x.quadraticCurveTo(-11, -16, -5, -24); x.quadraticCurveTo(0, -34 - sw * 2, 5, -24); x.quadraticCurveTo(11, -16, 7, -3); x.fill();
      x.fillStyle = L.ropa2; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(1, -17, 3, 6, 0, 0, P * 2); x.fill(); x.globalAlpha = 1;
      x.fillStyle = L.piel; circ(x, -9, -14 + sw, 3); circ(x, 9, -14 - sw, 3);
    }
    x.fillStyle = L.ojos || '#fff'; circ(x, 1.5, L.roca ? -27 : -22, 1.2); circ(x, 4.2, L.roca ? -27 : -22, 1.1);
    x.restore();
  }

  function centauro(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t);
    const cu = L.cuerpo || L.piel;
    x.fillStyle = oscur(cu, 0.75);
    for (const [px, s] of [[-9, 1], [3, -1]]) { x.save(); x.translate(px, -9); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 9); x.restore(); }
    x.fillStyle = cu; x.beginPath(); x.ellipse(-3, -12, 11, 5.5, 0, 0, P * 2); x.fill();
    x.fillStyle = oscur(cu, 0.6); x.beginPath(); x.moveTo(-13, -13); x.quadraticCurveTo(-19, -10, -17, -4); x.lineTo(-13, -10); x.fill();
    x.fillStyle = oscur(cu, 0.85);
    for (const [px, s] of [[-6, -1], [6, 1]]) { x.save(); x.translate(px, -9); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 9); x.restore(); }
    x.translate(6, -10);
    humanoide(x, Object.assign({}, L, { f: 'h', tam: 1, sinPiernas: false, tunica: false, capa: null }), -1);
    x.restore();
  }

  const PINTA = { h: humanoide, b: bestia, a: arana, v: volador, e: elemental, c: centauro };

  // Devuelve la imagen en caché de un look (fr 0..3, izq: mirando a la izquierda)
  function cuadro(id, fr, izq) {
    const k = id + '|' + fr + '|' + (izq ? 1 : 0);
    let c = cache.get(k);
    if (c) return c;
    const L = LOOKS[id] || LOOKS.generico;
    const t = (L.tam || 1) * (L.ancho || 1);
    const w = Math.ceil(64 * Math.max(1, t)), h = Math.ceil(72 * (L.tam || 1) + 20);
    c = document.createElement('canvas'); c.width = w * SC; c.height = h * SC;
    const x = c.getContext('2d');
    x.scale(SC, SC); x.translate(w / 2, h - 4);
    if (izq) x.scale(-1, 1);
    if (L.montura) { x.save(); x.fillStyle = L.montura; x.beginPath(); x.ellipse(-2, -9, 13, 6, 0, 0, P * 2); x.fill(); circ(x, 11, -14, 4.5); x.fillStyle = '#5a5a80'; x.fillRect(-12, -6, 3, 6); x.fillRect(8, -6, 3, 6); x.restore(); x.translate(0, -8); }
    (PINTA[L.f] || humanoide)(x, L, fr);
    c.ox = w / 2; c.oy = h - 4; c.w = w; c.h = h;
    cache.set(k, c);
    return c;
  }

  // Dibuja un look en el mundo (x, y = pies). esc: escala extra (jefes, Avatar)
  function dibujar(ctx, id, px, py, fr, izq, esc, blanco) {
    const sp = sprites[id];
    if (sp && sp.complete && sp.naturalWidth) {   // sprite real (cuando lo haya)
      const s = esc || 1, w = sp.naturalWidth / 4, hh = sp.naturalHeight / 2;
      ctx.drawImage(sp, (fr % 4) * w, izq ? hh : 0, w, hh, px - w * s / 2, py - hh * s + 4, w * s, hh * s);
      return;
    }
    const c = cuadro(id, fr & 3, izq);
    const s = esc || 1;
    if (blanco) { ctx.save(); ctx.filter = 'brightness(3)'; }
    ctx.drawImage(c, px - c.ox * s, py - c.oy * s, c.w * s, c.h * s);
    if (blanco) ctx.restore();
  }

  // Retrato (menús)
  function retrato(canvas, id, esc) {
    const x = canvas.getContext('2d');
    x.clearRect(0, 0, canvas.width, canvas.height);
    const c = cuadro(id, 0, false);
    const s = (esc || 1) * Math.min(canvas.width / c.w, canvas.height / c.h) * 0.95;
    x.drawImage(c, canvas.width / 2 - c.ox * s, canvas.height - 6 - c.oy * s + (c.h - c.oy) * s * 0.5, c.w * s, c.h * s);
  }

  // ── Decorado del suelo ──
  const decoCache = new Map();
  function deco(tipo, v) {
    const k = tipo + v;
    let c = decoCache.get(k);
    if (c) return c;
    c = document.createElement('canvas'); c.width = 96 * SC; c.height = 112 * SC;
    const x = c.getContext('2d'); x.scale(SC, SC); x.translate(48, 104);
    const r = (n) => { const s = Math.sin((v + 1) * 99.3 + n * 12.9) * 43758.5; return s - Math.floor(s); };
    const sombra = (w) => { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, 0, w, w * 0.35, 0, 0, P * 2); x.fill(); };
    if (tipo === 'arbol' || tipo === 'arbol_v' || tipo === 'arbol_q') {
      sombra(22);
      x.fillStyle = tipo === 'arbol_q' ? '#2a1a14' : '#5a3a20'; x.fillRect(-4, -30, 8, 30);
      const cols = tipo === 'arbol' ? ['#2f6a2a', '#3a7a30', '#4a8a3a'] : tipo === 'arbol_v' ? ['#2a5a6a', '#3a6a7a', '#6a4a8a'] : ['#3a2a20', '#2a1a14', '#4a2a1a'];
      if (tipo === 'arbol_q') { x.strokeStyle = '#2a1a14'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, -26); x.lineTo(-18 + i * 12, -52 - r(i) * 14); x.stroke(); } x.fillStyle = '#ff6020'; circ(x, -6, -20, 2); }
      else for (let i = 0; i < 5; i++) { x.fillStyle = cols[i % 3]; circ(x, -12 + r(i) * 24, -40 - r(i + 5) * 22, 13 + r(i + 9) * 6); }
      if (tipo === 'arbol_v') { x.fillStyle = '#c0a0ff'; circ(x, -6, -48, 1.5); circ(x, 8, -38, 1.5); }
    } else if (tipo === 'pino_n') {
      sombra(16); x.fillStyle = '#4a3a2a'; x.fillRect(-3, -14, 6, 14);
      for (let i = 0; i < 3; i++) { x.fillStyle = '#2a4a3a'; x.beginPath(); x.moveTo(-18 + i * 4, -12 - i * 16); x.lineTo(0, -40 - i * 16); x.lineTo(18 - i * 4, -12 - i * 16); x.fill(); x.fillStyle = '#f0f6fa'; x.beginPath(); x.moveTo(-10 + i * 3, -26 - i * 16); x.lineTo(0, -40 - i * 16); x.lineTo(10 - i * 3, -26 - i * 16); x.fill(); }
    } else if (tipo === 'roca' || tipo === 'roca_n') {
      sombra(16); x.fillStyle = tipo === 'roca_n' ? '#a8b4c0' : '#7a7870'; x.beginPath(); x.moveTo(-16, 0); x.lineTo(-12, -14 - r(1) * 6); x.lineTo(2, -20); x.lineTo(15, -10); x.lineTo(16, 0); x.fill();
      x.fillStyle = tipo === 'roca_n' ? '#e8f0f6' : '#9a988e'; x.beginPath(); x.moveTo(-12, -14); x.lineTo(2, -20); x.lineTo(4, -12); x.fill();
    } else if (tipo === 'flor' || tipo === 'flor_v') {
      const cs = tipo === 'flor' ? ['#ffe060', '#ff8090', '#ffffff'] : ['#c0a0ff', '#80e0ff', '#ffffff'];
      for (let i = 0; i < 5; i++) { x.fillStyle = '#2a6a2a'; x.fillRect(-10 + r(i) * 20, -6 - r(i + 3) * 6, 1, 6); x.fillStyle = cs[i % 3]; circ(x, -10 + r(i) * 20, -7 - r(i + 3) * 6, 2); }
    } else if (tipo === 'arbusto') {
      sombra(14); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#3a7a30' : '#2f6a2a'; circ(x, -8 + i * 5, -8 - r(i) * 4, 8); }
    } else if (tipo === 'hongo') {
      x.fillStyle = '#e0d8c0'; x.fillRect(-1.5, -7, 3, 7); x.fillStyle = '#c03030'; x.beginPath(); x.arc(0, -7, 5, P, 0); x.fill(); x.fillStyle = '#fff'; circ(x, -2, -9, 1);
    } else if (tipo === 'ruina' || tipo === 'casa_q') {
      sombra(24); x.fillStyle = '#6a6058'; x.fillRect(-20, -26 - r(1) * 10, 10, 26 + r(1) * 10); x.fillRect(8, -18, 12, 18); x.fillRect(-20, -8, 40, 8);
      if (tipo === 'casa_q') { x.fillStyle = '#3a2a20'; x.fillRect(-10, -20, 18, 20); x.fillStyle = '#ff7020'; x.globalAlpha = 0.8; circ(x, 0, -24, 6); circ(x, -4, -30, 4); x.globalAlpha = 1; }
    } else if (tipo === 'fuego') {
      x.fillStyle = '#3a2a20'; x.fillRect(-6, -3, 12, 3); x.fillStyle = '#ff6020'; x.beginPath(); x.moveTo(-6, -2); x.quadraticCurveTo(0, -20, 6, -2); x.fill(); x.fillStyle = '#ffd040'; x.beginPath(); x.moveTo(-3, -2); x.quadraticCurveTo(0, -12, 3, -2); x.fill();
    } else if (tipo === 'hueso') {
      x.strokeStyle = '#e8e4d8'; x.lineWidth = 2; x.beginPath(); x.moveTo(-8, -2); x.lineTo(8, -4); x.moveTo(-4, -6); x.lineTo(4, 0); x.stroke(); x.fillStyle = '#e8e4d8'; circ(x, 10, -6, 3);
    } else if (tipo === 'luz') {
      x.fillStyle = 'rgba(160,200,255,.35)'; circ(x, 0, -12, 10); x.fillStyle = '#c0e0ff'; circ(x, 0, -12, 2.5);
    } else if (tipo === 'hielo') {
      sombra(12); x.fillStyle = '#a0d0f0'; x.beginPath(); x.moveTo(-8, 0); x.lineTo(-4, -22); x.lineTo(0, -6); x.lineTo(4, -28); x.lineTo(9, 0); x.fill(); x.fillStyle = '#e0f4ff'; x.beginPath(); x.moveTo(-4, -22); x.lineTo(-2, -8); x.lineTo(4, -28); x.fill();
    } else if (tipo === 'crater') {
      x.fillStyle = '#2a1a14'; x.beginPath(); x.ellipse(0, -4, 20, 8, 0, 0, P * 2); x.fill(); x.fillStyle = '#80ff40'; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(0, -4, 10, 4, 0, 0, P * 2); x.fill(); x.globalAlpha = 1;
    }
    c.ox = 48; c.oy = 104;
    decoCache.set(k, c);
    return c;
  }

  // Textura del suelo de un mapa (se repite)
  const sueloCache = new Map();
  function suelo(mapa) {
    let c = sueloCache.get(mapa.id);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = mapa.suelo[0]; x.fillRect(0, 0, 256, 256);
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 260; i++) {
      x.fillStyle = mapa.suelo[1 + (i % 2)]; x.globalAlpha = 0.35 + r() * 0.4;
      const px = r() * 256, py = r() * 256, w = 2 + r() * 10;
      x.beginPath(); x.ellipse(px, py, w, w * 0.6, 0, 0, P * 2); x.fill();
      if (px < w || px > 256 - w || py < w || py > 256 - w) {   // que se repita sin cortes
        for (const [dx, dy] of [[256, 0], [-256, 0], [0, 256], [0, -256]]) { x.beginPath(); x.ellipse(px + dx, py + dy, w, w * 0.6, 0, 0, P * 2); x.fill(); }
      }
    }
    x.globalAlpha = 1;
    sueloCache.set(mapa.id, c);
    return c;
  }

  // ── Sprites originales (starcraft-datos.js, diablo-datos.js + assets/sprites/<id>/aN.webp) ──
  const META = typeof SPRITES_META !== 'undefined' ? SPRITES_META : {};
  const imgs = new Map(), resol = new Map();
  const ESC_SPR = 0.5;   // tamaño en el juego de 1 píxel del render
  const PAT = {
    stand: [/^stand( - 1| 1)?$/i, /^stand ready$/i, /^stand\b(?!.*(victory|channel|alternate|swim))/i, /^stand/i],
    walk: [/^walk( - 1| 1)?$/i, /^walk(?!.*(alternate|swim|defend))/i, /^walk/i],
    attack: [/^attack(?!.*(alternate|defend|walk|swim|upgrade|slam|throw))/i, /^attack(?!.*(swim|upgrade))/i, /^spell attack/i, /^spell/i],
    spell: [/^spell(?!.*(alternate|channel|swim|eattree|throw))/i, /^spell(?!.*(swim|eattree))/i, /^stand channel/i, /^attack/i],
    channel: [/^stand channel/i, /^spell channel/i, /^spell/i],
    death: [/^death(?!.*(alternate|swim))/i, /^death/i],
    victory: [/victory/i, /^stand ready/i],
    morph: [/^morph(?!.*alternate)/i],
    spin: [/spin/i],
  };
  function resolver(id, tipo, alt) {
    const k = id + '|' + tipo + '|' + (alt ? 1 : 0);
    if (resol.has(k)) return resol.get(k);
    const m = META[id]; let lista = [];
    if (m) {
      const nombres = Object.keys(m.anims);
      const conAlt = n => /alternate/i.test(n);
      for (const re of PAT[tipo] || PAT.stand) {
        let c = nombres.filter(n => re.test(n.replace(/ alternate/i, '')) && conAlt(n) === !!alt);
        if (!c.length && alt) c = nombres.filter(n => re.test(n) && !conAlt(n));
        if (c.length) { lista = c; break; }
      }
      if (!lista.length && tipo !== 'stand') lista = resolver(id, 'stand', alt);
      if (!lista.length && !alt) lista = nombres.slice(0, 1);   // efectos: su única animación
    }
    resol.set(k, lista);
    return lista;
  }
  function imagen(id, a) {
    if (META[id] && META[id].at) { const at = META[id].at; if (Array.isArray(at)) { at.forEach(imagenAt); return imagenAt(at[0]); } return imagenAt(at); }
    const k = id + '/' + a.f;
    let im = imgs.get(k);
    if (!im) { im = new Image(); im.decoding = 'async'; im.src = 'assets/sprites/' + k; imgs.set(k, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  // (0.24) atlas de Ragnarok: una imagen con todos los cuadros (META.q = [x, y, w, h, ox, oy]) y, por animación,
  // la lista de cuadros de cada dirección (a.c[dir], las 8 de RO: 0 abajo, 1 abajo-izq, 2 izq… 6 der, 7 abajo-der)
  function imagenAt(src) {
    let im = imgs.get(src);
    if (!im) { im = new Image(); im.decoding = 'async'; im.src = src; imgs.set(src, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  function spriteAtlas(ctx, id, M, a, t, ang, px, py, esc, op, cruce) {
    if (!imagenAt(Array.isArray(M.at) ? M.at[0] : M.at)) return false;
    let dir = 0;
    if (M.dirs === 8) { const deg = Math.atan2(Math.sin(ang), Math.cos(ang)) * 180 / Math.PI, r = ((Math.round((90 - deg) / 45) % 8) + 8) % 8; dir = (8 - r) % 8; }
    const lista = a.c[dir] && a.c[dir].length ? a.c[dir] : a.c[0];
    if (!lista || !lista.length) return false;
    const fd = a.ms / 1000 / ((op && op.vel) || 1);
    let k = Math.floor(t / fd);
    k = (op && op.unaVez) ? Math.min(lista.length - 1, k) : ((k % lista.length) + lista.length) % lista.length;
    const q = M.q[lista[k]]; if (!q || q[2] < 2) return true;
    const im = Array.isArray(M.at) ? imagenAt(M.at[q[6] || 0]) : imagenAt(M.at); if (!im) return true;
    let s = ESC_SPR * (esc || 1) * (M.esc || 1) * cruce;
    if (M.luz && typeof VW !== 'undefined') { const lim = VW / (typeof ZOOM !== 'undefined' ? ZOOM : 1) * 0.8, mx = Math.max(q[2], q[3]) * s; if (mx > lim) s *= lim / mx; }   // como en RO: tope visual del efecto
    const luz = M.luz && !(op && op.blanco);
    if (luz) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (op && op.alfa != null) ctx.globalAlpha *= op.alfa; }
    else if (op && (op.filtro || op.alfa != null)) { ctx.save(); if (op.filtro) ctx.filter = op.filtro; if (op.alfa != null) ctx.globalAlpha *= op.alfa; }
    if (op && op.blanco) { ctx.save(); ctx.filter = 'brightness(2.2)'; }
    ctx.drawImage(im, q[0], q[1], q[2], q[3], px - q[4] * s, py - q[5] * s, q[2] * s, q[3] * s);
    if (op && op.blanco) ctx.restore();
    if (luz || (op && (op.filtro || op.alfa != null))) ctx.restore();
    return true;
  }
  // (0.24) cruce de franquicias: tamaño de un sprite según el mapa donde está (todos a una escala parecida)
  function cruceDe(id, M, op) {
    if (typeof MAPA === 'undefined' || !MAPA.activo || (op && op.sinCruce)) return 1;
    if (MAPA.ro) return M.ro ? 1 : M.px || M.hd ? CRUCE.scEnRO : /^d2_|^m2_|^fx2_|^au_/.test(id) ? CRUCE.d2EnRO : 1;
    if (M.ro) return M.luz ? 1 : MAPA.d2 ? CRUCE.roEnD2 : CRUCE.roEnSC;
    return MAPA.d2 ? (/^d2_/.test(id) ? 1 : 0.9) : (MAPA.sc ? (M.px || M.hd ? 1 : 1.2) : (M.px || M.hd ? 0.9 : 1));
  }
  const CRUCE = { scEnRO: 1.35, d2EnRO: 1.3, roEnSC: 0.72, roEnD2: 0.75 };
  function tieneSprite(id) { return !!META[id]; }
  // Duración (s) de una animación a velocidad normal
  function duracion(id, tipo, alt) { const l = resolver(id, tipo, alt); return l.length ? META[id].anims[l[0]].dur / 1000 : 0; }
  // ang: hacia dónde mira en la pantalla (radianes, 0 = derecha, +y abajo) · t: segundos desde que empezó · vel: velocidad de reproducción
  function sprite(ctx, id, tipo, t, ang, px, py, esc, op) {
    const l = resolver(id, tipo, op && op.alt);
    if (!l.length) return false;
    const nombre = l.length > 1 ? l[(op && op.variante || 0) % l.length] : l[0];
    const a = META[id].anims[nombre];
    if (META[id].at) return spriteAtlas(ctx, id, META[id], a, t, ang, px, py, esc, op, cruceDe(id, META[id], op));
    const im = imagen(id, a);
    if (!im) {   // aún cargando: intenta con la de estar quieto
      if (tipo !== 'stand') return sprite(ctx, id, 'stand', t, ang, px, py, esc, op);
      return false;
    }
    let dx = Math.cos(ang), dy = Math.sin(ang);
    const M = META[id], nd = M.dirs || 5;
    const una = nd === 1 || a.d1;   // efectos (o muertes de StarCraft) de una sola dirección
    const vuelta = M.vuelta && !una;   // Diablo II: todas las direcciones en la hoja (S, SE, E, NE, N…), sin espejo
    const espejo = !una && !vuelta && dx < -0.01;
    if (espejo) dx = -dx;
    const deg = Math.atan2(dy, dx) * 180 / Math.PI;
    const fila = una ? 0 : vuelta ? ((Math.round((90 - deg) / (360 / nd)) % nd) + nd) % nd : Math.max(0, Math.min(nd - 1, Math.round((90 - deg) / (180 / (nd - 1)))));
    const dur = a.dur / 1000 / ((op && op.vel) || 1);
    let k = Math.floor(t / dur * a.n);
    k = (op && op.unaVez) ? Math.min(a.n - 1, k) : ((k % a.n) + a.n) % a.n;
    const cruce = cruceDe(id, M, op);
    const s = ESC_SPR * (esc || 1) * (M.esc || 1) * cruce;
    const w = a.w * s, h = a.h * s;
    const pixel = M.px && ctx.imageSmoothingEnabled; if (pixel) ctx.imageSmoothingEnabled = false;   // pixel art de StarCraft: sin suavizar
    const luz = M.luz && !(op && op.blanco);   // efectos de Diablo II: mezcla aditiva como el original
    if (luz) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (op && op.alfa != null) ctx.globalAlpha *= op.alfa; }
    else if (op && (op.filtro || op.alfa != null)) { ctx.save(); if (op.filtro) ctx.filter = op.filtro; if (op.alfa != null) ctx.globalAlpha *= op.alfa; }
    if (op && op.blanco) { ctx.save(); ctx.filter = 'brightness(2.2)'; }
    if (espejo) { ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); ctx.drawImage(im, k * a.w, fila * a.h, a.w, a.h, -a.ox * s, py - a.oy * s, w, h); ctx.restore(); }
    else ctx.drawImage(im, k * a.w, fila * a.h, a.w, a.h, px - a.ox * s, py - a.oy * s, w, h);
    if (op && op.blanco) ctx.restore();
    if (luz || (op && (op.filtro || op.alfa != null))) ctx.restore();
    if (pixel) ctx.imageSmoothingEnabled = true;
    return true;
  }
  // Tamaño en el juego de un sprite (para escalar personajes de otras franquicias)
  function escalaBase(id) { return META[id] ? (META[id].esc || 1) : 1; }
  // Carga por adelantado las animaciones principales de unos personajes
  function precargar(ids) {
    for (const id of ids) { if (!META[id]) continue; for (const t of ['stand', 'walk', 'attack', 'spell', 'death']) for (const n of resolver(id, t, false).slice(0, 2)) imagen(id, META[id].anims[n]); }
  }
  // Retrato con sprite real (si lo hay)
  const retratoProc = retrato;
  function retratoSpr(canvas, id, esc) {
    if (!META[id]) return retratoProc(canvas, id, esc);
    const l = resolver(id, 'stand', false), a = META[id].anims[l[0]];
    const pinta = () => {
      const im = imagen(id, a); if (!im) return false;
      const x = canvas.getContext('2d'); x.clearRect(0, 0, canvas.width, canvas.height);
      if (META[id].at) {   // atlas de RO: el primer cuadro mirando al frente
        const q = META[id].q[a.c[0][0]], s = Math.min(canvas.width / q[2], canvas.height / q[3]) * 0.9 * (esc || 1);
        x.drawImage(im, q[0], q[1], q[2], q[3], canvas.width / 2 - q[2] * s / 2, canvas.height - q[3] * s, q[2] * s, q[3] * s);
        return true;
      }
      const M = META[id], fila = (M.dirs || 5) === 1 || a.d1 || M.vuelta ? 0 : M.dirs === 9 ? 2 : 1;
      const s = Math.min(canvas.width / a.w, canvas.height / a.h) * 0.95 * (esc || 1);
      if (M.px) x.imageSmoothingEnabled = false;
      x.drawImage(im, 0, fila * a.h, a.w, a.h, canvas.width / 2 - a.w * s / 2, canvas.height - a.h * s, a.w * s, a.h * s);
      x.imageSmoothingEnabled = true;
      return true;
    };
    if (!pinta()) { retratoProc(canvas, id, esc); const im = imgs.get(META[id].at || id + '/' + a.f); if (im) im.addEventListener('load', pinta, { once: true }); }
  }

  return { dibujar, retrato: retratoSpr, deco, suelo, cuadro, oscur, sprite, tieneSprite, duracion, precargar, escalaBase, ESC_SPR, META, CRUCE };
})();
