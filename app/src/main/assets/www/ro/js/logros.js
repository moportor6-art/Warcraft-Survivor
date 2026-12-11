'use strict';
// Logros (0.15.1): por personaje. Se guardan en pj.logros ({id: fecha}) y pj.contadores (muertes, mvps, ciclo…).
// Se revisan cada pocos segundos en la partida y al abrir la ventana (tecla L, botón del menú de pausa).
const LOGROS = (() => {
  const pj = () => GUARDADO.pj;
  const cont = () => { const p = pj(); if (!p.contadores || typeof p.contadores !== 'object') p.contadores = {}; return p.contadores; };
  const hechos = () => { const p = pj(); if (!p.logros || typeof p.logros !== 'object') p.logros = {}; return p.logros; };
  const N = (v, m) => [Math.min(v, m), m];
  const mvpNombres = { baphomet: 'Baphomet', golden_bug: 'Golden Thief Bug', moonlight: 'Moonlight Flower', eddga: 'Eddga', orc_lord: 'Orc Lord', ork_hero: 'Orc Hero', osiris: 'Osiris', phreeoni: 'Phreeoni', dark_lord: 'Dark Lord', pharaoh: 'Pharaoh', doppelganger: 'Doppelganger', dracula: 'Dracula', drake: 'Drake' };
  const refMax = () => Math.max(0, ...Object.values(pj().equipment || {}).filter(Boolean).map(i => i.r || 0));
  const gano = id => !!((pj().records || {})[id] || {}).gano;
  const L = [];
  const add = (id, nombre, desc, prog) => L.push({ id, nombre, desc, prog });
  // Combate
  for (const [n, m] of [[1, 'Primera sangre'], [100, 'Cazador novato'], [1000, 'Cazador veterano'], [10000, 'Exterminador']]) add('muertes' + n, m, `Derrota ${n.toLocaleString('es-MX')} monstruo${n > 1 ? 's' : ''}.`, () => N(cont().muertes || 0, n));
  add('mvp1', 'Primer MVP', 'Derrota a un MVP.', () => N(cont().mvps || 0, 1));
  add('mvp10', 'Cazador de MVP', 'Derrota 10 MVP.', () => N(cont().mvps || 0, 10));
  add('mvp50', 'Leyenda de los MVP', 'Derrota 50 MVP.', () => N(cont().mvps || 0, 50));
  for (const id in mvpNombres) add('mvp_' + id, mvpNombres[id] + ' caído', `Derrota a ${mvpNombres[id]}.`, () => N((cont().mvpIds || {})[id] ? 1 : 0, 1));
  // Mundos
  for (const m of MUNDOS) add('mundo_' + m.id, m.nombre + ' conquistado', `Gana una salida en ${m.nombre}.`, () => N(gano(m.id) ? 1 : 0, 1));
  add('mundos_todos', 'Trotamundos', 'Gana en todos los mundos.', () => N(MUNDOS.filter(m => gano(m.id)).length, MUNDOS.length));
  add('ciclo2', 'Sin límite', 'Llega al ciclo 2 de una salida.', () => N((cont().ciclo || 0), 1));
  add('ciclo5', 'Inmortal', 'Llega al ciclo 5 de una salida.', () => N((cont().ciclo || 0), 4));
  // Personaje
  add('nivel30', 'Aventurero', 'Nivel base 30.', () => N(pj().baseLevel, 30));
  add('nivel60', 'Veterano', 'Nivel base 60.', () => N(pj().baseLevel, 60));
  add('nivel99', 'Nivel 99', 'Nivel base 99.', () => N(pj().baseLevel, 99));
  add('job50', 'Maestro de oficio', 'Nivel de Job 50.', () => N(pj().jobLevel, 50));
  add('clase2', 'Segunda clase', 'Cambia a una segunda clase.', () => N(CLASES[pj().class] && (CLASES[pj().class].base || CLASES[pj().class].trans) ? 1 : 0, 1));
  add('renacer1', 'Renacido', 'Renace por primera vez.', () => N(CUENTA.datos.renacer, 1));
  add('renacer3', 'Renacido ×3', 'Renace tres veces.', () => N(CUENTA.datos.renacer, 3));
  // Equipo y riqueza
  for (const r of [4, 7, 10]) add('ref' + r, `Refinado +${r}`, `Refina una pieza hasta +${r}.`, () => N(refMax(), r));
  add('cartas5', 'Coleccionista', 'Ten 5 cartas distintas en la bolsa.', () => N(Object.values(pj().cartas || {}).filter(n => n > 0).length, 5));
  add('zeny100k', 'Ahorrador', 'Ten 100.000 z guardados.', () => N(CUENTA.datos.zeny, 100000));
  add('zeny1m', 'Millonario', 'Ten 1.000.000 z guardados.', () => N(CUENTA.datos.zeny, 1000000));
  add('misiones5', 'Mandadero', 'Completa 5 misiones del tablón.', () => N(Object.values(((pj().misiones || {}).hechas) || {}).reduce((a, v) => a + (typeof v === 'number' ? v : 1), 0), 5));

  function contar(tipo, id) {
    if (!pj()) return;
    const c = cont();
    if (tipo === 'muertes') c.muertes = (c.muertes || 0) + 1;
    else if (tipo === 'mvp') { c.mvps = (c.mvps || 0) + 1; (c.mvpIds || (c.mvpIds = {}))[id] = 1; }
    else if (tipo === 'ciclo') c.ciclo = Math.max(c.ciclo || 0, id);
  }
  function revisar() {
    if (!pj()) return;
    const h = hechos(); let nuevos = 0;
    for (const l of L) {
      if (h[l.id]) continue;
      let p; try { p = l.prog(); } catch (e) { continue; }
      if (p[0] >= p[1]) {
        h[l.id] = Date.now(); nuevos++;
        if (typeof G !== 'undefined' && G && typeof obtener === 'function') { obtener('Logro: ' + l.nombre, 'assets/ui/items/panacea.png'); G.textos.push({ x: G.P.x, y: G.P.y - 70, v: '¡Logro! ' + l.nombre, t: 2, hab: true }); AUDIO.sfx('levelup.wav', 0.6); }
      }
    }
    if (nuevos) GUARDADO.guardar();
    return nuevos;
  }
  // 0.18.0: títulos: cada logro conseguido se puede usar como título junto a tu nombre (pj.titulo)
  const titulo = () => { const p = pj(), t = p && p.titulo, l = t && L.find(x => x.id === t); return l && hechos()[t] ? l.nombre : ''; };
  function usarTitulo(id) { pj().titulo = id || ''; GUARDADO.guardar(); abrir(); }
  const total = () => L.length, logrados = () => L.filter(l => hechos()[l.id]).length;
  function abrir() {
    if (!pj()) return;
    revisar();
    PANEL.abrir({ titulo: `Logros · ${logrados()}/${total()}`, texto: 'Se guardan en tu personaje.', cuerpo: c => {
      c.classList.add('lista-inv', 'lista-logros');
      const orden = [...L].sort((a, b) => (hechos()[b.id] ? 1 : 0) - (hechos()[a.id] ? 1 : 0));
      for (const l of orden) {
        const ok = !!hechos()[l.id], p = l.prog(), d = document.createElement('div');
        d.className = 'k-fila logro' + (ok ? ' ok' : '');
        d.innerHTML = `<div class="k-txt"><b></b><br><span></span></div><em></em>`;
        d.querySelector('b').textContent = (ok ? '★ ' : '☆ ') + l.nombre;
        d.querySelector('span').textContent = l.desc;
        d.querySelector('em').textContent = ok ? '' : `${Math.floor(p[0]).toLocaleString('es-MX')} / ${p[1].toLocaleString('es-MX')}`;
        if (ok) { const b = document.createElement('button'), uso = pj().titulo === l.id; b.textContent = uso ? '✔ Título' : 'Usar título'; b.onclick = () => { PANEL.cerrar(); usarTitulo(uso ? '' : l.id); }; d.querySelector('em').appendChild(b); }
        c.appendChild(d);
      }
    } });
  }
  return { contar, revisar, abrir, total, logrados, L, titulo, usarTitulo };
})();
