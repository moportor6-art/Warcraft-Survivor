'use strict';
// Mapa Mundial (0.19.0): el mapa original del cliente (worldmap.jpg) con un marcador por mundo.
// Tocas un marcador → ves el mundo (dificultad, nivel, MVP, candado) y puedes pedir la guía o la caminata automática hasta su puerta.
const MUNDI = (() => {
  // Posiciones aproximadas sobre la imagen (fracción x, y)
  const PINES = {
    prt_fild08: [0.535, 0.56], prt_sewb4: [0.44, 0.60], pay_fild08: [0.69, 0.625],
    gef_fild10: [0.365, 0.355], moc_fild17: [0.47, 0.78], glast_01: [0.53, 0.12],
    moc_pryd01: [0.41, 0.80], pay_dun00: [0.73, 0.68], gef_dun00: [0.32, 0.30], cmd_fild01: [0.60, 0.74],
  };
  const CIUDADES_MAPA = [{ nombre: 'Prontera', p: [0.465, 0.545] }, { nombre: 'Geffen', p: [0.39, 0.40] }, { nombre: 'Payon', p: [0.665, 0.64] }, { nombre: 'Morroc', p: [0.44, 0.74] }, { nombre: 'Alberta', p: [0.56, 0.69] }];
  let sel = null;
  function abrir() {
    if (!G || G.modal) return;
    sel = sel && PINES[sel] ? sel : (NAV.objetivo() || {}).mundo || 'prt_fild08';
    PANEL.abrir({ navOrig: false, titulo: 'Mapa Mundial', texto: 'Orbis de Midgard: toca un mundo para ver su ruta.', cuerpo: c => pintar(c) });
  }
  function pintar(c) {
    c.innerHTML = '';
    const caja = document.createElement('div'); caja.className = 'mm-caja';
    caja.innerHTML = '<img class="mm-img" src="assets/ui/mapamundi.webp" alt="">';
    for (const C of CIUDADES_MAPA) { const ciu = document.createElement('div'); ciu.className = 'mm-ciudad'; ciu.textContent = '⌂ ' + C.nombre; ciu.style.left = C.p[0] * 100 + '%'; ciu.style.top = C.p[1] * 100 + '%'; caja.appendChild(ciu); }
    const rec = (GUARDADO.pj && GUARDADO.pj.records) || {};
    for (const m of MUNDOS) {
      const p = PINES[m.id]; if (!p) continue;
      const b = document.createElement('button'); b.className = 'mm-pin' + (m.id === sel ? ' sel' : '') + (DESB.mundoAbierto(m.id) ? '' : ' bloq') + (rec[m.id] && rec[m.id].gano ? ' hecho' : '');
      b.style.left = p[0] * 100 + '%'; b.style.top = p[1] * 100 + '%'; b.title = m.nombre;
      b.textContent = !DESB.mundoAbierto(m.id) ? '🔒' : rec[m.id] && rec[m.id].gano ? '✔' : '★';
      b.onclick = () => { sel = m.id; pintar(c); };
      caja.appendChild(b);
    }
    c.appendChild(caja);
    const m = MUNDOS.find(x => x.id === sel) || MUNDOS[0], abierto = DESB.mundoAbierto(m.id), r = rec[m.id];
    const mvp = MONSTRUOS[m.jefes[m.jefes.length - 1].id].nombre;
    const f = document.createElement('div'); f.className = 'k-fila mm-info';
    f.innerHTML = '<div class="k-txt"><b></b><br><span></span></div><button>Guiar</button><button>Caminar solo</button>';
    f.querySelector('b').textContent = m.nombre + '  ' + '★'.repeat(m.dif) + '☆'.repeat(4 - m.dif);
    f.querySelector('span').textContent = abierto
      ? `Nivel ${NIVELES_MUNDO[m.id] ? NIVELES_MUNDO[m.id].join('-') : '—'} · MVP: ${mvp}${r ? ' · ' + (r.gano ? '✔ superado' : 'récord ' + Math.floor(r.t / 60) + ' min') : ''}`
      : '🔒 ' + DESB.requisitoMundo(m.id);
    const [b1, b2] = f.querySelectorAll('button');
    b1.disabled = b2.disabled = !abierto;
    const ir = auto => { PANEL.cerrar(); NAV.irObjetivo(auto, { mundo: m.id, nombre: m.nombre, motivo: 'Mapa Mundial' }); };
    b1.onclick = () => ir(false); b2.onclick = () => ir(true);
    c.appendChild(f);
  }
  return { abrir };
})();
