'use strict';
// Pantallas y ventanas: menú, preparar, altar, opciones, subida de nivel, destino, cofre, pausa y final.
const NATIVO = window.BRNative || null;   // puente de la APK (actualizador, FPS, salir); en el navegador no está
const $ = id => document.getElementById(id);
const UI = (() => {
  let prepMapa = 0, prepModo = PERFIL.modo || 'normal', prepPj = PERFIL.ultimoPj || 'soldado', prepRaza = null, volverOpciones = 'menu';
  let anuncioT = null;

  function pantalla(id) {
    for (const p of document.querySelectorAll('.pantalla')) p.style.display = 'none';
    if (id) $(id).style.display = 'flex';
    const enJuego = G && !G.fin && !id;
    $('btn-pausa').style.display = enJuego ? 'block' : 'none';
    if (!enJuego) $('btn-ult').style.display = 'none';
  }
  function modal(id) { $(id).style.display = 'flex'; if (G) { G.pausa = true; G.modal = id; } ENTRADA.soltar(); }
  function cerrarModal(id) { $(id).style.display = 'none'; if (G) { G.pausa = false; G.modal = null; } }

  function anunciar(t, s) {
    $('anuncio').querySelector('b').textContent = t; $('anuncio').querySelector('small').textContent = s || '';
    $('anuncio').classList.add('ver'); clearTimeout(anuncioT); anuncioT = setTimeout(() => $('anuncio').classList.remove('ver'), 2600);
  }

  // ─── Menú ───
  function menu() {
    G = null;
    pantalla('menu');
    $('menu-oro').textContent = '🪙 ' + PERFIL.oro;
    const pj = PJ[PERFIL.ultimoPj] ? PERFIL.ultimoPj : 'soldado';
    ARTE.retrato($('menu-retrato'), PJ[pj].look);
    $('menu-pj-n').textContent = PJ[pj].n; $('menu-pj-s').textContent = PJ[pj].sub;
    $('menu-pie').textContent = `Partidas: ${PERFIL.partidas} · Enemigos derrotados: ${PERFIL.matados} · Mapas ganados: ${Object.keys(PERFIL.ganados).length}/${MAPAS.length}`;
    $('m-sfx').textContent = AJ.sfx ? '🔊' : '🔇'; $('m-mus').style.opacity = AJ.musica ? 1 : 0.4;
    AUDIO.musicaInicia('menu');
  }

  // ─── Preparar ───
  function preparar() {
    pantalla('preparar');
    prepMapa = Math.max(0, MAPAS.findIndex(m => m.id === PERFIL.ultimoMapa));
    if (!mapaDesbloqueado(prepMapa)) prepMapa = 0;
    if (!prepRaza) prepRaza = PJ[prepPj] ? PJ[prepPj].raza : 'humano';
    pintarPreparar();
  }
  function pintarPreparar() {
    $('prep-oro').textContent = '🪙 ' + PERFIL.oro;
    const mp = $('prep-mapas'); mp.innerHTML = '';
    MAPAS.forEach((m, i) => {
      const ok = mapaDesbloqueado(i);
      const b = document.createElement('button');
      b.className = 'mapa' + (i === prepMapa ? ' sel' : '') + (ok ? '' : ' bloq');
      b.innerHTML = `<b>${ok ? '' : '🔒 '}${m.n}</b><span class="dif" style="color:${['#80ff80', '#ffe070', '#ffa040', '#ff6060', '#ff40c0'][i]}">${m.dif}</span>${PERFIL.ganados[m.id] ? ' ✔' : ''}`;
      b.onclick = () => { if (!ok) return anunciar('Mapa bloqueado', 'Gana ' + MAPAS[i - 1].n + ' para abrirlo'); prepMapa = i; AUDIO.sfx('clic'); pintarPreparar(); };
      mp.appendChild(b);
    });
    const md = $('prep-modos'); md.innerHTML = '';
    for (const [id, n, d] of [['normal', 'Normal', '15 min · jefe final'], ['infinito', 'Infinito', 'sin final, jefes cada 5 min'], ['sheeptag', 'Sheep Tag', 'eres una oveja: granjas contra lobos']]) {
      const b = document.createElement('button'); b.className = 'modo' + (prepModo === id ? ' sel' : '');
      b.innerHTML = `<b>${n}</b> <small>${d}</small>`; b.onclick = () => { prepModo = id; PERFIL.modo = id; AUDIO.sfx('clic'); pintarPreparar(); };
      md.appendChild(b);
    }
    const df = $('prep-difs'); df.innerHTML = '';
    for (const [id, x] of Object.entries(DIFICULTADES)) {
      const b = document.createElement('button'); b.className = 'modo' + ((PERFIL.dif || 'normal') === id ? ' sel' : '');
      b.innerHTML = `<b>${x.n}</b> <small>${x.d}</small>`; b.onclick = () => { PERFIL.dif = id; guardarPerfil(); AUDIO.sfx('clic'); pintarPreparar(); };
      df.appendChild(b);
    }
    const rz = $('prep-razas'); rz.innerHTML = '';
    for (const [id, r] of Object.entries(RAZAS)) {
      const b = document.createElement('button'); b.className = 'pestana' + (prepRaza === id ? ' sel' : '');
      b.style.color = r.c; b.textContent = r.n; b.onclick = () => { prepRaza = id; AUDIO.sfx('clic'); pintarPreparar(); };
      rz.appendChild(b);
    }
    const pj = $('prep-pjs'); pj.innerHTML = '';
    for (const [id, d] of Object.entries(PJ)) {
      if (d.raza !== prepRaza) continue;
      const ok = pjDesbloqueado(id);
      const b = document.createElement('button');
      b.className = 'pj' + (id === prepPj ? ' sel' : '') + (ok ? '' : ' bloq');
      const c = document.createElement('canvas'); c.width = c.height = 108;
      b.appendChild(c);
      const oculto = d.secreto && !ok;
      b.insertAdjacentHTML('beforeend', `<span>${oculto ? '???' : d.n}</span><span class="tipo">${d.tipo === 'heroe' ? '★' : ''}</span>${ok || oculto ? '' : d.vence ? '<span class="precio">🔒</span>' : `<span class="precio">🪙${d.precio}</span>`}`);
      b.onclick = () => { prepPj = id; AUDIO.init(); AUDIO.sfx('clic'); if (ok) { AUDIO.precargar([d.look], []); AUDIO.voz(d.look, 'que') || AUDIO.voz(d.look, 'si'); } pintarPreparar(); };
      pj.appendChild(b);
      if (!oculto) ARTE.retrato(c, d.look);
    }
    infoPj(prepPj);
  }
  function lineaHab(id, cls) {
    const h = H[id];
    return `<div class="h ${cls || ''}"><i>${ICO.html('hab', id, h.ico)}</i><div><b>${h.n}</b> — ${h.d}</div></div>`;
  }
  function infoPj(id) {
    const d = PJ[id];
    if (d.secreto && !pjDesbloqueado(id)) {
      $('prep-retrato').getContext('2d').clearRect(0, 0, 150, 150);
      $('prep-n').textContent = '???'; $('prep-s').textContent = 'Personaje secreto';
      $('prep-info').innerHTML = '<div class="kit"><div class="nota">Dicen que si sigues luchando después de ganar, al minuto 30 aparece algo… Véncelo para desbloquear este personaje.</div></div>';
      $('prep-jugar').textContent = 'Bloqueado'; $('prep-jugar').disabled = true;
      return;
    }
    ARTE.retrato($('prep-retrato'), d.look);
    $('prep-n').textContent = d.n; $('prep-s').textContent = d.sub + ' · ' + RAZAS[d.raza].n;
    let h = `<div class="kit"><div class="nota">${d.d}</div><div class="nota">❤ ${d.vida} · 👢 ${d.vel} · 🛡 ${d.arm}</div>`;
    h += '<div class="sec">Ataque inicial</div>' + lineaHab(d.kit[0]);
    h += '<div class="sec">Habilidades (las eliges al subir de nivel)</div>' + d.kit.slice(1).map(k => lineaHab(k)).join('');
    if (d.ult) h += `<div class="sec">Definitiva (desde nivel ${NIVEL_ULT})</div>` + lineaHab(d.ult, 'ult');
    if (d.rasgo) h += '<div class="sec">Rasgo prestado</div>' + lineaHab(d.rasgo, 'prest');
    if (d.destino) {
      const ds = d.destino;
      h += `<div class="sec">${ds.opciones.length > 1 ? 'Destino (nivel ' + ds.nivel + ')' : 'Evolución (nivel ' + ds.nivel + ')'}</div>`;
      for (const o of ds.opciones) h += `<div class="ruta"><b>${o.n}</b> — ${o.d}</div>`;
      if (ds.etapa2) h += `<div class="ruta"><b>Nivel ${ds.etapa2.nivel}: ${ds.etapa2.n}</b> — ${ds.etapa2.d}</div>`;
    }
    const r = PERFIL.records[MAPAS[prepMapa].id + '|' + id];
    if (r) h += `<div class="nota">Récord en ${MAPAS[prepMapa].n}: ${Math.floor(r.t / 60)}:${String(r.t % 60).padStart(2, '0')} · ${r.kills} derrotados${r.gano ? ' · ✔ ganado' : ''}</div>`;
    h += '</div>';
    $('prep-info').innerHTML = h;
    const ok = pjDesbloqueado(id);
    const b = $('prep-jugar');
    if (!ok && d.vence) {
      const m = MAPAS.find(m => m.jefes.some(j => j[1] === d.vence) || (m.jefeExtra && m.jefeExtra[1] === d.vence));
      const extra = m && m.jefeExtra && m.jefeExtra[1] === d.vence;
      $('prep-info').querySelector('.kit').insertAdjacentHTML('afterbegin', `<div class="nota">🔒 Vence a ${JEFES[d.vence].n} ${m ? 'en ' + m.n : ''}${extra ? ' (sigue luchando tras ganar, o en Infinito: llega al minuto ' + m.jefeExtra[0] + ')' : ''} para desbloquearlo.</div>`);
      b.textContent = 'Bloqueado'; b.disabled = true; return;
    }
    b.textContent = ok ? '¡A la batalla!' : `Desbloquear (🪙 ${d.precio})`;
    b.disabled = !ok && PERFIL.oro < d.precio;
  }
  function jugar() {
    if (!pjDesbloqueado(prepPj)) {
      const d = PJ[prepPj];
      if (d.vence || d.secreto) return;
      if (PERFIL.oro < d.precio) return;
      PERFIL.oro -= d.precio; PERFIL.pjs[prepPj] = true; guardarPerfil(); AUDIO.sfx('cofre'); anunciar(d.n + ' se une a ti', d.sub); pintarPreparar(); return;
    }
    AUDIO.init();
    nuevaPartida(prepPj, prepMapa, prepModo);
    pantalla(null);
    anunciar(MAPAS[prepMapa].n, MAPAS[prepMapa].d);
  }

  // ─── Altar ───
  function altar() {
    pantalla('altar');
    $('altar-oro').textContent = '🪙 ' + PERFIL.oro;
    const l = $('altar-lista'); l.innerHTML = '';
    for (const [id, m] of Object.entries(MEJORAS)) {
      const n = PERFIL.mejoras[id] || 0, precio = Math.round(m.precio * (1 + n * 0.6));
      const div = document.createElement('div'); div.className = 'mejora';
      div.innerHTML = `<div class="t"><b>${ICO.html('mej', id, m.ico)} ${m.n}</b><span>${n}/${m.max}</span></div><div>${m.d}</div><div class="pips">${Array.from({ length: m.max }, (_, i) => `<span class="${i < n ? 'on' : ''}"></span>`).join('')}</div>`;
      const b = document.createElement('button'); b.className = 'btn chico';
      b.textContent = n >= m.max ? 'Completa' : '🪙 ' + precio; b.disabled = n >= m.max || PERFIL.oro < precio;
      b.onclick = () => { PERFIL.oro -= precio; PERFIL.mejoras[id] = n + 1; guardarPerfil(); AUDIO.sfx('cofre'); altar(); };
      div.appendChild(b); l.appendChild(div);
    }
  }

  // ─── Opciones ───
  function opciones(desde) {
    volverOpciones = desde || 'menu';
    pantalla('opciones');
    $('op-sfx').checked = AJ.sfx; $('op-mus').checked = AJ.musica; $('op-volsfx').value = AJ.volSfx; $('op-volmus').value = AJ.volMus;
    $('op-num').checked = AJ.numeros; $('op-autoult').checked = AJ.autoUlt; $('op-vib').checked = AJ.vibrar; $('op-joy').checked = AJ.joyFijo; $('op-cine').checked = AJ.cine !== false;
    $('op-sombras').checked = AJ.sombras; $('op-zoom').value = String(AJ.zoom); $('op-fps').value = String(AJ.fps);
    let info = {};
    try { info = NATIVO ? JSON.parse(NATIVO.updInfo()) : {}; } catch (e) { info = {}; }
    $('op-version').textContent = NATIVO ? `App build ${info.app || '?'} · contenido ${info.active || info.base || '?'}` : 'Versión web';
    $('op-upd').style.display = NATIVO && info.enabled ? '' : 'none';
  }
  function guardarOpciones() {
    AJ.sfx = $('op-sfx').checked; AJ.musica = $('op-mus').checked; AJ.volSfx = +$('op-volsfx').value; AJ.volMus = +$('op-volmus').value;
    AJ.numeros = $('op-num').checked; AJ.autoUlt = $('op-autoult').checked; AJ.vibrar = $('op-vib').checked; AJ.joyFijo = $('op-joy').checked; AJ.cine = $('op-cine').checked;
    AJ.sombras = $('op-sombras').checked; AJ.zoom = +$('op-zoom').value; AJ.fps = +$('op-fps').value;
    guardarAjustes(); AUDIO.volumen(); ajustarPantalla(); aplicarFps();
  }
  function aplicarFps() {
    try { if (NATIVO && NATIVO.setRefreshRate) NATIVO.setRefreshRate(AJ.fps || 0); } catch (e) { /* nada */ }
  }

  // ─── Subida de nivel ───
  function textoOpcion(o) {
    if (o.tipo === 'oro') return { ico: ICO.html('otros', 'oro', '🪙'), n: 'Bolsa de oro', d: '+' + o.v + ' de oro', tag: 'Oro' };
    if (o.tipo === 'cura') return { ico: ICO.html('otros', 'comida', '🍖'), n: 'Festín', d: 'Recuperas la mitad de tu vida', tag: 'Cura' };
    if (o.tipo === 'obj') { const d = OBJ[o.id]; return { ico: ICO.html('obj', o.id, d.ico), n: d.n, d: d.d, tag: o.lvl ? 'Objeto · nivel ' + (o.lvl + 1) : 'Objeto nuevo' }; }
    const d = H[o.id];
    return { ico: ICO.html('hab', o.id, d.ico), n: d.n, d: d.d, tag: o.tipo === 'ult' ? (o.lvl ? 'Definitiva · nivel ' + (o.lvl + 1) : '★ DEFINITIVA') : (o.lvl ? 'Nivel ' + (o.lvl + 1) : (d.prestado ? 'Rasgo prestado' : 'Nueva habilidad')) };
  }
  function mostrarSubida(ops) {
    $('subida-t').textContent = '¡Nivel ' + G.p.nivel + '!';
    const c = $('cartas'); c.innerHTML = '';
    for (const o of ops) {
      const t = textoOpcion(o);
      const b = document.createElement('button');
      b.className = 'carta' + (o.tipo === 'ult' ? ' ult' : '') + (o.tipo === 'obj' ? ' obj' : '') + (!o.lvl ? ' nuevo' : '');
      b.innerHTML = `<span class="ico">${t.ico}</span><b>${t.n}</b><span class="tag">${t.tag}</span><span>${t.d}</span>`;
      b.onclick = () => { aplicarOpcion(o); cerrarModal('subida'); };
      c.appendChild(b);
    }
    modal('subida');
  }
  function mostrarDestino(ds) {
    $('destino-t').textContent = ds.titulo; $('destino-x').textContent = ds.texto;
    const c = $('destino-ops'); c.innerHTML = '';
    for (const o of ds.opciones) {
      const b = document.createElement('button'); b.className = 'carta';
      const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 160;
      b.appendChild(cv2);
      b.insertAdjacentHTML('beforeend', `<b>${o.n}</b><span class="tag">${o.sub}</span><span>${o.d}</span>`);
      b.onclick = () => { cerrarModal('destino'); elegirDestino(o); };
      c.appendChild(b);
      ARTE.retrato(cv2, o.look || G.p.look);
    }
    AUDIO.sfx('destino');
    modal('destino');
  }
  function mostrarCofre(premios, oro) {
    const l = $('cofre-lista'); l.innerHTML = '';
    for (const o of premios) { const t = textoOpcion(o); l.insertAdjacentHTML('beforeend', `<div>${t.ico} <b>${t.n}</b> ${o.tipo === 'hab' || o.tipo === 'obj' ? '→ nivel ' + ((o.lvl || 0) + 1) : ''}</div>`); }
    l.insertAdjacentHTML('beforeend', `<div>🪙 +${oro} de oro</div>`);
    modal('cofre');
  }

  // ─── Pausa y fin ───
  function botonPausa() {
    if (!G || G.fin) return;
    if (G.modal === 'pausa') return cerrarModal('pausa');
    if (G.modal) return;
    const p = G.p;
    const habs = p.habs.filter(h => h.temporal == null).map(h => `<span>${ICO.html('hab', h.id, H[h.id].ico)} ${H[h.id].n} ${h.lvl}</span>`).join('');
    const objs = Object.entries(p.objs).map(([k, l]) => `<span>${ICO.html('obj', k, OBJ[k].ico)} ${OBJ[k].n} ${l}</span>`).join('');
    const ult = p.ult ? `<span>${ICO.html('hab', p.ult.id, H[p.ult.id].ico)} ${H[p.ult.id].n} ${p.ult.lvl}</span>` : '';
    const s = p.st;
    $('pausa-info').innerHTML = `<b>${p.titulo}</b> · Nivel ${p.nivel} · ${MAPAS[G.mapaIdx].n}
      <div class="build">${habs}${ult}</div><div class="build">${objs || '<span>Sin objetos</span>'}</div>
      <div class="nota">❤ ${Math.round(p.vida)}/${Math.round(p.vidaMax)} · 🛡 ${p.arm.toFixed(1)} · 🗡 +${Math.round(s.dano * 100)}% · ◎ +${Math.round(s.area * 100)}% · ✶ -${Math.round(s.cd * 100)}% · ✸ ${Math.round(s.crit * 100)}% · ↝ ${Math.round(Math.min(0.6, s.eva) * 100)}% · 🩸 ${Math.round(s.robo * 100)}%</div>`;
    modal('pausa');
  }
  function mostrarVictoria() {
    $('victoria-x').textContent = G.mapa.n + ' superado. ' + (MAPAS[G.mapaIdx + 1] ? 'Nuevo mapa abierto: ' + MAPAS[G.mapaIdx + 1].n + '.' : '¡Has ganado el último mapa!');
    modal('victoria');
  }
  function finPartida(gano, oro) {
    $('fin-t').textContent = gano ? '¡Victoria!' : 'Has caído';
    const t = Math.floor(G.t);
    $('fin-info').innerHTML = `${G.p.titulo} · ${MAPAS[G.mapaIdx].n}<br>⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · Nivel ${G.p.nivel} · ☠ ${G.kills}<br>Daño total: ${Math.round(G.danoHecho).toLocaleString('es')}<br><b style="color:var(--oro2)">🪙 +${oro} de oro</b>${gano && MAPAS[G.mapaIdx + 1] && G.modo === 'normal' ? '<br>🔓 Nuevo mapa: ' + MAPAS[G.mapaIdx + 1].n : ''}`;
    $('btn-ult').style.display = 'none'; $('btn-pausa').style.display = 'none';
    modal('fin');
  }

  function notas() {
    pantalla('notas');
    $('notas-texto').innerHTML = `
      <h3>Cómo se juega</h3>
      <p>Mueve con el dedo en cualquier parte de la pantalla (o WASD / mando). Tus ataques y habilidades se lanzan solos. Al subir de nivel eliges entre 3 mejoras: habilidades de tu propio personaje u objetos. Desde nivel ${NIVEL_ULT} aparece la <b>definitiva</b>: se usa con el botón ★ cuando está cargada.</p>
      <p>Algunos héroes tienen <b>destino</b>: al nivel 10 eliges su camino (Arthas: la Luz o Frostmourne; Grom: beber o no la sangre de Mannoroth; Illidan: el Cráneo de Gul'dan; Kael'thas: la magia vil; Medivh: el Profeta o Sargeras). Otros evolucionan solos (Kel'Thuzad, Sylvanas). Cada destino llega con su <b>cinemática</b> y los diálogos originales en español (toca la pantalla para pasar de frase; se pueden saltar o apagar en Opciones).</p>
      <p>Al ganar un mapa puedes <b>seguir luchando</b>: los enemigos se vuelven más duros y al minuto 30 llega un jefe secreto…</p>
      <p>Los élites (brillo dorado) y los jefes sueltan cofres. Cada mapa dura 15 minutos y termina con un jefe; ganarlo abre el siguiente, más difícil. El oro sirve para desbloquear héroes y comprar mejoras en el Altar.</p>
      <h3>Versión 0.6</h3>
      <p>Colisiones de los mapas corregidas: la rejilla ahora tiene en cuenta la altura del terreno (antes, en las zonas altas, árboles y acantilados chocaban en otro sitio y había muros invisibles) y el decorado sin colisión ya no bloquea. Árboles, rocas y edificios se dibujan delante de los personajes que pasan por detrás (y se transparentan si tapan a tu héroe).</p>
      <p>Íconos, proyectiles, efectos y órbitas originales de Warcraft III, interfaz con los marcos y la fuente del juego, y Arthas camina como el Rey Exánime.</p>
      <h3>Versión 0.5</h3>
      <p>6 mapas nuevos (11 en total): Los Baldíos, El Templo Perdido y La Montaña del Dragón (de enfrentamiento), Las Islas Abruptas, Dalaran asediada y Terrallende, con nagas, trols, arpías, dragones, gólems y elementales, y 18 jefes nuevos (Lady Vashj, Antonidas, el Dragón Abisal, Illidan…). Dificultad Normal, Heroico o Mítico.</p>
      <p>La Polimorfia y el Maleficio convierten de verdad en oveja o rana. Ovejas sueltas por el mapa: tócalas muchas veces… Y el modo <b>Sheep Tag</b>: eres una oveja, construyes granjas y aguantas 10 minutos a los lobos.</p>
      <h3>Versión 0.4</h3>
      <p>16 unidades básicas nuevas (4 por raza): Caballero, Sacerdote, Hechicera, Jinete de Grifo, Incursor, Chamán, Tauren, Jinete de Wyvern, Abominación, Banshee, Demonio de Cripta, Gárgola, Cazadora, Druida de la Garra, Druida del Talón y Gigante de la Montaña.</p>
      <p>Héroes de campaña: Uther, Garithos, Medivh (con destino: el Profeta o poseído por Sargeras, con su cinemática), Shandris y Akama. La <b>Legión Ardiente</b>: vence a Mannoroth (Vallefresno), Archimonde (Hyjal) y Kil'jaeden (Hyjal, si sigues luchando tras ganar: llega al minuto 20) para jugar con ellos.</p>
      <h3>Versión 0.3</h3>
      <p>Cinemáticas de destino con los modelos y los diálogos originales: Arthas ante Frostmourne (y el Trono Helado), Grom y la sangre de Mannoroth (y su redención), Illidan y el Cráneo de Gul'dan, Kael'thas e Illidan, el renacer de Kel'Thuzad en el Pozo del Sol y la caída de Sylvanas (y su libertad).</p>
      <h3>Versión 0.1</h3>
      <p>8 unidades básicas, 23 héroes con sus habilidades de Warcraft III adaptadas, rutas de destino, 14 objetos, 12 mejoras permanentes, 5 mapas (Fácil → Infierno) con 15 jefes, modo Infinito y actualizador dentro de la app.</p>
      <p>Personajes, enemigos y jefes con los modelos y animaciones originales de Warcraft III 1.31 (renderizados en 5 direcciones). Mapas originales de la campaña (Human01, Human06, Orc07, Human09 y NightElf07) con su terreno, árboles y edificios. Música, efectos y voces en español originales del juego.</p>
      <h3>Créditos</h3>
      <p>Warcraft III y sus personajes son de Blizzard Entertainment. Proyecto de fans para uso personal, sin fines de lucro.</p>`;
  }

  // ─── Eventos ───
  $('btn-jugar').onclick = () => { AUDIO.init(); AUDIO.sfx('clic'); preparar(); };
  $('prep-volver').onclick = menu;
  $('prep-jugar').onclick = jugar;
  $('btn-altar').onclick = () => { AUDIO.init(); altar(); };
  $('altar-volver').onclick = menu;
  $('btn-opciones').onclick = () => { AUDIO.init(); opciones('menu'); };
  $('btn-creditos').onclick = notas;
  $('notas-volver').onclick = menu;
  $('op-volver').onclick = () => { guardarOpciones(); if (volverOpciones === 'pausa' && G) { pantalla(null); G.modal = null; botonPausa(); } else menu(); };
  for (const id of ['op-sfx', 'op-mus', 'op-volsfx', 'op-volmus', 'op-num', 'op-autoult', 'op-vib', 'op-joy', 'op-cine', 'op-sombras', 'op-zoom', 'op-fps']) $(id).onchange = guardarOpciones;
  $('op-buscar').onclick = () => NATIVO && NATIVO.updCheck();
  $('op-reset').onclick = () => NATIVO && NATIVO.updReset();
  $('op-borrar').onclick = () => { if (confirm('¿Borrar todo el progreso (oro, héroes, mejoras y récords)?')) { localStorage.removeItem(CLAVE_PERFIL); location.reload(); } };
  $('m-sfx').onclick = () => { AUDIO.init(); AJ.sfx = !AJ.sfx; guardarAjustes(); AUDIO.volumen(); menu(); };
  $('m-mus').onclick = () => { AUDIO.init(); AJ.musica = !AJ.musica; guardarAjustes(); AUDIO.volumen(); menu(); };
  $('m-salir').onclick = () => { $('salir-web').textContent = NATIVO ? '' : 'En el navegador, cierra la pestaña para salir.'; $('salir').style.display = 'flex'; };
  $('salir-no').onclick = () => { $('salir').style.display = 'none'; };
  $('salir-si').onclick = () => { guardarPerfil(); try { if (NATIVO && NATIVO.salir) return NATIVO.salir(); } catch (e) { /* nada */ } window.close(); };
  $('btn-pausa').onclick = botonPausa;
  $('btn-ult').onclick = () => lanzarUlt();
  $('pausa-seguir').onclick = () => cerrarModal('pausa');
  $('pausa-op').onclick = () => { $('pausa').style.display = 'none'; opciones('pausa'); };
  $('pausa-salir').onclick = () => { cerrarModal('pausa'); terminar(false); };
  $('cofre-ok').onclick = () => cerrarModal('cofre');
  $('fin-otra').onclick = () => { $('fin').style.display = 'none'; const m = G.mapaIdx, pj = G.pj, mo = G.modo; nuevaPartida(pj, m, mo); pantalla(null); };
  $('fin-menu').onclick = menu;
  $('vic-fin').onclick = () => { cerrarModal('victoria'); terminar(true); };
  $('vic-seguir').onclick = () => { cerrarModal('victoria'); G.extra = true; UI.anunciar('Sigue la batalla', 'Los enemigos se hacen más fuertes…'); };

  return { pantalla, anunciar, menu, mostrarSubida, mostrarDestino, mostrarCofre, botonPausa, finPartida, aplicarFps, preparar, mostrarVictoria };
})();
