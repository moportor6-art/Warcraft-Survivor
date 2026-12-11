'use strict';
// ARTE (0.54): herrero de artesanía. Materiales reales de RO (js/materiales-datos.js, generado) que sueltan los monstruos y, sobre todo, los jefes y MVP;
// con ellos y zeny se fabrican piezas únicas (armas, armaduras, escudos, capas, zapatos, sombreros y accesorios del servidor) que ya no caen como botín.
// Los materiales se guardan en el personaje: pj.materiales = { <id>: cantidad }.
const ARTE = (() => {
  const pj = () => GUARDADO.pj;
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  // Materiales comunes: % por monstruo muerto. auto = va directo a tu bolsa (sin botín en el suelo para no llenar la pantalla)
  const COMUN = { 1002: { p: 0.35, auto: 1 }, 998: { p: 0.15, auto: 1 }, 1003: { p: 0.15, auto: 1 }, 999: { p: 0.06 }, 984: { p: 0.03 }, 985: { p: 0.03 }, 1000: { p: 0.012 }, 991: { p: 0.012 }, 1001: { p: 0.012 } };
  const CATS = [['arma', 'Armas'], ['armadura', 'Armaduras'], ['escudo', 'Escudos'], ['capa', 'Capas'], ['zapatos', 'Zapatos'], ['sombrero', 'Sombreros'], ['acc', 'Accesorios']];
  const mat = id => (typeof MATERIALES !== 'undefined' && MATERIALES[id]) || { n: '#' + id };
  const bolsa = () => { const p = pj(); return p ? (p.materiales || (p.materiales = {})) : {}; };
  const tiene = id => bolsa()[id] || 0;
  const dar = (id, n = 1) => { const b = bolsa(); b[id] = Math.min(9999, (b[id] || 0) + n); };

  // Materiales de jefes: los de jefes más flojos para el nivel 2, los de los más duros (y MVP) para el 3
  let POOL_BAJO = [], POOL_ALTO = [];
  (function () {
    if (typeof JEFES_MAT === 'undefined') return;
    const ks = Object.keys(JEFES_MAT).filter(k => DROPS_MAT[k]).sort((a, b) => JEFES_MAT[a].exp - JEFES_MAT[b].exp), mitad = Math.ceil(ks.length / 2), vis = new Set();
    const juntar = l => { const o = []; for (const k of l) for (const id of DROPS_MAT[k]) if (!vis.has(id)) { vis.add(id); o.push(id); } return o; };
    POOL_BAJO = juntar(ks.slice(0, mitad)); POOL_ALTO = juntar(ks.slice(mitad));
  })();

  // Piezas únicas: de cada grupo (tipo de pieza, o tipo de arma) se eligen 6, de las más modestas a las mejores
  const puntaje = d => {
    if (d.t === 'arma') return d.a || 0;
    let s = (d.d || 0) + (d.m || 0) * 0.5;
    for (const k in (d.mod || {})) { const v = Math.abs(+d.mod[k] || 0); s += v < 1 ? v * 300 : v * 2; }
    return s;
  };
  let RECETAS = [];
  const UNICOS = new Set();
  (function () {
    if (typeof ITEMS_CUSTOM === 'undefined') return;
    const g = {};
    for (const id of Object.keys(ITEMS_CUSTOM).map(Number).sort((a, b) => a - b)) {
      const d = ITEMS_CUSTOM[id]; if (!d || !d.n) continue;
      const k = d.t + '|' + (d.t === 'arma' ? d.s : '');
      (g[k] || (g[k] = [])).push(id);
    }
    const Q = [0.55, 0.4, 0.25, 0.12, 0.04, 0];
    for (const k of Object.keys(g).sort()) {
      const l = g[k].sort((a, b) => puntaje(ITEMS_CUSTOM[b]) - puntaje(ITEMS_CUSTOM[a]) || a - b), tomados = [];
      if (l.length <= Q.length) tomados.push(...l.slice().reverse());
      else for (const q of Q) { let i = Math.floor(q * (l.length - 1)); while (i < l.length && tomados.includes(l[i])) i++; if (i < l.length) tomados.push(l[i]); }
      const n = tomados.length;
      tomados.forEach((id, j) => {
        const nivel = Math.min(3, 1 + Math.floor(j * 3 / Math.max(3, n)));   // 6 piezas: 2 de nivel 1, 2 de nivel 2, 2 de nivel 3
        RECETAS.push({ id, nivel, cat: ITEMS_CUSTOM[id].t, sub: ITEMS_CUSTOM[id].s || '', mats: materiales(id, nivel, ITEMS_CUSTOM[id]), zeny: [0, 3000, 25000, 150000][nivel] });
        UNICOS.add(id);
      });
    }
    // lo que se fabrica ya no cae como botín
    if (typeof DROPS_EQ !== 'undefined') for (const s in DROPS_EQ) DROPS_EQ[s] = DROPS_EQ[s].filter(x => !UNICOS.has(x[0]));
  })();
  function materiales(id, nivel, d) {
    const arma = d.t === 'arma', fuerza = arma ? 984 : 985, l = [];
    if (nivel === 1) l.push([1002, 30], [998, 12], [1003, 8]);
    else if (nivel === 2) l.push([999, 10], [fuerza, 8], [1000, 2], [991, 2]);
    else l.push([999, 25], [984, 15], [985, 15], [1000, 6], [1001, 4]);
    const pool = nivel === 1 ? [] : nivel === 2 ? POOL_BAJO : POOL_ALTO, cuantos = nivel === 2 ? 2 : 3, usados = new Set();
    for (let i = 0; i < cuantos && pool.length; i++) { let j = (id * 7 + i * 13) % pool.length; while (usados.has(pool[j])) j = (j + 1) % pool.length; usados.add(pool[j]); l.push([pool[j], nivel === 2 ? 2 : 3]); }
    return l;
  }
  // 0.55: bono de forja. Cada pieza fabricada trae opciones propias de la clase para la que sirve (además de su ataque), más fuertes cuanto mayor es el nivel de la receta
  const BONO = {
    guerrero: { str: 2, danoFis: 0.03, vidaPct: 0.02, crit: 0.01 }, ladron: { agi: 2, crit: 0.02, esquiva: 0.02, aspd: 0.03 },
    arquero: { dex: 2, aspd: 0.04, crit: 0.015, danoFis: 0.02 }, mercader: { str: 1.5, luk: 1.5, zenyPct: 0.03, danoFis: 0.02 },
    mago: { int: 2, aspd: 0.04, spCoste: -0.05, area: 0.03 }, sacerdote: { int: 1.5, vit: 1, spRegen: 0.25, spPct: 0.03 },
    armadura: { vit: 1, vidaPct: 0.03 }, escudo: { def: 3, vit: 1 }, capa: { agi: 1, esquiva: 0.01 }, zapatos: { agi: 1, vel: 0.01 }, sombrero: { int: 1, dex: 1 }, acc: { luk: 1, crit: 0.005 },
  };
  const ENT = new Set(['str', 'agi', 'vit', 'int', 'dex', 'luk', 'def']);
  function bonoForja(id, nivel) {
    const d = ITEMS_EQ[id], base = BONO[d.t === 'arma' ? EQUIPO.familia(id) : d.t], s = [0, 1, 2, 3.2][nivel] || 1, o = {};
    if (base) for (const k in base) o[k] = ENT.has(k) ? Math.max(1, Math.round(base[k] * s)) : Math.round(base[k] * s * 1000) / 1000;
    return o;
  }
  const pieza = r => { const it = EQUIPO.nuevo(r.id); it.x = bonoForja(r.id, r.nivel); return it; };
  const faltan = r => r.mats.filter(([id, n]) => tiene(id) < n);

  // ---- Botín: al morir un monstruo ----
  function soltar(e) {
    if (typeof MATERIALES === 'undefined' || !G || !G.D) return;
    const luk = Math.min(1.5, 1 + G.D.a.luk * 0.02), f = luk * (typeof recompMald === 'function' ? recompMald() : 1);
    const jefe = e.m.jefe || e.m.mvp;
    for (const id in COMUN) {
      const c = COMUN[id], p = c.p * f * (jefe ? 6 : 1);
      if (Math.random() * 100 >= p) continue;
      if (c.auto) { dar(+id, 1); G.matRun = (G.matRun || 0) + 1; }
      else G.botin.push({ x: e.x + (Math.random() - 0.5) * 26, y: e.y + 6, tipo: 'mat', id: +id });
    }
    const l = DROPS_MAT[e.id] || DROPS_MAT[e.spr];
    if (jefe && l) {
      const mvp = !!e.m.mvp, veces = mvp ? 2 : 1;
      for (let i = 0; i < veces; i++) if (i === 0 ? (mvp || Math.random() < 0.45 * f) : Math.random() < 0.5)
        G.botin.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + 10, tipo: 'mat', id: l[Math.floor(Math.random() * l.length)], n: mvp ? 2 : 1 });
    }
  }
  function recoger(b) {   // desde el botín del suelo
    const n = b.n || 1; dar(b.id, n);
    const m = mat(b.id), t = m.n + (n > 1 ? ' ×' + n : '');
    G.textos.push({ x: G.P.x, y: G.P.y - 62, v: '¡' + t + '!', t: 1.4, hab: true });
    obtener(t, 'assets/ui/items/mat/' + b.id + '.png'); AUDIO.sfx('ef_coin.wav', 0.6);
  }

  // ---- Fabricar ----
  function fabricar(r) {
    const p = pj(), z = CUENTA.datos.zeny;
    if (faltan(r).length || z < r.zeny) return false;
    if (p.inventory.length >= EQUIPO.MAX_MOCHILA) return 'mochila';
    for (const [id, n] of r.mats) bolsa()[id] = tiene(id) - n;
    CUENTA.datos.zeny -= r.zeny; p.inventory.push(pieza(r)); GUARDADO.guardar();
    AUDIO.sfx('bs_refine_success.wav', 0.9); return true;
  }
  let filtro = 'arma', famF = 'mias', nivelF = 0;
  function famMias() {   // familias de arma de tu clase, según las armas originales de RO
    const cl = EQUIPO.claveClase(pj().class), ok = new Set();
    for (const id in ITEMS_EQ) { const d = ITEMS_EQ[id]; if (+id < 100000 && d.t === 'arma' && d.j && d.j.includes(cl)) { const f = EQUIPO.FAMILIA[d.s]; if (f) ok.add(f); } }
    return ok;
  }
  function recetasDe(cat) {
    const mias = famMias();
    return RECETAS.filter(r => r.cat === cat && (!nivelF || r.nivel === nivelF) && (cat !== 'arma' || famF === 'todas' || (famF === 'mias' ? mias.has(EQUIPO.familia(r.id)) || !mias.size : EQUIPO.familia(r.id) === famF)));
  }
  function herrero(n) {
    const vol = () => { PANEL.cerrar(); herrero(n); };
    PANEL.abrir({ titulo: `Herrero de leyendas · ${fmt(CUENTA.datos.zeny)} z`, sprite: n && n.sprite, texto: 'Forjo piezas únicas con materiales de los jefes. Los comunes (hierro, acero, oridecon…) caen de cualquier monstruo; los raros, de los jefes y MVP.', cuerpo: c => {
      const tabs = document.createElement('div'); tabs.className = 'eq-tabs';
      for (const [k, t] of [...CATS, ['mats', 'Mis materiales']]) { const b = document.createElement('button'); b.textContent = t; if (k === filtro) b.className = 'activo'; b.onclick = () => { filtro = k; vol(); }; tabs.appendChild(b); }
      c.appendChild(tabs);
      const l = document.createElement('div'); l.className = 'lista-inv'; c.appendChild(l);
      const fila = (titulo, sub, botones, icono) => {
        const f = document.createElement('div'); f.className = 'k-fila';
        f.innerHTML = (icono ? '<img class="k-ico" style="width:24px;height:24px;image-rendering:pixelated;margin-right:6px" src="' + icono + '">' : '') + '<div class="k-txt"><b></b><br><span></span></div>';
        f.querySelector('b').textContent = titulo; f.querySelector('span').textContent = sub;
        for (const [txt, fn, off] of botones || []) { const b = document.createElement('button'); b.textContent = txt; b.disabled = !!off; b.onclick = fn; f.appendChild(b); }
        l.appendChild(f);
      };
      if (filtro === 'mats') {
        const ids = Object.keys(bolsa()).filter(id => bolsa()[id] > 0).sort((a, b) => a - b);
        if (!ids.length) l.innerHTML = '<div class="k-txt" style="padding:8px">Aún no tienes materiales. Mata monstruos y, sobre todo, jefes y MVP.</div>';
        for (const id of ids) fila(mat(id).n, 'Cantidad: ' + bolsa()[id], [], 'assets/ui/items/mat/' + id + '.png');
        return;
      }
      const opt = document.createElement('div'); opt.className = 'eq-tabs';
      for (const [t, f] of [['Todos los niveles', 0], ['Nivel 1', 1], ['Nivel 2', 2], ['Nivel 3', 3]]) { const b = document.createElement('button'); b.textContent = t; if (nivelF === f) b.className = 'activo'; b.onclick = () => { nivelF = f; vol(); }; opt.appendChild(b); }
      if (filtro === 'arma') {
        const ciclo = ['mias', ...Object.keys(EQUIPO.FAM_INFO), 'todas'], b = document.createElement('button');
        b.textContent = famF === 'mias' ? 'Armas de mi clase' : famF === 'todas' ? 'Todas las armas' : 'Armas de ' + EQUIPO.FAM_INFO[famF].nombre;
        b.onclick = () => { famF = ciclo[(ciclo.indexOf(famF) + 1) % ciclo.length]; vol(); }; opt.appendChild(b);
      }
      c.insertBefore(opt, l);
      const rs = recetasDe(filtro).sort((a, b) => a.nivel - b.nivel || puntaje(ITEMS_CUSTOM[a.id]) - puntaje(ITEMS_CUSTOM[b.id]));
      if (!rs.length) l.innerHTML = '<div class="k-txt" style="padding:8px">No hay recetas de este tipo para tu clase.</div>';
      for (const r of rs) {
        const it = pieza(r), falta = faltan(r), peso = r.mats.map(([id, k]) => `${mat(id).n} ${Math.min(tiene(id), k)}/${k}`).join(' · ');
        fila(`${EQUIPO.nombre(it)} · Nivel ${r.nivel}`, `${EQUIPO.descr(it)}\n${peso} · ${fmt(r.zeny)} z`.replace('\n', ' — '), [[`Fabricar`, () => {
          const q = fabricar(r); if (q === 'mochila') { PANEL.cerrar(); G.aviso = { txt: 'Tu mochila está llena', t: 2, chico: true }; return; }
          if (q) { if (typeof obtener === 'function' && G) obtener('¡Fabricaste ' + EQUIPO.nombre(it) + '!', 'assets/ui/items/eq/' + r.id + '.png'); vol(); }
        }, falta.length > 0 || CUENTA.datos.zeny < r.zeny]], EQUIPO.icono(r.id));
      }
    } });
  }
  return { COMUN, RECETAS, UNICOS, bonoForja, soltar, recoger, herrero, fabricar, faltan, bolsa, dar, tiene, mat };
})();
