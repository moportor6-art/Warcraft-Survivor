'use strict';
// Tintes (0.19.0): la Estilista de Prontera te vende tintes para la ropa y el pelo (se aplican sobre la paleta original,
// solo en la parte de ropa/pelo, conservando las sombras). Cada tinte se compra una vez y es tuyo para siempre.
const TINTES = (() => {
  const LISTA = [
    ['rojo', 'Rojo', '#d83030'], ['naranja', 'Naranja', '#e8862a'], ['amarillo', 'Amarillo', '#e8d84a'], ['verde', 'Verde', '#3cae52'],
    ['turquesa', 'Turquesa', '#30b4b4'], ['azul', 'Azul', '#3a62d8'], ['violeta', 'Violeta', '#8a52c8'], ['rosa', 'Rosa', '#ec78a8'],
    ['negro', 'Negro', '#34343e'], ['blanco', 'Blanco', '#f0f0f0'], ['marron', 'Marrón', '#855a36'], ['dorado', 'Dorado', '#d8b040'],
  ];
  const PRECIO = 1500;
  const duenos = () => { const c = CUENTA.datos; if (!Array.isArray(c.tintes)) c.tintes = []; return c.tintes; };
  const ap = () => GUARDADO.pj.apariencia;
  function comprar(id) {
    const c = CUENTA.datos, t = duenos();
    if (t.includes(id)) return true;
    if (c.zeny < PRECIO) return false;
    c.zeny -= PRECIO; t.push(id); GUARDADO.guardar(); return true;
  }
  function poner(parte, id) {   // parte: 'Ropa' | 'Pelo'; id vacío = sin tinte
    const t = LISTA.find(x => x[0] === id);
    if (t && !comprar(id)) return false;
    ap()['tinte' + parte] = t ? t[2] : ''; GUARDADO.guardar(); return true;
  }
  function abrir(base) {
    if (!GUARDADO.pj) return;
    PANEL.abrir(Object.assign({}, base, { opciones: [], titulo: 'Tintes', texto: `Cada tinte cuesta ${PRECIO.toLocaleString('es-MX')} z y es tuyo para siempre. Tienes ${Math.round(CUENTA.datos.zeny).toLocaleString('es-MX')} z.`, cuerpo: c => {
      for (const parte of ['Ropa', 'Pelo']) {
        const h = document.createElement('div'); h.className = 'k-fila'; h.innerHTML = '<div class="k-txt"><b></b></div>'; h.querySelector('b').textContent = 'Tinte de ' + (parte === 'Ropa' ? 'la ropa' : 'el pelo'); c.appendChild(h);
        const fila = document.createElement('div'); fila.className = 'tn-fila';
        const sin = document.createElement('button'); sin.className = 'tn-q'; sin.textContent = '✖'; sin.title = 'Sin tinte'; sin.onclick = () => { poner(parte, ''); refrescar(base); }; fila.appendChild(sin);
        for (const [id, nombre, hex] of LISTA) {
          const b = document.createElement('button'); b.className = 'tn-c' + (duenos().includes(id) ? '' : ' nuevo') + (ap()['tinte' + parte] === hex ? ' sel' : '');
          b.style.background = hex; b.title = nombre + (duenos().includes(id) ? '' : ` · ${PRECIO} z`);
          b.onclick = () => { if (!poner(parte, id)) { G.aviso = { txt: 'No te alcanza el zeny', t: 2, chico: true }; return; } refrescar(base); };
          fila.appendChild(b);
        }
        c.appendChild(fila);
      }
      const v = document.createElement('canvas'); v.width = 90; v.height = 120; v.className = 'tn-vista'; c.appendChild(v);
      const t0 = performance.now();
      (function anim() { if (!v.isConnected) return; RENDER.miniatura(v, GUARDADO.pj.class || 'novice', (performance.now() - t0) / 1000, ap(), 0, 0); requestAnimationFrame(anim); })();
    } }));
  }
  function refrescar(base) { PANEL.cerrar(); abrir(base); }

  // ---- Peinados de tienda (0.26): los 23 del inicio son gratis; del 24 al 42 (originales de RO) se compran una vez por personaje ----
  const GRATIS = 23, PEIN_MAX = 42, PRECIO_PEIN = 1200;
  const peinadosDe = () => { const c = CUENTA.datos; if (!Array.isArray(c.peinados)) c.peinados = []; return c.peinados; };
  const peinadoLibre = n => n <= GRATIS || peinadosDe().includes(n);
  function comprarPeinado(n) {
    if (peinadoLibre(n)) return true;
    const c = CUENTA.datos; if (c.zeny < PRECIO_PEIN) return false;
    c.zeny -= PRECIO_PEIN; peinadosDe().push(n); GUARDADO.guardar(); return true;
  }
  function peluqueria(base, borr) {
    if (!GUARDADO.pj) return;
    const a = ap(), b = borr || { pelo: a.pelo, colorPelo: a.colorPelo };
    const cic = (v, n, d) => (v + d + n) % n;
    PANEL.abrir(Object.assign({}, base, { opciones: [], titulo: 'Peluquería', alCerrar: null, texto: `Los peinados 1-${GRATIS} son gratis. Del ${GRATIS + 1} al ${PEIN_MAX} cuestan ${PRECIO_PEIN.toLocaleString('es-MX')} z y son tuyos para siempre. Tienes ${Math.round(CUENTA.datos.zeny).toLocaleString('es-MX')} z.`, cuerpo(c) {
      const v = document.createElement('canvas'); v.width = 110; v.height = 140; v.className = 'tn-vista'; c.appendChild(v);
      const fila = (txt, id, d) => { const r = document.createElement('div'); r.className = 'k-fila'; r.innerHTML = `<div class="k-txt"><b>${txt}</b><span id="${id}"></span></div>`; const bs = document.createElement('div'); for (const [s, dd] of [['◀', -1], ['▶', 1]]) { const x = document.createElement('button'); x.textContent = s; x.onclick = () => d(dd); bs.appendChild(x); } r.appendChild(bs); c.appendChild(r); };
      const pintar = () => {
        const n = b.pelo, l = peinadoLibre(n);
        c.querySelector('#pe-n').textContent = `${n} de ${PEIN_MAX}` + (n <= GRATIS ? ' · gratis' : l ? ' · tuyo' : ` · ${PRECIO_PEIN} z`);
        c.querySelector('#pe-c').textContent = b.colorPelo + 1;
        ok.textContent = n === a.pelo && b.colorPelo === a.colorPelo ? 'Es tu peinado actual' : l ? 'Usar este peinado' : `Comprar y usar (${PRECIO_PEIN} z)`; ok.disabled = n === a.pelo && b.colorPelo === a.colorPelo;
      };
      fila('Peinado', 'pe-n', d => { b.pelo = cic(b.pelo - 1, PEIN_MAX, d) + 1; pintar(); });
      fila('Color de pelo', 'pe-c', d => { b.colorPelo = cic(b.colorPelo, 9, d); pintar(); });
      const ok = document.createElement('button'); ok.className = 'k-btn'; c.appendChild(ok);
      ok.onclick = () => {
        if (!comprarPeinado(b.pelo)) { G.aviso = { txt: 'No te alcanza el zeny', t: 2, chico: true }; return; }
        a.pelo = b.pelo; a.colorPelo = b.colorPelo; GUARDADO.guardar(); PANEL.cerrar(); peluqueria(base);
      };
      pintar();
      const t0 = performance.now();
      (function anim() { if (!v.isConnected) return; RENDER.miniatura(v, GUARDADO.pj.class || 'novice', (performance.now() - t0) / 1000, Object.assign({}, a, { pelo: b.pelo, colorPelo: b.colorPelo }), 0, Math.floor((performance.now() - t0) / 1600) % 8); requestAnimationFrame(anim); })();
    } }));
  }
  return { LISTA, PRECIO, duenos, comprar, poner, abrir, peluqueria, peinadoLibre, comprarPeinado, peinadosDe, GRATIS, PEIN_MAX, PRECIO_PEIN };
})();
