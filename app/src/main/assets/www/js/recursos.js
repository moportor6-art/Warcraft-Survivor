'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  RECURSOS DE WARCRAFT Y STARCRAFT (0.20)
//  · Maná (Warcraft III): todos los héroes y las unidades lanzadoras (sacerdote, hechicera, chamán, necromante,
//    banshee, druidas, dríada). Máximo y regeneración que suben con el nivel, como la Inteligencia del héroe.
//  · Energía (StarCraft): solo los lanzadores (médico, fantasma, espectro, crucero, nave de ciencia, reina,
//    profanador, alto templario, arconte oscuro, árbitro, corsario y los héroes que lo son). Máximo 200, como en el original.
//  · Cada habilidad que no es el ataque básico, ni pasiva, ni aura gasta maná o energía; si no llega, espera.
//  · Pociones con los iconos originales (en StarCraft, consumibles de su estética): 6 casillas, hasta 5 por casilla,
//    se beben solas (vida < 35 %, maná/energía sin llegar para lanzar). Hasta la 0.21 van en una fila sobre las habilidades.
//  Las clases de Diablo II tienen su propio sistema (diablo.js).
// ═══════════════════════════════════════════════════════════════════════════
const RECURSOS = (() => {
  const CAST_WC = new Set(['necromante', 'sacerdote', 'hechicera', 'chaman', 'banshee', 'druida_garra', 'druida_talon', 'driada']);
  const CAST_SC = new Set(['sc_medico', 'sc_fantasma', 'sc_espectro', 'sc_crucero', 'sc_nave_ciencia', 'sc_reina', 'sc_profanador', 'sc_alto_templario', 'sc_arconte_oscuro',
    'sc_arbitro', 'sc_corsario', 'kerrigan', 'stukov', 'duran', 'mengsk', 'dugalle', 'tassadar', 'aldaris', 'raszagal']);
  const POC = {
    warcraft: { pv1: ['Poción de curación', 'BTNPotionGreenSmall', 0.3, 0], pv2: ['Poción de curación mayor', 'BTNPotionGreen', 0.6, 0], pm1: ['Poción de maná', 'BTNPotionBlueSmall', 0, 0.4],
      pm2: ['Poción de maná mayor', 'BTNPotionBlueBig', 0, 0.8], prj: ['Poción de rejuvenecimiento menor', 'BTNLesserRejuvPotion', 0.25, 0.25], prs: ['Poción de restauración', 'BTNPotionOfRestoration', 1, 1] },
    starcraft: { pv1: ['Botiquín de campo', 'sc/365', 0.3, 0], pv2: ['Nanobotiquín', 'sc/366', 0.6, 0], pm1: ['Célula de energía', 'sc/63', 0, 0.4],
      pm2: ['Cristal khaydarin', 'sc/318', 0, 0.8], prj: ['Glándula de regeneración', 'sc/297', 0.25, 0.25], prs: ['Matriz de restauración', 'sc/247', 1, 1] },
  };
  const ORDEN = ['pv1', 'pv2', 'pm1', 'pm2', 'prj', 'prs'];
  const MAX_N = 5, CASILLAS = 6;
  const ok = () => G && G.p && !G.p.d2 && G.modo !== 'sheeptag';
  const estetica = () => fqDe(G.p.pj) === 'starcraft' ? 'starcraft' : 'warcraft';
  function tipoDe(pj) {
    const d = PJ[pj]; if (!d || d.d2) return null;
    const fq = fqDe(pj);
    if (fq === 'warcraft') return d.tipo === 'heroe' && pj !== 'oveja' || CAST_WC.has(pj) ? 'mana' : null;
    if (fq === 'starcraft') return CAST_SC.has(pj) ? 'energia' : null;
    return null;
  }
  // ─── inicio ───
  function iniciar() {
    const p = G.p; p.rec = null; p.poc = new Array(CASILLAS).fill(null); p.pocT = 0;
    if (!ok()) return;
    const t = tipoDe(p.pj);
    if (t) p.rec = { tipo: t, val: t === 'energia' ? 50 : 0, max: 0, regen: 0 };
    actualizarMax(); if (p.rec && t === 'mana') p.rec.val = p.rec.max;
    p.poc[0] = { k: 'pv1', n: 2 }; if (p.rec) p.poc[1] = { k: 'pm1', n: 2 };   // empiezas con un par, como un héroe recién llegado
  }
  function actualizarMax() {
    const p = G.p, r = p.rec; if (!r) return;
    if (r.tipo === 'mana') { r.max = 100 + p.nivel * 14; r.regen = 0.9 + p.nivel * 0.07; }
    else { r.max = 200; r.regen = 0.9; }
    r.val = Math.min(r.val, r.max);
  }
  // ─── coste de las habilidades ───
  function coste(h) {
    const p = G.p, r = p.rec; if (!r) return 0;
    const d = H[h.id]; if (!d || d.t === 'pasiva' || d.t === 'aura' || d.t === 'orbita' || h.temporal != null || h.prestado) return 0;
    const kit = PJ[p.pj].kit; if (h.id === kit[0] || h.id === (p.cambios || {})[kit[0]]) return 0;   // el ataque básico no gasta
    const cd = Math.max(0.5, val(h, 'cd') || 2);
    return Math.round(Math.max(5, Math.min(r.tipo === 'energia' ? 100 : 120, cd * (r.tipo === 'energia' ? 3 : 3.6) + h.lvl)));
  }
  function puede(h) { const r = G.p.rec, c = coste(h); if (!c) return true; if (r.val >= c) return true; r.falta = 1; return false; }
  function pagar(h) { const r = G.p.rec, c = coste(h); if (c) r.val = Math.max(0, r.val - c); }
  // ─── pociones ───
  const datos = k => POC[estetica()][k];
  function beber(i) {
    const p = G.p, c = p.poc[i]; if (!c || p.pocT > 0) return false;
    const [n, ico, v, m] = datos(c.k);
    if (v) curar(p.vidaMax * v);
    if (m) { if (p.rec) p.rec.val = Math.min(p.rec.max, p.rec.val + p.rec.max * m); else if (p.ult) p.ult.carga = Math.min(1, p.ult.carga + m * 0.6); }
    if (--c.n <= 0) p.poc[i] = null;
    p.pocT = 1;
    G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: v && m ? '#c080ff' : v ? '#60ff60' : '#6080ff', t: 0.5, dur: 0.5 });
    AUDIO.sfx('objeto');
    return true;
  }
  function guardar(k) {
    const p = G.p;
    let i = p.poc.findIndex(c => c && c.k === k && c.n < MAX_N);
    if (i < 0) i = p.poc.findIndex(c => !c);
    if (i < 0) return false;
    if (!p.poc[i]) p.poc[i] = { k, n: 0 };
    p.poc[i].n++;
    return true;
  }
  function recoger(g) {
    if (!ok()) return true;   // las clases de Diablo no las usan: se las queda el suelo
    if (!guardar(g.v)) return false;
    AUDIO.sfx('objeto'); G.fx.push({ tipo: 'texto', x: G.p.x, y: G.p.y - 46, s: datos(g.v)[0], c: '#e0e0e0', t: 1, dur: 1 });
    return true;
  }
  function soltarPocion(e) {
    if (!ok() || !e || e.critter || e.edifMapa) return;
    const pr = e.jefe ? 1 : e.elite ? 0.3 : 0.012;
    const n = e.jefe ? 2 : 1;
    for (let i = 0; i < n; i++) {
      if (Math.random() >= pr) continue;
      const r = Math.random(), alto = (G.mapa.orden || 0) >= 4;
      let k = r < 0.4 ? 'pv1' : r < 0.62 ? 'pm1' : r < 0.74 ? (alto ? 'pv2' : 'pv1') : r < 0.84 ? (alto ? 'pm2' : 'pm1') : r < 0.95 ? 'prj' : 'prs';
      if (!G.p.rec && k[1] === 'm') k = k === 'pm2' ? 'pv2' : 'pv1';
      soltar(e.x + (Math.random() - 0.5) * 20, e.y + (Math.random() - 0.5) * 12, 'pocwc', k);
    }
  }
  // ─── cada cuadro ───
  function actualizar(dt) {
    if (!ok()) return;
    const p = G.p, r = p.rec;
    p.pocT = Math.max(0, (p.pocT || 0) - dt);
    if (r) { actualizarMax(); r.val = Math.min(r.max, r.val + r.regen * dt); }
    if (p.pocT > 0 || p.vida <= 0 || AJ.beberPociones === false) { if (r) r.falta = 0; return; }
    const busca = l => p.poc.findIndex(c => c && l.includes(c.k));
    if (p.vida < p.vidaMax * 0.35) {
      let i = r && r.val < r.max * 0.3 ? busca(['prj', 'prs']) : -1;
      if (i < 0) i = busca(p.vida < p.vidaMax * 0.2 ? ['pv2', 'pv1', 'prj', 'prs'] : ['pv1', 'pv2', 'prj', 'prs']);
      if (i >= 0) beber(i);
    } else if (r && r.falta && r.val < r.max * 0.25) {
      const i = busca(['pm1', 'pm2', 'prj', 'prs']); if (i >= 0) beber(i);
    }
    if (r) r.falta = 0;
  }
  // ─── dibujo ───
  const imgs = new Map();
  function img(f) { let im = imgs.get(f); if (!im) { im = new Image(); im.src = 'assets/iconos/' + f + '.webp'; imgs.set(f, im); } return im.complete && im.naturalWidth ? im : null; }
  function dibujarSuelo(x, g) {
    const d = datos(g.v), im = img(d[1]), b = Math.sin(G.t * 4 + g.x) * 1.5;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(g.x, g.y + 7, 7, 3, 0, 0, 6.283); x.fill();
    if (im) { x.drawImage(im, g.x - 8, g.y - 12 + b, 16, 16); x.strokeStyle = '#000'; x.lineWidth = 1; x.strokeRect(g.x - 8, g.y - 12 + b, 16, 16); }
    else { x.fillStyle = d[2] ? '#40d040' : '#4060ff'; x.beginPath(); x.arc(g.x, g.y + b, 5, 0, 6.283); x.fill(); }
  }
  function barraMundo(x, p) {   // maná/energía bajo la barra de vida del héroe
    const r = p.rec; if (!r) return;
    const w = 36, bx = p.x - w / 2, by = p.y + 12;
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(bx - 1, by - 1, w + 2, 4);
    x.fillStyle = r.tipo === 'energia' ? '#c060ff' : '#4070ff'; x.fillRect(bx, by, w * r.val / r.max, 2);
  }
  let zonas = [];
  function hud(x, sl) {
    if (!ok() || CONSOLA.activa()) return;
    const p = G.p, est = estetica(), s = 26, y = VH - 34 - s - 6;
    zonas = [];
    HUDE.ini(x, 'pociones', 'Pociones y maná', [sl, y - 12, CASILLAS * (s + 2) + 60, s + 14]);
    // maná / energía con su número
    if (p.rec) {
      const r = p.rec, w = CASILLAS * (s + 2) - 2;
      x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(sl, y - 10, w, 7);
      x.fillStyle = r.tipo === 'energia' ? '#a040e0' : '#2850d0'; x.fillRect(sl + 1, y - 9, (w - 2) * r.val / r.max, 5);
      x.font = 'bold 9px FrizQT, sans-serif'; x.textAlign = 'left'; x.fillStyle = '#d8e0ff'; x.lineWidth = 2; x.strokeStyle = '#000';
      const t = (r.tipo === 'energia' ? 'Energía ' : 'Maná ') + Math.floor(r.val) + '/' + r.max; x.strokeText(t, sl + w + 4, y - 3); x.fillText(t, sl + w + 4, y - 3);
    }
    for (let i = 0; i < CASILLAS; i++) {
      const cx = sl + i * (s + 2), c = p.poc[i];
      x.fillStyle = est === 'starcraft' ? 'rgba(0,20,30,.75)' : 'rgba(20,14,6,.75)'; x.fillRect(cx, y, s, s);
      x.strokeStyle = est === 'starcraft' ? '#3a8ab0' : '#8a7040'; x.lineWidth = 1; x.strokeRect(cx + 0.5, y + 0.5, s - 1, s - 1);
      if (c) {
        const im = img(datos(c.k)[1]); if (im) x.drawImage(im, cx + 1, y + 1, s - 2, s - 2);
        x.font = 'bold 10px FrizQT, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#fff'; x.lineWidth = 2; x.strokeStyle = '#000'; x.strokeText(c.n, cx + s - 2, y + s - 3); x.fillText(c.n, cx + s - 2, y + s - 3);
        zonas.push({ x: cx, y, w: s, h: s, i });
      }
    }
    if (p.pocT > 0) { x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(sl, y + s * (1 - p.pocT), CASILLAS * (s + 2) - 2, s * p.pocT); }
    HUDE.fin(x);
  }
  function tocar(sx, sy) {
    if (!ok() || !zonas.length || CONSOLA.activa()) return false;
    const [px, py] = HUDE.punto('pociones', sx, sy);
    const z = zonas.find(z => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h);
    if (!z) return false;
    const t = G.p.pocT; G.p.pocT = 0; if (!beber(z.i)) G.p.pocT = t;
    return true;
  }
  // tienda: las pociones compradas van a las casillas
  function comprarPocion(efecto) {
    const k = { pocion_vida: 'pv1', pocion_mana: G.p.rec ? 'pm1' : null, pocion_rest: 'prs' }[efecto];
    if (!k || !ok()) return false;
    return guardar(k);
  }
  const icono = k => img(datos(k)[1]);
  return { icono, CASILLAS, MAX_N, tipoDe, iniciar, coste, puede, pagar, beber, guardar, recoger, soltarPocion, actualizar, dibujarSuelo, barraMundo, hud, tocar, comprarPocion, datos, POC };
})();
