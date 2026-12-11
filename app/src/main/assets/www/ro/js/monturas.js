'use strict';
// Monturas, compañeros y oficios (0.24)
//  · Peco Peco (Caballero, Cruzado y sus formas trans): +25% de movimiento; se dibuja con el sprite original del Peco Peco bajo tu personaje.
//  · Carro (rama del Mercader): imán de botín +35% y +10% de zeny.
//  · Compañeros: Homúnculo (Lif, Amistr, Filir, Vanilmirth: sprites originales de homun/) para Alquimista/Creador y Lobo (Warg) para la rama del Arquero y el Bardo.
//  · Oficios: Forja (Hollegren fabrica armas), Alquimia (pociones por lote).
// Todo se guarda en el personaje: pj.monturas = { peco, montado, carro, compa, compaActiva }.
const MONT = (() => {
  const pj = () => GUARDADO.pj;
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const PECO_C = ['knight', 'lordknight', 'crusader', 'paladin'];
  const CARRO_C = ['merchant', 'blacksmith', 'whitesmith', 'alchemist', 'creator'];
  const HERRERO_C = ['blacksmith', 'whitesmith'], ALQUI_C = ['alchemist', 'creator'];
  const PRECIO = { peco: 2500, carro: 1500 };
  // Compañeros: spr = sprite original; rango/cd/mult como el mercenario; cura = % de tu vida cada 4 s; mods = bonos mientras te acompaña
  const COMPAS = {
    lif:        { nombre: 'Lif',          spr: 'h_lif',        precio: 4000, rango: 50, cd: 1.1, mult: 0.8, cura: 0.012, desc: 'Cura el 1,2% de tu vida cada 4 s', clases: ALQUI_C },
    amistr:     { nombre: 'Amistr',       spr: 'h_amistr',     precio: 4000, rango: 46, cd: 1.0, mult: 1.1, mods: { vit: 4 }, desc: '+4 VIT y pelea cuerpo a cuerpo', clases: ALQUI_C },
    filir:      { nombre: 'Filir',        spr: 'h_filir',      precio: 4500, rango: 46, cd: 0.6, mult: 1.4, mods: { vel: 0.05 }, desc: 'Rápido: ataca seguido y +5% de movimiento', clases: ALQUI_C },
    vanilmirth: { nombre: 'Vanilmirth',   spr: 'h_vanilmirth', precio: 4500, rango: 46, cd: 1.0, mult: 1, azar: [0.4, 3.2], desc: 'Su daño es una sorpresa: de 40% a 320%', clases: ALQUI_C },
    lobo:       { nombre: 'Lobo (Warg)',  spr: 'wolf',         precio: 3500, rango: 50, cd: 0.8, mult: 1.3, desc: 'Muerde seguido a los enemigos cercanos', clases: ['hunter', 'sniper', 'bard', 'clown', 'archer'] },
  };
  const est = () => { const p = pj(); if (!p) return {}; return p.monturas || (p.monturas = { peco: false, montado: true, carro: false, compa: null, compaActiva: true }); };
  const clase = () => (G && G.P && G.P.clase) || (pj() && pj().class) || 'novice';
  const puedePeco = (c = clase()) => PECO_C.includes(c);
  const puedeCarro = (c = clase()) => CARRO_C.includes(c);
  const compasDe = (c = clase()) => Object.keys(COMPAS).filter(k => COMPAS[k].clases.includes(c));
  const montado = () => { const e = est(); return !!(e.peco && e.montado && puedePeco() && G && !G.fin); };
  const conCarro = () => { const e = est(); return !!(e.carro && puedeCarro()); };
  const aviso = (t, s = 2.5) => { if (G) G.aviso = { txt: t, t: s, chico: true }; };

  function mods() {
    const m = {}, e = est(), sumar = o => { for (const k in o) m[k] = (m[k] || 0) + o[k]; };
    if (!pj()) return m;
    if (e.peco && e.montado && puedePeco()) sumar({ vel: 0.25 });
    if (e.carro && puedeCarro()) sumar({ iman: 0.35, zenyPct: 0.1 });
    const k = e.compa && COMPAS[e.compa];
    if (k && k.mods && e.compaActiva !== false && compasDe().includes(e.compa)) sumar(k.mods);
    return m;
  }

  // ---- Compañero en la salida: te sigue, pelea y (Lif) te cura ----
  function alEmpezar() {
    if (!G) return;
    const e = est(), k = e.compa && COMPAS[e.compa];
    G.compa = k && e.compaActiva !== false && !G.ciudad && compasDe().includes(e.compa) ? e.compa : null;
    G.compaE = null;
  }
  function mover(dt) {
    if (!G || !G.compa) { if (G) G.compaE = null; return; }
    const k = COMPAS[G.compa]; if (!k) { G.compaE = null; return; }
    const P = G.P;
    const m = G.compaE || (G.compaE = { id: G.compa, x: P.x - 30, y: P.y + 14, anda: 0, dx: 0, dy: 1, cd: 0.5, ataca: 0, curaT: 4 });
    m.cd -= dt; m.ataca = Math.max(0, m.ataca - dt);
    if (k.cura && (m.curaT -= dt) <= 0) {
      m.curaT = 4;
      if (P.vida < G.D.vidaMax) { P.vida = Math.min(G.D.vidaMax, P.vida + G.D.vidaMax * k.cura); efecto('recovery', P.x, P.y, 0.45); }
    }
    let t = null, td = 1e9;
    for (const e of G.enemigos) { if (e.vida <= 0) continue; const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < td && Math.hypot(e.x - P.x, e.y - P.y) < 280) { td = d; t = e; } }
    if (t && Math.hypot(P.x - m.x, P.y - m.y) < 440) {
      m.dx = t.x - m.x; m.dy = t.y - m.y;
      if (td > k.rango * 0.9) { const v = G.D.vel * 1.2 * dt, l = td || 1; MAPA.mover(m, m.dx / l * v, m.dy / l * v); m.anda += dt; } else m.anda = 0;
      if (td <= k.rango && m.cd <= 0) {
        m.cd = k.cd; m.ataca = 0.35;
        const mult = k.azar ? k.azar[0] + Math.random() * (k.azar[1] - k.azar[0]) : k.mult;
        golpear(t, (12 + P.nivel * 2.2) * mult, true, { impacto: 'hit', sonImp: 'ef_hit2.wav' });
      }
    } else moverSeguidor(m, dt, 1.6);
  }

  // ---- Ventanas ----
  const fila = (c, titulo, sub, botones) => {
    const f = document.createElement('div'); f.className = 'k-fila';
    f.innerHTML = '<div class="k-txt"><b></b><br><span></span></div>';
    f.querySelector('b').textContent = titulo; f.querySelector('span').textContent = sub;
    for (const [txt, fn, off] of botones || []) { const b = document.createElement('button'); b.textContent = txt; b.disabled = !!off; b.onclick = fn; f.appendChild(b); }
    c.appendChild(f);
  };
  const guardar = () => GUARDADO.guardar();
  function criador(n) {
    const e = est(), z = () => CUENTA.datos.zeny, vol = () => { PANEL.cerrar(); criador(n); };
    PANEL.abrir({ titulo: `Monturas y compañeros · ${fmt(z())} z`, sprite: n && n.sprite, texto: 'Alquila una montura o un carro y contrata a un compañero fiel. Dependen de tu clase y se quedan con tu personaje.', cuerpo: c => {
      c.classList.add('lista-inv');
      if (puedePeco()) fila(c, 'Peco Peco', e.peco ? (e.montado ? 'Montado: +25% de movimiento' : 'Tienes uno; está desmontado') : `Alquiler permanente · +25% de movimiento · ${fmt(PRECIO.peco)} z`,
        e.peco ? [[e.montado ? 'Desmontar' : 'Montar', () => { e.montado = !e.montado; guardar(); if (G) recalcular(); vol(); }]]
               : [[`Alquilar ${fmt(PRECIO.peco)} z`, () => { CUENTA.datos.zeny -= PRECIO.peco; e.peco = true; e.montado = true; guardar(); if (G) recalcular(); AUDIO.sfx('ef_coin.wav', 0.8); vol(); }, z() < PRECIO.peco]]);
      else fila(c, 'Peco Peco', 'Solo para Caballeros y Cruzados (y sus formas trans).', []);
      if (puedeCarro()) fila(c, 'Carro', e.carro ? 'Lo llevas: +35% de imán de botín y +10% de zeny' : `Alquiler permanente · +35% de imán, +10% de zeny · ${fmt(PRECIO.carro)} z`,
        e.carro ? [] : [[`Alquilar ${fmt(PRECIO.carro)} z`, () => { CUENTA.datos.zeny -= PRECIO.carro; e.carro = true; guardar(); if (G) recalcular(); AUDIO.sfx('ef_coin.wav', 0.8); vol(); }, z() < PRECIO.carro]]);
      else fila(c, 'Carro', 'Solo para la rama del Mercader (Herrero, Alquimista y sus formas).', []);
      const lista = compasDe();
      if (!lista.length) fila(c, 'Compañeros', 'Tu clase no puede tener Homúnculo ni Lobo.', []);
      for (const id of lista) {
        const k = COMPAS[id], mio = e.compa === id;
        fila(c, k.nombre + (mio ? (e.compaActiva === false ? ' · en reposo' : ' · contigo') : ''), k.desc + (mio ? '' : ` · ${fmt(k.precio)} z`),
          mio ? [[e.compaActiva === false ? 'Llamar' : 'Descansar', () => { e.compaActiva = e.compaActiva === false; guardar(); if (G) recalcular(); vol(); }]]
              : [[(e.compa ? 'Cambiar ' : 'Contratar ') + fmt(k.precio) + ' z', () => { CUENTA.datos.zeny -= k.precio; e.compa = id; e.compaActiva = true; guardar(); if (G) recalcular(); AUDIO.sfx('ef_coin.wav', 0.8); vol(); }, z() < k.precio]]);
      }
    }, alCerrar: null });
  }

  // ---- Forja: armas nuevas en el yunque de Hollegren ----
  const ARMA_C = c => (typeof EQUIPO !== 'undefined' && EQUIPO.claveClase ? EQUIPO.claveClase(c) : c);
  function candidatas() {
    const p = pj(), nv = p.baseLevel, cl = ARMA_C(p.class), lista = [];
    for (const id in ITEMS_EQ) { const d = ITEMS_EQ[id]; if (d.t !== 'arma' || d.lv > nv + 6 || !d.a || (d.j && !d.j.includes(cl))) continue; lista.push({ id: +id, d }); }
    lista.sort((a, b) => b.d.lv - a.d.lv || b.d.a - a.d.a);
    const vistos = new Set(), out = [];
    for (const x of lista) { if (vistos.has(x.d.s)) continue; vistos.add(x.d.s); out.push(x); if (out.length >= 5) break; }   // la mejor de cada tipo de arma
    return out;
  }
  const costoForja = d => Math.max(600, Math.round(d.p * 1.1 + d.lv * 60));
  const probForja = () => Math.min(0.92, 0.5 + (HERRERO_C.includes(pj().class) ? 0.3 : 0) + (G ? 0 : 0) + (pj().stats ? pj().stats.dex * 0.002 + pj().stats.luk * 0.002 : 0));
  function forja(n) {
    const p = pj(), vol = () => { PANEL.cerrar(); forja(n); };
    PANEL.abrir({ titulo: `Forja · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: `Forjo armas para tu clase con lo que tengas. Probabilidad de éxito: ${Math.round(probForja() * 100)}%${HERRERO_C.includes(p.class) ? ' (bonus de Herrero)' : ''}. Si falla, pierdes la mitad del costo.`, cuerpo: c => {
      c.classList.add('lista-inv');
      const l = candidatas();
      if (!l.length) c.innerHTML = '<div class="k-txt" style="padding:8px">Tu clase no puede usar armas que pueda forjar.</div>';
      for (const { id, d } of l) {
        const cost = costoForja(d);
        fila(c, `${d.n} (Nv ${d.lv})`, `${d.s} · ATK ${d.a} · ${fmt(cost)} z`, [[`Forjar ${fmt(cost)} z`, () => {
          CUENTA.datos.zeny -= cost;
          if (Math.random() < probForja()) {
            const bonus = HERRERO_C.includes(p.class) && Math.random() < 0.25 ? 1 + Math.floor(Math.random() * 2) : 0;
            p.inventory.push({ id, r: bonus, c: [] }); AUDIO.sfx('bs_refine_success.wav', 0.9);
            aviso(`¡Forjaste ${d.n}${bonus ? ' +' + bonus : ''}! Está en tu mochila.`);
          } else { CUENTA.datos.zeny += Math.floor(cost / 2); AUDIO.sfx('bs_refine_failed.wav', 0.9); aviso('La forja falló… se perdió el material.'); }
          guardar(); vol();
        }, CUENTA.datos.zeny < cost]]);
      }
    }, alCerrar: null });
  }

  // ---- Alquimia: pociones por lote, más baratas que en la tienda ----
  const RECETAS = ['pocion_roja', 'pocion_naranja', 'pocion_blanca', 'pocion_azul', 'pocion_verde', 'panacea'];
  const probAlq = () => ALQUI_C.includes(pj().class) ? 0.95 : 0.7;
  function alquimia(n) {
    const vol = () => { PANEL.cerrar(); alquimia(n); };
    PANEL.abrir({ titulo: `Alquimia · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: `Preparo pociones en lotes de 5 al 60% del precio de tienda. Éxito: ${Math.round(probAlq() * 100)}%${ALQUI_C.includes(pj().class) ? ' (bonus de Alquimista)' : ''}. Si falla, pierdes la mitad.`, cuerpo: c => {
      c.classList.add('lista-inv');
      for (const id of RECETAS) {
        const it = INV.ITEMS[id]; if (!it) continue;
        const cost = Math.round(it.precio * 5 * 0.6);
        fila(c, `${it.nombre} ×5`, `${it.desc || ''}`.slice(0, 70) + ` · tienes ${INV.cant(id)}`, [[`Preparar ${fmt(cost)} z`, () => {
          CUENTA.datos.zeny -= cost;
          if (Math.random() < probAlq()) { const b = CUENTA.datos.inventario || (CUENTA.datos.inventario = {}); b[id] = (b[id] || 0) + 5; AUDIO.sfx('ef_coin.wav', 0.8); aviso(`Preparaste 5 × ${it.nombre}.`); }
          else { CUENTA.datos.zeny += Math.floor(cost / 2); aviso('La mezcla salió mal…'); }
          guardar(); vol();
        }, CUENTA.datos.zeny < cost]]);
      }
    }, alCerrar: null });
  }

  return { COMPAS, PRECIO, est, mods, alEmpezar, mover, montado, conCarro, puedePeco, puedeCarro, compasDe, criador, forja, alquimia, candidatas, probForja, probAlq };
})();
