'use strict';
// Enciclopedia de monstruos (0.18.0): cuenta tus bajas por monstruo (pj.contadores.bestiario) y da bonos permanentes.
// Niveles por bajas (normales 1/50/250/1000, jefes 1/5/15/40, MVP 1/3/8/15):
//   1 = ficha (elemento, raza, tamaño) · 2 = botín conocido y +3% de daño contra él · 3 = +6% de daño y −3% del daño que te hace
//   4 = +10% de daño y −6% del daño que te hace.  Un mundo con todos sus monstruos en nivel 3 da +3% de experiencia (permanente).
const BEST = (() => {
  const pj = () => GUARDADO.pj;
  const reg = () => { const p = pj(), c = p.contadores || (p.contadores = {}); return c.bestiario || (c.bestiario = {}); };
  const umbral = m => m.mvp ? [1, 3, 8, 15] : m.jefe ? [1, 5, 15, 40] : [1, 50, 250, 1000];
  const BONO_DANO = [0, 0, 0.03, 0.06, 0.10], BONO_RED = [0, 0, 0, 0.03, 0.06];
  const ELEM_ES = { Neutral: 'Neutro', Water: 'Agua', Earth: 'Tierra', Fire: 'Fuego', Wind: 'Viento', Poison: 'Veneno', Holy: 'Sagrado', Dark: 'Sombra', Ghost: 'Fantasma', Undead: 'No-muerto' };
  const RAZA_ES = { Formless: 'Amorfo', Undead: 'No-muerto', Brute: 'Bruto', Plant: 'Planta', Insect: 'Insecto', Fish: 'Pez', Demon: 'Demonio', 'Demi-Human': 'Semihumano', Angel: 'Ángel', Dragon: 'Dragón' };
  const TAM_ES = { Small: 'Pequeño', Medium: 'Mediano', Large: 'Grande' };
  const kills = id => (pj() && reg()[id]) || 0;
  const nivel = id => { const m = MONSTRUOS[id], k = kills(id); return m ? umbral(m).filter(u => k >= u).length : 0; };
  const lista = () => Object.keys(MONSTRUOS).filter(id => MONSTRUOS[id].nombre && !MONSTRUOS[id].oculto);
  const idsMundo = w => [...new Set(w.oleadas.flatMap(o => o.ids).concat(w.jefes.map(j => j.id)))].filter(i => MONSTRUOS[i]);
  const mundoCompleto = w => idsMundo(w).every(i => nivel(i) >= 3);
  function contar(e) {
    if (!pj() || !e || !MONSTRUOS[e.id]) return;
    const r = reg(), antes = nivel(e.id);
    r[e.id] = (r[e.id] || 0) + 1;
    const ahora = nivel(e.id);
    if (ahora > antes && typeof G !== 'undefined' && G) {
      const m = MONSTRUOS[e.id];
      G.aviso = { txt: antes === 0 ? `📖 Enciclopedia: nueva ficha de ${m.nombre}` : `📖 ${m.nombre}: nivel ${ahora}` + (BONO_DANO[ahora] ? ` (+${Math.round(BONO_DANO[ahora] * 100)}% daño)` : ''), t: 3, chico: true };
      if (typeof recalcular === 'function') recalcular();
    }
  }
  const mult = e => 1 + BONO_DANO[nivel(e.id)] || 1;                 // daño que le haces
  const reduc = e => (e && e.id ? BONO_RED[nivel(e.id)] : 0) || 0;   // fracción del daño que te hace que no recibes
  const mods = () => ({ expPct: 0.03 * MUNDOS.filter(mundoCompleto).length });
  const total = () => lista().length, vistos = () => lista().filter(i => kills(i) > 0).length;
  let tab = null;
  function abrir() {
    if (!pj() || (typeof G !== 'undefined' && G && G.modal && G.modal !== 'panel')) return;
    const w = MUNDOS.find(m => m.id === tab) || MUNDOS[0]; tab = w.id;
    if (G.modal === 'panel') PANEL.cerrar();
    const ids = idsMundo(w);
    PANEL.abrir({ titulo: `Enciclopedia de monstruos · ${vistos()}/${total()}`, texto: `${w.nombre}${mundoCompleto(w) ? ' · ¡COMPLETO! +3% exp' : ''}. Bonos permanentes al derrotar monstruos.`, cuerpo: c => {
      c.classList.add('lista-inv', 'lista-logros');
      const tabs = document.createElement('div'); tabs.className = 'k-tabs';
      for (const m of MUNDOS) { const b = document.createElement('button'); b.textContent = (mundoCompleto(m) ? '★ ' : '') + m.nombre.replace(/^(Campo de |Alcantarillas de )/, ''); b.classList.toggle('activo', m.id === tab); b.onclick = () => { tab = m.id; PANEL.cerrar(); abrir(); }; tabs.appendChild(b); }
      c.appendChild(tabs);
      for (const id of ids) {
        const m = MONSTRUOS[id], k = kills(id), n = nivel(id), u = umbral(m), d = (typeof MOB_RO !== 'undefined' && MOB_RO[m.spr || id]) || null;
        const f = document.createElement('div'); f.className = 'k-fila' + (n ? ' logro ok' : ''); f.innerHTML = '<canvas width="50" height="56"></canvas><div class="k-txt"><b></b><br><span></span></div><em></em>';
        f.querySelector('b').textContent = k ? `${m.nombre}${m.mvp ? ' (MVP)' : m.jefe ? ' (jefe)' : ''}` : '???';
        let t = k ? '' : 'Derrótalo para abrir su ficha.';
        if (k && typeof COMP !== 'undefined' && COMP.etiquetas(id).length) t += 'Conducta: ' + COMP.etiquetas(id).join(', ') + '. ';
        if (k && d) t += `Elemento ${ELEM_ES[d.e] || d.e} · ${RAZA_ES[d.r] || d.r} · ${TAM_ES[d.t] || d.t} · Nv ${d.l}. `;
        if (n >= 2) {
          const dr = (typeof DROPS_EQ !== 'undefined' && DROPS_EQ[m.spr || id]) || [];
          t += dr.length ? 'Botín: ' + dr.slice(0, 4).map(([i]) => (ITEMS_EQ[i] || {}).n || i).join(', ') + '. ' : 'Botín: solo zeny y cartas. ';
        }
        if (n) t += `Bono: ${BONO_DANO[n] ? '+' + Math.round(BONO_DANO[n] * 100) + '% daño' : 'ninguno aún'}${BONO_RED[n] ? ', −' + Math.round(BONO_RED[n] * 100) + '% daño recibido' : ''}. `;
        if (n < 4 && k) t += `Siguiente nivel: ${u[n]} bajas.`;
        f.querySelector('span').textContent = t;
        f.querySelector('em').textContent = k ? `${'★'.repeat(n)}${'☆'.repeat(Math.max(0, 4 - n))} ${k.toLocaleString('es-MX')}` : '';
        c.appendChild(f);
        const cv = f.querySelector('canvas');
        try { RENDER.miniatura(cv, m.spr || id, 0); if (!k) { const x = cv.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#000'; x.fillRect(0, 0, 50, 56); } } catch (e) { /* sin sprite */ }
      }
    } });
  }
  return { contar, mult, reduc, mods, abrir, total, vistos, nivel, kills, mundoCompleto, umbral, lista };
})();
