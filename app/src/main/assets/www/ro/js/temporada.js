'use strict';
// TEMPO (0.28 · Eventos de temporada): Halloween, Navidad y Primavera según la fecha real (o forzados en el Organizador).
//  · Cada evento tiñe/ambienta la salida con texturas originales de RO (nieve, niebla) y da un bono pasivo.
//  · Los monstruos sueltan Fichas de la temporada (Calabazas, Regalos o Flores). Se canjean con el Organizador del evento.
const TEMPO = (() => {
  // fechas [mes, día] de inicio y fin (inclusive); Navidad cruza el año
  const EV = {
    halloween: { nombre: 'Halloween', ficha: 'Calabazas', ini: [10, 15], fin: [11, 5], tinte: [255, 205, 175], clima: 'niebla', mods: { expPct: 0.1 }, bono: '+10% de experiencia', color: '#ff9a3c', chance: 0.07 },
    navidad:   { nombre: 'Navidad', ficha: 'Regalos', ini: [12, 1], fin: [1, 6], tinte: [235, 245, 255], clima: 'nieve', mods: { zenyPct: 0.15 }, bono: '+15% de zeny', color: '#7fd8ff', chance: 0.07 },
    primavera: { nombre: 'Primavera', ficha: 'Flores', ini: [3, 15], fin: [4, 30], tinte: [255, 245, 235], clima: null, mods: { hpRegen: 1.5, spRegen: 0.5 }, bono: '+1.5 vida/s y +0.5 SP/s', color: '#ff9fd0', chance: 0.07 },
  };
  const ORDEN = ['halloween', 'navidad', 'primavera'];
  let hoy = () => new Date();
  const fijarFecha = f => { hoy = f || (() => new Date()); };
  const enRango = (e, d) => {
    const v = (d.getMonth() + 1) * 100 + d.getDate(), a = e.ini[0] * 100 + e.ini[1], b = e.fin[0] * 100 + e.fin[1];
    return a <= b ? v >= a && v <= b : v >= a || v <= b;
  };
  const dat = () => {
    const pj = GUARDADO.pj; if (!pj) return null;
    const s = pj.temporada || (pj.temporada = {});
    if (typeof s.forzar !== 'string') s.forzar = '';
    if (!s.fichas) s.fichas = {}; if (!s.bonos) s.bonos = { exp: 0, zeny: 0 };
    return s;
  };
  // Evento activo: el forzado en el Organizador, o el de la fecha de hoy
  function activa() {
    const s = dat(); if (s && EV[s.forzar]) return s.forzar;
    const d = hoy(); return ORDEN.find(k => enRango(EV[k], d)) || '';
  }
  const fichas = id => { const s = dat(); return s ? (s.fichas[id] || 0) : 0; };
  const nombreFicha = id => EV[id].ficha;

  function mods() {
    const k = activa(), m = {}; if (!k || !G || G.ciudad) return m;
    for (const c in EV[k].mods) m[c] = EV[k].mods[c];
    if (G.tempoBono) { if (G.tempoBono.exp) m.expPct = (m.expPct || 0) + 0.25; if (G.tempoBono.zeny) m.zenyPct = (m.zenyPct || 0) + 0.25; }
    return m;
  }
  function alEmpezar() {   // al empezar una salida: bonos de la tienda y ambiente
    const k = activa(), s = dat(); G.tempoBono = null;
    if (!k || !s || G.ciudad || G.sinred) return;
    if (s.bonos.exp > 0 || s.bonos.zeny > 0) {
      G.tempoBono = { exp: s.bonos.exp > 0, zeny: s.bonos.zeny > 0 };
      if (s.bonos.exp > 0) s.bonos.exp--; if (s.bonos.zeny > 0) s.bonos.zeny--; GUARDADO.guardar();
    }
    const e = EV[k];
    if (e.clima && typeof MUNDO !== 'undefined' && !MUNDO.interior()) MUNDO.fijar(e.clima);
    G.aviso = { txt: `Evento de ${e.nombre}: ${e.bono}${G.tempoBono ? ' · bendición de temporada activa' : ''}`, t: 3.5, chico: true };
  }
  function alMatar(e) {   // fichas al caer un monstruo
    const k = activa(); if (!k || G.ciudad || G.sinred) return;
    const ev = EV[k], n = e.m.mvp ? 5 : e.m.jefe ? 2 : (Math.random() < ev.chance ? 1 : 0); if (!n) return;
    const s = dat(); s.fichas[k] = (s.fichas[k] || 0) + n; G.fichasEv = (G.fichasEv || 0) + n;
    G.textos.push({ x: e.x, y: e.y - 36, v: `+${n} ${ev.ficha}`, t: 1.2, hab: true });
  }
  // tinte suave del evento sobre toda la pantalla
  function dibujar(c, W, H) {
    const k = activa(); if (!k || !G || G.ciudad || G.sinred) return;
    const t = EV[k].tinte; c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${t[0]},${t[1]},${t[2]})`; c.fillRect(0, 0, W, H); c.restore();
  }
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const TIENDA = [
    { id: 'zeny', nombre: 'Bolsa de zeny', costo: 10, desc: 'Recibes 3,000 z.', fn: () => { CUENTA.datos.zeny += 3000; } },
    { id: 'exp', nombre: 'Bendición de experiencia', costo: 25, desc: '+25% de experiencia en tus próximas 3 salidas.', fn: s => { s.bonos.exp += 3; } },
    { id: 'oro', nombre: 'Bendición de fortuna', costo: 25, desc: '+25% de zeny en tus próximas 3 salidas.', fn: s => { s.bonos.zeny += 3; } },
    { id: 'carta', nombre: 'Carta al azar', costo: 60, desc: 'Una carta de monstruo para tu bolsa.', fn: () => { const ids = Object.keys(CARTAS); EQUIPO.recibirCarta(ids[Math.floor(Math.random() * ids.length)]); } },
  ];
  function comprar(k, item) {
    const s = dat(), it = TIENDA.find(x => x.id === item); if (!s || !it || (s.fichas[k] || 0) < it.costo) return false;
    s.fichas[k] -= it.costo; it.fn(s); GUARDADO.guardar(); return true;
  }
  function organizador(base, ult) {
    const s = dat(), k = activa(), e = k && EV[k];
    PANEL.abrir(Object.assign({}, base, { titulo: 'Organizador de eventos', opciones: [
      { txt: `Evento: ${s.forzar ? EV[s.forzar].nombre + ' (forzado)' : 'Automático'}`, fn: () => { const l = ['', ...ORDEN]; s.forzar = l[(l.indexOf(s.forzar) + 1) % l.length]; GUARDADO.guardar(); organizador(base); } },
      { txt: 'Calendario', fn: () => calendario(base) },
    ], texto: (ult ? ult + '\n' : '') + (e ? `Evento activo: ${e.nombre} — ${e.bono}. Los monstruos sueltan ${e.ficha}. Tienes ${fmt(fichas(k))} ${e.ficha}.` : 'No hay evento activo hoy. Puedes forzar uno con el primer botón o ver el calendario.'),
      cuerpo: c => {
        if (!e) return;
        for (const it of TIENDA) {
          const f = document.createElement('div'); f.className = 'k-fila';
          f.innerHTML = `<div class="k-txt"><b>${it.nombre}</b> — ${it.costo} ${e.ficha}<br>${it.desc}</div>`;
          const b = document.createElement('button'); b.textContent = 'Canjear'; b.disabled = fichas(k) < it.costo;
          b.onclick = () => { comprar(k, it.id); organizador(base, `Canjeaste: ${it.nombre}.`); }; f.appendChild(b); c.appendChild(f);
        }
      } }));
  }
  const MES = ['', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function calendario(base) {
    const f = a => `${a[1]} ${MES[a[0]]}`;
    PANEL.abrir(Object.assign({}, base, { titulo: 'Calendario de eventos', opciones: [{ txt: 'Volver', fn: () => organizador(base) }],
      texto: ORDEN.map(k => `${EV[k].nombre}: del ${f(EV[k].ini)} al ${f(EV[k].fin)} — ${EV[k].bono}. Fichas: ${EV[k].ficha} (tienes ${fmt(fichas(k))}).`).join('\n') }));
  }
  return { EV, ORDEN, activa, mods, alEmpezar, alMatar, dibujar, organizador, comprar, fichas, dat, fijarFecha, TIENDA, nombreFicha };
})();
