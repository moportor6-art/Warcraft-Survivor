'use strict';
// Ventana Status (0.10.6 / 0.11.2): puntos de estadística del nivel base, reparto Auto o Manual, como en RO.
const STATUS = (() => {
  function abrir() {
    const pj = GUARDADO.pj;
    if (!G || !pj || G.fin) return;
    if (G.modal === 'pausa') { G.modal = null; G.pausa = false; }
    if (G.modal && G.modal !== 'panel') return;
    const repintar = () => { PANEL.cerrar(); abrir(); };
    const pesos = pesosAuto(), nxt = expBase(pj.baseLevel), maxNv = pj.baseLevel >= NIVEL_MAX;
    PANEL.abrir({ titulo: `Status · ${pj.apariencia.nombre}`, texto: '', cuerpo: c => {
      const info = document.createElement('div'); info.className = 'k-grande'; info.style.fontSize = '15px';
      info.textContent = `Nivel base ${pj.baseLevel} · ${maxNv ? 'máximo' : `Exp ${Math.floor(pj.exp)} / ${nxt} (${(pj.exp / nxt * 100).toFixed(1)}%)`} · ${CLASES[pj.class || 'novice'].nombre} · Job ${pj.jobLevel}`;
      c.appendChild(info);
      if (G.D) {   // 0.12: números reales del equipo
        const t = EQUIPO.mods(), w = pj.equipment && pj.equipment.rightHand, rd = document.createElement('div'); rd.className = 'k-txt'; rd.style.cssText = 'text-align:center;margin:2px 0 6px';
        rd.textContent = `Vida ${G.D.vidaMax} · SP ${G.D.spMax} · ATK arma ${w && EQUIPO.puede(w).ok ? EQUIPO.atkArma(w) : 0} · DEF ${G.D.def} · MDEF ${G.D.mdef} · Daño recibido −${Math.round(G.D.reduc * 100)}%`;
        c.appendChild(rd);
      }
      const modo = document.createElement('div'); modo.className = 'k-tabs'; modo.style.justifyContent = 'center';
      for (const [k, t] of [['auto', 'Reparto Auto'], ['manual', 'Reparto Manual']]) {
        const b = document.createElement('button'); b.textContent = t; b.classList.toggle('activo', pj.repartir === k);
        b.onclick = () => { pj.repartir = k; if (k === 'auto') repartirAuto(); GUARDADO.guardar(); repintar(); };
        modo.appendChild(b);
      }
      c.appendChild(modo);
      const lib = document.createElement('div'); lib.className = 'k-grande'; lib.style.fontSize = '16px';
      lib.textContent = `Puntos libres: ${pj.statPoints}`; c.appendChild(lib);
      const caja = document.createElement('div'); caja.className = 'lista-inv';
      for (const k in ATRIBUTOS) {
        const A = ATRIBUTOS[k], v = pj.stats[k], cost = costoStat(v), tope = v >= STAT_MAX;
        const bono = G.D ? Math.round(G.D.a[k] - v) : 0;
        const f = document.createElement('div'); f.className = 'k-fila';
        f.innerHTML = '<div class="k-txt"><b></b><br><span></span></div><button></button>';
        f.querySelector('b').textContent = `${A.nombre} (${A.ro})  ${v}${bono ? ` (+${bono})` : ''}${pesos[k] >= 3 ? '  ★ build' : ''}`;
        f.querySelector('span').textContent = A.desc;
        const b = f.querySelector('button'); b.textContent = tope ? 'Máx.' : `+1 (${cost})`; b.disabled = tope || pj.statPoints < cost;
        b.onclick = () => { if (gastarPunto(k)) { GUARDADO.guardar(); repintar(); } };
        caja.appendChild(f);
      }
      c.appendChild(caja);
    }, opciones: [{ txt: 'Repartir Auto', off: pj.statPoints < 2, fn: () => { repartirAuto(); GUARDADO.guardar(); repintar(); } }] });
  }
  return { abrir };
})();
