'use strict';
// NPCs de Prontera (0.10.3): los 84 originales (posiciones de rAthena, sprites del cliente) + los servicios cerca de la plaza.
// Los que aún no tienen función dicen "Próximamente". También: la ventana de diálogo (PANEL) que usan NPC, inventario y Navegación.
const PANEL = (() => {
  let alCerrar = null;
  function abrir(o) {   // { titulo, sprite, texto, cuerpo(div), opciones: [{ txt, fn, off }], cerrar: texto del botón de salir }
    if (!G) return;
    G.modal = 'panel'; ENTRADA.soltar(); alCerrar = o.alCerrar || null;
    $('panel').classList.toggle('nav-orig', !!o.navOrig);   // 0.17.0: ventana de Navegación con las piezas originales
    $('pn-titulo').textContent = o.titulo || '';
    const cv = $('pn-ret'); cv.style.display = o.sprite ? '' : 'none';
    if (o.sprite) RENDER.miniatura(cv, o.sprite, 0);
    $('pn-texto').textContent = o.texto || ''; $('pn-texto').style.display = o.texto ? '' : 'none';
    const c = $('pn-cuerpo'); c.innerHTML = ''; if (o.cuerpo) o.cuerpo(c);
    const pie = $('pn-pie'); pie.innerHTML = '';
    for (const op of o.opciones || []) {
      const b = document.createElement('button'); b.textContent = op.txt; b.disabled = !!op.off; b.onclick = op.fn; pie.appendChild(b);
    }
    const x = document.createElement('button'); x.textContent = o.cerrar || 'Cerrar'; x.onclick = cerrar; x.dataset.enter = ''; pie.appendChild(x);
    UI.ver('panel');
  }
  function cerrar() {
    if (!G || G.modal !== 'panel') return;
    const f = alCerrar; alCerrar = null;
    G.modal = null; UI.ver(null); ENTRADA.soltar();
    if (f) f();
  }
  return { abrir, cerrar };
})();

