'use strict';
// Servicios de Prontera (0.12): almacén Kafra, misiones del tablón, correo, subasta, chef y mercenario.
// Todo se guarda en el personaje (pj.misiones, pj.correo, pj.comida, pj.mercenario, pj.subasta) y el almacén en el guardado (sharedStorage).
const SERV = (() => {
  const pj = () => GUARDADO.pj;
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const aviso = (t, s = 2.5) => { if (G) G.aviso = { txt: t, t: s, chico: true }; };
  const bolsa = () => { const c = CUENTA.datos; if (!c.inventario) c.inventario = {}; return c.inventario; };
  const guardar = () => GUARDADO.guardar();
  const nombreCons = id => (INV.ITEMS[id] || {}).nombre || id;
  const txtRecompensa = r => [r.zeny && `${fmt(r.zeny)} z`, r.exp && `${fmt(r.exp)} exp`, ...Object.entries(r.cons || {}).map(([k, n]) => `${n}× ${nombreCons(k)}`),
                              ...(r.eq || []).map(id => EQUIPO.def(id) ? EQUIPO.def(id).n : '')].filter(Boolean).join(', ');
  function entregar(r) {   // da zeny, exp, consumibles y equipo
    const p = pj(), c = CUENTA.datos;
    if (r.zeny) c.zeny += r.zeny;
    for (const k in r.cons || {}) bolsa()[k] = (bolsa()[k] || 0) + r.cons[k];
    for (const id of r.eq || []) if (EQUIPO.def(id)) p.inventory.push(EQUIPO.nuevo(id));
    if (r.exp) ganarBase(r.exp);
    guardar();
  }
  const vol = f => () => { PANEL.cerrar(); f(); };
  function lista(c) { c.classList.add('lista-inv'); return c; }
  function filaTxt(c, titulo, sub, botones, icono) {
    const d = document.createElement('div'); d.className = 'k-fila';
    d.innerHTML = `${icono ? '<img class="inv-ico" alt="">' : ''}<div class="k-txt"><b></b><br><span></span></div>`;
    if (icono) d.querySelector('img').src = icono;
    d.querySelector('b').textContent = titulo; d.querySelector('span').textContent = sub;
    for (const [t, fn, off] of botones) { const b = document.createElement('button'); b.textContent = t; b.disabled = !!off; b.onclick = fn; d.appendChild(b); }
    c.appendChild(d); return d;
  }

  // ================= Almacén Kafra (compartido por tus personajes) =================
  const ALM = () => GUARDADO.datos.sharedStorage;
  let almTab = 'depositar';
  function almacen(n) {
    const p = EQUIPO.asegurar(), A = ALM(), repintar = () => { PANEL.cerrar(); almacen(n); };
    const cuenta = (k, id) => A.find(e => e[k] === id);
    const sumar = (k, id, cant) => { let e = cuenta(k, id); if (!e) A.push(e = { [k]: id, n: 0 }); e.n += cant; if (e.n <= 0) A.splice(A.indexOf(e), 1); };
    PANEL.abrir({ titulo: 'Almacén Kafra', sprite: n && n.sprite, texto: `Se comparte con todos tus personajes. Guardado: ${A.length} entradas.`, cuerpo: c => {
      const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
      for (const [k, t] of [['depositar', 'Guardar'], ['retirar', 'Retirar']]) { const b = document.createElement('button'); b.textContent = t; if (k === almTab) b.className = 'activo'; b.onclick = () => { almTab = k; repintar(); }; tabs.appendChild(b); }
      c.appendChild(tabs); const l = lista(document.createElement('div')); c.appendChild(l);
      if (almTab === 'depositar') {
        p.inventory.forEach((it, i) => filaTxt(l, EQUIPO.nombre(it), EQUIPO.descr(it), [['Guardar', () => { A.push(p.inventory.splice(i, 1)[0]); guardar(); repintar(); }]], EQUIPO.icono(it.id)));
        for (const id in p.cartas) filaTxt(l, `${(CARTAS[id] || CARTAS_EQ[id]).nombre} ×${p.cartas[id]}`, 'Carta', [['Guardar 1', () => { p.cartas[id]--; if (!p.cartas[id]) delete p.cartas[id]; sumar('carta', id, 1); guardar(); repintar(); }]], 'assets/ui/items/carta.png');
        for (const id in bolsa()) if (bolsa()[id] > 0 && INV.ITEMS[id]) filaTxt(l, `${nombreCons(id)} ×${bolsa()[id]}`, 'Consumible', [['Guardar todo', () => { sumar('cons', id, bolsa()[id]); bolsa()[id] = 0; guardar(); repintar(); }]], 'assets/ui/items/' + INV.ITEMS[id].icono);
      } else {
        A.forEach((e, i) => {
          if (e.carta) filaTxt(l, `${(CARTAS[e.carta] || (typeof CARTAS_EQ !== 'undefined' && CARTAS_EQ[e.carta]) || { nombre: e.carta }).nombre} ×${e.n}`, 'Carta', [['Retirar 1', () => { sumar('carta', e.carta, -1); p.cartas[e.carta] = (p.cartas[e.carta] || 0) + 1; guardar(); repintar(); }]], 'assets/ui/items/carta.png');
          else if (e.cons) filaTxt(l, `${nombreCons(e.cons)} ×${e.n}`, 'Consumible', [['Retirar todo', () => { bolsa()[e.cons] = (bolsa()[e.cons] || 0) + e.n; A.splice(i, 1); guardar(); repintar(); }]], INV.ITEMS[e.cons] ? 'assets/ui/items/' + INV.ITEMS[e.cons].icono : null);
          else if (EQUIPO.def(e.id)) filaTxt(l, EQUIPO.nombre(e), EQUIPO.descr(e), [['Retirar', () => { if (p.inventory.length >= EQUIPO.MAX_MOCHILA) return aviso('La mochila está llena'); p.inventory.push(A.splice(i, 1)[0]); guardar(); repintar(); }]], EQUIPO.icono(e.id));
        });
        if (!A.length) l.innerHTML = '<div class="k-txt" style="padding:8px">El almacén está vacío.</div>';
      }
    }, alCerrar: null });
  }

  // ================= Misiones (tablón de anuncios) =================
  const M = (id, nombre, tipo, spr, n, mundo, r) => ({ id, nombre, tipo, spr, n, mundo, r });
  const MISIONES = [
    M('m_poring', 'Plaga de Poring', 'matar', 'poring', 40, 'prt_fild08', { zeny: 250, exp: 120, cons: { pocion_roja: 5 } }),
    M('m_lunatic', 'Conejos molestos', 'matar', 'lunatic', 40, 'prt_fild08', { zeny: 250, exp: 120, cons: { pocion_roja: 5 } }),
    M('m_fabre', 'Orugas del campo', 'matar', 'fabre', 50, 'prt_fild08', { zeny: 350, exp: 200, eq: [2301] }),
    M('m_chonchon', 'Insectos voladores', 'matar', 'chonchon', 50, 'prt_fild08', { zeny: 450, exp: 260, cons: { ala_mosca: 3 } }),
    M('m_rocker', 'Saltamontes ruidosos', 'matar', 'rocker', 60, 'prt_fild08', { zeny: 700, exp: 420, eq: [1204] }),
    M('m_wolf', 'Lobos del campo', 'matar', 'wolf', 40, 'prt_fild08', { zeny: 900, exp: 600, cons: { pocion_naranja: 5 } }),
    M('m_thief_bug', 'Insectos ladrones', 'matar', 'thief_bug', 60, 'prt_sewb4', { zeny: 1200, exp: 800, eq: [2501] }),
    M('m_plankton', 'Plancton de las alcantarillas', 'matar', 'plankton', 50, 'prt_sewb4', { zeny: 1000, exp: 700, cons: { pocion_naranja: 5 } }),
    M('m_spore', 'Hongos del bosque', 'matar', 'spore', 60, 'pay_fild08', { zeny: 1800, exp: 1400, eq: [2403] }),
    M('m_smokie', 'Mapaches traviesos', 'matar', 'smokie', 50, 'pay_fild08', { zeny: 2000, exp: 1600, cons: { pocion_blanca: 3 } }),
    M('m_orc', 'Orcos bebé', 'matar', 'orc_baby', 60, 'gef_fild10', { zeny: 2600, exp: 2400, eq: [2103] }),
    M('m_orc_warrior', 'Guerreros orco', 'matar', 'ork_warrior', 50, 'gef_fild10', { zeny: 3200, exp: 3000, cons: { pocion_blanca: 5 } }),
    M('m_scorpion', 'Escorpiones del desierto', 'matar', 'scorpion', 60, 'moc_fild17', { zeny: 3600, exp: 3600, eq: [2405] }),
    M('m_mummy', 'Momias de Glast Heim', 'matar', 'mummy', 50, 'glast_01', { zeny: 5200, exp: 6000, cons: { pocion_blanca: 8 } }),
    M('m_jefe', 'Cazador de jefes', 'jefe', null, 3, null, { zeny: 1500, exp: 1200, cons: { pocion_naranja: 5 } }),
    M('m_mvp', 'Cazador de MVP', 'mvp', null, 1, null, { zeny: 4000, exp: 3500, eq: [2316] }),
  ];
  const MAX_ACTIVAS = 4;
  function misiones() { const p = pj(); if (!p.misiones || typeof p.misiones !== 'object') p.misiones = {}; if (!p.misiones.activas) p.misiones.activas = {}; if (!p.misiones.hechas) p.misiones.hechas = {}; return p.misiones; }
  const textoM = m => m.tipo === 'matar' ? `Mata ${m.n} ${MONSTRUOS[m.spr] ? MONSTRUOS[m.spr].nombre : m.spr}` : m.tipo === 'jefe' ? `Derrota ${m.n} jefes (o MVP)` : `Derrota ${m.n} MVP`;
  function alMatar(e) {   // llamado desde morir(): avanza las misiones activas
    const p = pj(); if (!p || !e || !e.m) return;
    const a = misiones().activas;
    for (const id in a) {
      const m = MISIONES.find(x => x.id === id); if (!m || a[id] >= m.n) continue;
      if ((m.tipo === 'matar' && e.spr === m.spr) || (m.tipo === 'jefe' && e.m.jefe) || (m.tipo === 'mvp' && e.m.mvp)) {
        a[id]++; if (a[id] >= m.n && G) G.aviso = { txt: `¡Misión cumplida: ${m.nombre}! Reclama en el tablón de Prontera`, t: 4, chico: true };
      }
    }
  }
  function salidaGuia() {   // la flecha de Navegación hacia la puerta de la ciudad
    const d = NAV.destinos().find(x => x.cat === 'Salidas' && !/Próximamente/.test(x.nombre)); if (d) NAV.ir(d);
  }
  function tablon(n) {
    const t = misiones(), repintar = () => { PANEL.cerrar(); tablon(n); };
    const activas = Object.keys(t.activas).length;
    PANEL.abrir({ titulo: 'Tablón de misiones', sprite: n && n.sprite, texto: `Misiones activas: ${activas}/${MAX_ACTIVAS}. Avanzan cuando juegas en los mundos.`, cuerpo: c => {
      lista(c);
      for (const m of MISIONES) {
        const act = m.id in t.activas, prog = t.activas[m.id] || 0, lista_ = act && prog >= m.n, mundo = m.mundo ? MUNDOS.find(w => w.id === m.mundo) : null;
        const sub = `${act ? prog + '/' + m.n + ' · ' : ''}${mundo ? mundo.nombre + ' · ' : ''}Premio: ${txtRecompensa(m.r)}${t.hechas[m.id] ? ` · hecha ${t.hechas[m.id]}×` : ''}`;
        const b = [];
        if (lista_) b.push(['Reclamar', () => { entregar(m.r); delete t.activas[m.id]; t.hechas[m.id] = (t.hechas[m.id] || 0) + 1; AUDIO.sfx('ef_coin.wav', 0.9); guardar(); repintar(); }]);
        else if (act) { b.push(['Guiar', () => { PANEL.cerrar(); NAV.irMision(m, false); }]); b.push(['Caminar solo', () => { PANEL.cerrar(); NAV.irMision(m, true); }]); b.push(['Abandonar', () => { delete t.activas[m.id]; guardar(); repintar(); }]); }
        else b.push(['Aceptar', () => { t.activas[m.id] = 0; guardar(); repintar(); }, activas >= MAX_ACTIVAS]);
        filaTxt(c, `${m.nombre}${lista_ ? ' ✔' : ''}`, `${textoM(m)} · ${sub}`, b);
      }
    }, alCerrar: null });
  }

  // ================= Correo (buzón) =================
  const HITOS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 99];
  const REGALO_CLASE = { swordman: 1107, mage: 1604, archer: 1704, acolyte: 1504, thief: 1210, merchant: 1304, knight: 1154, wizard: 1607, hunter: 1707, priest: 1507, assassin: 1252, blacksmith: 1354 };
  const correo = () => { const p = pj(); if (!Array.isArray(p.correo)) p.correo = []; if (!p.correoHitos) p.correoHitos = []; return p.correo; };
  function carta(de, asunto, texto, r) { correo().push(Object.assign({ id: Date.now() + '' + Math.floor(Math.random() * 1e4), de, asunto, texto }, { r })); }
  function revisarCorreo() {   // al llegar a la ciudad: bienvenida, niveles y clases nuevas
    const p = pj(); if (!p) return; const l = correo(), antes = l.length;
    if (!p.correoHitos.includes('bienvenida')) { p.correoHitos.push('bienvenida'); carta('Servicio Kafra', '¡Bienvenido a Rune-Midgard!', 'Para empezar tu aventura te enviamos unas pociones y alas.', { zeny: 500, cons: { pocion_roja: 10, ala_mosca: 3, ala_mariposa: 1 } }); }
    for (const h of HITOS) if (p.baseLevel >= h && !p.correoHitos.includes(h)) {
      p.correoHitos.push(h);
      carta('Servicio Kafra', `¡Nivel base ${h}!`, `Felicitaciones por llegar al nivel ${h}. Un pequeño regalo de la Kafra.`, { zeny: h * 80, cons: { pocion_naranja: Math.ceil(h / 10) * 2, pocion_azul: h >= 40 ? 2 : 0 } });
    }
    const k = 'clase_' + p.class;
    if (p.class !== 'novice' && !p.correoHitos.includes(k)) {
      p.correoHitos.push(k);
      const w = REGALO_CLASE[p.class] || REGALO_CLASE[(CLASES[p.class] || {}).base];
      carta('Maestro de clase', `Bienvenido, ${CLASES[p.class].nombre}`, 'Un arma digna de tu nueva clase te espera.', { zeny: 300, eq: w ? [w] : [] });
    }
    if (l.length > antes && G) G.aviso = { txt: '📬 Tienes correo nuevo en el buzón', t: 3.5, chico: true };
  }
  function buzon(n) {
    const l = correo(), repintar = () => { PANEL.cerrar(); buzon(n); };
    PANEL.abrir({ titulo: 'Buzón', sprite: n && n.sprite, texto: l.length ? `${l.length} mensaje(s).` : 'No tienes correo.', cuerpo: c => {
      lista(c);
      for (const m of l) filaTxt(c, `${m.asunto} (${m.de})`, `${m.texto} Adjunto: ${txtRecompensa(m.r) || '—'}`, [['Recoger', () => { entregar(m.r); l.splice(l.indexOf(m), 1); AUDIO.sfx('ef_coin.wav', 0.8); guardar(); repintar(); }]]);
    }, alCerrar: null });
  }

  // ================= Subasta (mercado simulado que se renueva cada día) =================
  function semilla(s) { return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function lotes() {
    const dia = Math.floor(Date.now() / 86400000), rnd = semilla(dia * 7919 + 13), pool = Object.keys(ITEMS_EQ).filter(id => !ITEMS_EQ[id].v && ITEMS_EQ[id].p >= 200 && ITEMS_EQ[id].p <= 90000);
    const l = [];
    for (let i = 0; i < 14; i++) {
      const id = +pool[Math.floor(rnd() * pool.length)], d = ITEMS_EQ[id], r = d.r ? Math.floor(rnd() * rnd() * 8) : 0;
      l.push({ id, r, c: [], precio: Math.round(EQUIPO.precio(id) * (1.7 + r * 0.55 + rnd() * 0.6)) });
    }
    return { dia, l: l.sort((a, b) => ITEMS_EQ[a.id].t.localeCompare(ITEMS_EQ[b.id].t) || a.precio - b.precio) };
  }
  function subasta(n) {
    const p = EQUIPO.asegurar(), S = lotes();
    if (!p.subasta || p.subasta.dia !== S.dia) p.subasta = { dia: S.dia, comprados: [] };
    const repintar = () => { PANEL.cerrar(); subasta(n); };
    PANEL.abrir({ titulo: `Casa de subastas · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: 'Lotes de otros aventureros: cambian cada día. Compra al instante.', cuerpo: c => {
      lista(c);
      S.l.forEach((lot, i) => {
        const ya = p.subasta.comprados.includes(i), it = EQUIPO.nuevo(lot.id); it.r = lot.r;
        const ck = EQUIPO.puede(it);
        filaTxt(c, EQUIPO.nombre(it), EQUIPO.descr(it) + (ck.ok ? '' : ' · ✖ ' + ck.motivo), [[ya ? 'Vendido' : `Comprar ${fmt(lot.precio)} z`, () => {
          if (CUENTA.datos.zeny < lot.precio) return aviso('No te alcanza el zeny');
          if (p.inventory.length >= EQUIPO.MAX_MOCHILA) return aviso('La mochila está llena');
          CUENTA.datos.zeny -= lot.precio; p.inventory.push(it); p.subasta.comprados.push(i); guardar(); AUDIO.sfx('ef_coin.wav', 0.8); repintar();
        }, ya || CUENTA.datos.zeny < lot.precio]], EQUIPO.icono(it.id));
      });
    }, alCerrar: null });
  }

  // ================= Chef (comida para la próxima salida) =================
  const COMIDAS = {
    pan_fuerza: { nombre: 'Pan de fuerza', precio: 700, mods: { str: 4 }, desc: '+4 FUE en tu próxima salida.' },
    pan_agi: { nombre: 'Pan de agilidad', precio: 700, mods: { agi: 4 }, desc: '+4 AGI en tu próxima salida.' },
    pan_vit: { nombre: 'Pan de vitalidad', precio: 700, mods: { vit: 4 }, desc: '+4 VIT en tu próxima salida.' },
    pan_int: { nombre: 'Pan de inteligencia', precio: 700, mods: { int: 4 }, desc: '+4 INT en tu próxima salida.' },
    pan_des: { nombre: 'Pan de destreza', precio: 700, mods: { dex: 4 }, desc: '+4 DES en tu próxima salida.' },
    pan_sue: { nombre: 'Pan de suerte', precio: 700, mods: { luk: 4 }, desc: '+4 SUE en tu próxima salida.' },
    estofado: { nombre: 'Estofado de Poring', precio: 1200, mods: { vidaPct: 0.12, hpRegen: 1.2 }, desc: '+12% de vida máxima y regeneración.' },
    brocheta: { nombre: 'Brocheta de lobo', precio: 1800, mods: { dano: 0.1 }, desc: '+10% de daño.' },
    sopa: { nombre: 'Sopa de maná', precio: 1500, mods: { spPct: 0.25, spRegen: 1 }, desc: '+25% de SP máximo y recuperación.' },
  };
  function chef(n) {
    const p = pj(), repintar = () => { PANEL.cerrar(); chef(n); };
    PANEL.abrir({ titulo: `Ayudante de cocina · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: p.comida ? `Llevas lista: ${COMIDAS[p.comida].nombre}. Se usa al empezar tu próxima salida.` : 'Cocino platos que te ayudan en tu próxima salida (uno a la vez).', cuerpo: c => {
      lista(c);
      for (const id in COMIDAS) { const f = COMIDAS[id]; filaTxt(c, f.nombre, f.desc, [[p.comida === id ? 'Lista' : `Cocinar ${fmt(f.precio)} z`, () => { CUENTA.datos.zeny -= f.precio; p.comida = id; guardar(); AUDIO.sfx('ef_coin.wav', 0.8); repintar(); }, p.comida === id || CUENTA.datos.zeny < f.precio]]); }
    }, alCerrar: null });
  }

  // ================= Administrador de mercenarios (contrato de 3 salidas) =================
  const CONTRATOS = {
    arquero: { nombre: 'Mercenario arquero', precio: 5000, mods: { dano: 0.12, crit: 0.03 }, desc: '+12% de daño y +3% de crítico.' },
    lancero: { nombre: 'Mercenario lancero', precio: 6000, mods: { reduc: 0.08, vidaPct: 0.1 }, desc: '-8% de daño recibido y +10% de vida.' },
    espadachin: { nombre: 'Mercenario espadachín', precio: 8000, mods: { dano: 0.18, aspd: 0.05 }, desc: '+18% de daño y +5% de velocidad de ataque.' },
  };
  const SALIDAS_CONTRATO = 3;
  function mercenarios(n) {
    const p = pj(), repintar = () => { PANEL.cerrar(); mercenarios(n); };
    const m = p.mercenario;
    PANEL.abrir({ titulo: `Administrador de mercenarios · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: m ? `Contrato activo: ${CONTRATOS[m.id].nombre} (${m.salidas} salida(s) más).` : `Contrato por ${SALIDAS_CONTRATO} salidas. Los bonos se aplican desde que entras a un mundo.`, cuerpo: c => {
      lista(c);
      for (const id in CONTRATOS) { const k = CONTRATOS[id]; filaTxt(c, k.nombre, k.desc, [[m && m.id === id ? 'Activo' : `Contratar ${fmt(k.precio)} z`, () => { CUENTA.datos.zeny -= k.precio; p.mercenario = { id, salidas: SALIDAS_CONTRATO }; guardar(); AUDIO.sfx('ef_coin.wav', 0.8); repintar(); }, (m && m.id === id) || CUENTA.datos.zeny < k.precio]]); }
    }, alCerrar: null });
  }

  // ---- Al empezar una salida: se gasta la comida y una salida del contrato ----
  function alEmpezarSalida(mapa) {
    const p = pj(); if (!p || !G) return;
    if (CIUDADES[mapa]) { G.comida = G.merc = null; return; }   // en la ciudad no se gasta nada
    G.comida = p.comida && COMIDAS[p.comida] ? p.comida : null; p.comida = null;
    if (p.mercenario && CONTRATOS[p.mercenario.id]) { G.merc = p.mercenario.id; if (--p.mercenario.salidas <= 0) p.mercenario = null; } else G.merc = null;
    if (G.comida || G.merc) { guardar(); setTimeout(() => { if (G && !G.fin) G.aviso = { txt: [G.comida && COMIDAS[G.comida].nombre, G.merc && CONTRATOS[G.merc].nombre].filter(Boolean).join(' + '), t: 3, chico: true }; }, 0); }
  }
  function mods() {
    const m = {}, sumar = o => { for (const k in o) m[k] = (m[k] || 0) + o[k]; };
    if (G && G.comida && COMIDAS[G.comida]) sumar(COMIDAS[G.comida].mods);
    if (G && G.merc && CONTRATOS[G.merc]) sumar(CONTRATOS[G.merc].mods);
    return m;
  }
  function guardarPosicion() { const p = pj(), c = G && CIUDADES[G.ciudad] ? G.ciudad : 'prontera'; p.location = c; guardar(); aviso('Posición guardada: ' + CIUDADES[c].nombre + '. Volverás aquí con la Ala de Mariposa.'); }
  function hablar(rol, n) {
    const base = { titulo: n.nombre, sprite: n.sprite };
    switch (rol) {
      case 'correo': return buzon(n);
      case 'misiones': return tablon(n);
      case 'subasta': return subasta(n);
      case 'cocinero': return chef(n);
      case 'mercenario': return mercenarios(n);
      case 'armas': case 'armaduras': case 'sombreros': return EQUIPO.tienda(n, rol);
    }
  }
  // 0.18.0: resumen de misiones activas para el HUD
  function resumenHud() {
    const p = pj(); if (!p) return '';
    const a = misiones().activas; return Object.keys(a).map(id => { const m = MISIONES.find(x => x.id === id); return m ? `${a[id] >= m.n ? '✔' : '•'} ${m.nombre} ${Math.min(a[id], m.n)}/${m.n}` : ''; }).filter(Boolean).join('\n');
  }
  return { resumenHud, almacen, tablon, buzon, subasta, chef, mercenarios, hablar, alMatar, revisarCorreo, alEmpezarSalida, mods, guardarPosicion, MISIONES, COMIDAS, CONTRATOS, MAX_ACTIVAS };
})();
