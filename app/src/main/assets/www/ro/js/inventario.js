'use strict';
// Inventario y vendedor (0.10.5): pociones y alas con los precios de rAthena (pre-renewal). Se guarda en el personaje (cuenta.inventario).
const INV = (() => {
  const ITEMS = {
    pocion_roja:   { nombre: 'Poción Roja',   icono: 'pocion.png',        precio: 50,   cura: [45, 65],   pct: 0.15, desc: 'Cura 45–65 de vida (mínimo 15% de tu vida máxima).', tecla: 'F1' },
    pocion_naranja: { nombre: 'Poción Naranja', icono: 'pocion_naranja.png', precio: 200, cura: [105, 145], pct: 0.3, desc: 'Cura 105–145 de vida (mínimo 30% de tu vida máxima).', tecla: 'F2' },
    pocion_blanca: { nombre: 'Poción Blanca', icono: 'pocion_blanca.png', precio: 1200, cura: [325, 405], pct: 0.5,  desc: 'Cura 325–405 de vida (mínimo 50% de tu vida máxima).', tecla: 'F3' },
    pocion_azul:   { nombre: 'Poción Azul',   icono: 'pocion_azul.png',   precio: 5000, sp: [40, 60], desc: 'Recupera 40–60 SP (mínimo 30% de tu SP máximo).', tecla: 'F4' },
    ala_mosca:     { nombre: 'Ala de Mosca',  icono: 'ala_mosca.png',     precio: 60,   desc: 'Te lleva a un punto al azar del mismo mapa.', tecla: 'F5' },
    pocion_verde:  { nombre: 'Poción Verde', icono: 'pocion_verde.png',  precio: 40,   estados: ['veneno', 'silencio', 'ceguera'], desc: 'Cura Veneno, Silencio y Ceguera.', tecla: 'F7' },
    panacea:       { nombre: 'Panacea',       icono: 'panacea.png',       precio: 500,  estados: ['veneno', 'silencio', 'ceguera', 'maldicion', 'aturdir', 'congelar'], desc: 'Cura todos los estados alterados.', tecla: 'F8' },
    flecha:        { nombre: 'Flecha',        icono: 'flecha.png',        precio: 50, lote: 50, desc: 'Munición normal (paquete de 50). «Usar» la elige.' },
    flecha_plata:  { nombre: 'Flecha de Plata',  icono: 'flecha_plata.png',  precio: 150, lote: 50, desc: 'Sagrada. Paquete de 50. «Usar» la elige.' },
    flecha_fuego:  { nombre: 'Flecha de Fuego',  icono: 'flecha_fuego.png',  precio: 150, lote: 50, desc: 'Fuego. Paquete de 50. «Usar» la elige.' },
    flecha_acero:  { nombre: 'Flecha de Acero',  icono: 'flecha_acero.png',  precio: 180, lote: 50, desc: 'Neutra, más daño. Paquete de 50. «Usar» la elige.' },
    flecha_cristal: { nombre: 'Flecha de Cristal', icono: 'flecha_cristal.png', precio: 150, lote: 50, desc: 'Agua. Paquete de 50. «Usar» la elige.' },
    flecha_viento: { nombre: 'Flecha de Viento', icono: 'flecha_viento.png', precio: 150, lote: 50, desc: 'Viento. Paquete de 50. «Usar» la elige.' },
    flecha_piedra: { nombre: 'Flecha de Piedra', icono: 'flecha_piedra.png', precio: 150, lote: 50, desc: 'Tierra. Paquete de 50. «Usar» la elige.' },
    flecha_veneno: { nombre: 'Flecha de Veneno', icono: 'flecha_veneno.png', precio: 150, lote: 50, desc: 'Veneno. Paquete de 50. «Usar» la elige.' },
    ala_mariposa:  { nombre: 'Ala de Mariposa', icono: 'ala_mariposa.png', precio: 300, desc: 'Vuelves a la ciudad donde guardaste tu posición (Prontera por defecto) con el zeny que hayas ganado.', tecla: 'F6' },
  };
  const ORDEN = Object.keys(ITEMS);
  const ATAJOS = ORDEN.filter(id => ITEMS[id].tecla).sort((a, b) => +ITEMS[a].tecla.slice(1) - +ITEMS[b].tecla.slice(1));   // los que van en la barra F1–F8
  const bolsa = () => { const c = CUENTA.datos; if (!c.inventario) c.inventario = {}; return c.inventario; };
  const cant = id => bolsa()[id] || 0;
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const icono = id => `assets/ui/items/${ITEMS[id].icono}`;
  const az = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const aviso = (t, ms = 2) => { if (G) G.aviso = { txt: t, t: ms, chico: true }; };

  function comprar(id, n = 1) {
    const c = CUENTA.datos, p = ITEMS[id].precio * n;
    if (c.zeny < p) return false;
    c.zeny -= p; bolsa()[id] = cant(id) + n * (ITEMS[id].lote || 1); GUARDADO.guardar(); return true;
  }
  function vender(id) {
    if (cant(id) < 1) return false;
    const l = ITEMS[id].lote || 1; bolsa()[id]--; CUENTA.datos.zeny += Math.max(1, Math.floor(ITEMS[id].precio / l / 2)); GUARDADO.guardar(); return true;
  }
  // Usar un objeto (desde el inventario o los atajos F1–F6). Devuelve true si se gastó.
  function usar(id) {
    if (!G || G.fin || cant(id) < 1) return false;
    const it = ITEMS[id], P = G.P;
    if (it.lote) {   // flechas: elegir munición
      CUENTA.datos.flecha = id; aviso('Munición: ' + it.nombre); GUARDADO.guardar(); return false;
    } else if (it.estados) {
      if (!COMBATE.curar(it.estados)) { aviso('No tienes ningún estado que curar'); return false; }
      efecto('recovery', P.x, P.y, 0.5); AUDIO.sfx('_heal_effect.wav', 0.6);
    } else if (it.cura) {
      if (P.vida >= G.D.vidaMax) { aviso('Ya tienes la vida completa'); return false; }
      const v = Math.max(az(it.cura[0], it.cura[1]), Math.round(it.pct * G.D.vidaMax));
      P.vida = Math.min(G.D.vidaMax, P.vida + v);
      G.textos.push({ x: P.x, y: P.y - 30, v: '+' + v, t: 0.9, propio: false, cura: true });
    } else if (it.sp) {
      if (P.sp >= G.D.spMax) { aviso('Ya tienes el SP completo'); return false; }
      const v = Math.max(az(it.sp[0], it.sp[1]), Math.round(0.3 * G.D.spMax));
      P.sp = Math.min(G.D.spMax, P.sp + v);
      G.textos.push({ x: P.x, y: P.y - 30, v: '+' + v + ' SP', t: 0.9, hab: true });
    } else if (id === 'ala_mosca') {
      const M = MAPA.datos; let ok = false;
      for (let i = 0; i < 200 && !ok; i++) {
        const x = 150 + Math.random() * (M.ancho - 300), y = 150 + Math.random() * (M.alto - 300);
        if (MAPA.libre(x, y) && Math.hypot(x - P.x, y - P.y) > 500) { P.x = x; P.y = y; ok = true; }
      }
      if (!ok) { aviso('No se pudo teletransportar'); return false; }
      if (G.mascota) { G.mascota.x = P.x - 20; G.mascota.y = P.y + 10; }
      if (typeof NAV !== 'undefined') NAV.recalcular();
    } else if (id === 'ala_mariposa') {
      if (G.ciudad) { aviso('Ya estás en ' + G.mundo.nombre); return false; }
      bolsa()[id]--; GUARDADO.guardar();
      CUENTA.ganar(G.zeny); registrarRecord(G.ciclo > 0); reiniciarSalida();
      const loc = GUARDADO.pj.location, c = CIUDADES[loc] ? loc : 'prontera';   // 0.22: vuelves a la ciudad donde guardaste tu posición
      UI.aCiudad(c, c === 'prontera' ? 'llegada_sur' : null, `Volviste a ${CIUDADES[c].nombre} con ${fmt(G.zeny)} zeny`);
      return true;
    }
    bolsa()[id]--; GUARDADO.guardar();
    return true;
  }

  // ---- Ventanas ----
  function fila(c, id, boton, accion, extra) {
    const it = ITEMS[id], d = document.createElement('div'); d.className = 'k-fila';
    d.innerHTML = `<img class="inv-ico" src="${icono(id)}" alt=""><div class="k-txt"><b></b><br><span></span></div><button></button>`;
    d.querySelector('b').textContent = `${it.nombre} ×${cant(id)}`; d.querySelector('span').textContent = (extra ? extra + ' · ' : '') + it.desc;
    const b = d.querySelector('button'); b.textContent = boton.txt; b.disabled = !!boton.off; b.onclick = accion; c.appendChild(d);
  }
  function abrir() {
    if (!G) return;
    const repintar = () => { if (G.modal === 'panel') { PANEL.cerrar(); abrir(); } };
    PANEL.abrir({ titulo: `Inventario · ${fmt(CUENTA.datos.zeny)} z`, texto: '', cuerpo: c => {
      c.classList.add('lista-inv');
      for (const id of ORDEN) fila(c, id, { txt: 'Usar', off: cant(id) < 1 }, () => { usar(id); if (G && G.modal === 'panel') repintar(); }, ITEMS[id].tecla);
      if (typeof ARTE !== 'undefined') {   // 0.54.1: materiales de artesanía (no se venden; sirven para el Herrero de leyendas)
        const b = ARTE.bolsa(), ids = Object.keys(b).filter(i => b[i] > 0).sort((x, y) => x - y);
        if (ids.length) {
          const t = document.createElement('div'); t.className = 'k-txt'; t.style.cssText = 'padding:8px 4px 2px;font-weight:bold'; t.textContent = 'Materiales (no se venden)'; c.appendChild(t);
          for (const id of ids) {
            const d = document.createElement('div'); d.className = 'k-fila';
            d.innerHTML = `<img class="inv-ico" src="assets/ui/items/mat/${id}.png" alt=""><div class="k-txt"><b></b><br><span></span></div>`;
            d.querySelector('b').textContent = `${ARTE.mat(id).n} ×${b[id]}`; d.querySelector('span').textContent = 'Material de artesanía: se gasta en el Herrero de leyendas.';
            c.appendChild(d);
          }
        }
      }
    } });
  }
  function tienda(n) {
    const repintar = () => { PANEL.cerrar(); tienda(n); };
    PANEL.abrir({ titulo: `${n ? n.nombre : 'Vendedor'} · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: 'Compra con tu zeny guardado. Vender te da la mitad del precio.', cuerpo: c => {
      c.classList.add('lista-inv');
      for (const id of ORDEN) {
        const it = ITEMS[id], d = document.createElement('div'); d.className = 'k-fila';
        d.innerHTML = `<img class="inv-ico" src="${icono(id)}" alt=""><div class="k-txt"><b></b><br><span></span></div><button class="c"></button><button class="v"></button>`;
        d.querySelector('b').textContent = `${it.nombre} (tienes ${cant(id)})`; d.querySelector('span').textContent = it.desc;
        const bc = d.querySelector('.c'), bv = d.querySelector('.v');
        bc.textContent = `Comprar${it.lote ? ' ×' + it.lote : ''} ${fmt(it.precio)} z`; bc.disabled = CUENTA.datos.zeny < it.precio;
        bc.onclick = () => { if (comprar(id)) { AUDIO.sfx('ef_coin.wav', 0.8); repintar(); } };
        bv.textContent = `Vender ${fmt(it.precio / (it.lote || 1) / 2)} z`; bv.disabled = cant(id) < 1;
        bv.onclick = () => { if (vender(id)) { AUDIO.sfx('ef_coin.wav', 0.8); repintar(); } };
        c.appendChild(d);
      }
    }, alCerrar: null });
  }

  // ---- Atajos en el HUD (en los mundos) ----
  let clave = '';
  function hud() {
    const cont = $('h-items'); if (!cont) return;
    const k = ATAJOS.map(cant).join();
    if (!cont.children.length) {
      cont.innerHTML = ATAJOS.map(id => `<div class="slot-item" data-id="${id}"><img src="${icono(id)}" alt=""><em></em><small>${ITEMS[id].tecla}</small></div>`).join('');
      for (const s of cont.children) s.onclick = () => { if (G && !G.modal) usar(s.dataset.id); };
    }
    if (k === clave) return; clave = k;
    for (const s of cont.children) { const n = cant(s.dataset.id); s.children[1].textContent = n; s.classList.toggle('vacio', !n); }
  }
  function tecla(code) {
    const i = { F1: 0, F2: 1, F3: 2, F4: 3, F5: 4, F6: 5, F7: 6, F8: 7 }[code];
    if (i === undefined || !G || G.modal || G.fin) return false;
    if (ATAJOS[i]) usar(ATAJOS[i]); return true;
  }
  return { ITEMS, ORDEN, cant, comprar, vender, usar, abrir, tienda, hud, tecla };
})();
