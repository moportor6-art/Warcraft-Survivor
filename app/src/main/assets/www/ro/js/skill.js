'use strict';
// Ventana Skill (0.11.4): puntos de habilidad del nivel de Job; las habilidades de tu clase y sus pasivas, con requisitos como en RO.
const SKILL = (() => {
  function abrir() {
    const pj = GUARDADO.pj;
    if (!G || !pj || G.fin) return;
    if (G.modal === 'pausa') { G.modal = null; G.pausa = false; }
    if (G.modal && G.modal !== 'panel') return;
    const repintar = () => { PANEL.cerrar(); abrir(); };
    const clase = pj.class || 'novice', cl = CLASES[clase];
    const ids = idsHabilidades(pj);
    PANEL.abrir({ titulo: `Skill · ${pj.apariencia.nombre} · ${cl.nombre}`, texto: '', cuerpo: c => {
      const tope = jobMax(clase);
      const info = document.createElement('div'); info.className = 'k-grande'; info.style.fontSize = '15px';
      info.textContent = `Nivel de Job ${pj.jobLevel}/${tope} · ${pj.jobLevel >= tope ? 'máximo' : `Exp ${Math.floor(pj.jobExp)} / ${expJob(pj.jobLevel)}`} · Puntos de habilidad: ${pj.skillPoints}`;
      c.appendChild(info);
      const modo = document.createElement('div'); modo.className = 'k-tabs'; modo.style.justifyContent = 'center';
      for (const [k, t] of [['auto', 'Subir Auto'], ['manual', 'Subir Manual']]) {   // 0.39: como el reparto de Status
        const b = document.createElement('button'); b.textContent = t; b.classList.toggle('activo', (pj.repartirHab || 'manual') === k);
        b.onclick = () => { pj.repartirHab = k; if (k === 'auto') aprenderAuto(); GUARDADO.guardar(); repintar(); };
        modo.appendChild(b);
      }
      c.appendChild(modo);
      const caja = document.createElement('div'); caja.className = 'lista-inv';
      for (const id of ids) {
        const h = HABILIDADES[id], lv = pj.skills[id] || 1, req = reqHabilidad(clase, id) || reqHabilidad(cl.base || clase, id);
        const falta = req && (pj.skills[req.id] || 1) < req.nivel;
        const f = document.createElement('div'); f.className = 'k-fila';
        f.innerHTML = `<img class="inv-ico" src="assets/ui/hab/${id}.png" alt=""><div class="k-txt"><b></b><br><span></span></div><button></button>`;
        const sp = costoSP(id);
        f.querySelector('b').textContent = `${h.nombre}  Nv. ${lv}/${h.max}${h.tipo === 'pasiva' ? '  (pasiva)' : sp ? `  · ${sp} SP` : ''}`;
        f.querySelector('span').textContent = h.desc + (falta ? `  Requiere ${HABILIDADES[req.id].nombre} Nv. ${req.nivel}.` : '');
        const b = f.querySelector('button'); b.textContent = lv >= h.max ? 'Máx.' : '+1';
        b.disabled = lv >= h.max || pj.skillPoints < 1 || falta;
        b.onclick = () => { if (aprenderHabilidad(id)) repintar(); };
        caja.appendChild(f);
      }
      c.appendChild(caja);
    }, opciones: [{ txt: 'Subir Auto ahora', off: pj.skillPoints < 1, fn: () => { aprenderAuto(); repintar(); } }] });
  }
  return { abrir };
})();
