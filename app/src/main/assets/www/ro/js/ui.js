'use strict';
// Menús, ventanas y HUD (HTML encima del canvas).
const NATIVO = window.BRNative || null;   // puente de la APK (actualizador, salir); en el navegador no está
const $ = id => document.getElementById(id);
const mmss = s => { s = Math.floor(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

const UI = (() => {
  const VENTANAS = ['menu', 'opciones', 'seleccion', 'crear', 'mundos', 'kafra', 'subir', 'clase', 'pausa', 'fin', 'salir', 'panel'];
  // 0.32: fondo del menú y de la selección: una ilustración oficial al azar (o la pantalla de título original)
  let fondoIdx = -1;
  function fondoMenu(nuevo) {
    if (nuevo || fondoIdx < 0) fondoIdx = (Math.random() * 19) | 0;
    // 0.38: la ilustración completa (contain) sobre su propia copia desenfocada que llena la pantalla; antes se recortaba con cover
    const arte = OPC.datos.fondo !== 'original';
    for (const id of ['menu', 'seleccion']) {
      const el = $(id); if (!el) continue;
      el.classList.toggle('fondo-arte', arte); el.style.background = arte ? '#10131d' : '';
      if (arte) el.style.setProperty('--fondo', `url(../${CALIDAD.ruta(`assets/ui/menu/${fondoIdx}.webp`)})`); else el.style.removeProperty('--fondo');
    }
  }
  function ver(id) { if (id === 'menu') fondoMenu(true); else if (id === 'seleccion') fondoMenu(false); for (const v of VENTANAS) $(v).style.display = v === id ? 'flex' : 'none'; $('hud').style.display = G && !['menu', 'opciones', 'seleccion', 'crear', 'mundos', 'kafra'].includes(id) ? 'block' : 'none'; }

  function menu() {
    G = null; ver('menu'); AUDIO.tema('01');
    const pj = GUARDADO.pj, recs = leerRecords(), ganados = MUNDOS.filter(m => recs[m.id] && recs[m.id].gano).length;
    $('record').textContent = pj ? `${pj.apariencia.nombre} · Mundos superados: ${ganados} / ${MUNDOS.length}` : '';
  }
  function empezar() { seleccion(() => { aCiudad('prontera'); ofrecerSalida(); }); }
  // 0.41: salida guardada («Guardar y salir»): se ofrece al entrar a la ciudad con ese personaje y desde el Guardián de los Mundos
  function ofrecerSalida() {
    const pj = GUARDADO.pj, s = pj && pj.salida; if (!G || !G.ciudad || !s) return;
    const w = MUNDOS.find(m => m.id === s.mapa), m = Math.floor(s.t / 60), seg = String(Math.floor(s.t % 60)).padStart(2, '0');
    PANEL.abrir({ titulo: 'Salida guardada', sprite: 'npc_4_m_job_wizard', texto: `Dejaste una salida a medias en ${w ? w.nombre : s.mapa}: minuto ${m}:${seg}, nivel de salida ${s.P.nivel}, ${Math.floor(s.zeny).toLocaleString('es-MX')} zeny ganados. ¿La continúas?`,
      opciones: [{ txt: 'Continuar salida', fn: () => { PANEL.cerrar(); if (continuarSalida()) { ver(null); AUDIO.tema(G.mundo.bgm); } } },
                 { txt: 'Descartarla', fn: () => { pj.salida = null; GUARDADO.guardar(); PANEL.cerrar(); } }], cerrar: 'Más tarde' });
  }
  function guardarYSalir() { if (guardarSalida()) menu(); }
  // ---- Ciudad y mundos (0.10.2) ----
  function aCiudad(id = 'prontera', llegada = null, msg = null) {
    entrarCiudad(id, llegada); ver(null); AUDIO.tema(G.mundo.bgm);
    if (msg) G.aviso = { txt: msg, t: 3.5 };
  }
  function irAMundo(id, llegada) { ultimoMapa = id; nuevaPartida(id, llegada); ver(null); AUDIO.tema(G.mundo.bgm); }
  const conPersonaje = f => () => (GUARDADO.pj ? f() : seleccion(f));   // lo que necesita un personaje elegido

  // ---- Selección de personaje estilo RO: 9 ranuras en 3 páginas ----
  let selIdx = 0, selDestino = () => aCiudad('prontera');
  function seleccion(destino) {
    selDestino = destino || (() => aCiudad('prontera'));
    selIdx = GUARDADO.activo >= 0 ? GUARDADO.activo : Math.max(0, GUARDADO.datos.characters.findIndex(Boolean));
    $('s-confirmar').style.display = 'none';
    pintarSel(); ver('seleccion');
    const t0 = performance.now();
    (function animar() {
      if ($('seleccion').style.display !== 'flex') return;
      for (const cv of document.querySelectorAll('#s-ranuras canvas')) {
        const p = GUARDADO.datos.characters[+cv.dataset.i];
        if (p) RENDER.miniatura(cv, 'novice', (performance.now() - t0) / 1000, p.apariencia, +cv.dataset.i === selIdx ? 1 : 0, 0);
      }
      requestAnimationFrame(animar);
    })();
  }
  function pintarSel() {
    const pag = Math.floor(selIdx / 3), l = $('s-ranuras'), lista = GUARDADO.datos.characters;
    $('s-pag').textContent = `${pag + 1} / 3`; l.innerHTML = '';
    for (let i = pag * 3; i < pag * 3 + 3; i++) {
      const p = lista[i], b = document.createElement('button');
      b.className = 'sel-ranura' + (i === selIdx ? ' sel' : '') + (p ? '' : ' vacia');
      if (p) {
        const cv = document.createElement('canvas'); cv.width = 70; cv.height = 100; cv.dataset.i = i;
        const sup = MUNDOS.filter(m => (p.records[m.id] || {}).gano).length;
        b.append(cv);
        b.insertAdjacentHTML('beforeend', `<b></b><small>${p.meta ? 'Meta: ' + CLASES[p.meta].nombre : 'Sin clase meta'} · ${sup}/${MUNDOS.length} mundos</small>`);
        b.querySelector('b').textContent = p.apariencia.nombre;
      } else if (!DESB.ranuraAbierta(i)) { b.className += ' bloqueada'; b.innerHTML = '<span>🔒 Ranura bloqueada</span><small></small>'; b.querySelector('small').textContent = DESB.requisitoRanura(i); }
      else b.innerHTML = '<span>Ranura vacía</span><small>Crear personaje</small>';
      b.onclick = () => { if (selIdx === i) return jugarSel(); selIdx = i; $('s-confirmar').style.display = 'none'; pintarSel(); };
      l.appendChild(b);
    }
    const p = lista[selIdx];
    $('s-info').innerHTML = p ? '' : '<span>Ranura vacía: crea un personaje nuevo.</span>';
    if (p) {
      const c = p.cuenta, m = p.meta && METAS[p.meta];
      $('s-info').textContent = `${p.apariencia.nombre} · ${Math.round(c.zeny)} z · Clase meta: ${m ? `${CLASES[m.base].nombre} → ${CLASES[p.meta].nombre} (${m.build})` : 'sin elegir'} · Mascotas: ${c.mascotas.length}${c.renacer ? ' · Renacer ' + c.renacer : ''}`;
    }
    $('s-jugar').textContent = p ? 'Jugar' : 'Crear';
    $('s-crear').textContent = 'Apariencia'; $('s-crear').style.display = p ? '' : 'none';
    $('s-borrar').disabled = !p;
  }
  function jugarSel() {
    if (!GUARDADO.datos.characters[selIdx]) { if (!DESB.ranuraAbierta(selIdx)) return; return crear(() => selDestino(), selIdx); }
    GUARDADO.elegir(selIdx); selDestino();
  }
  $('s-ant').onclick = () => { selIdx = (Math.floor(selIdx / 3) + 2) % 3 * 3; pintarSel(); };
  $('s-sig').onclick = () => { selIdx = (Math.floor(selIdx / 3) + 1) % 3 * 3; pintarSel(); };
  $('s-jugar').onclick = jugarSel;
  $('s-crear').onclick = () => {
    if (!GUARDADO.datos.characters[selIdx]) return crear(() => selDestino(), selIdx);
    GUARDADO.elegir(selIdx); crear(() => seleccion(selDestino));   // cambiar la apariencia
  };
  $('s-borrar').onclick = () => {
    const p = GUARDADO.datos.characters[selIdx]; if (!p) return;
    $('s-cnombre').textContent = p.apariencia.nombre; $('s-cinput').value = ''; $('s-confirmar').style.display = 'flex'; $('s-cinput').focus();
  };
  $('s-cno').onclick = () => { $('s-confirmar').style.display = 'none'; };
  $('s-csi').onclick = () => {
    const p = GUARDADO.datos.characters[selIdx];
    if (!p || $('s-cinput').value.trim() !== p.apariencia.nombre) { $('s-cinput').classList.add('mal'); return; }
    $('s-cinput').classList.remove('mal'); GUARDADO.borrar(selIdx); $('s-confirmar').style.display = 'none'; pintarSel();
  };
  $('s-volver').onclick = () => menu();
  // ---- Elegir mundo: minimapa oficial, dificultad, MVP final y tu récord ----
  let ultimoMapa = 'prt_fild08';
  function mundos() {
    const recs = leerRecords(), l = $('mundos-ops'); l.innerHTML = '';
    for (const m of MUNDOS) {
      const r = recs[m.id], mvp = MONSTRUOS[m.jefes[m.jefes.length - 1].id].nombre;
      const abierto = DESB.mundoAbierto(m.id);
      const t = tarjeta(m.nombre, '★'.repeat(m.dif) + '☆'.repeat(4 - m.dif), `Nivel recomendado ${NIVELES_MUNDO[m.id] ? NIVELES_MUNDO[m.id].join('-') : '—'}${factorExpMapa(m.id, nivelBase()) < 1 ? ' (exp reducida)' : ''} · MVP: ${mvp}`, () => { if (!abierto) return aviso('🔒 ' + DESB.requisitoMundo(m.id)); jugarEn(m.id); }, img(`assets/ui/minimapas/${m.id}.webp`, 'mini'));
      if (!abierto) { t.classList.add('bloqueada'); t.querySelector('span').textContent = '🔒 Bloqueado · ' + DESB.requisitoMundo(m.id); }
      t.querySelector('small').className = 'estrellas';
      if (r) t.querySelector('.t-cuerpo > div').insertAdjacentHTML('beforeend', `<span class="rec">${r.gano ? '✔ Superado' : 'Récord'} · ${mmss(r.t)} · Nv. ${r.nivel}${r.mvps ? ' · MVP: ' + r.mvps : ''}</span>`);
      l.appendChild(t);
    }
    { const s = $('mundos-arcana'), ok = DESB.disponibles(), sel = DESB.activa(); s.innerHTML = '<option value="">Sin arcana</option>';
      for (const k in DESB.ARCANAS) { const a = DESB.ARCANAS[k], o = document.createElement('option'); o.value = k; o.disabled = !ok.includes(k); o.textContent = a.nombre + ' · ' + (o.disabled ? '🔒 logro «' + DESB.nombreLogro(a.logro) + '»' : a.desc); s.appendChild(o); }
      s.value = sel; }
    $('mundos-mald').value = String(OPC.datos.maldicion || 0);
    ver('mundos');
  }
  const aviso = txt => { const a = $('mundos-aviso'); a.textContent = txt; a.style.display = 'block'; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.style.display = 'none', 3500); };
  function jugarEn(id) {
    ultimoMapa = id;
    nuevaPartida(id); ver(null); AUDIO.tema(G.mundo.bgm);   // la música original de ese mapa
  }

  // ---- Crear personaje: nombre, sexo, peinado y colores (paletas originales), con vista previa animada ----
  const CLASES_VISTA = Object.keys(CLASES);
  let borrador = null, alTerminar = null, vistaClase = 0, vistaT0 = 0, creandoEn = null;
  function crear(despues, ranura = null) {
    alTerminar = despues || menu; creandoEn = ranura;
    borrador = ranura === null ? Object.assign({}, PERSONAJE.actual) : Object.assign({}, PERSONAJE.BASE, { nombre: '' });
    const sel = $('c-meta');
    if (!sel.options.length) {
      sel.add(new Option('Sin elegir (según mi clase)', ''));
      for (const k in METAS) sel.add(new Option(`${CLASES[METAS[k].base].nombre} → ${CLASES[k].nombre} (${METAS[k].build})`, k));
      sel.onchange = () => { const m = METAS[sel.value]; $('c-meta-desc').textContent = m ? `${m.build}: ${m.desc}` : 'El Auto y las recomendaciones siguen la build de tu clase.'; };
    }
    sel.value = ranura === null && GUARDADO.pj ? GUARDADO.pj.meta || '' : ''; sel.onchange();
    vistaClase = 0; vistaT0 = performance.now();
    $('c-nombre').value = borrador.nombre;
    pintarCrear(); ver('crear');
    (function animar() {
      if ($('crear').style.display !== 'flex') return;
      const t = (performance.now() - vistaT0) / 1000, dir = Math.floor(t / 1.6) % 8;   // camina girando
      RENDER.miniatura($('c-vista'), CLASES_VISTA[vistaClase], t, borrador, 1, dir);
      requestAnimationFrame(animar);
    })();
  }
  function pintarCrear() {
    const cl = CLASES_VISTA[vistaClase], nRopa = PJ.cuerpo[cl + '_' + borrador.sexo].ropa.length;
    if (borrador.colorRopa >= nRopa) borrador.colorRopa = -1;
    $('c-clase').textContent = CLASES[cl].nombre;
    $('c-pelo').textContent = borrador.pelo;
    $('c-cpelo').textContent = borrador.colorPelo + 1;
    $('c-ropa').textContent = borrador.colorRopa < 0 ? 'Original' : borrador.colorRopa + 1;
    $('c-sexo-m').classList.toggle('activo', borrador.sexo === 'm'); $('c-sexo-f').classList.toggle('activo', borrador.sexo === 'f');
  }
  const ciclo = (v, n, d) => (v + d + n) % n;
  function moverPelo(d) { const l = PERSONAJE.opciones.peinados.filter(n => n <= TINTES.GRATIS || (creandoEn === null && TINTES.peinadoLibre(n))), i = l.indexOf(borrador.pelo); borrador.pelo = l[ciclo(i < 0 ? 0 : i, l.length, d)]; pintarCrear(); }
  function moverRopa(d) { const n = PJ.cuerpo[CLASES_VISTA[vistaClase] + '_' + borrador.sexo].ropa.length + 1; borrador.colorRopa = ciclo(borrador.colorRopa + 1, n, d) - 1; pintarCrear(); }   // 12: música del campo de Prontera (prt_fild08)

  // Tarjeta de elección con la ventana de RO: título, imagen (ícono, ilustración de carta o personaje) y descripción
  function tarjeta(titulo, sub, desc, alElegir, imagen) {
    const b = document.createElement('button'); b.className = 'tarjeta';
    b.innerHTML = `<div class="ro-titulo"></div><div class="t-cuerpo"><div><small></small><span></span></div></div>`;
    b.querySelector('.ro-titulo').textContent = titulo; b.querySelector('small').textContent = sub; b.querySelector('span').textContent = desc;
    if (imagen) b.querySelector('.t-cuerpo').prepend(imagen);
    b.onclick = alElegir;
    return b;
  }
  function img(src, clase) { const i = new Image(); i.src = src; i.className = clase; i.alt = ''; return i; }
  function imagenOpcion(o) {
    if (o.tipo === 'hab' || o.tipo === 'evo') return img(`assets/ui/hab/${o.id}.png`, 'icono');
    if (o.tipo === 'carta') return img(`assets/ui/cartas/${o.id}.webp`, 'ilus');
    if (o.tipo === 'nada') return img('assets/ui/items/pocion.png', 'icono');
    return null;
  }
  // Barra "Clase meta + Auto" (en subir de nivel y en la pausa): el perfil de build que usa el Auto y que marca lo recomendado
  function barrasAuto() {
    for (const b of document.querySelectorAll('[data-barra]')) {
      if (!b.firstChild) {
        b.innerHTML = '<label>Clase meta <select class="b-meta"></select></label><label class="b-auto-l"><input type="checkbox" class="b-auto"> Auto</label><small class="b-build"></small>';
        const sel = b.querySelector('.b-meta');
        sel.add(new Option('Según mi clase', ''));
        for (const k in METAS) sel.add(new Option(`${CLASES[METAS[k].base].nombre} → ${CLASES[k].nombre} (${METAS[k].build})`, k));
        sel.onchange = () => { OPC.poner('meta', sel.value); barrasAuto(); if (G && G.modal === 'subir') subida(G.opsActuales); if (G && G.modal === 'pausa') pintarPausa(); };
        b.querySelector('.b-auto').onchange = e => {
          OPC.poner('auto', e.target.checked); barrasAuto();
          if (e.target.checked && G && G.modal === 'subir') { aplicarOpcion(elegirAuto(G.opsActuales)); G.modal = null; ver(null); }   // elige esta también
        };
      }
      b.querySelector('.b-meta').value = OPC.datos.meta;
      b.querySelector('.b-auto').checked = OPC.datos.auto;
      const m = G ? metaActual() : OPC.datos.meta;
      b.querySelector('.b-build').textContent = m ? `${METAS[m].build}: ${METAS[m].desc}` : 'Elige una meta para que el Auto y las recomendaciones sigan su build';
    }
  }
  // ¿Esta opción le sirve a tu build? (borde dorado)
  function recomendada(o) {
    if (o.tipo === 'carta') return cartaRecomendada(o.id) && !!metaActual();
    if (o.tipo === 'evo') return true;
    if (o.tipo === 'attr') { const m = metaActual(); return !!(m && METAS[m].pesos[o.id] >= 3); }
    return false;
  }
  function descOpcion(o) {
    if (o.tipo !== 'carta') return o.desc;
    let d = o.desc + '. Recomendada para: ' + nombresClases(CARTAS[o.id].clases) + '.';
    for (const cb of COMBOS) if (cb.cartas.includes(o.id)) {
      const faltan = cb.cartas.filter(k => k !== o.id && !(G.P.cartas[k] > 0)).map(k => CARTAS[k].nombre.replace('Carta ', ''));
      d += ` Combo ${cb.nombre}: ` + (faltan.length ? 'faltan ' + faltan.join(', ') : '¡la completa!');
    }
    return d;
  }
  function subida(ops) {
    G.modal = 'subir'; ENTRADA.soltar();
    $('subir-titulo').textContent = `¡Nivel base ${G.P.nivel}!`;
    const l = $('subir-ops'); l.innerHTML = '';
    if (!ops.length) ops = [{ tipo: 'nada', titulo: 'Poción blanca', sub: 'Todo al máximo', desc: 'Recupera toda la vida.' }];
    G.opsActuales = ops; barrasAuto();
    $('subir-destierro').style.display = G.destierros > 0 && ops[0].tipo !== 'nada' ? '' : 'none';
    $('subir-destierro').textContent = G.modoDestierro ? 'Elige cuál descartar…' : `Descartar (${G.destierros})`;
    $('subir-destierro').classList.toggle('activo', !!G.modoDestierro);
    for (const o of ops) {
      const t = tarjeta(o.titulo, o.sub, descOpcion(o), () => {
        if (G.modoDestierro && o.tipo !== 'nada') {   // 0.16.1: descartar: esa opción no vuelve a salir en esta partida
          G.modoDestierro = false; G.destierros--; G.desterradas.add(clavePool(o)); subida(opcionesSubida()); return;
        }
        if (o.tipo === 'nada') G.P.vida = G.D.vidaMax; else aplicarOpcion(o);
        G.modal = null; ver(null);
      }, imagenOpcion(o));
      if (recomendada(o)) { t.classList.add('recom'); t.querySelector('small').textContent += ' · Recomendada'; }
      l.appendChild(t);
    }
    $('subir-cambiar').style.display = G.rerolls > 0 ? '' : 'none';
    $('subir-cambiar').textContent = `Cambiar opciones (${G.rerolls})`;
    ver('subir');
  }
  function alternarDestierro() { if (G && G.destierros > 0) { G.modoDestierro = !G.modoDestierro; subida(G.opsActuales); } }
  function cambiarOpciones() { if (G && G.rerolls > 0) { G.rerolls--; G.modoDestierro = false; subida(opcionesSubida()); } }
  function cambioClase(lista, segunda = false) {
    G.modal = 'clase'; ENTRADA.soltar(); $('clase-tarde').style.display = '';
    $('clase-titulo').textContent = segunda === 'tercera' ? '¡Tercera clase!' : segunda ? '¡Segunda clase!' : 'Cambio de clase';
    $('clase-sub').textContent = segunda ? 'Tu clase avanza: conservas todas tus habilidades' : 'Elige tu primera clase';
    const l = $('clase-ops'); l.innerHTML = ''; $('clase-build').style.display = 'none'; l.style.display = '';
    const rec = claseRecomendada(lista);
    const terminar = () => { G.modal = null; ver(null); };
    for (const id of lista) {
      const c = CLASES[id];
      const cv = document.createElement('canvas'); cv.width = 60; cv.height = 90; cv.dataset.clase = id;
      const bloq = !DESB.claseAbierta(id);   // 0.21: las clases extra se abren con logros
      const t = tarjeta(c.nombre, HABILIDADES[c.habs[0]].nombre + (id === rec ? ' · Recomendada' : ''), bloq ? '🔒 ' + DESB.requisitoClase(id) : c.desc, () => {
        if (bloq) { $('clase-sub').textContent = '🔒 ' + DESB.requisitoClase(id); return; }
        $('clase-tarde').style.display = 'none';
        cambiarClase(id);
        // eligió otra clase distinta de su meta: ¿cambia también la build?
        const nueva = METAS[id] ? id : (c.base && METAS[c.base + '']) ? null : Object.keys(METAS).find(k => METAS[k].base === (c.base || id));
        if (rec && id !== rec && nueva && nueva !== OPC.datos.meta) {
          l.style.display = 'none';
          const b = $('clase-build'); b.style.display = ''; b.innerHTML = '';
          const si = document.createElement('button'); si.textContent = `Cambiar build a ${CLASES[METAS[nueva].base].nombre} → ${CLASES[nueva].nombre} (${METAS[nueva].build})`;
          si.onclick = () => { OPC.poner('meta', nueva); terminar(); };
          const no = document.createElement('button'); no.textContent = 'Mantener mi build';
          no.onclick = terminar;
          b.append(si, no);
          $('clase-sub').textContent = 'Elegiste una clase distinta a tu clase meta';
          return;
        }
        terminar();
      }, cv);
      if (id === rec) t.classList.add('recom');
      if (bloq) t.classList.add('bloqueada');
      l.appendChild(t);
    }
    ver('clase');
    // las miniaturas se mueven mientras eliges
    const t0 = performance.now();
    (function animar() {
      if (G && G.modal === 'clase') { for (const cv of l.querySelectorAll('canvas')) RENDER.miniatura(cv, cv.dataset.clase, (performance.now() - t0) / 1000); requestAnimationFrame(animar); }
    })();
  }
  function pausa() {
    if (!G || G.fin) return;
    if (G.modal === 'pausa') { G.modal = null; G.pausa = false; ver(null); return; }
    if (G.modal) return;   // no se pausa encima de elegir mejora
    G.modal = 'pausa'; G.pausa = true; ENTRADA.soltar();
    pintarPausa();
    $('p-mundos').style.display = G.ciudad ? '' : 'none';
    $('p-salir').textContent = G.ciudad ? 'Menú principal' : 'Abandonar';
    $('p-guardar').style.display = G.ciudad || G.sinred ? 'none' : '';
    ver('pausa');
  }
  function pintarPausa() {
    barrasAuto();
    const P = G.P, D = G.D, a = D.a;
    const m = metaActual(), pesos = m ? METAS[m].pesos : {};
    $('pausa-attr').innerHTML = '';
    for (const k in ATRIBUTOS) {
      const A = ATRIBUTOS[k];
      $('pausa-attr').insertAdjacentHTML('beforeend', `<li class="${pesos[k] >= 3 ? 'build' : ''}"><b>${A.nombre} (${A.ro}) ${a[k]}</b> ${A.desc}. <i>Mejor para: ${A.mejor}</i></li>`);
    }
    $('pausa-info').textContent = `Pausa · ${CLASES[P.clase].nombre} · Nv. ${P.nivel}`;
    // Ventana de estado original: atributos a la izquierda, valores de combate a la derecha
    const v = [a.str, a.agi, a.vit, a.int, a.dex, a.luk];
    const der = [[Math.round(100 * D.fis), Math.round(a.vit / 2)], [Math.round(100 * D.mag), Math.round(a.int / 2)], [a.dex + P.nivel, Math.round(D.esquiva * 100) + a.agi],
                 [Math.round(D.crit * 100), Math.round(150 + 40 * (1 - D.cd))], [G.pendientes, '-']];
    let html = v.map((x, i) => `<span style="left:62px;top:${8 + i * 24}px">${x}</span>`).join('');
    der.forEach((par, i) => { if (i < 4) html += `<span style="left:268px;top:${8 + i * 24}px">${par[0]}</span><span style="left:388px;top:${8 + i * 24}px">${par[1]}</span>`; });
    $('estado').innerHTML = html;
    const l = $('pausa-lista'); l.innerHTML = '';
    for (const id in P.habs) l.insertAdjacentHTML('beforeend', `<li><img src="assets/ui/hab/${id}.png" alt="">${HABILIDADES[id].nombre} <b>Nv. ${P.habs[id]}</b></li>`);
    for (const id in P.cartas) l.insertAdjacentHTML('beforeend', `<li><img src="assets/ui/items/carta.png" alt="">${CARTAS[id].nombre} <b>x${P.cartas[id]}</b></li>`);
    for (const cb of combosActivos()) l.insertAdjacentHTML('beforeend', `<li>★ <b>${cb.nombre}</b>&nbsp;${cb.desc}</li>`);
  }
  function fin(victoria, record) {
    ENTRADA.soltar();
    if (G.finTxt) { $('fin-titulo').textContent = G.finTxt[0]; $('fin-info').textContent = G.finTxt[1]; ver('fin'); return; }   // 0.27: arena y Emperium
    $('fin-titulo').textContent = victoria ? '¡Sobreviviste!' : 'Has muerto (−20% del zeny de la salida)';
    $('fin-info').textContent = `${G.mundo.nombre} · ${mmss(G.t)} · Nv. ${G.P.nivel} ${CLASES[G.P.clase].nombre} · ${G.muertes} monstruos${record ? ' · ¡Nuevo récord!' : ''}`;
    $('fin-info').textContent += ` · +${Math.floor(G.zeny).toLocaleString('es-MX')} zeny`;
    ver('fin');
  }

  function actualizarPreset() {   // 0.39: el preset de calidad refleja los ajustes sueltos
    const O = OPC.datos, k = OPC.presetActual(), P = OPC.PRESETS[k];
    $('op-preset').value = k; $('op-preset-desc').textContent = P ? P.desc : 'Combinación propia: cambiaste algún ajuste por separado.';
    $('op-calidad').value = O.calidad; $('op-efx').value = O.efectos; $('op-fps').value = String(O.fps); $('op-calimg').value = O.calidadImg || 'clasica'; $('op-mapas').value = O.mapas || 'normal'; $('op-nitidez').value = O.nitidez || 'suave';
  }
  let origenOpc = 'menu';
  function opciones(origen = 'menu') {
    origenOpc = G && origen === 'pausa' ? 'pausa' : 'menu';
    if (origenOpc === 'pausa') G.modal = 'opciones';
    pestanaOpc('graficos');
    $('op-joy').value = OPC.datos.joy; $('op-vib').value = OPC.datos.vibracion; $('op-autocamino').checked = !!OPC.datos.autoCamino; $('op-ui').value = String(OPC.datos.ui); $('op-zoom').value = OPC.datos.zoom; $('op-texto').value = OPC.datos.texto; $('op-teclas').checked = OPC.datos.teclas; $('op-clasico').checked = !!OPC.datos.clasico; $('op-reiniciar').checked = OPC.datos.reiniciar !== false; $('op-fondomenu').value = OPC.datos.fondo || 'azar'; $('op-calimg').value = OPC.datos.calidadImg || 'clasica'; $('op-mapas').value = OPC.datos.mapas || 'normal'; $('op-nitidez').value = OPC.datos.nitidez || 'suave';
    let info = {};
    try { info = NATIVO ? JSON.parse(NATIVO.updInfo()) : {}; } catch (e) { info = {}; }
    $('op-version').textContent = NATIVO ? `App build ${info.app || '?'} · contenido ${info.active || info.base || '?'}` : 'Versión web';
    const O = OPC.datos;
    $('op-calidad').value = O.calidad; $('op-efx').value = O.efectos; $('op-fps').value = String(O.fps);
    $('op-verfps').checked = O.verFps; $('op-cadaveres').checked = O.cadaveres; $('op-numeros').checked = O.numeros; $('op-fondo').checked = !!O.fondoApp; actualizarPreset();
    $('op-musica').value = O.musica; $('op-efectos').value = O.efectosVol; $('op-monstruos').value = O.monstruosVol;
    $('op-upd').style.display = NATIVO && info.enabled !== false ? '' : 'none';
    ver('opciones');
  }

  // ---- Servicios Kafra: mejoras permanentes, refinar, mascotas y Renacer ----
  let pestaña = 'mejoras', kafraTabs = null, kafraTitulo = 'Servicios Kafra', kafraImg = true;
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  const DICE = { mejoras: '¡Bienvenido a los Servicios Kafra! ¿Qué mejora deseas?', refinar: 'Refinar tu arma la hace más fuerte… desde +5 puede romperse.',
                 mascotas: 'Estas mascotas buscan dueño. Solo puedes llevar una.', renacer: 'Renacer te hará trascender. Empezarás de cero, pero más fuerte.' };
  function kafra(tab) {
    if (tab) pestaña = tab;
    $('k-titulo').textContent = kafraTitulo; $('k-img').style.display = kafraImg ? '' : 'none';
    for (const b of document.querySelectorAll('.k-tabs button')) b.style.display = !kafraTabs || kafraTabs.includes(b.dataset.tab) ? '' : 'none';
    const C = CUENTA.datos, l = $('k-lista');
    $('k-zeny').textContent = fmt(C.zeny);
    $('k-dice').textContent = DICE[pestaña];
    for (const b of document.querySelectorAll('.k-tabs button')) b.classList.toggle('activo', b.dataset.tab === pestaña);
    l.innerHTML = '';
    const fila = (titulo, desc, boton, puede, alHacer, extra) => {
      const d = document.createElement('div'); d.className = 'k-fila';
      d.innerHTML = `<div class="k-txt"><b></b><br><span></span></div><button></button>`;
      d.querySelector('b').textContent = titulo; d.querySelector('span').textContent = desc;
      const b = d.querySelector('button'); b.textContent = boton; b.disabled = !puede; b.onclick = alHacer;
      if (extra) d.prepend(extra);
      l.appendChild(d); return d;
    };
    if (pestaña === 'mejoras') {
      for (const id in CUENTA.MEJORAS) {
        const m = CUENTA.MEJORAS[id], n = C.mejoras[id] || 0, lleno = n >= m.max, p = CUENTA.costo(id);
        fila(`${m.nombre}  ${n}/${m.max}`, m.desc, lleno ? 'Al máximo' : `${fmt(p)} z`, !lleno && C.zeny >= p,
             () => { if (CUENTA.comprar(id)) AUDIO.sfx('ef_coin.wav', 0.8); kafra(); });
      }
    } else if (pestaña === 'refinar') {
      const r = C.refino, p = CUENTA.costoRefino();
      l.insertAdjacentHTML('beforeend', `<div class="k-grande">Tu arma: +${r}</div>`);
      fila(r >= 10 ? 'Refinamiento máximo' : `Refinar a +${r + 1}`, r >= 10 ? '+60% de daño.' : `Probabilidad: ${Math.round(CUENTA.PROB[r] * 100)}% · cada + da +6% de daño${r >= 4 ? ' · si falla, vuelve a +0' : ''}`,
           r >= 10 ? '—' : `${fmt(p)} z`, r < 10 && C.zeny >= p, () => {
             const ok = CUENTA.refinar();
             if (ok === null) return;
             AUDIO.sfx(ok ? 'bs_refine_success.wav' : 'bs_refine_failed.wav', 0.9);
             $('k-dice').textContent = ok ? '¡Éxito! Tu arma brilla con más fuerza.' : '¡Oh no! El refinamiento falló…';
             animarEfecto(ok ? 'bs_refinesuccess' : 'bs_refinefailed');
             const t = pestaña; setTimeout(() => { if (pestaña === t) { const d = $('k-dice').textContent; kafra(); $('k-dice').textContent = d; } }, 50);
           });
    } else if (pestaña === 'mascotas') {
      for (const id in CUENTA.MASCOTAS) {
        const m = CUENTA.MASCOTAS[id], tiene = C.mascotas.includes(id), lleva = C.mascota === id;
        const cv = document.createElement('canvas'); cv.width = 50; cv.height = 56; cv.dataset.pet = id;
        fila(m.nombre + (lleva ? ' (contigo)' : ''), m.desc, tiene ? (lleva ? 'Dejar' : 'Llevar') : `Adoptar ${fmt(m.precio)} z`,
             tiene || C.zeny >= m.precio, () => { if (tiene) CUENTA.llevar(id); else if (CUENTA.adoptar(id)) AUDIO.sfx('ef_coin.wav', 0.8); kafra(); }, cv);
      }
      const t0 = performance.now();
      (function anim() {
        if ($('kafra').style.display !== 'flex' || pestaña !== 'mascotas') return;
        for (const cv of l.querySelectorAll('canvas[data-pet]')) RENDER.miniatura(cv, cv.dataset.pet, (performance.now() - t0) / 1000);
        requestAnimationFrame(anim);
      })();
    } else {
      const sup = MUNDOS.filter(m => (leerRecords()[m.id] || {}).gano).length;
      l.insertAdjacentHTML('beforeend', `<div class="k-grande">Renacimientos: ${C.renacer} / 3</div>`);
      fila('Renacer', `Necesitas ${CUENTA.MUNDOS_PARA_RENACER} mundos superados (llevas ${sup}). Las mejoras y el refinamiento vuelven a 0; ganas para siempre +25% vida, +10% daño y +10% experiencia por cada renacer, y tu 2ª clase será trascendente (Lord Knight, High Wizard, Sniper, High Priest, Assassin Cross o Whitesmith).`,
           C.renacer >= 3 ? 'Al máximo' : 'Renacer', CUENTA.puedeRenacer(), () => {
             if (CUENTA.renacer()) { AUDIO.sfx('st_job_level_up.wav', 0.9); animarEfecto('joblvup'); $('k-dice').textContent = '¡Has trascendido!'; setTimeout(() => kafra(), 1500); }
           });
    }
    ver('kafra');
  }
  function animarEfecto(id) {
    const t0 = performance.now();
    (function paso() { if (RENDER.efectoEn($('k-efecto'), id, (performance.now() - t0) / 1000, 0.7)) requestAnimationFrame(paso); })();
  }

  // Desde un NPC de la ciudad (0.10.3): solo las pestañas que ese NPC ofrece
  function kafraDe(tabs, tab, titulo, img) {
    kafraTabs = tabs; kafraTitulo = titulo; kafraImg = img; G.modal = 'kafra'; ENTRADA.soltar(); kafra(tab);
  }
  function cerrarKafra() { if (G && G.modal === 'kafra') { G.modal = null; ver(null); } else menu(); }
  // El estilista cambia nombre, peinado y colores sin salir de la ciudad
  function estilista() {
    G.modal = 'estilista'; ENTRADA.soltar();
    crear(() => { G.modal = null; ver(null); }, null);
  }

  // Barra de atajos: íconos de las habilidades aprendidas con su recarga
  let atajosClave = '';
  function atajos(P) {
    const ids = Object.keys(P.habs).sort((x, y) => (HABILIDADES[x].tipo === 'pasiva') - (HABILIDADES[y].tipo === 'pasiva')).slice(0, 10);
    const cont = $('h-atajos'), clave = ids.map(i => i + P.habs[i]).join();
    if (clave !== atajosClave) {
      atajosClave = clave;
      cont.innerHTML = ids.map((id, i) => `<div class="slot${HABILIDADES[id].tipo === 'pasiva' ? ' pasiva' : ''}" data-id="${id}" style="left:${7.5 + i * 40.5}px"><img src="assets/ui/hab/${id}.png" alt=""><i></i><em>${P.habs[id]}</em></div>`).join('');
    }
    for (const s of cont.children) {
      const id = s.dataset.id, m = P.cdMax[id];
      s.children[1].style.setProperty('--cd', m ? Math.max(0, P.cds[id] / m * 100) + '%' : '0%');
    }
  }
  // HUD: se refresca unas 10 veces por segundo
  let hudT = 0;
  function hud(dt) {
    $('teclas-ayuda').style.display = OPC.datos.teclas && G && !G.modal && !G.fin ? 'block' : 'none';
    if (!G || (hudT -= dt) > 0) return; hudT = 0.1;
    const P = G.P;
    const pv = P.vida / G.D.vidaMax;
    $('h-vida').style.width = (pv * 100) + '%';
    $('h-vida').classList.toggle('roja', pv < 0.25);   // como en RO: la barra se pone roja con poca vida
    $('h-vida-txt').textContent = `${Math.ceil(P.vida)} / ${G.D.vidaMax}`;
    const pj = GUARDADO.pj, bp = pj ? pj.exp / expBase(pj.baseLevel) * 100 : 0;
    $('h-exp').style.width = bp + '%';
    $('h-exp2').style.width = (P.exp / P.expSig * 100) + '%';
    $('h-exp-txt').textContent = `Nv.${P.nivel} · ` + (P.exp / P.expSig * 100).toFixed(0) + '%';
    $('h-base').style.width = bp + '%'; $('h-base-txt').textContent = bp.toFixed(1) + ' %';
    $('h-status').classList.toggle('puntos', !!(pj && pj.statPoints > 0)); $('h-skill').classList.toggle('puntos', !!(pj && pj.skillPoints > 0));
    const jt = pj ? jobMax(pj.class || 'novice') : 1, jp = pj && pj.jobLevel < jt ? pj.jobExp / expJob(pj.jobLevel) * 100 : 100;
    $('h-job').style.width = jp + '%'; $('h-job-txt').textContent = `Nv.${pj ? pj.jobLevel : 1}`;
    $('h-sp').style.width = (P.sp / G.D.spMax * 100) + '%'; $('h-sp-txt').textContent = `${Math.floor(P.sp)} / ${G.D.spMax}${P.quieto > 1.5 && !G.ciudad ? ' ⌂' : ''}`;
    atajos(P);
    if (typeof NAV !== 'undefined') NAV.hud(); if (typeof INV !== 'undefined') INV.hud(); { const he = $('h-est'); if (he && typeof COMBATE !== 'undefined') { const t = G && !G.ciudad ? COMBATE.hudTxt() : ''; if (he._t !== t) { he._t = t; he.innerHTML = t; } } }
    const hb = $('h-hablar'), ph = G.hablar && !G.modal && !G.fin;
    hb.style.display = ph ? 'block' : 'none'; if (ph) hb.textContent = `Hablar: ${G.hablar.etq || G.hablar.nombre} (E)`;
    $('h-nav').style.display = G.ciudad || REGRESOS[G.mapa] ? '' : 'none';
    { const hm = $('h-mision'), t = G.ciudad ? '' : SERV.resumenHud(); if (hm.dataset.t !== t) { hm.dataset.t = t; hm.textContent = t; } }
    $('h-nivel').textContent = `${LOGROS.titulo() ? '«' + LOGROS.titulo() + '» ' : ''}${PERSONAJE.actual.nombre} · Nv. base ${pj ? pj.baseLevel : 1} · ${CLASES[P.clase].nombre}`;
    $('hud').classList.toggle('ciudad', !!G.ciudad);
    $('h-tiempo').textContent = G.ciudad ? G.mundo.nombre : mmss(G.t) + (G.ciclo ? ` · Ciclo ${G.ciclo + 1}` : '');   // en la ciudad: su nombre
    $('h-muertes').textContent = G.muertes;
    $('h-zeny').textContent = Math.floor(G.ciudad ? CUENTA.datos.zeny : G.zeny).toLocaleString('es-MX');
    $('h-aviso').classList.toggle('chico', !!(G.aviso && G.aviso.chico));
    const j = G.jefe && G.jefe.vida > 0 && G.jefe.visto ? G.jefe : null;
    $('h-jefe').style.display = j ? 'block' : 'none';
    $('h-jefe').classList.toggle('mvp', !!(j && j.m.mvp));
    if (j) { $('h-jefe-nombre').textContent = (j.m.mvp ? 'MVP ' : '') + j.m.nombre; $('h-jefe-vida').style.width = (j.vida / j.vidaMax * 100) + '%'; }
    $('h-aviso').textContent = G.aviso ? G.aviso.txt : '';
    // Banner de zona al entrar a un mapa
    const bn = $('h-banner');
    if (G._bn !== G.mundo) { G._bn = G.mundo; G._bnHasta = Date.now() + 4200; bn.innerHTML = `<i></i><b>${G.mundo.nombre}</b><small>${G.ciudad ? 'Ciudad segura' : 'Zona de combate'}</small><i></i>`; bn.classList.remove('on'); void bn.offsetWidth; bn.classList.add('on'); }
    if (Date.now() > (G._bnHasta || 0)) bn.classList.remove('on');
    // Avisos de objeto obtenido
    const ob = (G.obtenidos || []).filter(o => o.hasta > Date.now()), co = $('h-obtenido'), k = ob.map(o => o.txt + o.hasta).join('|');
    if (co._k !== k) { co._k = k; co.innerHTML = ob.map(o => `<div><img src="${o.ico}" alt=""><span>${o.txt} obtenido</span></div>`).join(''); }
  }

  // Botones
  $('m-jugar').onclick = empezar;
  $('m-opciones').onclick = opciones;
  $('m-personaje').onclick = () => seleccion();
  $('m-kafra').onclick = conPersonaje(() => { kafraTabs = null; kafraTitulo = 'Servicios Kafra'; kafraImg = true; kafra('mejoras'); });
  $('k-volver').onclick = cerrarKafra;
  $('h-nav').onclick = () => NAV.abrir(); $('h-mini').onclick = () => NAV.abrir(); $('h-inv').onclick = () => { if (G && !G.modal) INV.abrir(); };
  $('p-logros').onclick = () => LOGROS.abrir(); $('p-bestiario').onclick = () => BEST.abrir();
  $('h-eq').onclick = () => { if (G && !G.modal) EQUIPO.abrir(); }; $('p-eq').onclick = () => EQUIPO.abrir();
  $('h-status').onclick = () => { if (G && !G.modal) STATUS.abrir(); }; $('p-status').onclick = () => STATUS.abrir(); $('h-skill').onclick = () => { if (G && !G.modal) SKILL.abrir(); }; $('p-skill').onclick = () => SKILL.abrir();
  $('clase-tarde').onclick = () => { G.modal = null; ver(null); };
  $('h-navx').onclick = () => NAV.cancelar(); $('h-hablar').onclick = () => { if (G && G.hablar) NPC.hablar(G.hablar); };
  for (const b of document.querySelectorAll('.k-tabs button')) b.onclick = () => kafra(b.dataset.tab);
  $('subir-cambiar').onclick = cambiarOpciones; $('subir-destierro').onclick = alternarDestierro;
  $('c-clase-a').onclick = () => { vistaClase = ciclo(vistaClase, CLASES_VISTA.length, -1); pintarCrear(); };
  $('c-clase-s').onclick = () => { vistaClase = ciclo(vistaClase, CLASES_VISTA.length, 1); pintarCrear(); };
  $('c-sexo-m').onclick = () => { borrador.sexo = 'm'; pintarCrear(); };
  $('c-sexo-f').onclick = () => { borrador.sexo = 'f'; pintarCrear(); };
  $('c-pelo-a').onclick = () => moverPelo(-1); $('c-pelo-s').onclick = () => moverPelo(1);
  $('c-cpelo-a').onclick = () => { borrador.colorPelo = ciclo(borrador.colorPelo, 9, -1); pintarCrear(); };
  $('c-cpelo-s').onclick = () => { borrador.colorPelo = ciclo(borrador.colorPelo, 9, 1); pintarCrear(); };
  $('c-ropa-a').onclick = () => moverRopa(-1); $('c-ropa-s').onclick = () => moverRopa(1);
  $('c-listo').onclick = () => {
    borrador.nombre = $('c-nombre').value.trim().slice(0, 16) || 'Novato';
    if (creandoEn !== null) { GUARDADO.crear(creandoEn, borrador); GUARDADO.elegir(creandoEn); } else PERSONAJE.guardar(borrador);
    OPC.poner('meta', $('c-meta').value);   // se guarda en el personaje
    const f = alTerminar; f();
  };
  $('c-volver').onclick = () => { if (G && G.modal === 'estilista') { G.modal = null; ver(null); } else seleccion(selDestino); };
  // clase meta y Auto vienen del personaje elegido
  GUARDADO.alElegir(pj => OPC.dePersonaje(pj));
  if (GUARDADO.pj) OPC.dePersonaje(GUARDADO.pj);
  // Respaldo del guardado: en la APK con el selector de archivos del sistema; en PC, descarga y abrir archivo
  const msgG = t => { $('op-guardado-msg').textContent = t; };
  const nombreArchivo = () => `ragnarok-survivor-${new Date().toISOString().slice(0, 10)}.json`;
  $('op-exportar').onclick = () => {
    const txt = GUARDADO.exportar();
    if (NATIVO && NATIVO.exportarGuardado) { NATIVO.exportarGuardado(nombreArchivo(), txt); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = nombreArchivo(); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); msgG('Guardado exportado.');
  };
  window.guardadoExportado = ok => msgG(ok ? 'Guardado exportado.' : 'No se exportó.');
  const alImportar = txt => {
    if (txt == null) return msgG('No se importó nada.');
    const error = GUARDADO.importar(txt);
    msgG(error || 'Guardado importado. Elige tu personaje en Jugar.');
    if (!error && G) { /* en partida: se aplica al volver al menú */ }
  };
  window.guardadoImportado = alImportar;
  $('op-importar').onclick = () => { if (NATIVO && NATIVO.importarGuardado) NATIVO.importarGuardado(); else $('op-archivo').click(); };
  $('op-archivo').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(alImportar); e.target.value = ''; };
  $('m-salir').onclick = () => { $('salir-web').textContent = NATIVO ? '' : 'En el navegador, cierra la pestaña para salir.'; ver('salir'); };
  $('salir-si').onclick = () => { try { if (NATIVO && NATIVO.salir) return NATIVO.salir(); } catch (e) { /* nada */ } window.close(); };
  $('salir-no').onclick = menu;
  $('op-buscar').onclick = () => NATIVO && NATIVO.updCheck();
  $('op-reset').onclick = () => NATIVO && NATIVO.updReset();
  // Opciones: pestañas, volver al lugar de donde se abrió (menú o pausa)
  function pestanaOpc(id) {
    for (const b of document.querySelectorAll('.op-tabs button')) b.classList.toggle('activo', b.dataset.op === id);
    for (const p of document.querySelectorAll('.op-pag')) p.style.display = p.dataset.pag === id ? '' : 'none';
  }
  for (const b of document.querySelectorAll('.op-tabs button')) b.onclick = () => pestanaOpc(b.dataset.op);
  function volverOpciones() {
    if (origenOpc === 'pausa' && G && !G.fin) { G.modal = 'pausa'; pintarPausa(); ver('pausa'); } else menu();
  }
  $('op-volver').onclick = volverOpciones;
  $('p-opciones').onclick = () => opciones('pausa');
  $('p-hud').onclick = () => HUDED.abrir();
  $('op-hud').onclick = () => HUDED.abrir();
  $('op-joy').onchange = e => OPC.poner('joy', e.target.value);
  $('mundos-mald').onchange = e => OPC.poner('maldicion', +e.target.value);
  $('mundos-arcana').onchange = e => OPC.poner('arcana', e.target.value);
  $('op-autocamino').onchange = e => OPC.poner('autoCamino', e.target.checked);
  $('op-vib').onchange = e => { OPC.poner('vibracion', e.target.value); OPC.vibrar(60); };
  $('op-zoom').oninput = e => OPC.poner('zoom', +e.target.value); $('op-texto').onchange = e => OPC.poner('texto', e.target.value);
  $('op-tuto').onclick = () => { if (typeof TUTO !== 'undefined') TUTO.reiniciar(); };
  $('op-ui').onchange = e => OPC.poner('ui', e.target.value === 'auto' ? 'auto' : +e.target.value);
  $('op-reiniciar').onchange = e => OPC.poner('reiniciar', e.target.checked);
  $('op-preset').onchange = e => { if (e.target.value !== 'personalizado') OPC.aplicarPreset(e.target.value); actualizarPreset(); };
  OPC.alCambiar(k => { if (['calidad', 'efectos', 'fps', 'calidadImg', 'mapas', 'nitidez'].includes(k)) actualizarPreset(); });
  $('op-calimg').onchange = e => OPC.poner('calidadImg', e.target.value);
  $('op-mapas').onchange = e => OPC.poner('mapas', e.target.value);
  $('op-nitidez').onchange = e => OPC.poner('nitidez', e.target.value);
  $('op-fondomenu').onchange = e => { OPC.poner('fondo', e.target.value); fondoMenu(true); };
  $('op-clasico').onchange = e => OPC.poner('clasico', e.target.checked);
  $('op-teclas').onchange = e => OPC.poner('teclas', e.target.checked);
  // Tamaño de la interfaz: en pantallas grandes (PC) todo crece para no verse diminuto
  function escalaUI() {
    const v = OPC.datos.ui, f = v === 'auto' ? Math.max(1, Math.min(2.2, Math.min(innerWidth / 900, innerHeight / 430))) : +v;
    document.documentElement.style.setProperty('--ui', f.toFixed(3));
  }
  escalaUI(); window.addEventListener('resize', escalaUI); OPC.alCambiar(k => { if (k === 'ui') escalaUI(); });
  // 0.26: tamaño del texto. Se copian las reglas con font-size en px del CSS multiplicadas por --txt (sin tocar el diseño)
  const TXT = { pequeno: 0.88, normal: 1, grande: 1.2, enorme: 1.4 };
  function escalaTexto() { document.documentElement.style.setProperty('--txt', String(TXT[OPC.datos.texto] || 1)); }
  (function reglasTexto() {
    try {
      const copiar = reglas => {
        let o = '';
        for (const r of reglas) {
          if (r.type === 1 && r.style && /px$/.test(r.style.fontSize)) o += `${r.selectorText}{font-size:calc(${r.style.fontSize} * var(--txt,1))}`;
          else if (r.type === 4) { const i = copiar(r.cssRules); if (i) o += `@media ${r.conditionText}{${i}}`; }
        }
        return o;
      };
      let css = ''; for (const s of document.styleSheets) css += copiar(s.cssRules);
      const st = document.createElement('style'); st.id = 'css-txt'; st.textContent = css; document.head.appendChild(st);
    } catch (e) { /* sin reglas: el texto queda normal */ }
  })();
  escalaTexto(); OPC.alCambiar(k => { if (k === 'texto') escalaTexto(); });
  // Teclado: Esc/P = pausa o atrás, Enter = botón principal de la ventana, 1-3 = elegir mejora o clase
  const visible = id => $(id).style.display === 'flex';
  window.addEventListener('keydown', e => {
    const enCampo = /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '');
    if (e.code === 'Escape' || (e.code === 'KeyP' && !enCampo)) {
      if (visible('opciones')) volverOpciones();
      else if (G && !G.fin) {
        if (G.modal === 'panel') PANEL.cerrar();
        else if (G.modal === 'kafra') cerrarKafra();
        else if (G.modal === 'estilista') $('c-volver').click();
        else if (G.modal === 'mundos') $('mundos-volver').click();
        else if (!G.modal || G.modal === 'pausa') pausa();
      }
      else if (G && G.fin) menu();
      else if (visible('crear')) seleccion(selDestino);
      else if (['seleccion', 'mundos', 'kafra', 'salir'].some(visible)) menu();
      return;
    }
    if (enCampo) return;
    if (G && !G.fin && !G.modal) {   // atajos de la ciudad y de los mundos (0.10.3-0.10.5)
      if (e.code === 'KeyE' && G.hablar) { NPC.hablar(G.hablar); e.preventDefault(); return; }
      if (e.code === 'KeyN' && (G.ciudad || REGRESOS[G.mapa])) { NAV.abrir(); return; }
      if (e.code === 'KeyM' && !G.modal) { MUNDI.abrir(); return; }
      if (e.code === 'KeyG' && !G.modal) { if (G.nav) G.nav.auto = !G.nav.auto; else NAV.irObjetivo(); return; }   // 0.16: guía al siguiente objetivo / alternar caminata automática
      if (e.code === 'KeyI') { INV.abrir(); return; }
      if (e.code === 'KeyQ') { EQUIPO.abrir(); return; }
      if (e.code === 'KeyT') { STATUS.abrir(); return; }
      if (e.code === 'KeyK') { SKILL.abrir(); return; }
      if (e.code === 'KeyL') { LOGROS.abrir(); return; }
      if (e.code === 'KeyB' && !G.modal) { BEST.abrir(); return; }
      if (INV.tecla(e.code)) { e.preventDefault(); return; }
    }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      const v = VENTANAS.find(visible); const b = v && $(v).querySelector('[data-enter]');
      if (b && document.activeElement?.tagName !== 'BUTTON') { b.click(); e.preventDefault(); }
      return;
    }
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
    if (n !== undefined) {
      const l = visible('subir') ? $('subir-ops') : visible('clase') && $('clase-ops').style.display !== 'none' ? $('clase-ops') : null;
      const t = l && l.querySelectorAll('.tarjeta')[n];
      if (t) t.click();
    }
  });
  $('op-musica').oninput = e => OPC.poner('musica', +e.target.value);
  $('op-efectos').oninput = e => OPC.poner('efectosVol', +e.target.value);
  $('op-monstruos').oninput = e => OPC.poner('monstruosVol', +e.target.value);
  $('op-calidad').onchange = e => OPC.poner('calidad', e.target.value);
  $('op-efx').onchange = e => OPC.poner('efectos', e.target.value);
  $('op-fps').onchange = e => OPC.poner('fps', +e.target.value);
  for (const [id, k] of [['op-verfps', 'verFps'], ['op-cadaveres', 'cadaveres'], ['op-numeros', 'numeros'], ['op-fondo', 'fondoApp']]) $(id).onchange = e => OPC.poner(k, e.target.checked);
  $('h-pausa').onclick = pausa;
  $('p-seguir').onclick = pausa;
  $('p-salir').onclick = menu;
  $('p-guardar').onclick = guardarYSalir;
  $('p-mundos').onclick = () => { if (G && G.ciudad) mundos(); };
  $('f-otra').onclick = () => aCiudad('prontera', 'llegada_sur');
  $('mundos-volver').onclick = () => { if (G && G.ciudad) { G.modal = null; G.pausa = false; ver(null); } else menu(); };
  $('f-menu').onclick = menu;

  return { menu, ofrecerSalida, guardarYSalir, pausa, subida, cambioClase, fin, hud, ver, crear, mundos, jugarEn, kafra, kafraDe, estilista, opciones, volverOpciones, seleccion, aCiudad, irAMundo };
})();
