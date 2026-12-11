'use strict';
// El Segador (0.19.0): si te quedas demasiado, llega una presencia imparable.
//  · Sale 2 min después de empezar el siguiente ciclo (tras la victoria), o a los 22 min con Maldición ≥ 3.
//  · Atraviesa muros, no se atasca y nunca se detiene; empieza algo más lento que tú y cada 20 s se acelera.
//  · Pega fuerte (35% de tu vida máxima antes de defensa). Tiene 150 000 de vida: se puede, pero no conviene.
//  · Con la arcana «La Muerte» llega 4 minutos antes.
const SEGADOR = (() => {
  const CAPA = 20, TOPE = 1.35;
  function inicio() {
    const ciclo = G.ciclo || 0, adel = typeof DESB !== 'undefined' ? DESB.segadorAdelanto() : 0;
    if (ciclo > 0) return Math.max(5, 120 + adel);
    return G.mald >= 3 || adel ? Math.max(5, 660 * ESC_TIEMPO + adel) : Infinity;
  }
  const vivo = () => G.enemigos.find(e => e.m.fantasma && e.vida > 0);
  function aparecer() {
    const P = G.P, a = Math.random() * Math.PI * 2, r = RENDER.radioCorto() * 0.95;
    const m = MONSTRUOS.segador, cic = 1 + 0.35 * (G.ciclo || 0);
    const e = { id: 'segador', m, spr: 'segador', dano: Math.round(G.D.vidaMax * 0.35 * Math.min(2, cic)), x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r,
                vida: m.vida * cic, vidaMax: m.vida * cic, golpe: 0, lento: 0, ataca: 0, kx: 0, ky: 0, dx: 1, anim: 0, veneno: null, revisa: 1, atasco: 0, dAnt: Infinity, visto: false,
                velX: G.D.vel * 0.9, t0: G.t };
    G.enemigos.push(e); G.jefe = e;
    G.aviso = { txt: '☠ El Segador viene por ti… ¡no te quedes quieto!', t: 4 };
    efecto('mvp', P.x, P.y, 0.7); AUDIO.sfx('st_mvp.wav', 0.8);
    return e;
  }
  function actualizar(dt) {
    if (G.sinred || G.clasico) return;
    if (!G || G.ciudad || G.fin || !G.mundo.jefes) return;
    const tc = G.t - (G.ciclo || 0) * DURACION, e = vivo();
    if (e) { e.velX = G.D.vel * Math.min(TOPE, 0.9 + 0.02 * Math.floor((G.t - e.t0) / CAPA)); return; }
    if (tc >= inicio() && G.segadorCiclo !== (G.ciclo || 0)) { G.segadorCiclo = G.ciclo || 0; aparecer(); }
  }
  return { actualizar, aparecer, inicio, vivo };
})();
