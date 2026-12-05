'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  MISIONES (mapas de StarCraft): objetivos además de sobrevivir.
//  destruir · proteger · escapar · recolectar · escolta · matar
// ═══════════════════════════════════════════════════════════════════════════
const MISION = (() => {
  // Distancias por el suelo desde un punto (BFS en celdas de 24 px): para elegir sitios alcanzables y guiar al escoltado
  const C = 24;
  function campo(x, y) {
    const lim = MAPA.limites(); if (!lim) return null;
    const w = Math.ceil(lim[2] / C), h = Math.ceil(lim[3] / C);
    const d = new Int32Array(w * h).fill(-1), cola = new Int32Array(w * h);
    const sx = Math.floor(x / C), sy = Math.floor(y / C);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;
    const libre = (i, j) => MAPA.alcanzable((i + 0.5) * C, (j + 0.5) * C);
    let a = 0, b = 0; d[sy * w + sx] = 0; cola[b++] = sy * w + sx;
    while (a < b) {
      const c = cola[a++], i = c % w, j = (c / w) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
        const k = nj * w + ni; if (d[k] >= 0 || !libre(ni, nj)) continue;
        d[k] = d[c] + 1; cola[b++] = k;
      }
    }
    return { d, w, h };
  }
  // Un punto alcanzable a una distancia (por el suelo) entre min y max, lejos de otros puntos
  function puntoLejano(cp, min, max, evitar) {
    const cand = [];
    for (let k = 0; k < cp.d.length; k++) { const v = cp.d[k] * C; if (v >= min && v <= max) cand.push(k); }
    if (!cand.length) { let mk = 0; for (let k = 0; k < cp.d.length; k++) if (cp.d[k] > cp.d[mk]) mk = k; cand.push(mk); }
    let mejor = null, md = -1;
    for (let n = 0; n < 40; n++) {
      const k = cand[(Math.random() * cand.length) | 0], x = (k % cp.w + 0.5) * C, y = (((k / cp.w) | 0) + 0.5) * C;
      if (!MAPA.libre(x, y, 22)) continue;
      const sep = (evitar || []).reduce((m, o) => Math.min(m, Math.hypot(o.x - x, o.y - y)), 1e9);
      if (sep > md) { md = sep; mejor = [x, y]; }
    }
    if (!mejor) { const k = cand[0]; mejor = [(k % cp.w + 0.5) * C, (((k / cp.w) | 0) + 0.5) * C]; }
    return mejor;
  }

  function iniciar() {
    const m = G.mapa.obj;
    G.obj = null;
    if (!m || G.modo !== 'normal' || !MAPA.activo) return;
    const p = G.p, mult = G.mapa.mult * (G.difM || 1);
    const o = G.obj = { t: m.t, def: m, cosas: [], texto: m.texto, listo: false, hecho: false, n: 0 };
    const cp = campo(p.x, p.y);
    o.campo = cp;
    ARTE.precargar(['pk_uraj', 'pk_khalis', 'baliza', 'emisor', m.look].filter(Boolean));
    if (m.t === 'destruir') {
      for (let i = 0; i < m.cant; i++) {
        const [x, y] = puntoLejano(cp, 900, 2600, o.cosas.concat([p]));
        const e = generarEnemigo('t_marine', x, y, { look: m.look, vida: m.vida * mult, vidaMax: m.vida * mult, vel: 0, dano: 0, r: 26, xp: 25, fijo: true, estructura: true, objDestruir: true, escS: 1.1, dispara: null, nombre: m.n });
        if (e) { o.cosas.push({ x, y, vida: 1, oculto: false, e }); }
      }
      o.n = o.cosas.length;
      o.texto = `${m.texto}: 0/${o.n}`;
    } else if (m.t === 'proteger') {
      const a = Math.random() * 6.283;
      let x = p.x + Math.cos(a) * 70, y = p.y + Math.sin(a) * 60;
      if (!MAPA.libre(x, y, 24)) { x = p.x; y = p.y + 50; }
      o.cosas.push({ objetivo: true, aliado: true, x, y, r: 26, look: m.look, vida: m.vida * Math.sqrt(mult), vidaMax: m.vida * Math.sqrt(mult), esc: 1, golpe: 0 });
      o.listo = true;
      o.texto = m.texto;
    } else if (m.t === 'escapar') {
      o.texto = `Sobrevive: la evacuación llega en el minuto ${m.min}`;
    } else if (m.t === 'recolectar') {
      o.sig = m.cada * 60 * 0.5; o.n = 0;
      o.texto = `${m.texto}: 0/${m.cant}`;
    } else if (m.t === 'escolta') {
      const [dx, dy] = puntoLejano(cp, 1800, 4200, [p]);
      o.destino = { x: dx, y: dy };
      o.campoDestino = campo(dx, dy);
      const s = { objetivo: true, aliado: true, escoltado: true, x: p.x + 30, y: p.y + 20, r: 14, look: m.look, vida: m.vida * Math.sqrt(mult), vidaMax: m.vida * Math.sqrt(mult), esc: 1, golpe: 0, mov: false };
      if (!MAPA.libre(s.x, s.y, 10)) { s.x = p.x; s.y = p.y; }
      o.cosas.push(s);
      o.cosas.push({ objetivo: true, tipo: 'evac', x: dx, y: dy, r: 60, vida: 1 });
      o.texto = m.texto + ': quédate cerca para que avance';
    } else if (m.t === 'matar') {
      o.listo = true;
    }
  }

  // ¿Los enemigos persiguen un objetivo en vez de al jugador?
  function metaPara(e) {
    if (!G.obj || e.jefe || e.fijo) return null;
    const a = G.obj.cosas.find(c => c.aliado && c.vida > 0);
    if (!a) return null;
    if (e.meta === undefined) e.meta = Math.random() < 0.35 ? a : null;
    return e.meta && e.meta.vida > 0 ? e.meta : null;
  }

  function actualizar(dt) {
    const o = G.obj; if (!o || G.fin) return;
    const p = G.p, m = o.def, min = G.t / 60;
    // los aliados (crisálida, científico) reciben golpes de los enemigos que los tocan
    for (const c of o.cosas) {
      if (!c.aliado || c.vida <= 0) continue;
      c.golpe = Math.max(0, (c.golpe || 0) - dt);
      cerca(c.x, c.y, c.r + 6, e => { if (e.fijo || e.poli > 0 || e.stun > 0) return; c.vida -= e.dano * dt * 0.7; c.golpe = 0.1; if (!e.anim) animar(e, 'attack', 0.6); });
      for (const b of G.pe) if (b.vida > 0 && (b.x - c.x) ** 2 + (b.y - 12 - c.y) ** 2 < (c.r + 5) ** 2) { c.vida -= b.dano * 0.6; b.vida = 0; c.golpe = 0.1; }
      if (c.vida <= 0) {
        G.fx.push({ tipo: 'boom', x: c.x, y: c.y, r: 70, c: '#ff8040', t: 0.6, dur: 0.6 }); fxSpr('fx_explo_l', c.x, c.y, 1.4);
        UI.anunciar('¡Misión fallida!', (m.n || 'El objetivo') + ' ha sido destruido');
        AUDIO.sfx('jefe'); const g = G; setTimeout(() => G === g && !G.fin && terminar(false), 1800); o.fallo = true;
        return;
      }
      if (c.vida < c.vidaMax * 0.3 && !c.avisado) { c.avisado = true; UI.anunciar('¡' + (m.n || 'El objetivo') + ' está en peligro!', ''); AUDIO.sfx('jefe'); }
    }
    if (m.t === 'destruir') {
      const quedan = o.cosas.filter(c => c.e && c.e.vida > 0);
      for (const c of o.cosas) { if (c.e) { c.x = c.e.x; c.y = c.e.y; c.vida = c.e.vida > 0 ? 1 : 0; } }
      const hechos = o.n - quedan.length;
      o.texto = `${m.texto}: ${hechos}/${o.n}`;
      if (!quedan.length && !o.listo) { o.listo = true; o.hecho = true; o.texto = m.texto + ': ¡hecho!'; UI.anunciar('¡Objetivo cumplido!', 'Emisores destruidos'); AUDIO.sfx('mision'); comprobarVictoria(); }
    } else if (m.t === 'escapar') {
      if (min >= m.min && !o.cosas.length) {
        const cp = campo(p.x, p.y) || o.campo;
        const [x, y] = puntoLejano(cp, 1100, 2400, [p]);
        o.cosas.push({ objetivo: true, tipo: 'evac', x, y, r: 70, vida: 1 });
        o.texto = '¡Llega a la nave de evacuación!';
        UI.anunciar('¡La evacuación ha llegado!', 'Corre al punto verde'); AUDIO.sfx('mision');
      }
      const ev = o.cosas[0];
      if (ev && Math.hypot(p.x - ev.x, p.y - ev.y) < ev.r) { o.listo = true; o.hecho = true; o.texto = '¡Evacuado!'; ev.tomado = true; ganar('¡Evacuado!'); }
    } else if (m.t === 'recolectar') {
      o.sig -= dt;
      const puestos = o.n + o.cosas.filter(c => !c.tomado).length;
      if (o.sig <= 0 && puestos < m.cant) {
        o.sig = m.cada * 60;
        const [x, y] = puntoLejano(campo(p.x, p.y) || o.campo, 500, 1400, o.cosas.filter(c => !c.tomado).concat([p]));
        o.cosas.push({ objetivo: true, tipo: 'cristal', x, y, r: 18, look: puestos % 2 ? 'pk_khalis' : 'pk_uraj', vida: 1, esc: 1.2 });
        UI.anunciar('Un cristal ha aparecido', 'Sigue la flecha azul'); AUDIO.sfx('aviso');
      }
      for (const c of o.cosas) if (!c.tomado && c.tipo === 'cristal' && Math.hypot(p.x - c.x, p.y - c.y) < 34) {
        c.tomado = true; o.n++; AUDIO.sfx('cofre'); G.fx.push({ tipo: 'brillo', x: c.x, y: c.y, c: '#80e0ff', t: 0.6, dur: 0.6 });
        for (let i = 0; i < 6; i++) soltar(c.x + rnd(-30, 30), c.y + rnd(-30, 30), 'xp', 3);
        o.texto = `${m.texto}: ${o.n}/${m.cant}`;
        if (o.n >= m.cant) {
          o.listo = true; o.hecho = true; o.texto = m.texto + ': ¡todos!';
          UI.anunciar('¡Todos los cristales!', G.finalMuerto ? '' : 'El enemigo viene a por ellos…'); AUDIO.sfx('mision');
          llamarFinal(); comprobarVictoria();
        }
      }
    } else if (m.t === 'escolta') {
      const s = o.cosas[0], ev = o.cosas[1];
      if (s.vida > 0 && !o.listo) {
        const cerca2 = Math.hypot(p.x - s.x, p.y - s.y) < 260;
        s.mov = false;
        if (cerca2 && o.campoDestino) {
          const cp = o.campoDestino, i = Math.floor(s.x / C), j = Math.floor(s.y / C);
          let mejor = null, md = cp.d[j * cp.w + i];
          if (md < 0) md = 1e9;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= cp.w || nj >= cp.h) continue;
            const v = cp.d[nj * cp.w + ni]; if (v >= 0 && v < md) { md = v; mejor = [ni, nj]; }
          }
          const tx = mejor ? (mejor[0] + 0.5) * C : ev.x, ty = mejor ? (mejor[1] + 0.5) * C : ev.y;
          const l = Math.hypot(tx - s.x, ty - s.y) || 1, v = 62;
          MAPA.mover(s, (tx - s.x) / l * v * dt, (ty - s.y) / l * v * dt, 8); s.mov = true; s.ang = Math.atan2(ty - s.y, tx - s.x);
        }
        const falta = Math.round(Math.hypot(ev.x - s.x, ev.y - s.y) / 10);
        o.texto = cerca2 ? `${m.texto}: faltan ${falta} m` : 'Vuelve con el científico: solo avanza si estás cerca';
        if (Math.hypot(ev.x - s.x, ev.y - s.y) < ev.r) {
          o.listo = true; o.hecho = true; ev.tomado = true; o.texto = 'Científico a salvo';
          UI.anunciar('¡El científico ha llegado!', G.finalMuerto ? '' : 'El almirante no lo va a permitir…'); AUDIO.sfx('mision');
          llamarFinal(); comprobarVictoria();
        }
      }
    }
  }
  // Que llegue ya el jefe final (si no ha llegado)
  function llamarFinal() {
    const f = G.mapa.jefes[G.mapa.jefes.length - 1];
    if (!G.jefesVistos[f[1] + f[0]] && !G.finalMuerto) { G.jefesVistos[f[1] + f[0]] = true; const g = G; setTimeout(() => G === g && !G.fin && generarJefe(f[1]), 2500); }
  }
  function ganar(titulo) {
    if (G.gano || G.modo !== 'normal') return;
    G.gano = true; registrarVictoria(); G.victoriaEn = 2.5; UI.anunciar(titulo || '¡Victoria!', G.mapa.n); AUDIO.sfx('victoria');
  }
  function comprobarVictoria() { if (G.finalMuerto && (!G.obj || G.obj.listo)) ganar('¡Misión cumplida!'); }
  // ¿El jefe final basta para ganar? (si hay objetivo pendiente, no)
  function finalPermiteVictoria() { return !G.obj || G.obj.listo || G.obj.t === 'escapar'; }
  return { iniciar, actualizar, metaPara, comprobarVictoria, finalPermiteVictoria, llamarFinal, ganar };
})();
