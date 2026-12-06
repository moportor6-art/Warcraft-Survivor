'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  DIABLO II (0.13): árbol de habilidades real (1 punto por nivel, filas que se abren con el nivel,
//  requisitos y sinergias), 6 ranuras activas + 6 pasivas, atributos (5 por nivel, auto o a mano),
//  maná de verdad, cinturón con pociones (se beben solas), cadáveres (Explosión, Revivir),
//  auras, maldiciones y el HUD con el panel original (ángel, demonio y los globos de vida y maná).
// ═══════════════════════════════════════════════════════════════════════════
const D2 = (() => {
  const $ = id => document.getElementById(id);
  const es = () => G && G.p && G.p.d2;
  const lvl = id => (G.p.d2.lv[id] || 0);
  const CLASE = () => D2_CLASES[G.p.pj];
  const habsDe = pj => Object.keys(H).filter(k => H[k].d2 === pj);
  const esPas = d => !!d.pas;
  const ranuras = pj => { const r = (PERFIL.d2ranuras || {})[pj] || {}; return { act: D2_RANURAS.act + (r.act || 0), pas: D2_RANURAS.pas + (r.pas || 0) }; };
  const POCION = { vida: { n: 'Poción de vida', c: '#d02020', ico: 'invhp3' }, mana: { n: 'Poción de maná', c: '#2040e0', ico: 'invmp3' }, rejuv: { n: 'Poción de rejuvenecimiento', c: '#a020c0', ico: 'invvps' } };

  // ─── inicio de partida ───
  function iniciar(p) {
    if (!PJ[p.pj] || !PJ[p.pj].d2) { p.d2 = null; return; }
    const c = D2_CLASES[p.pj];
    p.d2 = {
      lv: { [c.inicio]: 1 }, act: [c.inicio], pas: [], pts: 0, libres: 0,
      atr: { fue: c.atr[0], des: c.atr[1], vit: c.atr[2], ene: c.atr[3] },
      auto: PERFIL.d2AtrAuto !== false, beber: PERFIL.d2Beber !== false, usos: {}, faltaMana: 0, recibido: 0,
      mana: 0, manaMax: 1, regen: 1, bebeT: 0, pulsoT: 0, corazonT: 0,
      cint: [{ t: 'vida', n: 2 }, { t: 'vida', n: 2 }, { t: 'mana', n: 2 }, { t: 'mana', n: 2 }],
    };
    D2OBJ.iniciar(p);   // (0.16) inventario, equipo inicial de la clase y cinturón por niveles
    G.cad = [];
    ARTE.precargar(['fx2_nivel', 'au_poder']);
  }
  // p.habs = lo equipado (en las ranuras), con el nivel aprendido
  function sync() {
    const p = G.p, d = p.d2, viejas = new Map(p.habs.map(h => [h.id, h]));
    const lista = d.act.concat(d.pas).filter(id => d.lv[id]);
    p.habs = lista.map(id => { const h = viejas.get(id) || { id, t: 0.3 }; h.lvl = d.lv[id] + D2OBJ.bonoNivel(id); return h; });   // (0.16) +1 a la rama por los hechizos
    recalcular();
  }

  // ─── estadísticas (las llama recalcular) ───
  function stats(st) {
    const p = G.p, d = p.d2; if (!d) return;
    D2OBJ.stats(st, d);   // (0.16) equipo y hechizos (también dan Fuerza y Destreza)
    const c = CLASE(), a = d.atr, b = { fue: c.atr[0], des: c.atr[1], vit: c.atr[2], ene: c.atr[3] }, o = Object.assign({ fue: 0, des: 0, vit: 0, ene: 0 }, d.atrObj);
    st.vida += (a.vit + o.vit - b.vit) * 3;
    st.dano += (a.fue + o.fue - b.fue) * 0.005;
    st.dproy += (a.des + o.des - b.des) * 0.006;
    st.eva += (a.des + o.des - b.des) * 0.0008;
    let regen = 0, forma = null;
    for (const id of d.act.concat(d.pas)) {
      const h = H[id], l = d.lv[id] || 0; if (!l) continue;
      if (h.t === 'aura2' && h.st) sumar(st, h.st, l);
      if (h.manaRegen) regen += h.manaRegen * l;
      if (h.forma && (!forma || l > forma.l)) forma = { look: h.forma, l };
    }
    d.manaMax = (c.mana + (a.ene + o.ene - b.ene) * 2.5 + (p.nivel - 1) * 1.5 + (d.manaObj || 0)) * (1 + (d.manaPct || 0) / 100);
    d.regen = (d.manaMax / 22 + (a.ene + o.ene - b.ene) * 0.04) * (1 + regen + (d.regenObj || 0) / 100);
    d.forma = forma ? forma.look : null;
    if (d.mana > d.manaMax) d.mana = d.manaMax;
  }
  // invocaciones más fuertes con las maestrías (esqueletos, gólem, trampas…)
  function bonoInvoc(tipo) {
    const d = G.p.d2; if (!d) return 1;
    let m = 1;
    for (const id of d.pas) { const h = H[id], l = d.lv[id] || 0; if (h.invoca) m += h.invoca * l; if (h.invocaGolem && /^golem/.test(tipo)) m += h.invocaGolem * l; if (h.trampas && INVOC[tipo] && INVOC[tipo].trampa) m += h.trampas * l; }
    if (tipo === 'hidra') m += domina('fuego') + sinergia({ sin: { bola_fuego_d2: 0.04, muro_fuego: 0.03 } });   // la Hidra sube con el fuego, como en el original
    return m;
  }
  function despuesRecalcular() {
    const p = G.p; if (!p.d2) return;
    if (p.d2.forma && !p.lookAct) p.lookAct = p.d2.forma;
  }

  // ─── daño de una habilidad de Diablo II a su nivel ───
  function domina(elem) {
    let m = 0; const d = G.p.d2;
    for (const id of d.pas) { const h = H[id]; if (h.domina && h.domina[elem]) m += h.domina[elem] * (d.lv[id] || 0); }
    return m;
  }
  function sinergia(d) {
    let m = 0; if (!d.sin || !es()) return 0;
    for (const [o, f] of Object.entries(d.sin)) m += f * lvl(o);
    return m;
  }
  function multDano(h, d) {
    let m = (1 + 0.18 * (h.lvl - 1)) * (1 + sinergia(d));
    if (d.elem && es()) m *= 1 + domina(d.elem);
    if (d.golpes) m *= 1 + 0.6 * (d.golpes - 1);
    if (es() && d.inv) { /* las invocaciones escalan en crearAliado */ }
    return m;
  }
  const coste = h => { const d = H[h.id]; return (d.mana || 0) * (1 + 0.08 * (h.lvl - 1)); };

  // efectos extra de las habilidades de Diablo (solo las claves que tiene, para no pisar las demás)
  function efe(d, e) {
    for (const k of ['debil', 'refleja', 'mal', 'miedo']) if (d[k] != null) e[k] = d[k];
    if (d.empujeN) e.empuje = d.empujeN;
    if (es()) for (const id of G.p.d2.pas) { const h = H[id]; if (h.envenena && !e.veneno) e.veneno = h.envenena * (G.p.d2.lv[id] || 0) * 0.3; }
  }

  // ─── usar: maná y tipos nuevos ───
  function puedePagar(h) { const p = G.p; if (!p.d2) return true; const ok = p.d2.mana >= coste(h); if (!ok) p.d2.faltaMana++; return ok; }
  function pagar(h) { const p = G.p; if (!p.d2) return; p.d2.mana = Math.max(0, p.d2.mana - coste(h)); p.d2.usos[h.id] = (p.d2.usos[h.id] || 0) + 1; }
  const TIPOS = { cadaver: 1, revivir: 1, embestida: 1, aura2: 1, estatico: 1 };
  function usar(h, d, dano, e) {
    const p = G.p;
    switch (d.t) {
      case 'aura2': return false;   // continuas: se aplican en actualizar
      case 'cadaver': {
        const cs = cadaveresCerca(p.x, p.y, 420, entero(val(h, 'cant')) || 1);
        if (!cs.length) return false;
        for (const c of cs) {
          const r = val(h, 'r') * p.mArea, dd = dano + c.vidaMax * 0.3;
          cerca(c.x, c.y, r, en => golpear(en, dd, { crit: false, quema: 0.3 }));
          fxSpr('fx2_cadaver', c.x, c.y, 1.2, 0.8); fxSpr('fx2_fuego_expl', c.x, c.y, Math.max(0.7, r / 70), 0.7);
          quitarCadaver(c);
        }
        AUDIO.sfx('fuego'); G.sacudir = Math.max(G.sacudir, 0.12);
        return true;
      }
      case 'revivir': {
        const n = entero(val(h, 'cant')) || 1, mios = G.al.filter(a => a.fuente === h.id).length, max = 2 + Math.floor(h.lvl / 2);
        if (mios >= max) return true;
        const cs = cadaveresCerca(p.x, p.y, 420, Math.min(n, max - mios), true);
        if (!cs.length) return false;
        for (const c of cs) {
          const a = crearAliado('revivido', c.x, c.y, d.dur || 60, h.id, h.lvl); if (!a) continue;
          const m = 1 + 0.2 * (h.lvl - 1);
          Object.assign(a, { look: c.look, vida: c.vidaMax * 2 * m, vidaMax: c.vidaMax * 2 * m, dano: c.dano * 2 * m, r: c.r, esc: c.esc, x: c.x, y: c.y });
          fxSpr('fx2_revivir', c.x, c.y, 1, 1); quitarCadaver(c);
        }
        AUDIO.sfx('invocar');
        return true;
      }
      case 'embestida': {
        const obj = masCercano(p.x, p.y, val(h, 'r'));
        if (!obj) return false;
        const ang = Math.atan2(obj.y - p.y, obj.x - p.x), l = Math.max(0, Math.hypot(obj.x - p.x, obj.y - p.y) - (obj.r || 10) - p.r);
        p.ang = ang; p.izq = Math.cos(ang) < 0;
        MAPA.mover(p, Math.cos(ang) * l, Math.sin(ang) * l, 7);
        const r = (d.area || 55) * p.mArea;
        cerca(p.x, p.y, r, en => golpear(en, dano, { aturde: d.aturde, empuje: 20, melee: true }));
        if (d.fxAl) fxSpr(d.fxAl, p.x, p.y, Math.max(0.6, r / 70), 0.6);
        G.fx.push({ tipo: 'anillo', x: p.x, y: p.y, r, c: d.c, t: 0.3, dur: 0.3 });
        AUDIO.sfx('tajo'); G.sacudir = Math.max(G.sacudir, 0.1);
        return true;
      }
      case 'estatico': {
        const r = val(h, 'r') * p.mArea;
        if (!masCercano(p.x, p.y, r)) return false;
        cerca(p.x, p.y, r, en => { const q = en.jefe ? 0.04 : d.pctVida; golpear(en, dano + en.vida * q, { crit: false, lento: 0.2, dur: 0.6 }); });
        fxSpr('fx2_estatico', p.x, p.y, r / 90, 0.6);
        AUDIO.sfx('rayo');
        return true;
      }
    }
    return false;
  }
  // después de usar cualquier habilidad: efectos al golpear, marcar proyectiles (Orbe Helado, explosiones)
  function trasUsar(h, d, n0) {
    const p = G.p;
    if (d.fxGolpe && d.t !== 'disparo') { const o = masCercano(p.x, p.y, (val(h, 'r') || 90) * 1.3); if (o) fxSpr(d.fxGolpe, o.x, o.y - 6, 1, 0.5); }
    if (d.fx && d.t === 'nova' && !FX_NOVA[h.id]) fxSpr(d.fx, p.x, p.y, 1.2, 0.7);
    if (d.fxAl && d.t !== 'embestida') fxSpr(d.fxAl, p.x, p.y, 1, 0.6);
    if (d.t === 'disparo') for (let i = n0; i < G.pr.length; i++) { const b = G.pr[i]; b.hid = h.id; if (d.esquirlas) { b.esq = Math.round(val(h, 'esquirlas')); b.esqT = 0.12; b.esqA = 0; b.vida = 2.2; } }
    if (d.aceleraAlGolpear) p.buffs.push({ id: h.id, st: { cd: d.aceleraAlGolpear * 2, vel: d.aceleraAlGolpear }, t: 2.5 });
  }

  // ─── cadáveres ───
  function alMorir(e) {
    if (es()) D2OBJ.botin(e);   // (0.16) equipo y hechizos
    if (!G.cad || e.edifMapa || e.jefe || e.critter) return;
    G.cad.push({ x: e.x, y: e.y, look: e.look, vidaMax: e.vidaMax || 30, dano: e.dano || 6, r: e.r || 10, esc: e.esc || 1, t: 12 });
    if (G.cad.length > 40) G.cad.shift();
    // pociones (como en Diablo II, las sueltan los monstruos)
    if (es()) {
      const pr = e.elite ? 0.6 : 0.035;
      if (Math.random() < pr) soltar(e.x + rnd(-8, 8), e.y + rnd(-4, 4), 'objd2', D2OBJ.tipoPocionSuelta(D2OBJ.nivelMapa()));   // (0.16) pociones por niveles
    }
  }
  function cadaveresCerca(x, y, r, n) {
    return (G.cad || []).filter(c => (c.x - x) ** 2 + (c.y - y) ** 2 < r * r).sort((a, b) => ((a.x - x) ** 2 + (a.y - y) ** 2) - ((b.x - x) ** 2 + (b.y - y) ** 2)).slice(0, n);
  }
  function quitarCadaver(c) { G.cad = G.cad.filter(o => o !== c); }

  // ─── daño recibido (Escudo de Energía, Armadura Gélida, Doncella de Hierro, Debilitar) ───
  function alRecibir(dano, fuente) {
    const p = G.p, d = p.d2; let x = dano;
    const e = fuente && fuente.e;
    if (e && e.debil && e.debil.t > 0) x *= 1 - e.debil.f;
    if (e && e.refleja && e.refleja.t > 0) golpear(e, dano * e.refleja.f, { crit: false });
    if (!d) return x;
    x = Math.max(x * 0.25, x * (1 - D2OBJ.reduccion()) - D2OBJ.reduccionPlana());   // (0.16) resistencias · (0.17) reducción de daño
    d.recibido += x;
    for (const id of d.pas) {
      const h = H[id], l = d.lv[id] || 0;
      if (h.escudoMana && d.mana > 1) { const parte = Math.min(0.8, h.escudoMana * l) * x, pago = Math.min(d.mana, parte * 1.2); d.mana -= pago; x -= pago / 1.2; }
      if (h.congelaAlGolpe && e && !e.jefe) { e.lento = { f: 0.9, t: h.congelaAlGolpe + 0.1 * l }; }
    }
    return x;
  }

  // ─── cada cuadro ───
  function actualizar(dt) {
    const p = G.p;
    for (const c of G.cad || []) c.t -= dt;
    if (G.cad) G.cad = G.cad.filter(c => c.t > 0);
    for (const e of G.en) { if (e.debil) e.debil.t -= dt; if (e.refleja) e.refleja.t -= dt; if (e.mal) { e.mal.t -= dt; if (e.mal.t <= 0) e.mal = null; } if (e.miedo > 0) e.miedo -= dt; }
    // esquirlas del Orbe Helado
    for (const b of G.pr) if (b.esq) {
      b.esqT -= dt;
      if (b.esqT <= 0) { b.esqT = 0.11; b.esqA += 2.4; for (let i = 0; i < 2; i++) { const a = b.esqA + i * Math.PI; G.pr.push({ x: b.x, y: b.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, vel: 420, dano: b.dano * 0.35, r: 4, perf: 0, reb: 0, hit: new Set(), vida: 0.45, c: '#bfe8ff', efe: { lento: 0.4, dur: 1.2, proy: true }, fx: 'm2_hielo' }); } }
    }
    // trampas que hacen estallar cadáveres (Centinela de la Muerte)
    for (const a of G.al) if (a.def.cadaveres) {
      a.cadT = (a.cadT || 1.5) - dt;
      if (a.cadT <= 0) { a.cadT = 1.8; const c = cadaveresCerca(a.x, a.y, 220, 1)[0]; if (c) { cerca(c.x, c.y, 80, en => golpear(en, a.dano * 2 + c.vidaMax * 0.25, { crit: false })); fxSpr('fx2_cadaver', c.x, c.y, 1.1, 0.7); quitarCadaver(c); } }
    }
    const d = p.d2; if (!d) return;
    d.mana = Math.min(d.manaMax, d.mana + d.regen * dt);
    // (0.13.2) en forma de lobo u oso, el Druida también golpea con sus garras (ataque físico, sin maná)
    if (d.forma) {
      d.garraT = (d.garraT || 0) - dt;
      if (d.garraT <= 0) {
        const oso = /oso/.test(d.forma), r = (oso ? 78 : 70) * p.crece, o = masCercano(p.x, p.y, r);
        if (o) {
          const l = Math.max(lvl('forma_lobo'), lvl('forma_oso_d2')), base = (oso ? 24 : 16) * (1 + 0.15 * (l - 1)) * (1 + 0.04 * lvl('licantropo'));
          d.garraT = (oso ? 0.85 : 0.5) * p.mCd;
          p.ang = Math.atan2(o.y - p.y, o.x - p.x); p.izq = Math.cos(p.ang) < 0;
          golpear(o, base * p.mDano, { melee: true, empuje: oso ? 14 : 6 });
          animar(p, 'attack', oso ? 0.6 : 0.4);
          G.fx.push({ tipo: 'tajo', x: p.x, y: p.y - 10, ang: p.ang, r: r * 0.9, c: '#e8d8c0', t: 0.16, dur: 0.16, ancho: 2.2, fino: true });
          AUDIO.sfx('tajo');
        } else d.garraT = 0.2;
      }
    }
    // auras y pasivas con pulso (Santo Choque, Huracán, Convicción)
    d.pulsoT -= dt;
    if (d.pulsoT <= 0) {
      d.pulsoT = 0.5;
      for (const h of p.habs) {
        const hd = H[h.id];
        if (hd.pulso) { const r = hd.pulso.r * p.mArea, dn = hd.pulso.dano * (1 + 0.25 * (h.lvl - 1)) * p.mDano * (1 + domina(hd.pulso.elem)); let n = 0; cerca(p.x, p.y, r, e => { if (n++ < 8) { golpear(e, dn, { crit: false }); if (Math.random() < 0.3) fxSpr('fx2_golpe_rayo', e.x, e.y - 8, 0.8, 0.4); } }); }
        if (hd.t === 'aura2') {
          const r = val(h, 'r') * p.mArea;
          if (hd.vulnera) cerca(p.x, p.y, r, e => { e.vuln = { f: Math.max(e.vuln && e.vuln.t > 0 ? e.vuln.f : 0, hd.vulnera + 0.03 * (h.lvl - 1)), t: 0.8 }; });
          if (hd.pulsoAct) { const q = hd.pulsoAct, dn = q.dano * (1 + 0.2 * (h.lvl - 1)) * p.mDano * (1 + domina(q.elem)); cerca(p.x, p.y, r, e => golpear(e, dn, { crit: false, lento: q.lento, dur: 0.6 })); }
        }
      }
      // Corazón de Lobo: mientras su espíritu viva, más daño
      if (G.al.some(a => a.tipo === 'corazon')) { const l = lvl('corazon_lobo'); p.buffs = p.buffs.filter(b => b.id !== 'corazon_lobo_aura'); p.buffs.push({ id: 'corazon_lobo_aura', st: { dano: 0.08 + 0.03 * l, crit: 0.02 }, t: 0.7 }); }
    }
    // pociones: se beben solas (vida < 35 %, maná < 20 %)
    d.bebeT -= dt;
    if (d.beber && d.bebeT <= 0 && p.vida > 0) {
      if (p.vida < p.vidaMax * 0.35) beber(d.cint.findIndex(c => c.n > 0 && c.t === 'vida') >= 0 ? d.cint.findIndex(c => c.n > 0 && c.t === 'vida') : d.cint.findIndex(c => c.n > 0 && c.t === 'rejuv'));
      else if (d.mana < d.manaMax * 0.2) beber(d.cint.findIndex(c => c.n > 0 && c.t === 'mana'));
    }
  }
  function beber(i) {
    const p = G.p, d = p.d2; if (!d || i < 0 || i == null) return false;
    const c = d.cint[i]; if (!c || !c.niv || !c.niv.length || d.bebeT > 0) return false;
    const niv = D2OBJ.beberCol(c), [cv, cm] = D2OBJ.curaDe(c.t, niv); d.bebeT = 1.1;
    if (cv) curar(p.vidaMax * cv);
    if (cm) d.mana = Math.min(d.manaMax, d.mana + d.manaMax * cm);
    D2OBJ.rellenarCinto();
    G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: POCION[c.t].c, t: 0.5, dur: 0.5 });
    AUDIO.sfx('beber') || AUDIO.sfx('luz');
    if (c.n <= 0) { c.n = 0; }
    return true;
  }
  // recoger una poción del suelo: a su columna del cinturón (máx. 4 por columna)
  function recoger(g) {   // pociones antiguas ('pocion'): ahora pasan por el inventario (0.16)
    if (!G.p.d2) { curar(G.p.vidaMax * 0.15); return; }
    if (!D2OBJ.recoger({ v: D2OBJ.pocion(g.v, g.v === 'rejuv' ? 6 : 3) })) curar(G.p.vidaMax * 0.15);
  }

  // ─── subir de nivel: 1 punto de habilidad y 5 de atributos ───
  function subirNivel() {
    const p = G.p, d = p.d2;
    d.pts++; d.libres += 5;
    if (d.auto) repartir();
    recalcular();
    d.mana = Math.min(d.manaMax, d.mana + d.manaMax * 0.3);
    fxSpr('fx2_nivel', p.x, p.y, 1, 1);
    if (AJ.autoAprender) { gastarAuto(); return false; }
    return true;
  }
  // Auto aprender: gasta los puntos; si el árbol ya está completo, cada punto es una curación (con poca vida) o recursos
  function gastarAuto() {
    const p = G.p, d = p.d2;
    while (d.pts > 0 && autoPunto()) ;
    if (d.pts > 0 && habsDe(p.pj).every(id => (d.lv[id] || 0) >= D2_MAX)) {
      while (d.pts > 0) {
        d.pts--;
        if (p.vida < p.vidaMax * 0.5) { curar(p.vidaMax * 0.5); G.fx.push({ tipo: 'brillo', x: p.x, y: p.y, c: '#80ff80', t: 0.5, dur: 0.5 }); UI.anunciar('Festín', 'Recuperas la mitad de tu vida'); }
        else { const v = 25; G.oroPartida += v; UI.anunciar('Bolsa de oro', '+' + v); }
      }
    }
  }
  function repartir() {
    // (0.13.3) reparto que se adapta a cómo juegas: si te quedas sin maná, más Energía; si recibes mucho daño, más Vitalidad;
    // si casi todo tu daño es cuerpo a cuerpo, más Fuerza; si es a distancia, más Destreza
    const p = G.p, d = p.d2, w = CLASE().reparto.slice(), k = ['fue', 'des', 'vit', 'ene'];
    if (d.faltaMana > 6) w[3] += 2 + Math.min(3, d.faltaMana / 15);
    if (d.recibido > p.vidaMax * 0.6) w[2] += 2 + Math.min(3, d.recibido / p.vidaMax);
    let melee = 0, dist = 0;
    for (const [id, n] of Object.entries(d.usos)) { const t = H[id] && H[id].t; if (t === 'tajo' || t === 'torbellino' || t === 'embestida') melee += n; else if (t === 'disparo') dist += n; }
    if (melee > dist * 1.5 && melee > 10) w[0] += 1.5; else if (dist > melee * 1.5 && dist > 10) w[1] += 1.5;
    d.faltaMana = 0; d.recibido = 0;
    const tot = w.reduce((a, b) => a + b, 0) || 1;
    while (d.libres > 0) {
      // va poniendo donde más falta según el reparto de la clase
      let mejor = 0, mv = -1e9;
      for (let i = 0; i < 4; i++) { if (!w[i]) continue; const base = CLASE().atr[i], v = w[i] / tot - (d.atr[k[i]] - base) / Math.max(1, (G.p.nivel - 1) * 5 + 1); if (v > mv) { mv = v; mejor = i; } }
      d.atr[k[mejor]]++; d.libres--;
    }
  }
  function ponerAtr(k) { const d = G.p.d2; if (!d || d.libres <= 0) return; d.atr[k]++; d.libres--; recalcular(); }

  // ¿se puede aprender (o subir) ya?
  function estado(id) {
    const p = G.p, d = p.d2, h = H[id], l = d.lv[id] || 0;
    if (l >= D2_MAX) return { ok: false, por: 'Nivel máximo' };
    if (p.nivel < D2_FILA_NV[h.fila - 1]) return { ok: false, por: 'Requiere nivel ' + D2_FILA_NV[h.fila - 1] };
    const falta = (h.req || []).filter(r => !d.lv[r]);
    if (falta.length) return { ok: false, por: 'Requiere ' + falta.map(r => H[r].n).join(', ') };
    if (d.pts <= 0) return { ok: false, por: 'Sin puntos', puede: true };
    return { ok: true };
  }
  function aprender(id) {
    const d = G.p.d2, st = estado(id); if (!st.ok) return false;
    const nuevo = !d.lv[id];
    d.lv[id] = (d.lv[id] || 0) + 1; d.pts--;
    if (nuevo) equipar(id, true);
    sync();
    AUDIO.sfx('clic');
    return true;
  }
  function equipar(id, siCabe) {
    const d = G.p.d2, h = H[id], lista = esPas(h) ? d.pas : d.act, max = ranuras(G.p.pj)[esPas(h) ? 'pas' : 'act'];
    if (!d.lv[id] || lista.includes(id)) return false;
    if (lista.length >= max) { if (siCabe) return false; return 'lleno'; }
    lista.push(id); sync(); return true;
  }
  function quitar(id) {
    const d = G.p.d2; if (d.act.length <= 1 && d.act[0] === id) return false;   // siempre queda un ataque
    d.act = d.act.filter(x => x !== id); d.pas = d.pas.filter(x => x !== id); sync(); return true;
  }
  // Auto: definitiva → llenar ranuras con lo nuevo → subir lo equipado (las de fila más alta primero) → sinergias
  function autoPunto() {
    const d = G.p.d2, todas = habsDe(G.p.pj), max = ranuras(G.p.pj);
    const ok = todas.filter(id => estado(id).ok);
    if (!ok.length) return false;
    const pesca = (f) => ok.filter(f).sort((a, b) => H[b].fila - H[a].fila || (d.lv[a] || 0) - (d.lv[b] || 0))[0];
    const eq = id => d.act.includes(id) || d.pas.includes(id);
    let id = pesca(i => H[i].ult && !d.lv[i] && (esPas(H[i]) ? d.pas.length < max.pas : d.act.length < max.act || true));
    if (id && !esPas(H[id]) && d.act.length >= max.act) { const peor = d.act.filter(x => !H[x].ult).sort((a, b) => H[a].fila - H[b].fila || d.lv[a] - d.lv[b])[0]; if (peor) quitar(peor); }
    if (!id && d.act.length < max.act) id = pesca(i => !esPas(H[i]) && !d.lv[i] && H[i].t !== 'aura2' || (H[i].t === 'aura2' && !d.lv[i] && d.act.length < max.act - 1));
    if (!id && d.pas.length < max.pas) id = pesca(i => esPas(H[i]) && !d.lv[i]);
    // (0.13.3) entre lo equipado, sube primero lo que de verdad usas (más lanzamientos) y sus sinergias
    if (!id) { const usadas = ok.filter(i => eq(i) && !esPas(H[i]) && (d.usos[i] || 0) > 0).sort((a, b) => (d.usos[b] || 0) - (d.usos[a] || 0)); id = usadas[0]; }
    if (!id) { const top = Object.entries(d.usos).sort((a, b) => b[1] - a[1])[0]; if (top && H[top[0]] && H[top[0]].sin) id = ok.find(i => H[top[0]].sin[i]); }
    if (!id) id = pesca(i => eq(i) && !esPas(H[i]) && (H[i].ult || H[i].fila >= 3));
    if (!id) id = pesca(i => eq(i));
    if (!id) id = pesca(i => Object.values(H).some(o => o.sin && o.sin[i] && eq(Object.keys(H).find(k => H[k] === o))));
    if (!id) id = ok[0];
    return aprender(id);
  }

  // ─── dibujo: auras a los pies, estados encima y maldiciones sobre los enemigos ───
  function dibujarDebajo(x) {
    const p = G.p; if (!p.d2) return;
    let n = 0;
    for (const h of p.habs) { const d = H[h.id]; if (d.aura && d.ov && n < 2) { ARTE.sprite(x, d.ov, 'stand', G.t + n * 0.37, Math.PI / 2, p.x, p.y + 2, 2.2 * (p.crece || 1), { alfa: 0.95 }); n++; } }   // (0.13.2) auras más grandes, como en el original
  }
  function dibujarEncima(x) {
    const p = G.p;
    D2OBJ.etiquetas(x);   // (0.16) nombres del botín
    for (const e of G.en) if (e.mal && e.vida > 0) ARTE.sprite(x, e.mal.look, 'stand', G.t + (e.x % 3), Math.PI / 2, e.x, e.y - (e.r || 10) * 3.4, 1.1, { alfa: 0.9 });
    if (!p.d2) return;
    for (const h of p.habs) { const d = H[h.id]; if (!d.aura && d.ov && d.t === 'pasiva') ARTE.sprite(x, d.ov, 'stand', G.t, Math.PI / 2, p.x, p.y + 2, 1.3, { alfa: 0.55 }); }
    for (const b of p.buffs) { const d = H[b.id]; if (d && d.ov && d.d2) ARTE.sprite(x, d.ov, 'stand', G.t, Math.PI / 2, p.x, p.y + 2, 1.4, { alfa: 0.85 }); }
  }
  function dibujarGema(x, g) {
    if (g.tipo === 'objd2') { D2OBJ.dibujarSuelo(x, g); return true; }
    if (g.tipo !== 'pocion') return false;
    const im = img('assets/ui/d2/' + POCION[g.v].ico + '.webp'), b = Math.sin(G.t * 4 + g.x) * 1.5;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(g.x, g.y + 7, 6, 2.5, 0, 0, 6.283); x.fill();
    if (im) x.drawImage(im, g.x - 7, g.y - 10 + b, 14, 14);
    else { x.fillStyle = POCION[g.v].c; x.beginPath(); x.arc(g.x, g.y + b, 5, 0, 6.283); x.fill(); }
    return true;
  }

  // ─── HUD con el panel original de Diablo II ───
  const imgs = new Map();
  function img(f) { let im = imgs.get(f); if (!im) { im = new Image(); im.src = f; imgs.set(f, im); } return im.complete && im.naturalWidth ? im : null; }
  let zonas = [];
  function hud(x) {
    // (0.13.3) el panel original de Diablo II en sus proporciones reales (672×104: ángel, piezas centrales, demonio),
    // escalado sin deformar y centrado; cada cosa en su sitio: globos, experiencia, pasivas, cinturón, minipanel y botones de nivel.
    const p = G.p, d = p.d2; if (!d) return false;
    zonas = [];
    const sa = Math.max(window.SA_L || 0, 10), sr = Math.max(window.SA_R || 0, 10), sb = Math.max(window.SA_B || 0, 8);
    const k = clamp(Math.min((VW - sa - sr) / 672, (VH - sb) * 0.25 / 104), 0.55, 1.7);
    const W = 672 * k, Hh = 104 * k, x0 = Math.round(sa + (VW - sa - sr - W) / 2), y0 = Math.round(VH - sb - Hh);
    const P = (nx, ny) => [x0 + nx * k, y0 + ny * k];   // coordenadas nativas del panel → pantalla
    HUDE.ini(x, 'd2_panel', 'Panel de Diablo II', [x0, y0 - 40 * k, W, Hh + 40 * k]);
    const pan = img('assets/ui/d2/panel672.webp');
    if (pan) { x.imageSmoothingEnabled = k < 1; x.drawImage(pan, x0, y0, W, Hh); x.imageSmoothingEnabled = true; }
    else { x.fillStyle = 'rgba(20,16,12,.85)'; x.fillRect(x0, y0 + 49 * k, W, 55 * k); }
    // globos de vida y maná (se llenan desde abajo) y su vidrio
    const globo = (nx, frac, im, vidrio) => {
      const [gx, gy] = P(nx, 18), s = 80 * k;
      if (im) { x.save(); x.beginPath(); x.rect(gx, gy + s * (1 - frac), s, s * frac); x.clip(); x.drawImage(im, gx, gy, s, s); x.restore(); }
      if (vidrio) x.drawImage(vidrio, gx - k, gy - 5 * k, 82 * k, 88 * k);
    };
    globo(30, clamp(p.vida / p.vidaMax, 0, 1), img('assets/ui/d2/globo_vida.webp'), img('assets/ui/d2/vidrio_izq.webp'));
    globo(562, clamp(d.mana / d.manaMax, 0, 1), img('assets/ui/d2/globo_mana.webp'), img('assets/ui/d2/vidrio_der.webp'));
    x.lineJoin = 'round'; x.miterLimit = 2;   // (0.17) sin picos en los contornos del texto
    x.font = 'bold ' + Math.round(11 * Math.max(1, k)) + 'px FrizQT, sans-serif'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = '#000'; x.fillStyle = '#fff';
    const tv = Math.round(Math.max(0, p.vida)) + '/' + Math.round(p.vidaMax), tm = Math.round(d.mana) + '/' + Math.round(d.manaMax);
    let [tx, ty] = P(70, 12); x.strokeText(tv, tx, ty); x.fillText(tv, tx, ty);
    [tx, ty] = P(602, 12); x.strokeText(tm, tx, ty); x.fillText(tm, tx, ty);
    // experiencia: la barra fina de la izquierda
    const [ex, ey] = P(127, 63);
    x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(ex, ey, 121 * k, 4 * k);
    x.fillStyle = '#d8c070'; x.fillRect(ex, ey, 121 * k * clamp(p.xp / p.xpSig, 0, 1), 4 * k);
    // nivel del personaje sobre la barra de la derecha
    // (0.17) dentro de los dos recuadros del original: «Nv» a la izquierda y el número a la derecha (antes pisaba la barrita y se deformaba)
    x.lineWidth = 2; x.fillStyle = '#e8d8a0';
    x.font = 'bold ' + Math.round(7 * Math.max(1, k)) + 'px FrizQT, sans-serif'; [tx, ty] = P(525.5, 86); x.strokeText('Nv', tx, ty); x.fillText('Nv', tx, ty);
    const tn = String(p.nivel); x.font = 'bold ' + Math.round((tn.length > 2 ? 7 : 9) * Math.max(1, k)) + 'px FrizQT, sans-serif'; [tx, ty] = P(544, 87); x.strokeText(tn, tx, ty); x.fillText(tn, tx, ty);
    x.lineWidth = 3;
    // pasivas: en la caja alargada
    const ranu = ranuras(p.pj), ps = 16 * k;
    for (let i = 0; i < Math.min(ranu.pas, 6); i++) {
      const id = d.pas[i], [qx, qy] = P(147 + i * 17, 77);
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(qx, qy, ps, ps);
      if (id) { const im = ICO.img('hab', id); if (im) x.drawImage(im, qx, qy, ps, ps); }
    }
    // cinturón: los 4 huecos centrales
    const cajas = [[292, 64, 30], [325, 64, 30], [357, 64, 29], [387, 64, 30]];
    cajas.forEach(([nx, ny, nw], i) => {
      const c = d.cint[i], [bx, by] = P(nx, ny), bw = nw * k, bh = 31 * k;
      if (c.n > 0) {
        const im = img('assets/ui/d2/obj/' + D2_POCIONES[D2OBJ.codPocion(c.t, Math.max(...c.niv))].ico + '.webp'); if (im) x.drawImage(im, bx + bw * 0.08, by + bh * 0.08, bw * 0.84, bh * 0.84);
        x.font = 'bold ' + Math.round(10 * Math.max(1, k)) + 'px FrizQT, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#fff';
        x.strokeText(c.n, bx + bw - 2, by + bh - 2); x.fillText(c.n, bx + bw - 2, by + bh - 2);
      }
      x.font = Math.round(8 * Math.max(1, k)) + 'px FrizQT, sans-serif'; x.textAlign = 'left'; x.fillStyle = '#c8b070'; x.fillText(i + 1, bx + 2, by + 8 * k);
      zonas.push({ x: bx, y: by, w: bw, h: bh, f: () => beber(i) });
    });
    // minipanel original en su ventana: Personaje, Inventario, Árbol, Menú
    { const [wx, wy] = P(427, 56); x.fillStyle = 'rgba(8,6,4,.92)'; x.fillRect(wx, wy, 83 * k, 48 * k); }
    [['mp_pj', () => abrirStats()], ['mp_inv', () => abrirInv()], ['mp_arbol', () => abrirArbol(false)], ['mp_menu', () => UI.botonPausa()]].forEach(([f, fn], i) => {
      const [bx, by] = P(429 + i * 20.5, 70), s = 19 * k, im = img('assets/ui/d2/' + f + '.webp');
      if (im) { x.imageSmoothingEnabled = false; x.drawImage(im, bx, by, s, s); x.imageSmoothingEnabled = true; }
      zonas.push({ x: bx, y: by, w: s, h: s, f: fn });
    });
    // el broche central también abre el árbol
    const [cxb, cyb] = P(262, 64); zonas.push({ x: cxb, y: cyb, w: 20 * k, h: 31 * k, f: () => abrirArbol(false) });
    // botones de nivel como en el original: atributos (izquierda) y habilidades (derecha), sobre el panel
    const lv = img('assets/ui/d2/nivel.webp'), bt = 28 * k;
    const boton = (nx, txt, fn, activo) => {
      const [bx, by] = P(nx, 18);
      x.globalAlpha = activo ? 0.75 + 0.25 * Math.sin(G.t * 5) : 0.85;
      if (lv) x.drawImage(lv, bx, by, bt, bt); else { x.fillStyle = '#5a3020'; x.fillRect(bx, by, bt, bt); }
      x.globalAlpha = 1; x.font = 'bold ' + Math.round(10 * Math.max(1, k)) + 'px FrizQT, sans-serif'; x.textAlign = 'center'; x.fillStyle = activo ? '#ffe060' : '#d0c0a0';
      x.strokeText(txt, bx + bt / 2, by - 3); x.fillText(txt, bx + bt / 2, by - 3);
      zonas.push({ x: bx, y: by - 12, w: bt, h: bt + 12, f: fn });
    };
    if (d.libres > 0 && !d.auto) boton(122, '+' + d.libres, () => abrirStats(), true);
    boton(522, d.pts > 0 ? '+' + d.pts : 'Árbol', () => abrirArbol(false), d.pts > 0);
    HUDE.fin(x);
    // fila de accesos: las 6 activas (con recarga, maná y nivel), sobre el centro del panel
    const ic = Math.round(Math.max(24, 28 * k)), n = ranu.act, fw = n * (ic + 3) - 3;
    const rx = Math.round(x0 + W / 2 - fw / 2), ry = Math.round(y0 + 16 * k - ic * 0.15);
    HUDE.ini(x, 'd2_habs', 'Habilidades activas', [rx - 3, ry - 3, fw + 6, ic + 6]);
    x.fillStyle = 'rgba(10,8,4,.55)'; x.fillRect(rx - 3, ry - 3, fw + 6, ic + 6);
    for (let i = 0; i < n; i++) {
      const id = d.act[i], h = id && p.habs.find(o => o.id === id), ix = rx + i * (ic + 3);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(ix, ry, ic, ic);
      if (h) {
        const im = ICO.img('hab', id); if (im) x.drawImage(im, ix, ry, ic, ic);
        const hd = H[id], cd = hd.t === 'aura2' || hd.t === 'orbita' ? 0 : clamp(h.t / Math.max(0.01, val(h, 'cd') * p.mCd), 0, 1);
        if (cd > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(ix, ry, ic, ic * cd); }
        if (coste(h) > d.mana) { x.fillStyle = 'rgba(30,40,160,.45)'; x.fillRect(ix, ry, ic, ic); }
        x.font = 'bold 10px FrizQT, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#ffe070'; x.strokeText(h.lvl, ix + ic - 2, ry + ic - 2); x.fillText(h.lvl, ix + ic - 2, ry + ic - 2);
      }
      x.strokeStyle = '#8a7444'; x.lineWidth = 1; x.strokeRect(ix + 0.5, ry + 0.5, ic - 1, ic - 1);
    }
    HUDE.fin(x);
    return true;
  }
  function tocar(sx, sy) {
    if (!es() || G.pausa || G.fin) return false;
    if (HUDE.editando()) return false;
    const [px, py] = HUDE.punto('d2_panel', sx, sy);   // el panel puede estar movido o escalado en el editor de HUD
    for (const z of zonas) if (px >= z.x - 3 && px <= z.x + z.w + 3 && py >= z.y - 3 && py <= z.y + z.h + 3) { z.f(); return true; }
    return false;
  }

  // ─── Árbol de habilidades (ventana) ───
  let arbolTab = 0, arbolSel = null, desdePausa = false, porNivel = false;
  function abrirArbol(nivel) {
    if (!es()) return;
    porNivel = !!nivel; desdePausa = G.modal === 'pausa';
    if (desdePausa) UI.cerrarModal('pausa');
    const d = G.p.d2;
    if (arbolSel == null || H[arbolSel].d2 !== G.p.pj) arbolSel = d.act[0];
    arbolTab = H[arbolSel] ? H[arbolSel].ar : 0;
    pintarArbol();
    UI.modal('d2arbol');
  }
  function cerrarArbol() {
    UI.cerrarModal('d2arbol');
    if (desdePausa) UI.botonPausa();
  }
  function textoValores(id, l) {
    const d = H[id]; if (!l) l = 1;
    const h = { id, lvl: l }, p = G.p, out = [];
    if (d.dano > 1) out.push('Daño ' + Math.round(val(h, 'dano') * p.mDano));
    if (d.cant && d.t !== 'area') out.push((d.t === 'invocar' ? 'Invoca ' : 'Proyectiles ') + Math.max(1, Math.floor(val(h, 'cant'))));
    if (d.t === 'area' && d.olas) out.push('Oleadas ' + Math.floor(val(h, 'olas')));
    if (d.r && d.t !== 'tajo') out.push('Radio ' + Math.round(val(h, 'r')));
    if (d.cd) out.push('Recarga ' + val(h, 'cd').toFixed(1) + ' s');
    if (d.dur && d.t === 'buff') out.push('Dura ' + Math.round(val(h, 'dur')) + ' s');
    if (d.st && (d.t === 'pasiva' || d.t === 'aura2' || d.t === 'buff')) {
      const N = { vida: ['Vida', 1, ''], arm: ['Armadura', 1, ''], dano: ['Daño', 100, '%'], vel: ['Velocidad', 100, '%'], cd: ['Recarga', -100, '%'], crit: ['Crítico', 100, '%'], critM: ['Daño crítico', 100, '%'], eva: ['Esquiva', 100, '%'], regen: ['Regeneración', 1, '/s'], bloq: ['Bloqueo', 100, '%'], iman: ['Alcance', 100, '%'], perf: ['Atraviesa', 100, '%'], dproy: ['Daño a distancia', 100, '%'], quemaP: ['Quemadura', 100, '%'], hend: ['Hendir', 100, '%'], oro: ['Oro', 100, '%'], suerte: ['Suerte', 100, '%'], espinas: ['Espinas', 100, '%'], atur: ['Aturdir', 100, '%'] };
      const m = d.t === 'buff' ? 1 : l;
      for (const [k, v] of Object.entries(d.st)) if (N[k]) out.push(N[k][0] + ' ' + (N[k][1] < 0 ? '-' : '+') + Math.round(Math.abs(v * N[k][1] * m) * 10) / 10 + N[k][2]);
    }
    if (d.manaRegen) out.push('Regeneración de maná +' + Math.round(d.manaRegen * l * 100) + '%');
    if (d.domina) for (const [e, v] of Object.entries(d.domina)) out.push('Daño de ' + e + ' +' + Math.round(v * l * 100) + '%');
    if (d.escudoMana) out.push('Absorbe ' + Math.round(Math.min(0.8, d.escudoMana * l) * 100) + '% del daño con maná');
    if (d.mana) out.push('Maná ' + coste(h).toFixed(1));
    return out.join(' · ');
  }
  function pintarArbol() {
    const p = G.p, d = p.d2, c = CLASE(), pj = p.pj, ranu = ranuras(pj);
    const eq = new Set(d.act.concat(d.pas));
    $('d2a-t').textContent = c.n + ' · Nivel ' + p.nivel;
    $('d2a-pts').innerHTML = d.pts > 0 ? `<b>${d.pts}</b> ${d.pts === 1 ? 'punto' : 'puntos'} de habilidad` : 'Sin puntos: sube de nivel para ganar más';
    const tabs = $('d2a-tabs'); tabs.innerHTML = '';
    c.arboles.forEach((n, i) => { const b = document.createElement('button'); b.className = 'pestana' + (i === arbolTab ? ' sel' : ''); const pts = habsDe(pj).filter(id => H[id].ar === i).reduce((s, id) => s + (d.lv[id] || 0), 0); b.innerHTML = n + `<small>${pts}</small>`; b.onclick = () => { arbolTab = i; AUDIO.sfx('clic'); pintarArbol(); }; tabs.appendChild(b); });
    // rejilla: 5 filas (niveles 1, 4, 8, 13, 18) × hasta 3 columnas
    const g = $('d2a-rejilla'); g.innerHTML = '';
    const ids = habsDe(pj).filter(id => H[id].ar === arbolTab);
    const col = {}; const usadas = {};
    for (const id of ids) { const f = H[id].fila; usadas[f] = (usadas[f] || 0); col[id] = usadas[f]++; }
    // sinergias con lo equipado: se marcan
    const sinCon = id => { const r = []; const hd = H[id]; for (const o of eq) { if (o === id) continue; const od = H[o]; if (hd.sin && hd.sin[o]) r.push(H[o].n); else if (od.sin && od.sin[id]) r.push(H[o].n); } return r; };
    for (let f = 1; f <= 5; f++) {
      const fila = document.createElement('div'); fila.className = 'd2a-fila' + (p.nivel < D2_FILA_NV[f - 1] ? ' cerrada' : '');
      fila.innerHTML = `<span class="d2a-nv">${D2_FILA_NV[f - 1]}</span>`;
      const de = ids.filter(id => H[id].fila === f);
      for (let k = 0; k < 3; k++) {
        const id = de.find(i => col[i] === k);
        const cel = document.createElement('button');
        if (!id) { cel.className = 'd2a-cel vacia'; fila.appendChild(cel); continue; }
        const hd = H[id], l = d.lv[id] || 0, st = estado(id), sin = sinCon(id);
        cel.className = 'd2a-cel' + (l ? ' aprendida' : '') + (st.ok ? ' puede' : '') + (eq.has(id) ? ' equipada' : '') + (sin.length ? ' sinergia' : '') + (id === arbolSel ? ' sel' : '') + (hd.ult ? ' ult' : '') + (esPas(hd) ? ' pas' : '');
        cel.innerHTML = `${ICO.html('hab', id, hd.ico)}<b>${l || ''}</b>${eq.has(id) ? '<i>✓</i>' : ''}`;
        cel.title = hd.n;
        cel.onclick = () => { arbolSel = id; AUDIO.sfx('clic'); pintarArbol(); };
        fila.appendChild(cel);
      }
      g.appendChild(fila);
    }
    // detalle
    const id = arbolSel, hd = H[id], l = d.lv[id] || 0, st = estado(id), sin = sinCon(id);
    const sinTxt = hd.sin ? Object.entries(hd.sin).map(([o, v]) => `<span class="${d.lv[o] ? 'si' : ''}">${H[o].n} +${Math.round(v * 100)}%/punto${d.lv[o] ? ' (' + d.lv[o] + ')' : ''}</span>`).join('') : '';
    const recibe = habsDe(pj).filter(o => H[o].sin && H[o].sin[id]).map(o => `<span class="${eq.has(o) ? 'si' : ''}">${H[o].n}</span>`).join('');
    $('d2a-det').innerHTML = `<div class="d2a-cab">${ICO.html('hab', id, hd.ico)}<div><b>${hd.n}</b>${hd.ult ? ' <span class="ult">★ Definitiva</span>' : ''}<small>${esPas(hd) ? (hd.aura ? 'Aura · ranura pasiva' : 'Pasiva') : hd.t === 'aura2' ? 'Aura activa' : 'Activa'} · ${c.arboles[hd.ar]} · Nivel ${l}/${D2_MAX}</small></div></div>
      <p>${hd.d}</p>
      ${l ? `<div class="d2a-val">Ahora: ${textoValores(id, l)}</div>` : ''}
      ${l < D2_MAX ? `<div class="d2a-val sig">${l ? 'Siguiente' : 'Nivel 1'}: ${textoValores(id, l + 1)}</div>` : ''}
      ${sinTxt ? `<div class="d2a-sin"><b>Sinergias</b> (le suben el daño): ${sinTxt}</div>` : ''}
      ${recibe ? `<div class="d2a-sin"><b>Potencia a</b>: ${recibe}</div>` : ''}
      ${sin.length ? `<div class="d2a-match">✦ Hace sinergia con lo que llevas equipado: ${sin.join(', ')}</div>` : ''}
      ${!st.ok && st.por !== 'Sin puntos' ? `<div class="d2a-req">${st.por}</div>` : ''}`;
    const bs = $('d2a-bot'); bs.innerHTML = '';
    const boton = (t, cls, fn, off) => { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = t; b.disabled = !!off; b.onclick = fn; bs.appendChild(b); };
    boton(l ? '+1 punto' : 'Aprender', '', () => { if (aprender(id)) pintarArbol(); }, !st.ok);
    if (l) {
      if (eq.has(id)) boton('Quitar de la ranura', 'gris', () => { quitar(id); AUDIO.sfx('clic'); pintarArbol(); });
      else boton('Equipar', 'gris', () => { const r = equipar(id); if (r === 'lleno') UI.anunciar('Ranuras llenas', 'Quita otra ' + (esPas(hd) ? 'pasiva' : 'activa') + ' tocándola abajo'); AUDIO.sfx('clic'); pintarArbol(); });
    }
    // ranuras
    const rr = $('d2a-ranuras'); rr.innerHTML = '';
    const fila = (lista, max, pas) => {
      const w = document.createElement('div'); w.className = 'd2a-rfila'; w.innerHTML = `<small>${pas ? 'Pasivas' : 'Activas'} ${lista.length}/${max}</small>`;
      for (let i = 0; i < max; i++) {
        const o = lista[i], b = document.createElement('button'); b.className = 'd2a-r' + (o ? '' : ' vacia') + (o === arbolSel ? ' sel' : '');
        b.innerHTML = o ? ICO.html('hab', o, H[o].ico) + `<b>${d.lv[o]}</b>` : '';
        if (o) b.onclick = () => { arbolSel = o; arbolTab = H[o].ar; AUDIO.sfx('clic'); pintarArbol(); };
        w.appendChild(b);
      }
      rr.appendChild(w);
    };
    fila(d.act, ranu.act, false); fila(d.pas, ranu.pas, true);
    $('d2a-auto').textContent = 'Auto' + (d.pts > 1 ? ' (' + d.pts + ')' : '');
    $('d2a-auto').disabled = d.pts <= 0;
    $('d2a-siempre').classList.toggle('sel', !!AJ.autoAprender); $('d2a-siempre').textContent = AJ.autoAprender ? '✔ Auto aprender: activado' : '✖ Auto aprender: desactivado';
  }

  // ─── Inventario ───
  function abrirInv() {
    if (!es()) return;
    desdePausa = G.modal === 'pausa'; if (desdePausa) UI.cerrarModal('pausa');
    pintarInv(); UI.modal('d2inv');
  }
  function pintarInv() { D2OBJ.pintar(); }   // (0.16) inventario completo: js/diablo-objetos.js
  // ─── Atributos (ventana) ───
  function abrirStats() {
    if (!es()) return;
    desdePausa = G.modal === 'pausa';
    if (desdePausa) UI.cerrarModal('pausa');
    pintarStats(); UI.modal('d2stats');
  }
  function pintarStats() {
    const p = G.p, d = p.d2, s = p.st;
    $('d2s-t').textContent = CLASE().n + ' · Nivel ' + p.nivel;
    $('d2s-libres').innerHTML = d.libres > 0 ? `<b>${d.libres}</b> puntos por repartir` : 'Todos los puntos repartidos';
    const l = $('d2s-lista'); l.innerHTML = '';
    for (const [k, n, t] of D2_ATR) {
      const f = document.createElement('div'); f.className = 'd2s-atr';
      f.innerHTML = `<div><b>${n}</b><small>${t}</small></div><span>${d.atr[k]}</span>`;
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = '+'; b.disabled = d.libres <= 0 || d.auto;
      b.onclick = () => { ponerAtr(k); AUDIO.sfx('clic'); pintarStats(); };
      f.appendChild(b); l.appendChild(f);
    }
    $('d2s-info').innerHTML = `❤ Vida ${Math.round(p.vidaMax)} · 💧 Maná ${Math.round(d.manaMax)} (+${d.regen.toFixed(1)}/s) · 🛡 ${p.arm.toFixed(1)} · 🗡 +${Math.round(s.dano * 100)}% · ➹ +${Math.round(s.dproy * 100)}% · ↝ ${Math.round(Math.min(0.6, s.eva) * 100)}%`;
    $('d2s-auto').classList.toggle('sel', d.auto); $('d2s-manual').classList.toggle('sel', !d.auto); $('d2s-auto').textContent = d.auto ? '✔ Auto' : 'Auto'; $('d2s-manual').textContent = !d.auto ? '✔ Manual' : 'Manual';
    $('d2s-beber').classList.toggle('sel', d.beber); $('d2s-beber').textContent = d.beber ? '✔ Beber pociones solo' : '✖ Beber pociones solo';
  }
  function cerrarStats() { UI.cerrarModal('d2stats'); if (desdePausa) UI.botonPausa(); }

  // ─── ventanas (se crean una vez) ───
  function crearVentanas() {
    if ($('d2arbol')) return;
    const div = document.createElement('div');
    div.innerHTML = `
    <div class="pantalla modal d2" id="d2arbol"><div class="caja ancha d2caja">
      <h2 id="d2a-t"></h2><div id="d2a-pts" class="d2a-pts"></div>
      <div class="pestanas" id="d2a-tabs"></div>
      <div class="d2a-cuerpo"><div id="d2a-rejilla" class="d2a-rejilla"></div><div class="d2a-lado"><div id="d2a-det" class="d2a-det"></div><div id="d2a-bot" class="botones"></div></div></div>
      <div id="d2a-ranuras" class="d2a-ranuras"></div>
      <div class="botones"><button class="btn" id="d2a-auto">Auto</button><button class="btn gris" id="d2a-siempre" title="Gasta los puntos solo al subir de nivel">Auto siempre</button><button class="btn gris" id="d2a-atr">Atributos</button><button class="btn rojo" id="d2a-cerrar">Continuar</button></div>
    </div></div>
    <div class="pantalla modal d2" id="d2inv"><div class="caja d2caja">
      <h2>Inventario</h2>
      <div class="d2o-cuerpo">
        <div class="d2o-equipo" id="d2o-equipo"></div>
        <div class="d2o-der"><div class="d2o-rejilla" id="d2o-rejilla"></div><div class="d2o-det" id="d2o-det"></div><div class="botones" id="d2o-bot"></div></div>
      </div>
      <div class="d2o-cint"><span>Cinturón</span><div id="d2i-cint" class="d2i-cint"></div></div>
      <div class="botones"><button class="btn" id="d2o-cubo" style="display:none">Cubo Horádrico</button><button class="btn" id="d2o-mejor">Equipar lo mejor</button><button class="btn gris" id="d2i-beber"></button><button class="btn rojo" id="d2i-cerrar">Continuar</button></div>
    </div></div>
    <div class="pantalla modal d2" id="d2stats"><div class="caja d2caja">
      <h2 id="d2s-t"></h2><div id="d2s-libres" class="d2a-pts"></div>
      <div class="botones"><button class="btn gris" id="d2s-auto">Auto</button><button class="btn gris" id="d2s-manual">Manual</button><button class="btn gris" id="d2s-beber">Beber pociones solo</button></div>
      <div id="d2s-lista" class="d2s-lista"></div><div id="d2s-info" class="nota"></div>
      <div class="botones"><button class="btn gris" id="d2s-arbol">Árbol</button><button class="btn rojo" id="d2s-cerrar">Continuar</button></div>
    </div></div>`;
    while (div.firstElementChild) document.body.appendChild(div.firstElementChild);
    $('d2a-cerrar').onclick = cerrarArbol;
    $('d2a-auto').onclick = () => { if (autoPunto()) pintarArbol(); };
    $('d2a-siempre').onclick = () => { AJ.autoAprender = !AJ.autoAprender; guardarAjustes(); if (AJ.autoAprender) gastarAuto(); AUDIO.sfx('clic'); pintarArbol(); };
    $('d2a-atr').onclick = () => { UI.cerrarModal('d2arbol'); const dp = desdePausa; pintarStats(); UI.modal('d2stats'); desdePausa = dp; };
    $('d2s-cerrar').onclick = cerrarStats;
    $('d2o-cubo').onclick = () => D2RUNA.abrirCubo();   // (0.19)
    $('d2i-cerrar').onclick = () => { UI.cerrarModal('d2inv'); if (desdePausa) UI.botonPausa(); };
    $('d2i-beber').onclick = () => { const d = G.p.d2; d.beber = !d.beber; PERFIL.d2Beber = d.beber; guardarPerfil(); AUDIO.sfx('clic'); pintarInv(); };
    $('d2s-arbol').onclick = () => { UI.cerrarModal('d2stats'); const dp = desdePausa; pintarArbol(); UI.modal('d2arbol'); desdePausa = dp; };
    $('d2s-auto').onclick = () => { const d = G.p.d2; d.auto = true; PERFIL.d2AtrAuto = true; guardarPerfil(); repartir(); recalcular(); AUDIO.sfx('clic'); pintarStats(); };
    $('d2s-manual').onclick = () => { const d = G.p.d2; d.auto = false; PERFIL.d2AtrAuto = false; guardarPerfil(); AUDIO.sfx('clic'); pintarStats(); };
    $('d2s-beber').onclick = () => { const d = G.p.d2; d.beber = !d.beber; PERFIL.d2Beber = d.beber; guardarPerfil(); AUDIO.sfx('clic'); pintarStats(); };
  }
  // botones de la pausa (solo con una clase de Diablo)
  function pausa() {
    const bs = document.querySelector('#pausa .botones');
    let a = $('pausa-d2arbol'), s = $('pausa-d2stats');
    if (!a) {
      a = document.createElement('button'); a.className = 'btn'; a.id = 'pausa-d2arbol'; a.textContent = 'Árbol de habilidades'; a.onclick = () => abrirArbol(false);
      s = document.createElement('button'); s.className = 'btn'; s.id = 'pausa-d2stats'; s.textContent = 'Atributos'; s.onclick = () => abrirStats();
      bs.insertBefore(s, bs.firstChild); bs.insertBefore(a, bs.firstChild);
    }
    a.style.display = s.style.display = es() ? '' : 'none';
  }
  if (document.readyState !== 'loading') crearVentanas(); else document.addEventListener('DOMContentLoaded', crearVentanas);

  return { bonoInvoc, iniciar, sync, stats, despuesRecalcular, multDano, efe, puedePagar, pagar, TIPOS, usar, trasUsar, alMorir, alRecibir, actualizar, beber, recoger, subirNivel,
    aprender, equipar, quitar, autoPunto, estado, dibujarDebajo, dibujarEncima, dibujarGema, hud, tocar, abrirArbol, abrirStats, abrirInv, pausa, coste, ranuras, POCION };
})();
