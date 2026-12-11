'use strict';
// SINRED (0.27 · Modo sin red): todo lo que en un RO online harías con otros jugadores, contra la IA y sin conexión.
//  · Grupo de IA: hasta 3 aventureros contratables (Caballero, Cazador, Mago, Sacerdote, Asesino, Herrero) que te siguen en las salidas y pelean.
//  · Arena: 5 duelos contra jugadores de IA (Caballero, Cazador, Mago, Asesino y un Lord Knight) con premio en zeny.
//  · Guerra del Emperium (simplificada): defiende el cristal del castillo de Payon 8 minutos de oleadas de atacantes (monstruos y jugadores de IA).
//  · Ranking local: tabla con tus 9 personajes (arena, Emperium, nivel y muertes).
const SINRED = (() => {
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const azarDe = a => a[(Math.random() * a.length) | 0];
  const dat = () => {
    const pj = GUARDADO.pj; if (!pj) return null;
    const s = pj.sinred || (pj.sinred = {});
    if (!Array.isArray(s.grupo)) s.grupo = [];
    s.arena = Object.assign({ mejor: 0, victorias: 0, jugadas: 0 }, s.arena || {});
    s.emperium = Object.assign({ mejor: 0, victorias: 0, jugadas: 0 }, s.emperium || {});
    return s;
  };

  // ---------------------------------------------------------------- Grupo de IA
  const MAX_GRUPO = 3;
  const IA = {
    caballero: { nombre: 'Caballero', clase: 'knight', sexo: 'm', pelo: 4, colorPelo: 2, arma: 'knight_1hSword_m', rango: 54, cd: 0.8, mult: 1.3, melee: true, fx: 'hit', snd: 'ef_hit2.wav', costo: 3000,
                 desc: 'Pelea a espada en primera línea: daño parejo y mucha resistencia.' },
    cazador:   { nombre: 'Cazadora', clase: 'hunter', sexo: 'f', pelo: 9, colorPelo: 3, arma: 'hunter_Bow_f', rango: 360, cd: 0.9, mult: 1.0, melee: false, fx: 'hit', snd: '_hit_arrow.wav', costo: 3000,
                 desc: 'Dispara flechas desde lejos al monstruo más cercano a ti.' },
    mago:      { nombre: 'Maga', clase: 'wizard', sexo: 'f', pelo: 7, colorPelo: 5, arma: 'wizard_Staff_f', rango: 300, cd: 2.2, mult: 2.2, melee: false, area: 75, el: 'Fire', fx: 'firehit1', snd: 'wizard_stormgust.wav', costo: 4000,
                 desc: 'Bola de fuego de área cada 2 segundos: ideal contra manadas.' },
    sacerdote: { nombre: 'Sacerdote', clase: 'priest', sexo: 'm', pelo: 12, colorPelo: 1, arma: 'priest_Mace_m', rango: 48, cd: 1.0, mult: 0.7, melee: true, fx: 'holyhit', snd: 'ef_hit2.wav', cura: 0.07, costo: 4000, mods: { dano: 0.08 },
                 desc: 'Te cura el 7% de tu vida cada 7 s si estás herido y te bendice: +8% de daño.' },
    asesino:   { nombre: 'Asesino', clase: 'assassin', sexo: 'm', pelo: 2, colorPelo: 7, arma: 'assassin_Katar_m', rango: 44, cd: 0.5, mult: 0.95, melee: true, fx: 'hit', snd: 'ef_hit2.wav', costo: 3500,
                 desc: 'Katar veloz: golpea cada medio segundo.' },
    herrero:   { nombre: 'Herrera', clase: 'blacksmith', sexo: 'f', pelo: 14, colorPelo: 4, arma: 'blacksmith_1hAxe_f', rango: 52, cd: 1.15, mult: 1.9, melee: true, fx: 'hit', snd: 'ef_hit2.wav', costo: 3500,
                 desc: 'Hacha pesada: pega lento pero muy fuerte.' },
  };
  const grupoIds = () => (dat() ? dat().grupo.filter(id => IA[id]).slice(0, MAX_GRUPO) : []);
  function contratar(id) {
    const s = dat(), k = IA[id]; if (!s || !k || s.grupo.includes(id) || s.grupo.length >= MAX_GRUPO) return false;
    if (CUENTA.datos.zeny < k.costo) return false;
    CUENTA.datos.zeny -= k.costo; s.grupo.push(id); GUARDADO.guardar(); return true;
  }
  function despedir(id) { const s = dat(); if (!s) return; s.grupo = s.grupo.filter(x => x !== id); GUARDADO.guardar(); }
  function mods() {
    const m = {};
    if (!G || G.ciudad || G.sinred) return m;
    for (const id of grupoIds()) { const k = IA[id]; if (k.mods) for (const c in k.mods) m[c] = (m[c] || 0) + k.mods[c]; }
    return m;
  }
  function lider(base) {
    PANEL.abrir(Object.assign({}, base, { opciones: [], titulo: 'Líder de aventureros', texto: `Contrata hasta ${MAX_GRUPO} aventureros para tus salidas (se pagan una sola vez y puedes despedirlos cuando quieras). No entran a la Arena. Tienes ${fmt(CUENTA.datos.zeny)} z.`,
      cuerpo(c) {
        const s = dat();
        for (const id in IA) {
          const k = IA[id], en = s.grupo.includes(id), f = document.createElement('div'); f.className = 'k-fila';
          f.innerHTML = '<div class="k-txt"><b></b><span></span></div>'; f.querySelector('b').textContent = `${k.nombre}${en ? ' · en tu grupo' : ` · ${fmt(k.costo)} z`}`; f.querySelector('span').textContent = k.desc;
          const b = document.createElement('button'); b.textContent = en ? 'Despedir' : 'Contratar'; b.disabled = !en && (s.grupo.length >= MAX_GRUPO || CUENTA.datos.zeny < k.costo);
          b.onclick = () => { if (en) despedir(id); else if (!contratar(id)) return; PANEL.cerrar(); lider(base); };
          f.appendChild(b); c.appendChild(f);
        }
      } }));
  }
  // Un paso por miembro: siguen al jugador, pelean y el Sacerdote cura
  function mover(dt) {
    const P = G && G.P; if (!P) return;
    if (G.ciudad || (G.sinred && G.sinred.tipo === 'arena')) { G.grupoE = []; return; }
    const ids = G.grupoIds || (G.grupoIds = grupoIds());
    const lista = G.grupoE || (G.grupoE = []);
    while (lista.length > ids.length) lista.pop();
    ids.forEach((id, i) => {
      const k = IA[id]; let m = lista[i];
      if (!m || m.gid !== id) m = lista[i] = { gid: id, gk: k, x: P.x + 28 * (i + 1), y: P.y + 16, anda: 0, dx: 0, dy: 1, cd: 0.5 + i * 0.25, ataca: 0, hcd: 6 };
      m.cd -= dt; m.ataca = Math.max(0, m.ataca - dt);
      if (k.cura) {
        m.hcd -= dt;
        if (m.hcd <= 0 && P.vida < G.D.vidaMax * 0.9) { m.hcd = 7; const c = Math.round(G.D.vidaMax * k.cura); P.vida = Math.min(G.D.vidaMax, P.vida + c); G.textos.push({ x: P.x, y: P.y - 40, v: c, t: 0.9, cura: true }); efecto('recovery', P.x, P.y, 0.5); AUDIO.sfx('_heal_effect.wav', 0.6); }
      }
      let t = null, td = 1e9;
      for (const e of G.enemigos) { if (e.vida <= 0 || e.oculto) continue; const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < td && Math.hypot(e.x - P.x, e.y - P.y) < 300) { td = d; t = e; } }
      if (t && Math.hypot(P.x - m.x, P.y - m.y) < 460) {
        m.dx = t.x - m.x; m.dy = t.y - m.y;
        if (td > k.rango * 0.9) { const v = G.D.vel * 1.15 * dt, l = td || 1; MAPA.mover(m, m.dx / l * v, m.dy / l * v); m.anda += dt; } else m.anda = 0;
        if (td <= k.rango && m.cd <= 0) {
          m.cd = k.cd; m.ataca = 0.35;
          const base = (10 + P.nivel * 2) * k.mult;
          golpear(t, base, !k.area, { impacto: k.fx, sonImp: k.snd, el: k.el });
          if (k.area) for (const o of G.enemigos) if (o !== t && o.vida > 0 && Math.hypot(o.x - t.x, o.y - t.y) < k.area) golpear(o, base * 0.6, false, { el: k.el });
          if (!k.melee && !k.area) G.fx.push({ tipo: 'linea', x: m.x, y: m.y - 22, x2: t.x, y2: t.y - 14, t: 0.12, d: 0.12 });
        }
      } else moverSeguidor(m, dt, (i % 2 ? 1 : -1) * (1.6 + i * 0.5));
    });
  }

  // ---------------------------------------------------------------- Jugadores de IA (arena y Emperium)
  const NOMBRES = ['Aldric', 'Brenna', 'Cedric', 'Dara', 'Elric', 'Fiora', 'Gorm', 'Hilda', 'Ivor', 'Jessa', 'Kael', 'Lyra', 'Marek', 'Nyx', 'Orin', 'Petra', 'Quinn', 'Rurik', 'Sela', 'Torin'];
  const ARMAS = { knight: 'knight_1hSword', hunter: 'hunter_Bow', wizard: 'wizard_Staff', assassin: 'assassin_Katar', lordknight: 'knight_2hSpear', priest: 'priest_Mace', blacksmith: 'blacksmith_1hAxe' };
  const TIPOS = { knight: ['melee', 'Bash'], assassin: ['melee', 'Sonic Blow'], lordknight: ['melee', 'Bowling Bash'], blacksmith: ['melee', 'Mammonite'], hunter: ['arco', 'Doble Tiro'], wizard: ['mago', 'Fire Bolt'], priest: ['melee', 'Magnus Exorcismus'] };
  const lvBase = () => (GUARDADO.pj ? GUARDADO.pj.baseLevel : 1);
  // Convierte un monstruo recién creado en un jugador de IA (se dibuja con el cuerpo, la cabeza y el arma originales de su clase)
  function haceDuelista(e, clase, mult = 1, sitio = false) {
    const lv = lvBase(), sexo = Math.random() < 0.5 ? 'm' : 'f', tipo = TIPOS[clase] || ['melee', 'Golpe'];
    const vida = (90 + lv * 2.2) * 12 * mult, dano = (8 + lv * 0.25) * 1.6 * Math.min(2.2, 0.8 + mult * 0.4);
    e.m = Object.assign({}, MONSTRUOS.duelista, { nombre: azarDe(NOMBRES), vel: G.D.vel * (clase === 'assassin' ? 1.0 : tipo[0] === 'melee' ? 0.85 : 0.75), exp: 40 + 30 * mult, jefe: false });
    e.vida = e.vidaMax = vida; e.dano = Math.round(dano); e.sitio = sitio;
    e.duel = { clase, tipo: tipo[0], hab: tipo[1], sexo, pelo: 1 + ((Math.random() * 23) | 0), colorPelo: (Math.random() * 9) | 0, armaK: `${ARMAS[clase] || 'knight_1hSword'}_${sexo}`, nombre: e.m.nombre };
    return e;
  }
  // Comportamiento de un jugador de IA; devuelve true si ya movió y atacó él mismo
  function duelo(e, dt, d, dx, dy) {
    const D = e.duel, v = e.velX || e.m.vel;
    if (D.tipo === 'melee') {
      D.esp = (D.esp === undefined ? 3 + Math.random() * 2 : D.esp) - dt;
      if (D.esp <= 0 && d < e.m.tam + 38) {   // habilidad: golpe doble de daño con aviso
        D.esp = 5.5; e.ataca = 0.5; G.textos.push({ x: e.x, y: e.y - 34, v: D.hab + '!!', t: 0.9, hab: true }); efecto('hit', G.P.x, G.P.y, 0.9); AUDIO.sfx('ef_hit2.wav', 0.6); herirJugador(Math.round(e.dano * 2), e);
      }
      return false;   // perseguir y golpear como cualquier monstruo
    }
    const ideal = D.tipo === 'mago' ? 250 : 290;
    D.cd = (D.cd === undefined ? 0.8 + Math.random() : D.cd) - dt;
    if (D.cd <= 0 && d < 430) {
      D.cd = D.tipo === 'mago' ? 2.3 : 1.15; e.ataca = 0.4; e.dx = Math.sign(dx) || e.dx;
      const a = Math.atan2(G.P.y - e.y, G.P.x - e.x), mag = D.tipo === 'mago', vel = mag ? 230 : 330;
      (G.proyMon || (G.proyMon = [])).push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel, t: 1.9, dano: e.dano * (mag ? 1.5 : 0.9), mag, flecha: !mag, color: mag ? '#ff8a3a' : '#d9c27a', r: mag ? 7 : 3, e });
      AUDIO.sfx(mag ? 'wizard_stormgust.wav' : '_hit_arrow.wav', 0.4);
    }
    if (d < ideal - 50) { MAPA.mover(e, -dx / d * v * dt, -dy / d * v * dt); e.reposo = false; return true; }   // se aleja para disparar
    if (d > ideal + 40) return false;                                                                           // se acerca
    e.reposo = true; return true;                                                                                // se planta a disparar
  }

  // ---------------------------------------------------------------- Arena
  const RONDAS = [
    { clase: 'knight', mult: 1.0 }, { clase: 'hunter', mult: 1.3 }, { clase: 'wizard', mult: 1.6 }, { clase: 'assassin', mult: 2.0 }, { clase: 'lordknight', mult: 3.0 },
  ];
  const COSTO_ARENA = 500, COSTO_EMP = 1000;
  function entrar(tipo, mapa, mundo) {
    UI.irAMundo(mapa);
    G.mundo = Object.assign({ id: mapa, dif: 3, oleadas: [{ desde: 0, ids: ['poring'] }], jefes: [] }, mundo);
    G.sinred = { tipo, t: 3.5, fase: 'espera' }; G.grupoE = []; G.grupoIds = tipo === 'arena' ? [] : grupoIds();
    AUDIO.tema(G.mundo.bgm); recalcular();
  }
  function arena(base) {
    const s = dat();
    PANEL.abrir(Object.assign({}, base, { opciones: [
      { txt: `Entrar a la Arena (${COSTO_ARENA} z)`, off: CUENTA.datos.zeny < COSTO_ARENA, fn: () => {
        CUENTA.datos.zeny -= COSTO_ARENA; s.arena.jugadas++; GUARDADO.guardar(); PANEL.cerrar();
        entrar('arena', 'prt_fild08', { nombre: 'Arena de Prontera', bgm: '35', mult: { vida: 1, dano: 1, exp: 1 } });
      } },
      { txt: 'Ver ranking', fn: () => { PANEL.cerrar(); ranking(base, 'arena'); } },
    ], texto: `Cinco duelos seguidos contra jugadores de IA: Caballero, Cazador, Maga, Asesino y un Lord Knight. Entrar cuesta ${COSTO_ARENA} z; cada duelo ganado paga más. Aquí no entran tus aventureros. Tu mejor marca: ${s.arena.mejor}/5 duelos · ${s.arena.victorias} victorias.` }));
  }
  function woe(base) {
    const s = dat();
    PANEL.abrir(Object.assign({}, base, { opciones: [
      { txt: `Defender el Emperium (${fmt(COSTO_EMP)} z)`, off: CUENTA.datos.zeny < COSTO_EMP, fn: () => {
        CUENTA.datos.zeny -= COSTO_EMP; s.emperium.jugadas++; GUARDADO.guardar(); PANEL.cerrar();
        entrar('woe', 'payg_cas01', { nombre: 'Castillo de Payon · Emperium', bgm: '42', mult: { vida: 1.5, dano: 1.4, exp: 1.5 } });
        const [x, y] = MAPA.datos.inicio; G.sinred.emp = { x, y, vida: 0, vidaMax: 0 };
      } },
      { txt: 'Ver ranking', fn: () => { PANEL.cerrar(); ranking(base, 'emperium'); } },
    ], texto: `Un clan rival ataca el castillo de Payon. Defiende el Emperium 8 minutos: te acercas y lo reparas mientras peleas junto a tus aventureros. Si cae, pierdes. Entrar cuesta ${fmt(COSTO_EMP)} z. Tu mejor marca: ${mmss(s.emperium.mejor)} · ${s.emperium.victorias} victorias.` }));
  }
  const DUR_WOE = 480;
  const POOL_WOE = [['ork_warrior', 'orc_skeleton', 'orc_zombie'], ['ork_warrior', 'high_orc', 'orc_archer'], ['high_orc', 'raydric', 'orc_archer', 'evil_druid'], ['raydric', 'bloody_knight', 'high_orc', 'khalitzburg']];
  function woeInicia(S) {
    const P = G.P, e = S.emp, lv = lvBase();
    e.vidaMax = e.vida = Math.round(4500 + lv * 90); S.ola = 0; S.prox = 6; S.dur = DUR_WOE; S.reparo = 0;
    P.x = e.x + 36; P.y = e.y + 26; if (!MAPA.libre(P.x, P.y)) { P.x = e.x; P.y = e.y; }
    G.aviso = { txt: '¡Defiende el Emperium!', t: 3 };
  }
  function actualizar(dt) {
    const S = G && G.sinred; if (!S || G.fin || G.ciudad) return;
    if (S.tipo === 'arena') return arenaPaso(dt, S);
    woePaso(dt, S);
  }
  function arenaPaso(dt, S) {
    const P = G.P;
    if (S.fase === 'espera') {
      S.t -= dt;
      if (S.t <= 0) {
        const r = RONDAS[S.ronda || 0], e = crearMonstruo('duelista'); if (!e) return;
        haceDuelista(e, r.clase, r.mult); S.e = e; S.fase = 'lucha';
        G.aviso = { txt: `¡Duelo ${(S.ronda || 0) + 1}/${RONDAS.length}: ${e.duel.nombre}, ${CLASES[r.clase] ? CLASES[r.clase].nombre : r.clase}!`, t: 2.5 };
      } else if (!S.cuenta || Math.ceil(S.t) !== S.cuenta) { S.cuenta = Math.ceil(S.t); G.aviso = { txt: `Duelo ${(S.ronda || 0) + 1}/${RONDAS.length} en ${S.cuenta}…`, t: 1.1 }; }
    } else if (S.fase === 'lucha' && (!S.e || S.e.vida <= 0)) {
      S.ronda = (S.ronda || 0) + 1; const premio = 250 * S.ronda * (1 + 0.15 * S.ronda);
      G.zeny += premio; G.textos.push({ x: P.x, y: P.y - 50, v: `+${fmt(premio)} z`, t: 1.6, hab: true });
      if (S.ronda >= RONDAS.length) return terminar(true);
      S.fase = 'espera'; S.t = 4.5; P.vida = Math.min(G.D.vidaMax, P.vida + G.D.vidaMax * 0.5); P.sp = G.D.spMax; G.proyMon = [];
      efecto('recovery', P.x, P.y, 0.6);
    }
  }
  function woePaso(dt, S) {
    const P = G.P;
    if (!S.emp.vidaMax) return woeInicia(S);
    const e = S.emp; S.t += dt;
    if (S.fase === 'espera') { S.fase = 'lucha'; }
    // repararlo: el jugador cerca le devuelve el 2.5% de su vida por segundo
    if (e.vida <= 0) return terminar(false);
    if (Math.hypot(P.x - e.x, P.y - e.y) < 90 && e.vida < e.vidaMax) { e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * 0.025 * dt); S.reparo += dt; }
    if (S.t >= S.dur) return terminar(true);
    // oleadas
    S.prox -= dt;
    if (S.prox <= 0 && G.enemigos.length < 120) {
      S.prox = Math.max(9, 17 - S.ola * 0.6); S.ola++;
      const pool = POOL_WOE[Math.min(POOL_WOE.length - 1, Math.floor(S.ola / 3))], n = 3 + Math.floor(S.ola * 1.2);
      for (let i = 0; i < n; i++) { const m = crearMonstruo(azarDe(pool)); if (m) m.sitio = true; }
      if (S.ola % 3 === 0) { const m = crearMonstruo('duelista'); if (m) haceDuelista(m, azarDe(['knight', 'hunter', 'wizard', 'assassin']), 1 + S.ola * 0.12, true); }
      if (S.ola === 7) { const m = crearMonstruo('ork_hero'); if (m) { m.sitio = true; G.jefe = m; G.aviso = { txt: '¡El Orc Hero lidera el asalto!', t: 3.5 }; } }
      else G.aviso = { txt: `Oleada ${S.ola}: ${n} atacantes`, t: 1.8, chico: true };
    }
  }
  // Atacantes del Emperium y jugadores de IA: lo que pasa antes del movimiento normal del monstruo
  function paso(e, dt, d, dx, dy) {
    const S = G.sinred;
    if (e.duel && duelo(e, dt, d, dx, dy)) return true;
    if (e.sitio && S && S.emp && S.emp.vida > 0) {
      const ex = S.emp.x - e.x, ey = S.emp.y - e.y, de = Math.hypot(ex, ey) || 1;
      if (de < e.m.tam + 28) {   // junto al Emperium: lo golpea
        S.emp.vida -= e.dano * 0.5 * dt; e.reposo = false; e.dx = Math.sign(ex) || e.dx;
        if (e.ataca <= 0) { e.ataca = 0.6; AUDIO.sfx(AUDIO.sonidoDe(e.spr, 2), 0.3, 'monstruo'); if (Math.random() < 0.3) efecto('hit', e.x, e.y - 10, 0.5); }
        return true;
      }
      if (d < 130) {   // te cruzas con él: te ataca
        const v = e.velX || e.m.vel; MAPA.mover(e, dx / d * v * dt, dy / d * v * dt); e.dx = Math.sign(dx) || e.dx; e.reposo = false;
        if (d < e.m.tam + 12 && e.ataca <= 0) { e.ataca = 0.6; AUDIO.sfx(AUDIO.sonidoDe(e.spr, 2), 0.4, 'monstruo'); herirJugador(e.dano, e); }
        return true;
      }
    }
    return false;
  }
  // Fin de una partida de arena o de Emperium (lo llama terminar() de juego.js)
  function terminarModo(victoria) {
    const S = G.sinred, s = dat(); let titulo, info;
    G.fin = victoria ? 'victoria' : 'derrota'; OPC.vibrar(victoria ? 200 : 350);
    if (S.tipo === 'arena') {
      const r = Math.min(RONDAS.length, S.ronda || 0);
      if (victoria) { G.zeny += 3000; s.arena.victorias++; }
      if (r > s.arena.mejor) s.arena.mejor = r;
      titulo = victoria ? '¡Campeón de la Arena!' : 'Caíste en la Arena';
      info = `${r}/${RONDAS.length} duelos ganados · ${mmss(G.t)} · +${fmt(G.zeny)} zeny${victoria ? ' (incluye 3,000 de premio)' : ''}`;
    } else {
      const t = Math.min(S.t, S.dur), pct = S.emp.vidaMax ? Math.max(0, S.emp.vida) / S.emp.vidaMax : 0;
      if (victoria) { G.zeny += 2500 + Math.round(2500 * pct); s.emperium.victorias++; }
      else G.zeny += Math.round(t * 2);
      if (t > s.emperium.mejor) s.emperium.mejor = Math.round(t);
      titulo = victoria ? '¡El Emperium resistió!' : S.emp.vida > 0 ? 'Caíste defendiendo el Emperium' : 'El Emperium cayó';
      info = `Defendiste ${mmss(t)} de ${mmss(S.dur)} · Emperium al ${Math.round(pct * 100)}% · ${G.muertes} bajas · +${fmt(G.zeny)} zeny`;
    }
    CUENTA.ganar(G.zeny); GUARDADO.guardar();
    G.finTxt = [titulo, info]; UI.fin(victoria, false);
  }

  // ---------------------------------------------------------------- HUD en pantalla (arena y Emperium)
  function dibujar(c, W, H) {
    const S = G.sinred; if (!S || G.ciudad) return;
    c.save(); c.textAlign = 'center'; c.font = 'bold 13px sans-serif'; c.lineWidth = 3; c.strokeStyle = '#000';
    const y0 = 70;
    if (S.tipo === 'arena') {
      const txt = `Arena · duelo ${Math.min(RONDAS.length, (S.ronda || 0) + 1)}/${RONDAS.length}`;
      c.strokeText(txt, W / 2, y0); c.fillStyle = '#ffe9a0'; c.fillText(txt, W / 2, y0);
    } else if (S.emp && S.emp.vidaMax) {
      const e = S.emp, w = 220, p = Math.max(0, e.vida) / e.vidaMax;
      const txt = `Emperium ${Math.ceil(p * 100)}% · ${mmss(Math.max(0, S.dur - S.t))}`;
      c.strokeText(txt, W / 2, y0); c.fillStyle = p < 0.3 ? '#ff7a7a' : '#bfe0ff'; c.fillText(txt, W / 2, y0);
      c.fillStyle = '#1b1b2e'; c.fillRect(W / 2 - w / 2 - 1, y0 + 5, w + 2, 8); c.fillStyle = p < 0.3 ? '#ff4a4a' : '#5ab4ff'; c.fillRect(W / 2 - w / 2, y0 + 6, w * p, 6);
    }
    c.restore();
  }

  // ---------------------------------------------------------------- Ranking local
  const CATS = { arena: 'Arena', emperium: 'Emperium', nivel: 'Nivel', muertes: 'Muertes' };
  function filas(cat) {
    const L = [];
    (GUARDADO.datos.characters || []).forEach((p, i) => {
      if (!p) return;
      const s = p.sinred || {}, a = s.arena || {}, em = s.emperium || {}, nom = p.apariencia ? p.apariencia.nombre : '???', cl = CLASES[p.class] ? CLASES[p.class].nombre : p.class;
      const base = { nom, cl, yo: GUARDADO.pj === p, i };
      if (cat === 'arena') L.push(Object.assign(base, { v: (a.mejor || 0) * 1000 + (a.victorias || 0), txt: `${a.mejor || 0}/5 duelos · ${a.victorias || 0} victorias` }));
      else if (cat === 'emperium') L.push(Object.assign(base, { v: (em.mejor || 0) * 1000 + (em.victorias || 0), txt: `${mmss(em.mejor || 0)} defendido · ${em.victorias || 0} victorias` }));
      else if (cat === 'nivel') L.push(Object.assign(base, { v: p.baseLevel * 1e6 + (p.jobLevel || 0), txt: `Nv. base ${p.baseLevel} · Job ${p.jobLevel}` }));
      else L.push(Object.assign(base, { v: (p.contadores && p.contadores.muertes) || 0, txt: `${fmt((p.contadores && p.contadores.muertes) || 0)} monstruos` }));
    });
    return L.sort((x, y) => y.v - x.v);
  }
  function ranking(base, cat = 'arena') {
    PANEL.abrir(Object.assign({}, base, { titulo: 'Ranking local', texto: 'Tus personajes guardados en este dispositivo, de mejor a peor.', opciones: Object.keys(CATS).map(k => ({ txt: (k === cat ? '▶ ' : '') + CATS[k], fn: () => { PANEL.cerrar(); ranking(base, k); } })),
      cuerpo(c) {
        filas(cat).forEach((f, n) => {
          const r = document.createElement('div'); r.className = 'k-fila'; r.innerHTML = '<div class="k-txt"><b></b><span></span></div>';
          r.querySelector('b').textContent = `${n + 1}. ${f.nom}${f.yo ? ' (tú)' : ''} · ${f.cl}`; r.querySelector('span').textContent = f.txt; c.appendChild(r);
        });
      } }));
  }
  // Los monstruos pseudo-jugador de la IA necesitan su ficha en MONSTRUOS
  if (typeof MONSTRUOS !== 'undefined' && !MONSTRUOS.duelista) MONSTRUOS.duelista = { nombre: 'Duelista', vida: 100, vel: 60, dano: 10, exp: 40, tam: 12, color: '#cfd8ff', spr: 'duelista' };
  return { IA, MAX_GRUPO, grupoIds, contratar, despedir, mods, lider, mover, arena, woe, ranking, actualizar, paso, terminarModo, dibujar, haceDuelista, filas, dat, RONDAS, DUR_WOE };
})();
