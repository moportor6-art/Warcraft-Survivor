'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  TEMPLOS DE SANTUARIO (0.19) — los «shrines» del original, con su nombre, su mensaje y su sonido en español
//  Repartidos por cada mapa de Diablo; se activan al pasar junto a ellos (una vez). Valen para cualquier héroe.
//  Duraciones del original: 2400 cuadros (96 s) los de combate/armadura/habilidad, 3600 (144 s) los demás.
// ═══════════════════════════════════════════════════════════════════════════
const D2TEMPLO = (() => {
  const TIPOS = [
    { id: 1, n: 'templo de recarga', msg: 'Te sientes reanimado.', sfx: 'refill' },
    { id: 2, n: 'templo de la salud', msg: 'Te sientes con energía.', sfx: 'recharge' },
    { id: 3, n: 'templo del maná', msg: 'Te sientes recuperado.', sfx: 'recharge' },
    { id: 6, n: 'templo de la armadura', msg: 'Se te endurece la piel.', sfx: 'armorboost', buff: { st: { arm: 6 }, dur: 96 } },
    { id: 7, n: 'templo del combate', msg: 'Te sientes listo para pelear.', sfx: 'combatboost', buff: { st: { dano: 0.5, crit: 0.1 }, dur: 96 } },
    { id: 8, n: 'templo de resistencia al fuego', msg: 'Ya no tienes miedo al fuego.', sfx: 'resistfire', buff: { st: { arm: 2 }, res: 75, dur: 144 } },
    { id: 9, n: 'templo de resistencia al frío', msg: 'Ya no tienes miedo al frío.', sfx: 'resistcold', buff: { st: { arm: 2 }, res: 75, dur: 144 } },
    { id: 10, n: 'templo de resistencia a los rayos', msg: 'Ya no tienes miedo a los relámpagos.', sfx: 'resistlightning', buff: { st: { arm: 2 }, res: 75, dur: 144 } },
    { id: 11, n: 'templo de resistencia al veneno', msg: 'Ya no tienes miedo al veneno.', sfx: 'resistpoison', buff: { st: { arm: 2 }, res: 75, dur: 144 } },
    { id: 12, n: 'templo de la habilidad', msg: 'Te sientes más hábil.', sfx: 'skill', buff: { st: { dano: 0.15 }, hab: 2, dur: 96 } },
    { id: 13, n: 'templo de recarga de maná', msg: 'Recuperas rápidamente la fuerza espiritual.', sfx: 'recharge', buff: { st: { cd: 0.1 }, mana: 400, dur: 96 } },
    { id: 15, n: 'templo de la experiencia', msg: 'La experiencia es una buena maestra.', sfx: 'experience', buff: { st: { xp: 0.5 }, dur: 144 } },
    { id: 18, n: 'templo de la gema', msg: 'Una gema maravillosa...', sfx: 'gemupgrade' },
    { id: 20, n: 'templo del monstruo', msg: 'El defensor de la muerte se acerca...', sfx: 'warping' },
    { id: 21, n: 'templo de la explosión', msg: 'Un círculo de llamas...', sfx: 'exploding' },
    { id: 22, n: 'templo del veneno', msg: 'Un círculo de muerte...', sfx: 'poison' },
  ];
  for (const t of TIPOS) AUDIO_META.sfx['d2_templo_' + t.sfx] = ['sfx/d2/templo_' + t.sfx + '.ogg'];
  let L = [];
  const mayus = s => s[0].toUpperCase() + s.slice(1);
  function iniciar() {
    L = [];
    if (!G || G.mapa.fq !== 'diablo' || G.modo === 'sheeptag' || !MAPA.activo) return;
    const look = 'd2_templo' + Math.min(4, G.mapa.acto || 1), n = 7;
    ARTE.precargar([look]);
    for (let i = 0; i < n * 4 && L.length < n; i++) {
      const q = MAPA.puntoAparicion(G.p.x, G.p.y, 400 + Math.random() * 1600); if (!q) continue;
      if (L.some(t => (t.x - q[0]) ** 2 + (t.y - q[1]) ** 2 < 300 * 300)) continue;
      L.push({ x: q[0], y: q[1], look, tipo: TIPOS[Math.floor(Math.random() * TIPOS.length)], usado: false, t: 0 });
    }
  }
  function activar(T) {
    const p = G.p, d = p.d2, k = T.tipo;
    T.usado = true; T.t = 0;
    UI.anunciar(mayus(k.n), k.msg); AUDIO.sfx('d2_templo_' + k.sfx);
    G.fx.push({ tipo: 'anillo', x: T.x, y: T.y, r: 120, c: '#ffe080', t: 0.7, dur: 0.7 });
    if (k.id === 1) { curar(p.vidaMax); if (d) d.mana = d.manaMax; else if (p.ult) p.ult.carga = 1; }
    else if (k.id === 2) curar(p.vidaMax);
    else if (k.id === 3) { if (d) d.mana = d.manaMax; else if (p.ult) p.ult.carga = Math.min(1, p.ult.carga + 0.5); }
    else if (k.id === 18) { if (d && typeof D2RUNA !== 'undefined') { const g = D2RUNA.engarce(['gsv', 'gsb', 'gsg', 'gsr', 'gsw', 'gsy', 'sku'][Math.floor(Math.random() * 7)]); if (!D2OBJ.meter(g)) D2OBJ.soltarSuelo(g); else UI.anunciar(g.n, k.msg); } else G.oroPartida += 50; }
    else if (k.id === 20) { const e = G.en.filter(e => !e.jefe && !e.elite && e.vida > 0).sort((a, b) => ((a.x - T.x) ** 2 + (a.y - T.y) ** 2) - ((b.x - T.x) ** 2 + (b.y - T.y) ** 2))[0]; if (e) { e.elite = true; e.vida = e.vidaMax = e.vidaMax * 10; e.esc = 1.45; e.escS = 1.3; e.r *= 1.4; e.dano *= 1.6; e.xp *= 8; } }
    else if (k.id === 21) { cerca(T.x, T.y, 260, e => golpear(e, (80 + p.nivel * 12) * p.mDano, { crit: false, explosion: true })); G.fx.push({ tipo: 'anillo', x: T.x, y: T.y, r: 260, c: '#ff8030', t: 0.8, dur: 0.8 }); G.sacudir = 0.4; }
    else if (k.id === 22) { cerca(T.x, T.y, 260, e => { e.dot = { dps: (12 + p.nivel * 2) * p.mDano, t: 6 }; }); G.fx.push({ tipo: 'anillo', x: T.x, y: T.y, r: 260, c: '#60e040', t: 0.8, dur: 0.8 }); }
    if (k.buff) {
      p.buffs = p.buffs.filter(b => !/^templo_/.test(b.id));
      p.buffs.push({ id: 'templo_' + k.id, st: k.buff.st, t: k.buff.dur, templo: k });
      recalcular(); if (d && k.buff.hab) D2.sync();
    }
  }
  // efectos de los templos que no son números de st (los lee D2OBJ)
  function activo(campo) { const b = G && G.p && G.p.buffs.find(b => b.templo && b.templo.buff && b.templo.buff[campo]); return b ? b.templo.buff[campo] : 0; }
  let habAntes = 0;
  function revisar() {
    if (!G || !L.length) return;
    for (const T of L) { T.t += 1 / 60; if (!T.usado && (T.x - G.p.x) ** 2 + (T.y - G.p.y) ** 2 < 34 * 34) activar(T); }
    const h = activo('hab'); if (h !== habAntes) { habAntes = h; if (G.p.d2) D2.sync(); }   // al acabar el templo de la habilidad
  }
  function dibujar(x) {
    for (const T of L) {
      if (Math.abs(T.x - G.cam.x) > 900 || Math.abs(T.y - G.cam.y) > 600) continue;
      const anim = T.usado ? (T.t < 1 ? 'attack' : 'death') : 'stand';
      if (!ARTE.sprite(x, T.look, anim, T.usado ? T.t : G.t, Math.PI / 2, T.x, T.y, 1, { unaVez: T.usado })) { x.fillStyle = T.usado ? '#555' : '#e0c060'; x.fillRect(T.x - 8, T.y - 30, 16, 30); }
      if (!T.usado) {
        x.font = '9px Georgia, serif'; x.textAlign = 'center'; const tn = mayus(T.tipo.n), tw = x.measureText(tn).width + 6;
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(T.x - tw / 2, T.y - 92, tw, 12); x.fillStyle = '#e8e0c8'; x.fillText(tn, T.x, T.y - 83);
      }
    }
  }
  {
    const np = nuevaPartida; nuevaPartida = function (...a) { const r = np.apply(this, a); habAntes = 0; iniciar(); return r; };
    const ac = actualizar; actualizar = function (dt) { ac(dt); revisar(); };
  }
  return { TIPOS, iniciar, activar, activo, dibujar, get lista() { return L; }, set lista(v) { L = v || []; } };
})();