const NPC = (() => {
  const CX = c => c * 19.2 + 19.2, CY = c => 5439 - 13.56 * c;   // celda de rAthena → coordenadas del juego (Prontera)
  const clienteDir = d => (((4 - d) % 8) + 8) % 8;
  // Servicios añadidos junto a la plaza (celdas de rAthena; se ajustan a la celda caminable más cercana)
  const EXTRA = [
    { nombre: 'Hollegren', sprite: 'npc_4_m_repair', c: [140, 194], rol: 'herrero', cat: 'Servicios', dir: 4 },
    { nombre: 'Herrero de leyendas', sprite: 'npc_4_m_job_blacksmith', c: [132, 199], rol: 'artesano', cat: 'Servicios', dir: 4, esc: 1.2 },
    { nombre: 'Estilista', sprite: 'npc_4_m_barber', c: [148, 194], rol: 'estilista', cat: 'Servicios', dir: 4 },
    { nombre: 'Líder de aventureros', sprite: 'npc_4_m_job_hunter', c: [140, 202], rol: 'grupo', cat: 'Modo sin red', dir: 4 },
    { nombre: 'Maestro de la Arena', sprite: 'npc_4_m_job_knight2', c: [148, 202], rol: 'arena', cat: 'Modo sin red', dir: 4 },
    { nombre: 'Capitán del Emperium', sprite: 'npc_4_m_huoldarmy', c: [156, 202], rol: 'woe', cat: 'Modo sin red', dir: 4 },
    { nombre: 'Guardián de los Mundos', sprite: 'npc_4_m_job_wizard', c: [156, 194], rol: 'guardian', cat: 'Modo Survivor', dir: 4, esc: 1.45, aura: true },
    { nombre: 'Crupier del Casino', sprite: 'npc_4_f_02', c: [172, 202], rol: 'casino', cat: 'Casino y eventos', dir: 4 },
    { nombre: 'Organizador de eventos', sprite: 'npc_4_f_03', c: [180, 202], rol: 'eventos', cat: 'Casino y eventos', dir: 4 },
    { nombre: 'Tablero de rankings', sprite: 'npc_2_bulletin_board', c: [164, 202], rol: 'ranking', cat: 'Modo sin red', dir: 4 },
    { nombre: 'Instructor', sprite: 'npc_4_m_job_knight1', c: [164, 194], rol: 'instructor', cat: 'Servicios', dir: 4 },
    { nombre: 'Kafra de la plaza', sprite: 'npc_4_f_kafra1', c: [170, 194], rol: 'kafra', cat: 'Servicios', dir: 4 },
    { nombre: 'Criador de mascotas', sprite: 'npc_4_m_teleporter', c: [134, 194], rol: 'mascotas', cat: 'Servicios', dir: 4 },
    { nombre: 'Criador de monturas', sprite: 'npc_8w_soldier', c: [128, 194], rol: 'montura', cat: 'Servicios', dir: 4 },
    { nombre: 'Alquimista', sprite: 'npc_4_f_alche', c: [182, 199], rol: 'alquimia', cat: 'Servicios', dir: 4 },
    { nombre: 'Mercader de la plaza', sprite: 'npc_1_m_merchant', c: [176, 194], rol: 'vendedor', cat: 'Comerciantes', dir: 4 },
    { nombre: 'Armero', sprite: 'npc_1_m_smith', c: [146, 199], rol: 'armas', cat: 'Comerciantes', dir: 4 },
    { nombre: 'Armadurera', sprite: 'npc_4_f_job_blacksmith', c: [154, 199], rol: 'armaduras', cat: 'Comerciantes', dir: 4 },
    { nombre: 'Sombrerera y joyera', sprite: 'npc_1_f_merchant_01', c: [162, 199], rol: 'sombreros', cat: 'Comerciantes', dir: 4 },
    { nombre: 'Maestro Caballero', sprite: 'npc_1_m_knightmaster', c: [142, 186], rol: 'maestro', cat: 'Cambio de clase', dir: 4, clase: 'Caballero', k1: 'swordman' },
    { nombre: 'Maestra Maga', sprite: 'npc_2_f_magicmaster', c: [149, 186], rol: 'maestro', cat: 'Cambio de clase', dir: 4, clase: 'Mago', k1: 'mage' },
    { nombre: 'Maestra Cazadora', sprite: 'npc_4_f_job_hunter', c: [156, 186], rol: 'maestro', cat: 'Cambio de clase', dir: 4, clase: 'Arquero', k1: 'archer' },
    { nombre: 'Maestro Sacerdote', sprite: 'npc_1_m_pastor', c: [163, 186], rol: 'maestro', cat: 'Cambio de clase', dir: 4, clase: 'Acólito', k1: 'acolyte' },
    { nombre: 'Maestro Ladrón', sprite: 'npc_2_m_thiefmaster', c: [170, 186], rol: 'maestro', cat: 'Cambio de clase', dir: 4, clase: 'Ladrón', k1: 'thief' },
    { nombre: 'Maestro Mercader', sprite: 'npc_1_m_merchant', c: [177, 186], rol: 'maestro', cat: 'Cambio de clase', dir: 4, clase: 'Mercader', k1: 'merchant' },
  ];
  const PROXIMAMENTE = [
    'Todavía no tengo nada que ofrecerte. ¡Vuelve en una próxima versión!',
    'Estoy ocupado… Próximamente podré ayudarte.',
    'Mi servicio estará disponible en una próxima versión.',
  ];
  const rol_txt = r => r === 'armas' ? 'Armas de todo tipo: dagas, espadas, arcos, báculos, lanzas…' : r === 'armaduras' ? 'Armaduras, escudos, capas y zapatos para cada clase.' : 'Sombreros, anillos y colgantes: lo último en Prontera.';
  function rolDe(n) {
    if (n.rol) return n;
    if (n.nombre === 'Kafra Employee') n.rol = 'kafra', n.cat = 'Servicios';
    else if (n.nombre === 'Merchant') n.rol = 'vendedor', n.cat = 'Comerciantes';
    else if (n.nombre === 'Pet Groomer') n.rol = 'mascotas', n.cat = 'Servicios';
    else if (n.nombre === 'Mailbox') n.rol = 'correo', n.cat = 'Servicios';
    else if (n.nombre === 'Bulletin Board' || n.nombre === 'Information Post') n.rol = 'misiones', n.cat = 'Servicios';
    else if (n.nombre === 'Auction Hall Guide') n.rol = 'subasta', n.cat = 'Servicios';
    else if (n.nombre === 'Chef Assistant') n.rol = 'cocinero', n.cat = 'Servicios';
    else if (n.nombre === 'Mercenary Manager') n.rol = 'mercenario', n.cat = 'Servicios';
    // 0.17.1: los que antes decían "Próximamente" ahora tienen función
    else if (/^(Guard|Guide|Knight|Old Soldier|Chief Officer)$/.test(n.nombre)) n.rol = 'guia', n.cat = 'Servicios';
    else if (/Gate-Guide$/.test(n.nombre)) n.rol = 'guia', n.cat = 'Servicios', n.puerta = { South: 'prt_fild08', West: 'pay_fild08', East: 'moc_fild17', North: 'glast_01' }[n.nombre.split(' ')[0]];
    else if (/^(Milk Vendor|Vendor from Milk Ranch|Fruit Gardener|Vegetable Gardener|Butcher|Flower Girl|Flower Lady|Gift Merchant|Doll Supplier|Apprentice Craftsman)$/.test(n.nombre)) n.rol = 'vendedor', n.cat = 'Comerciantes';
    else if (/^Mercenary (Merchant|Switch)$/.test(n.nombre)) n.rol = 'mercenario', n.cat = 'Servicios';
    else if (n.nombre === 'Peco Peco Breeder') n.rol = 'montura', n.cat = 'Servicios';
    else if (n.nombre === 'Pet Enthusiast') n.rol = 'mascotas', n.cat = 'Servicios';
    else if (n.nombre === 'Grand Master' || n.nombre === 'New Guild Master') n.rol = 'logros', n.cat = 'Servicios';
    else if (n.nombre === 'Maroll Battle Recruiter') n.rol = 'records', n.cat = 'Servicios';
    else if (n.nombre === 'Ash-Vacuum Warper') n.rol = 'viajero', n.cat = 'Servicios';
    else if (n.nombre === 'Sign Post') n.rol = 'letrero', n.cat = 'Servicios';
    else n.rol = 'rumor', n.cat = 'Otros';
    return n;
  }
  // 0.40: los NPC sin servicio importante (los 6 maestros de clase y los que solo charlan) pasean por la plaza como aventureros de RO
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const CLASES_PASEO = ['novice', 'novice', 'novice', 'merchant', 'acolyte', 'thief', 'archer', 'swordman', 'mage'];
  function caminante(n) {
    if (n.rol !== 'rumor' && n.rol !== 'maestro') return;
    const h = hash(n.nombre + (n.sprite || '')), nino = /^(Kid|Busy Boy)$/.test(n.nombre);
    const sexo = /_f_|Woman|Girl|Lady|Maga|Cazadora|Kafra/.test((n.sprite || '') + n.nombre) ? 'f' : (/_m_/.test(n.sprite || '') ? 'm' : (h & 1 ? 'f' : 'm'));
    const clase = n.k1 || CLASES_PASEO[h % CLASES_PASEO.length];
    n.cam = { clase, cfg: { sexo, pelo: (h >> 3) % 23 + 1, colorPelo: (h >> 8) % 9, colorRopa: -1 }, esc: nino ? 0.8 : 1, x0: n.x, y0: n.y, r: 90 + (h % 60), vel: 20 + (h % 12), espera: 1 + (h % 40) / 10, anda: 0, dx: 0, dy: 0, tx: n.x, ty: n.y, atasco: 0 };
  }
  function pasear(dt) {   // mueven los caminantes; se quedan quietos mirándote si estás cerca o si hablas con alguien
    for (const n of G.npcs || []) {
      const c = n.cam; if (!c) continue;
      const dJ = Math.hypot(G.P.x - n.x, G.P.y - n.y);
      if (G.hablar === n || dJ < 70) { c.anda = 0; if (dJ < 70) { c.dx = G.P.x - n.x; c.dy = G.P.y - n.y; } continue; }
      if (c.espera > 0) { c.espera -= dt; c.anda = 0; if (c.espera <= 0) { const a = Math.random() * Math.PI * 2, r = c.r * (0.3 + Math.random() * 0.7); [c.tx, c.ty] = MAPA.puntoLibre(c.x0 + Math.cos(a) * r, c.y0 + Math.sin(a) * r * 0.7); c.atasco = 0; } continue; }
      const dx = c.tx - n.x, dy = c.ty - n.y, d = Math.hypot(dx, dy);
      if (d < 4 || c.atasco > 0.8) { c.espera = 2 + Math.random() * 5; c.anda = 0; continue; }
      const sx = dx / d * c.vel * dt, sy = dy / d * c.vel * dt, x0 = n.x, y0 = n.y;
      if (MAPA.libre(n.x + sx * 3, n.y)) n.x += sx;
      if (MAPA.libre(n.x, n.y + sy * 3)) n.y += sy;
      if (Math.hypot(n.x - x0, n.y - y0) < 0.01) c.atasco += dt; else c.atasco = 0;
      c.dx = dx; c.dy = dy; c.anda += dt;
    }
  }
  // 0.40: disposición de la plaza de Prontera: los NPC importantes en filas ordenadas por tema, separados al menos ~190 px (celdas de rAthena [x, fila]).
  // Cada entrada: nombre → [celda x, celda y, etiqueta que se ve]. Los de nombre en inglés son los originales de RO que se traen a la plaza (el primero de cada servicio).
  const PLAZA = {
    // norte: comercio y servicios de ciudad (el Mercader con pociones y Alas de Mariposa queda en el centro)
    'Ayudante de cocina': ['Chef Assistant', 116, 216], 'Guía de la Subasta': ['Auction Hall Guide', 126, 216], 'Gestor de mercenarios': ['Mercenary Manager', 136, 216],
    'Armero': [null, 146, 216], 'Mercader de la plaza': [null, 156, 216, 'Mercader (pociones y alas)'], 'Armadurera': [null, 166, 216], 'Sombrerera y joyera': [null, 188, 216],
    // centro: progreso y modo Survivor
    'Viajero de mundos': ['Ash-Vacuum Warper', 126, 194], 'Gran Maestro': ['Grand Master', 136, 194], 'Reclutador de récords': ['Maroll Battle Recruiter', 146, 194],
    'Guardián de los Mundos': [null, 156, 194], 'Instructor': [null, 166, 194], 'Tablero de rankings': [null, 176, 194],
    // sur: servicios de personaje
    'Kafra de la plaza': [null, 126, 186], 'Hollegren': [null, 136, 186], 'Estilista': [null, 146, 186], 'Criador de mascotas': [null, 166, 186], 'Criador de monturas': [null, 176, 186],
    'Alquimista': [null, 136, 178], 'Crupier del Casino': [null, 146, 178], 'Organizador de eventos': [null, 156, 178],
    // lados: misiones (oeste), buzón (sur) y modo sin red (este)
    'Tablero de misiones': ['Bulletin Board', 130, 204], 'Buzón': ['Mailbox', 146, 170],
    'Líder de aventureros': [null, 182, 202], 'Maestro de la Arena': [null, 182, 210], 'Capitán del Emperium': [null, 186, 190],
  };
  function ordenarPlaza(lista) {   // aplica PLAZA: mueve (y renombra la etiqueta de) cada NPC importante a su sitio
    const usados = new Set();
    for (const [etq, [orig, cx, cr, etq2]] of Object.entries(PLAZA)) {
      const clave = orig || etq, q = lista.find(o => o.nombre === clave && !usados.has(o)); if (!q) continue;
      usados.add(q); const [x, y] = MAPA.puntoLibre(CX(cx), CY(cr)); q.x = x; q.y = y; q.etq = etq2 || etq; q.plaza = true;
    }
  }
  function construir(ciudad = 'prontera') {
    if (ciudad !== 'prontera') return construirOtra(ciudad);
    const pts = MAPA.datos.puntos || {}, lista = [];
    for (const d of window.NPC_PRONTERA || []) {
      const p = pts[d.punto]; if (!p) continue;
      lista.push(rolDe({ nombre: d.nombre, sprite: d.sprite, dir: clienteDir(d.dir), x: p[0], y: p[1] }));
    }
    for (const e of EXTRA) {
      const [x, y] = MAPA.puntoLibre(CX(e.c[0]), CY(e.c[1]));
      lista.push(Object.assign({}, e, { x, y, dir: clienteDir(e.dir) }));
    }
    ordenarPlaza(lista);
    for (const q of lista) caminante(q);
    G.npcs = lista;
    G.hablar = null;
  }
  // 0.22: las demás ciudades llevan los mismos servicios en una plaza (3 filas junto al punto 'plaza')
  function construirOtra(ciudad) {
    const pts = MAPA.datos.puntos || {}, c = pts.plaza || MAPA.datos.inicio, lista = [];
    const k = pts.kafra, orden = EXTRA.map(e => e.rol === 'kafra' ? Object.assign({}, e, { nombre: 'Kafra de ' + CIUDADES[ciudad].nombre }) : e);
    orden.forEach((e, i) => {
      const f = Math.floor(i / 5), col = i % 5;
      const [x, y] = MAPA.puntoLibre(c[0] + (col - 2) * 52, c[1] + (f - 1) * 56);
      lista.push(Object.assign({}, e, { x, y, dir: clienteDir(e.dir) }));
    });
    G.npcs = lista; G.hablar = null;
  }
  // 0.22: teletransporte entre ciudades (Kafra): cuesta zeny y exige haber abierto su mundo
  function viaje(n, base) {
    const z = () => CUENTA.datos.zeny;
    PANEL.abrir(Object.assign({}, base, { texto: `Te llevo a otra ciudad de Rune-Midgard. Tienes ${z().toLocaleString('es-MX')} zeny.`, opciones: Object.keys(CIUDADES).filter(id => id !== G.ciudad).map(id => {
      const C = CIUDADES[id], ok = !C.abre || DESB.mundoAbierto(C.abre), cuesta = C.costo || 0;
      return { txt: `${ok ? '' : '🔒 '}${C.nombre} · ${cuesta} z`, off: !ok || z() < cuesta, fn: () => {
        CUENTA.datos.zeny -= cuesta; GUARDADO.guardar(); PANEL.cerrar();
        UI.aCiudad(id, id === 'prontera' ? 'llegada_sur' : null, `Bienvenido a ${C.nombre} (−${cuesta} zeny)`);
      } };
    }) }));
  }
  // ¿A quién tengo al lado? (el más cercano a menos de ~80 px)
  function actualizar(dt = 0) {
    if (dt) pasear(dt);
    let m = null, md = 80;
    for (const n of G.npcs || []) { const d = Math.hypot(n.x - G.P.x, n.y - G.P.y); if (d < md) { md = d; m = n; } }
    G.hablar = m;
    if (typeof NAV !== 'undefined') NAV.actualizar();
  }

  // ---- Diálogos ----
  function hablar(n) {
    if (!n || !G || G.modal) return;
    const base = { titulo: n.nombre, sprite: n.sprite };
    const kafraDe = (tabs, tab, titulo, img) => () => { PANEL.cerrar(); UI.kafraDe(tabs, tab, titulo, img); };
    switch (n.rol) {
      case 'kafra':
        return PANEL.abrir(Object.assign(base, { texto: '¡Bienvenido a los Servicios Kafra! ¿En qué puedo ayudarte?', opciones: [
          { txt: 'Mejoras permanentes', fn: kafraDe(['mejoras', 'renacer'], 'mejoras', 'Servicios Kafra', true) },
          { txt: 'Renacer', fn: kafraDe(['mejoras', 'renacer'], 'renacer', 'Servicios Kafra', true) },
          { txt: 'Viajar a otra ciudad', fn: () => viaje(n, base) },
          { txt: 'Teletransporte a un mundo', fn: () => { PANEL.cerrar(); G.modal = 'mundos'; UI.mundos(); } },
          { txt: 'Almacén', fn: () => { PANEL.cerrar(); SERV.almacen(n); } },
          { txt: 'Guardar posición', fn: () => { SERV.guardarPosicion(); } },
        ] }));
      case 'artesano': return ARTE.herrero(n);
      case 'montura': return MONT.criador(n);
      case 'alquimia': return MONT.alquimia(n);
      case 'herrero':
        return PANEL.abrir(Object.assign(base, { texto: 'Soy Hollegren, el herrero. Refino tu arma y tus armaduras, pero desde +5 pueden fallar. También forjo armas nuevas.', opciones: [
          { txt: 'Refinar mi equipo', fn: () => { PANEL.cerrar(); EQUIPO.herrero(n); } },
          { txt: 'Forjar un arma', fn: () => { PANEL.cerrar(); MONT.forja(n); } },
        ] }));
      case 'armas': case 'armaduras': case 'sombreros':
        return PANEL.abrir(Object.assign(base, { texto: rol_txt(n.rol), opciones: [
          { txt: 'Comprar y vender', fn: () => { PANEL.cerrar(); EQUIPO.tienda(n, n.rol); } },
          { txt: 'Mi equipo', fn: () => { PANEL.cerrar(); EQUIPO.abrir(); } },
        ] }));
      case 'correo': case 'misiones': case 'subasta': case 'cocinero': case 'mercenario':
        return SERV.hablar(n.rol, n);
      case 'mascotas':
        return PANEL.abrir(Object.assign(base, { texto: 'Estas mascotas buscan dueño. Solo puedes llevar una contigo.', opciones: [
          { txt: 'Ver mascotas', fn: kafraDe(['mascotas'], 'mascotas', n.nombre, false) },
        ] }));
      case 'estilista':
        return PANEL.abrir(Object.assign(base, { texto: '¿Quieres cambiar de look? Puedo cambiarte el nombre, el peinado y los colores.', opciones: [
          { txt: 'Cambiar mi aspecto', fn: () => { PANEL.cerrar(); UI.estilista(); } },
          { txt: 'Tintes', fn: () => { PANEL.cerrar(); TINTES.abrir(base); } },
          { txt: 'Peluquería (peinados 24-42)', fn: () => { PANEL.cerrar(); TINTES.peluqueria(base); } },
        ] }));
      case 'grupo': return SINRED.lider(base);
      case 'arena': return SINRED.arena(base);
      case 'woe': return SINRED.woe(base);
      case 'ranking': return SINRED.ranking(base, 'arena');
      case 'guardian': return guardian(n, base);
      case 'casino': return CASINO.menu(base);
      case 'eventos': return TEMPO.organizador(base);
      case 'instructor':
        return PANEL.abrir(Object.assign(base, { texto: 'Te ayudo a elegir tu camino. ¿Qué clase meta quieres seguir? El Auto y las recomendaciones la usarán.', opciones: [
          { txt: 'Elegir clase meta', fn: () => { PANEL.cerrar(); instructor(n); } },
          { txt: 'Reiniciar atributos', fn: () => reinicio(n, base) },
        ] }));
      case 'vendedor':
        return PANEL.abrir(Object.assign(base, { texto: '¡Bienvenido! Tengo pociones y alas para tus aventuras.', opciones: [
          { txt: 'Comprar', fn: () => { PANEL.cerrar(); INV.tienda(n); } },
          { txt: 'Mi inventario', fn: () => { PANEL.cerrar(); INV.abrir(); } },
          { txt: 'Mi equipo', fn: () => { PANEL.cerrar(); EQUIPO.abrir(); } },
        ] }));
      case 'maestro': return maestro(n, base);
      case 'guia': return guia(n, base);
      case 'rumor': return rumor(n, base);
      case 'logros':
        return PANEL.abrir(Object.assign(base, { texto: `Los héroes dejan huella. Llevas ${LOGROS.logrados()} de ${LOGROS.total()} logros.`, opciones: [{ txt: 'Ver mis logros', fn: () => { PANEL.cerrar(); LOGROS.abrir(); } }] }));
      case 'records': return records(n, base);
      case 'viajero':
        return PANEL.abrir(Object.assign(base, { texto: 'Te llevo a cualquier mundo que ya conozcas. Elige tu destino.', opciones: [{ txt: 'Elegir mundo', fn: () => { PANEL.cerrar(); G.modal = 'mundos'; UI.mundos(); } }] }));
      case 'letrero':
        return PANEL.abrir(Object.assign(base, { texto: CIUDADES[G.ciudad].nombre + ' en Rune-Midgard. Las puertas llevan a los campos de batalla.', opciones: [{ txt: 'Abrir Navegación', fn: () => { PANEL.cerrar(); NAV.abrir(); } }] }));
      default:
        return PANEL.abrir(Object.assign(base, { texto: PROXIMAMENTE[(n.nombre.length + Math.floor(n.x)) % PROXIMAMENTE.length] }));
    }
  }
  // ---- 0.17.1: guías, rumores y récords ----
  const ELEM_ES = { Neutral: 'Neutro', Water: 'Agua', Earth: 'Tierra', Fire: 'Fuego', Wind: 'Viento', Poison: 'Veneno', Holy: 'Sagrado', Dark: 'Sombra', Ghost: 'Fantasma', Undead: 'No-muerto' };
  const DEBIL = { Water: 'Viento', Wind: 'Tierra', Earth: 'Fuego', Fire: 'Agua', Undead: 'Sagrado o Fuego', Dark: 'Sagrado' };
  function puertaDe(mundo) {
    const p = CIUDADES.prontera.puertas.find(p => p.mundo === mundo), q = p && (MAPA.datos.puntos || {})[p.punto];
    return q ? { nombre: p.nombre, x: q[0], y: q[1], puerta: true } : null;
  }
  function guia(n, base) {
    const R = NAV.destinoObjetivo(), ob = R && R.ob, w = ob && MUNDOS.find(m => m.id === ob.mundo), rg = w && NIVELES_MUNDO[w.id];
    const opciones = [];
    let texto = n.puerta ? `Esta es la puerta que lleva a ${MUNDOS.find(m => m.id === n.puerta).nombre}. ` : '¡Saludos, aventurero! ';
    if (ob) texto += `Tu siguiente objetivo: ${ob.nombre} (${ob.motivo.toLowerCase()})${rg ? `, nivel recomendado ${rg[0]}-${rg[1]}; tú tienes ${GUARDADO.pj.baseLevel}` : ''}.`;
    if (n.puerta) { const d = puertaDe(n.puerta); if (d) opciones.push({ txt: 'Llévame a esta puerta', fn: () => { PANEL.cerrar(); NAV.ir(d, false); } }, { txt: 'Camina conmigo hasta ahí', fn: () => { PANEL.cerrar(); NAV.ir(d, true); } }); }
    if (R && R.d) opciones.push({ txt: 'Guíame a mi objetivo', fn: () => { PANEL.cerrar(); NAV.irObjetivo(false); } }, { txt: 'Camina solo hacia mi objetivo', fn: () => { PANEL.cerrar(); NAV.irObjetivo(true); } });
    PANEL.abrir(Object.assign(base, { texto, opciones }));
  }
  function rumor(n, base) {
    const R = NAV.objetivo(), w = R && MUNDOS.find(m => m.id === R.mundo), L = [];
    if (w) {
      const ids = [...new Set(w.oleadas.flatMap(o => o.ids))].filter(i => MONSTRUOS[i]), id = ids[Math.floor(Math.random() * ids.length)], d = id && MOB_RO[id], mj = w.jefes[Math.floor(Math.random() * w.jefes.length)];
      if (d) L.push(`Dicen que en ${w.nombre} abundan los ${MONSTRUOS[id].nombre}: elemento ${ELEM_ES[d.e] || d.e}${DEBIL[d.e] ? ', débiles contra ' + DEBIL[d.e] : ''}.`);
      if (mj && MOB_RO[mj.id] && MONSTRUOS[mj.id]) { const j = MOB_RO[mj.id]; L.push(`Allí te espera ${MONSTRUOS[mj.id].nombre} (${ELEM_ES[j.e] || j.e}${DEBIL[j.e] ? ', débil contra ' + DEBIL[j.e] : ''}) hacia el minuto ${Math.floor(mj.t / 60)}.`); }
      const rg = NIVELES_MUNDO[w.id]; if (rg) L.push(`Para ${w.nombre} se recomienda nivel ${rg[0]}-${rg[1]}. ${GUARDADO.pj.baseLevel >= rg[0] ? 'Ya estás en el rango.' : 'Aún te falta entrenar.'}`);
    }
    L.push('Un jefe suelta cofres con varios premios; la Maldición los hace más generosos.', 'Mata al jefe y recoge la Lupa: atrae todo el botín del suelo.', 'Si una habilidad llega al máximo y aprendes su pasiva, evoluciona.', 'Sentarse un rato recupera el SP más rápido.');
    L.push('¡Qué bonita está Prontera hoy! Aunque los monstruos de afuera no piensan lo mismo.', 'Un aventurero me dijo que a los 10 minutos ya casi nada lo detenía... yo no me confiaría.', 'Los Kafra guardan tu zeny. ¡Nada de andar con todo encima!', 'Me gusta pasear por aquí: el equipo bueno lo vende el herrero, pero el mejor lo sueltan los jefes.', 'Si te quedas quieto demasiado tiempo, el Segador viene por ti.', 'Cada salida es una vida nueva: tu equipo se queda, tu nivel no. ¡A empezar de cero!');
    PANEL.abrir(Object.assign(base, { texto: L[(Math.floor(Math.random() * 999) + n.nombre.length) % L.length] }));
  }
  // 0.37 · Guardián de los Mundos: cada mundo se abre al superar el anterior (30 min de supervivencia); el primer triunfo da un premio
  function guardian(n, base) {
    const pj = GUARDADO.pj, rec = pj.records || {}, g = pj.guardian = pj.guardian || { cobrado: {} };
    const premio = m => m.dif * 4000;
    const hechos = MUNDOS.filter(m => rec[m.id] && rec[m.id].gano).length, pend = MUNDOS.filter(m => rec[m.id] && rec[m.id].gano && !g.cobrado[m.id]);
    PANEL.cerrar();
    PANEL.abrir(Object.assign({}, base, {
      texto: `Soy el Guardián de los Mundos. Solo el Campo de Prontera está abierto desde el inicio: cada mundo se abre al superar el que lo precede (sobrevivir ${DURACION / 60} minutos). Mundos superados: ${hechos} / ${MUNDOS.length}.`,
      cuerpo: c => {
        for (const m of MUNDOS) {
          const r = rec[m.id] || {}, ab = DESB.mundoAbierto(m.id), f = document.createElement('div'); f.className = 'k-fila';
          f.innerHTML = '<div class="k-txt"><b></b><br><span></span></div><button></button>';
          f.querySelector('b').textContent = `${r.gano ? '✔' : ab ? '★' : '🔒'} ${m.nombre}  ${'★'.repeat(m.dif)}`;
          f.querySelector('span').textContent = r.gano ? `Superado${g.cobrado[m.id] ? ' · premio cobrado' : ' · premio disponible'}` : ab ? 'Abierto: ¡sobrevive 30 minutos!' : DESB.requisitoMundo(m.id);
          const b = f.querySelector('button'); b.textContent = ab ? 'Ir' : '🔒'; b.disabled = !ab;
          b.onclick = () => { PANEL.cerrar(); UI.irAMundo(m.id); };
          c.appendChild(f);
        }
      },
      opciones: [...(pj.salida ? [{ txt: '▶ Continuar salida guardada', fn: () => { PANEL.cerrar(); UI.ofrecerSalida(); } }] : []), { txt: pend.length ? `Cobrar premios (${pend.length}) · +${pend.reduce((s, m) => s + premio(m), 0).toLocaleString('es-MX')} z` : 'Sin premios por cobrar', off: !pend.length, fn: () => {
        const tot = pend.reduce((s, m) => s + premio(m), 0); for (const m of pend) g.cobrado[m.id] = true;
        CUENTA.datos.zeny += tot; GUARDADO.guardar(); if (typeof AUDIO !== 'undefined') AUDIO.sfx('ef_coin.wav', 0.9);
        PANEL.cerrar(); guardian(n, base);
      } }], cerrar: 'Cerrar' }));
  }
  function records(n, base) {
    const rec = GUARDADO.pj.records || {};
    PANEL.abrir(Object.assign(base, { texto: 'Tus hazañas en los campos de batalla:', cuerpo: c => {
      for (const m of MUNDOS) { const r = rec[m.id] || {}, f = document.createElement('div'); f.className = 'k-fila'; f.textContent = `${r.gano ? '✔' : '·'} ${m.nombre}: ${r.gano ? 'superado' : 'sin superar'}${r.kills ? ' · ' + r.kills + ' bajas' : ''}`; c.appendChild(f); }
    }, cerrar: 'Listo' }));
  }
  // El Instructor devuelve tus puntos de estadística por zeny (nivel base × 100)
  function reinicio(n, base) {
    const pj = GUARDADO.pj, costo = pj.baseLevel * 100, ok = CUENTA.datos.zeny >= costo;
    PANEL.cerrar();
    PANEL.abrir(Object.assign({}, base, { texto: `Puedo devolverte todos tus puntos de atributo para que los repartas de nuevo. Cuesta ${costo.toLocaleString('es-MX')} zeny (tienes ${Math.floor(CUENTA.datos.zeny).toLocaleString('es-MX')}).`,
      opciones: [{ txt: `Reiniciar (${costo} z)`, off: !ok, fn: () => { CUENTA.datos.zeny -= costo; reiniciarStats(); PANEL.cerrar(); PANEL.abrir(Object.assign({}, base, { texto: 'Hecho: tus atributos volvieron a 1 y tienes los puntos libres. Ábrelos en Status (tecla T).' })); } }] }));
  }
  // Maestros de clase: el cambio también se puede hacer aquí (nivel 10 → 1ª clase, nivel 40 → 2ª)
  // 0.40: con «cada salida empieza de cero» las clases se eligen dentro de la salida; los maestros pasean y dan consejos de su oficio
  const CONSEJOS = {
    swordman: ['El Espadachín aguanta de cerca: sube VIT y FUE y deja que la horda te rodee.', 'En plena salida llegarás a Caballero o Cruzado al nivel de Job 10... ¡y a la tercera clase al 40!', 'Bash y Magnum Break limpian grupos enteros; no los dejes sin SP.'],
    mage: ['El Mago vive de INT y SP: sin SP tus hechizos son solo ruido.', 'Fire Wall te compra tiempo; úsalo cuando la horda te acorrale.', 'Siempre hay un elemento débil: Cold Bolt contra fuego, Fire Bolt contra no-muertos.'],
    archer: ['El Arquero gana con DES: dispara lejos y no dejes que se acerquen.', 'Con el Halcón y las trampas, una horda se vuelve un pasillo.', 'Cuida tus flechas elementales: no hay mejor remedio contra un jefe.'],
    acolyte: ['El Acólito sostiene al grupo: Heal te salva, y los Sagrados queman a los no-muertos.', 'Sube INT para curar más y VIT para no necesitar curas.', 'Blessing y Agi Up valen oro antes de un jefe.'],
    thief: ['El Ladrón pega rápido y esquiva: AGI es tu mejor amigo.', 'Los críticos hacen la diferencia; las dagas te dan velocidad.', 'Si ves a un MVP, rodéalo y no te quedes quieto.'],
    merchant: ['El Mercader hace dinero: Mammonite y el carro te hacen rico y fuerte.', 'Con Discount y Overcharge nadie te gana en las tiendas.', 'Sube FUE y VIT; los golpes de un Mercader duelen más de lo que parece.'],
  };
  function consejo(n, base) {
    const L = CONSEJOS[n.k1] || [], pj = GUARDADO.pj, c = CLASES[pj.class || 'novice'];
    const t = L.length ? L[Math.floor(Math.random() * L.length)] : '¡Buen día, aventurero!';
    PANEL.abrir(Object.assign(base, { texto: `${t}  (Ahora eres ${c.nombre}, nivel de Job ${pj.jobLevel}.)`, opciones: [{ txt: 'Otro consejo', fn: () => { PANEL.cerrar(); consejo(n, base); } }] }));
  }
  function maestro(n, base) {
    if (OPC.datos.reiniciar !== false) return consejo(n, base);
    const pj = GUARDADO.pj, k1 = n.k1, c1 = CLASES[k1], segs = c1.segundas || [c1.segunda], actual = pj.class || 'novice';
    let texto, lista = null, segunda = false;
    if (actual === 'novice') {
      if (pj.jobLevel >= NIVEL_CAMBIO_CLASE) { texto = `Tienes nivel de Job ${pj.jobLevel}: ya puedes ser ${c1.nombre}.`; lista = [k1]; }
      else texto = `Vuelve con nivel de Job ${NIVEL_CAMBIO_CLASE} y te enseñaré el camino del ${c1.nombre}. Ahora tienes ${pj.jobLevel}.`;
    } else if (actual === k1) {
      if (pj.jobLevel >= NIVEL_SEGUNDA_CLASE) { texto = `Tienes nivel de Job ${pj.jobLevel}: puedes avanzar a ${segs.map(s => CLASES[s].nombre).join(' o ')}.`; lista = segs.map(s => CUENTA.datos.renacer ? CLASES[s].trans : s); segunda = true; }
      else texto = `Ya eres ${c1.nombre}. Vuelve con nivel de Job ${NIVEL_SEGUNDA_CLASE} para la segunda clase (tienes ${pj.jobLevel}).`;
    } else if (CLASES[actual].tercera && CLASES[actual].base === k1) {   // 0.36: tercera clase
      const t3 = CLASES[actual].tercera;
      if (pj.jobLevel >= NIVEL_TERCERA_CLASE) { texto = `Tienes nivel de Job ${pj.jobLevel}: puedes ascender a ${CLASES[t3].nombre}.`; lista = [t3]; segunda = 'tercera'; }
      else texto = `Ya eres ${CLASES[actual].nombre}. Vuelve con nivel de Job ${NIVEL_TERCERA_CLASE} para la tercera clase (tienes ${pj.jobLevel}).`;
    } else texto = `Tu clase es ${CLASES[actual].nombre}. Yo solo enseño el camino del ${c1.nombre}.`;
    PANEL.abrir(Object.assign(base, { texto, opciones: lista ? [{ txt: 'Cambiar de clase', fn: () => { PANEL.cerrar(); UI.cambioClase(lista, segunda); } }] : [] }));
  }
  function instructor(n) {
    const act = typeof metaActual === 'function' ? metaActual() : '';
    PANEL.abrir({ titulo: 'Instructor · Clase meta', sprite: n.sprite, texto: 'Elige a dónde quieres llegar (tu clase meta actual está marcada).',
      cuerpo: c => {
        const mk = (k, txt) => {
          const b = document.createElement('button'); b.textContent = (act === k ? '✔ ' : '') + txt; b.style.margin = '2px';
          b.onclick = () => { OPC.poner('meta', k); instructor(n); }; c.appendChild(b);
        };
        mk('', 'Sin elegir (según mi clase)');
        for (const k in METAS) mk(k, `${CLASES[METAS[k].base].nombre} → ${CLASES[k].nombre} (${METAS[k].build})`);
      }, cerrar: 'Listo' });
  }
  return { construir, actualizar, hablar, clienteDir, get lista() { return G.npcs || []; }, CX, CY };
})();
