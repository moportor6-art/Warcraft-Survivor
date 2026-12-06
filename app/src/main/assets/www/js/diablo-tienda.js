'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  MERCADERES DE SANTUARIO (0.18)
//  · Un mercader por acto, como los del original (Gheed, Elzix, Alkor, Jamella y Anya), con su voz en español.
//  · Compra: armas, armaduras (normales, superiores y mágicas), anillos y amuletos, pociones de todos los niveles
//    y los Tomos de habilidad (+1 ranura activa o pasiva para siempre en esa clase).
//  · Apostar: objetos sin identificar que pueden salir mágicos, raros, de conjunto o únicos.
//  · Vender lo que llevas en el inventario.
//  · Tienda entre franquicias: el mercader trae también lo de Azeroth (Mercado Goblin) y Koprulu (Liga Kel-Moriana);
//    y si juegas con una clase de Diablo en Azeroth o Koprulu, Gheed viaja contigo.
//  Todo se paga con el oro de la partida.
// ═══════════════════════════════════════════════════════════════════════════
const D2TIENDA = (() => {
  const $ = id => document.getElementById(id);
  const MERC = { 1: ['d2_gheed', 'Gheed'], 2: ['d2_elzix', 'Elzix'], 3: ['d2_alkor', 'Alkor'], 4: ['d2_jamella', 'Jamella'], 5: ['d2_anya', 'Anya'] };
  const Q = { normal: 1, superior: 1.4, magico: 2.5, raro: 5, conjunto: 8, unico: 12 };
  const PRECIO_POC = [0, 8, 15, 30, 55, 90];
  const MAX_TOMOS = 3;
  let T = null, tab = 'armas', sel = null;

  const es = () => !!(G && G.p && G.p.d2);
  function iniciar() {
    T = null; ocultarBoton();
    if (!G || G.modo === 'sheeptag') return;
    const diablo = G.mapa.fq === 'diablo';
    if (!diablo && !es()) return;   // en Azeroth y Koprulu, solo si juegas con una clase de Diablo
    const [look, n] = MERC[diablo ? G.mapa.acto || 1 : 1];
    const q = MAPA.activo ? MAPA.puntoAparicion(G.p.x, G.p.y, 190) : null;
    T = { x: q ? q[0] : G.p.x + 170, y: q ? q[1] : G.p.y - 40, look, n: diablo ? n : n + ' (de viaje)', cerca: false, stock: null, apuestas: null };
    ARTE.precargar([look]);
  }
  // ─── precios ───
  function precio(it) {
    if (it.k === 'poc') return PRECIO_POC[it.niv] || 200;
    if (it.k === 'eng') { const n = /^r\d\d$/.test(it.code) ? +it.code.slice(1) : 0; return n ? Math.round(10 * Math.pow(n, 1.7)) : 15 * (1 + ['c', 'f', 's', 'l', 'p'].indexOf(it.code[1] === 'k' ? 'c' : it.code[1])) * 2; }
    const b = D2_BASES[it.code] || {}, base = 8 + (b.lvl || 1) * 3 + (b.soloMagico ? 40 : 0);
    return Math.round(base * (Q[it.q] || 1) * (1 + (it.props || []).length * 0.3) * (1 + (G.mapa.orden || 0) * 0.06));
  }
  const venta = it => Math.max(1, Math.floor(precio(it) / 4));
  function precioApuesta(code) { const b = D2_BASES[code]; return Math.round((b.soloMagico ? (code === 'amu' ? 350 : 250) : 60 + b.lvl * 6) * (1 + (G.mapa.orden || 0) * 0.06)); }
  function precioTomo(tipo) { const r = tomos(); return 700 * (1 + (r[tipo] || 0)); }
  function tomos() { PERFIL.d2ranuras = PERFIL.d2ranuras || {}; return PERFIL.d2ranuras[G.p.pj] = PERFIL.d2ranuras[G.p.pj] || { act: 0, pas: 0 }; }
  // ─── mercancía (se repone cada vez que entras en un mapa) ───
  function cercanas(ml, f) { return Object.entries(D2_BASES).filter(([, b]) => !b.soloMagico && f(b) && b.lvl <= ml + 3 && b.lvl >= ml - 18).map(([k]) => k); }
  function reponer() {
    const ml = D2OBJ.nivelMapa(), cl = G.p.pj;
    const hacer = code => { const r = Math.random(); let it = D2OBJ.base(code, r < 0.25 ? 'superior' : 'normal'); if (r > 0.6) it = D2OBJ.magico(D2OBJ.base(code), ml); return it; };
    const armas = cercanas(ml, b => b.slot === 'arma' && (!b.clase || b.clase === cl)), arm = cercanas(ml, b => b.slot !== 'arma' && (!b.clase || b.clase === cl));
    const azar = (l, n) => { const o = []; for (let i = 0; i < n && l.length; i++) o.push(l[Math.floor(Math.random() * l.length)]); return o; };
    T.stock = {
      armas: azar(armas, 10).map(hacer),
      armaduras: azar(arm, 12).map(hacer).concat([D2OBJ.magico(D2OBJ.base('rin'), ml), D2OBJ.magico(D2OBJ.base('amu'), ml)]),
      varios: [],
    };
    const tope = Math.min(5, D2OBJ.nivelPocion(ml) + 1);
    for (let n = 1; n <= tope; n++) T.stock.varios.push(D2OBJ.pocion('vida', n), D2OBJ.pocion('mana', n));
    T.apuestas = apuestas(ml);
  }
  function apuestas(ml) {
    const l = Object.entries(D2_BASES).filter(([, b]) => !b.soloMagico && b.lvl <= ml + 5 && b.lvl >= ml - 25).map(([k]) => k);
    const o = ['rin', 'amu']; for (let i = 0; i < 12 && l.length; i++) o.push(l[Math.floor(Math.random() * l.length)]);
    return o;
  }
  // apostar: sale sin identificar y puede ser cualquier cosa (más fácil que en el original: este es un juego corto)
  function apostar(code) {
    const ml = D2OBJ.nivelMapa() + 4, r = Math.random();
    let it = null;
    if (r < 0.04) it = D2OBJ.unico(D2OBJ.base(code), ml);
    if (!it && r < 0.10) it = D2OBJ.deConjunto(D2OBJ.base(code), ml);
    if (!it && r < 0.32) it = D2OBJ.raro(D2OBJ.base(code), ml);
    if (!it) it = D2OBJ.magico(D2OBJ.base(code), ml);
    return it;
  }
  // ─── botón y ventana ───
  function boton() {
    let b = $('btn-d2tienda');
    if (!b) {
      b = document.createElement('button'); b.id = 'btn-d2tienda'; b.setAttribute('aria-label', 'Mercader');
      b.innerHTML = '<img alt="" src="assets/ui/d2/obj/invrin1.webp"><span></span>';
      b.onclick = abrir; document.body.appendChild(b);
    }
    return b;
  }
  function ocultarBoton() { const b = $('btn-d2tienda'); if (b) b.style.display = 'none'; }
  function revisar() {
    if (!T || !G) return;
    if (G.fin) { ocultarBoton(); return; }
    const cerca = (T.x - G.p.x) ** 2 + (T.y - G.p.y) ** 2 < 120 * 120;
    if (cerca !== T.cerca) { T.cerca = cerca; const b = boton(); b.querySelector('span').textContent = T.n; b.style.display = cerca ? 'flex' : 'none'; if (cerca) AUDIO.sfx('clic'); }
  }
  function dibujar(x) {
    if (!T) return;
    const pulso = 0.5 + 0.5 * Math.sin(G.t * 3);
    x.globalAlpha = 0.25 + 0.25 * pulso; x.strokeStyle = '#ffd040'; x.lineWidth = 2; x.beginPath(); x.ellipse(T.x, T.y, 26, 11, 0, 0, 6.283); x.stroke(); x.globalAlpha = 1;
    if (!ARTE.sprite(x, T.look, 'stand', G.t, Math.PI * 0.5, T.x, T.y, 1, { sinCruce: false })) { x.fillStyle = '#c0a060'; x.beginPath(); x.arc(T.x, T.y - 16, 8, 0, 6.283); x.fill(); }
    x.font = '10px Georgia, serif'; x.textAlign = 'center'; const tw = x.measureText(T.n).width + 8;
    x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(T.x - tw / 2, T.y - 74, tw, 13); x.fillStyle = '#e8e8e8'; x.fillText(T.n, T.x, T.y - 64);
  }
  function crearVentana() {
    if ($('d2tienda')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div class="pantalla modal d2" id="d2tienda"><div class="caja d2caja d2t-caja">
        <h2 id="d2t-titulo"></h2><div class="d2a-pts" id="d2t-oro"></div>
        <div class="pestanas" id="d2t-tabs"></div>
        <div class="d2t-cuerpo"><div class="d2t-lista" id="d2t-lista"></div><div class="d2t-lado"><div class="d2o-det" id="d2t-det"></div><div class="botones" id="d2t-bot"></div></div></div>
        <div class="botones"><button class="btn gris" id="d2t-inv">Inventario</button><button class="btn rojo" id="d2t-cerrar">Salir</button></div>
      </div></div>`);
    $('d2t-cerrar').onclick = cerrar;
    $('d2t-inv').onclick = () => { cerrar(true); D2.abrirInv && D2.abrirInv(); };
  }
  function abrir() {
    if (!T || !G || G.fin || G.modal) return;
    crearVentana();
    if (!T.stock) reponer();
    tab = es() ? (tab || 'armas') : 'azeroth'; if (!es() && !/azeroth|koprulu/.test(tab)) tab = 'azeroth';
    sel = null; pintar(); UI.modal('d2tienda');
    AUDIO.voz(T.look, 'si');
  }
  function cerrar(sinVoz) { UI.cerrarModal('d2tienda'); if (!sinVoz && T) AUDIO.voz(T.look, 'listo'); }
  function tabs() {
    const l = es() ? [['armas', 'Armas'], ['armaduras', 'Armaduras'], ['varios', 'Varios'], ['apostar', 'Apostar'], ['vender', 'Vender']] : [];
    return l.concat([['azeroth', 'Azeroth'], ['koprulu', 'Koprulu']]);
  }
  function tarjeta(ico, nombre, col, pr, caro, fn, esSel) {
    const b = document.createElement('button'); b.className = 'd2t-art' + (caro ? ' caro' : '') + (esSel ? ' sel' : '');
    b.innerHTML = `<img src="${ico}" alt=""><span style="color:${col}">${nombre}</span><b>${pr}</b>`;
    b.onclick = fn; return b;
  }
  function pintar() {
    const oro = Math.floor(G.oroPartida), ico = FRANQ[G.mapa.fq].icoMoneda;
    $('d2t-titulo').textContent = T.n;
    $('d2t-oro').innerHTML = `Oro de la partida: ${ico} <b>${oro}</b>`;
    const tb = $('d2t-tabs'); tb.innerHTML = '';
    for (const [id, n] of tabs()) { const b = document.createElement('button'); b.className = 'pestana' + (tab === id ? ' sel' : ''); b.textContent = n; b.onclick = () => { tab = id; sel = null; AUDIO.sfx('clic'); pintar(); }; tb.appendChild(b); }
    const l = $('d2t-lista'), det = $('d2t-det'), bot = $('d2t-bot'); l.innerHTML = ''; det.innerHTML = ''; bot.innerHTML = '';
    const boton = (t, fn, cls) => { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = t; b.onclick = fn; bot.appendChild(b); };
    const icoObj = it => 'assets/ui/d2/obj/' + it.ico + '.webp';
    if (tab === 'armas' || tab === 'armaduras' || tab === 'varios') {
      const lista = T.stock[tab].slice();
      if (tab === 'varios') for (const tipo of ['act', 'pas']) if (tomos()[tipo] < MAX_TOMOS) lista.push({ tomo: tipo, n: tipo === 'act' ? 'Tomo de habilidad activa' : 'Tomo de habilidad pasiva', col: '#ffd060', ico: 'invbbk' });
      for (const it of lista) {
        const pr = it.tomo ? precioTomo(it.tomo) : precio(it);
        l.appendChild(tarjeta(it.tomo ? 'assets/ui/d2/obj/invbbk.webp' : icoObj(it), it.n, it.col, ico + ' ' + pr, oro < pr, () => { sel = it; pintar(); }, sel === it));
      }
      if (sel) {
        const pr = sel.tomo ? precioTomo(sel.tomo) : precio(sel);
        if (sel.tomo) det.innerHTML = `<b style="color:${sel.col}">${sel.n}</b><div>+1 ranura de habilidad ${sel.tomo === 'act' ? 'activa' : 'pasiva'} para ${PJ[G.p.pj].n}, para siempre (tienes +${tomos()[sel.tomo]} de ${MAX_TOMOS}).</div>`;
        else det.innerHTML = `<b style="color:${sel.col}">${sel.n}</b><div>${D2OBJ.lineas(sel).join('<br>')}</div>`;
        boton(`Comprar (${ico} ${pr})`, () => comprar(sel, pr));
      } else det.innerHTML = '<div class="gris">Toca un objeto para verlo.</div>';
    } else if (tab === 'apostar') {
      for (const code of T.apuestas) {
        const b = D2_BASES[code], pr = precioApuesta(code);
        l.appendChild(tarjeta('assets/ui/d2/obj/' + (b.icos ? b.icos[0] : b.ico) + '.webp', b.n, '#e0e0e0', ico + ' ' + pr, oro < pr, () => { sel = code; pintar(); }, sel === code));
      }
      det.innerHTML = sel ? `<b>${D2_BASES[sel].n}</b><div class="gris">Sin identificar: puede salir mágico, raro, de conjunto o único.</div>` : '<div class="gris">Apuesta: compras el objeto sin saber qué saldrá.</div>';
      if (sel) boton(`Apostar (${ico} ${precioApuesta(sel)})`, () => {
        const pr = precioApuesta(sel); if (G.oroPartida < pr) return AUDIO.sfx('aviso');
        const it = apostar(sel); if (!D2OBJ.meter(it)) return UI.anunciar('Inventario lleno', 'Vende o tira algo');
        G.oroPartida -= pr; AUDIO.sfx('cofre'); recalcular();
        UI.anunciar(it.n, it.q === 'unico' ? '¡Único!' : it.q === 'conjunto' ? '¡De conjunto!' : it.q === 'raro' ? 'Raro' : 'Mágico');
        T.apuestas[T.apuestas.indexOf(sel)] = apuestas(D2OBJ.nivelMapa())[2 + Math.floor(Math.random() * 12)] || sel; sel = null; pintar();
      });
      boton('Otros objetos', () => { T.apuestas = apuestas(D2OBJ.nivelMapa()); sel = null; AUDIO.sfx('clic'); pintar(); }, 'gris');
    } else if (tab === 'vender') {
      const d = G.p.d2;
      for (const o of d.inv.items) l.appendChild(tarjeta(icoObj(o.it), o.it.n, o.it.col, '+' + venta(o.it), false, () => { sel = o.it; pintar(); }, sel === o.it));
      if (!d.inv.items.length) det.innerHTML = '<div class="gris">No llevas nada en el inventario. (Lo que tienes puesto no se vende aquí: quítatelo antes.)</div>';
      else if (sel) {
        det.innerHTML = `<b style="color:${sel.col}">${sel.n}</b><div>${D2OBJ.lineas(sel).join('<br>')}</div>`;
        boton(`Vender (+${venta(sel)})`, () => { d.inv.items = d.inv.items.filter(o => o.it !== sel); G.oroPartida += venta(sel); AUDIO.sfx('oro'); recalcular(); sel = null; pintar(); });
      } else det.innerHTML = '<div class="gris">Toca lo que quieras vender.</div>';
    } else {   // tiendas de las otras franquicias (los objetos de Warcraft III y StarCraft)
      const tipo = tab === 'azeroth' ? 'mercado' : 'sc_liga';
      for (const a of EVENTOS.articulos(tipo)) {
        if (a.bloq) continue;
        const pr = EVENTOS.precio(a.id);
        l.appendChild(tarjeta('assets/iconos/' + a.it.btn + '.webp', a.it.n, '#e0e0e0', ico + ' ' + pr, oro < pr, () => { sel = a; pintar(); }, sel === a));
      }
      if (sel) { det.innerHTML = `<b>${sel.it.n}</b><div>${sel.it.d}</div>`; boton(`Comprar (${ico} ${EVENTOS.precio(sel.id)})`, () => { if (EVENTOS.comprar(sel.id)) pintar(); else AUDIO.sfx('aviso'); }); }
      else det.innerHTML = `<div class="gris">${tab === 'azeroth' ? 'Lo que trae del Mercado Goblin de Azeroth.' : 'Lo que trae de la Liga Kel-Moriana de Koprulu.'} Sirve para cualquier héroe.</div>`;
    }
  }
  function comprar(it, pr) {
    if (G.oroPartida < pr) return AUDIO.sfx('aviso');
    if (it.tomo) {
      const r = tomos(); if (r[it.tomo] >= MAX_TOMOS) return;
      r[it.tomo]++; guardarPerfil(); G.oroPartida -= pr; AUDIO.sfx('nivel');
      UI.anunciar(it.n, `+1 ranura ${it.tomo === 'act' ? 'activa' : 'pasiva'} para ${PJ[G.p.pj].n} (para siempre)`);
      sel = null; pintar(); return;
    }
    const lista = T.stock[tab], copia = it.k === 'poc' ? D2OBJ.pocion(it.t, it.niv) : it;   // las pociones no se acaban
    const ok = it.k === 'poc' ? D2OBJ.recoger({ v: copia }) : D2OBJ.meter(copia);
    if (!ok) return UI.anunciar('Inventario lleno', 'Vende o tira algo');
    G.oroPartida -= pr; AUDIO.sfx('oro');
    if (it.k !== 'poc') { lista.splice(lista.indexOf(it), 1); sel = null; }
    recalcular(); pintar();
  }
  // ─── enganches ───
  {
    const np = nuevaPartida;
    nuevaPartida = function (...a) { const r = np.apply(this, a); iniciar(); return r; };
    const ac = actualizar;
    actualizar = function (dt) { ac(dt); revisar(); };
  }
  return { iniciar, revisar, dibujar, abrir, cerrar, precio, venta, apostar, reponer, get estado() { return T; }, set estado(v) { T = v; } };
})();
