'use strict';
// Pantallas y ventanas: menú, preparar, altar, opciones, subida de nivel, destino, cofre, pausa y final.
const NATIVO = window.BRNative || null;   // puente de la APK (actualizador, FPS, salir); en el navegador no está
const $ = id => document.getElementById(id);
const UI = (() => {
  let prepMapa = 0, prepModo = PERFIL.modo === 'infinito' ? 'infinito' : 'normal', prepPj = PERFIL.ultimoPj || 'sc_marine', prepRaza = null, volverOpciones = 'menu';
  // roster completo: cualquier personaje (StarCraft o Diablo II) en cualquier mapa, con filtros por franquicia, tipo y raza
  let prepFiltro = PERFIL.filtroFq || null, prepTipo = PERFIL.filtroTipo || 'todos';
  let anuncioT = null;
  const fqAct = () => FRANQ[PERFIL.fq] && !FRANQ[PERFIL.fq].proximamente ? PERFIL.fq : 'starcraft';
  const mon = fq => FRANQ[fq || fqAct()].icoMoneda + ' ' + moneda(fq || fqAct());
  const icoM = fq => FRANQ[fq || fqAct()].icoMoneda;
  function tema(fq) {   // estilo de la interfaz según la franquicia
    for (const k of Object.keys(FRANQ)) document.body.classList.toggle('fq-' + k, k === (fq || fqAct()));
  }
  const LOGO = { ragnarok: ['RAGNAROK', 'SURVIVOR', 'Las clases de Rune-Midgard, también en Koprulu y Santuario.'], starcraft: ['STARCRAFT', 'SURVIVOR', 'Terran, Zerg y Protoss contra el Enjambre.'], diablo: ['DIABLO', 'SURVIVOR', 'Los héroes de Santuario contra los Males Menores.'] };
  // Retrato animado de StarCraft (los .smk del juego) en un canvas; si no hay, el sprite
  const animRet = new Map();
  function retratoGrande(canvas, look) {
    clearInterval(animRet.get(canvas)); animRet.delete(canvas);
    const R = typeof RETRATOS_SC !== 'undefined' && RETRATOS_SC[look];
    if (!R) return ARTE.retrato(canvas, look);
    const im = new Image(); im.src = 'assets/cine/sc/' + look + '.webp';
    let k = 0;
    const pinta = () => {
      if (!im.complete || !im.naturalWidth) return;
      const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height, s = Math.min(W / R.w, H / R.h);
      x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = !!R.hd;
      const fi = k % R.f, c = R.c || 1e9;   // retratos HD: rejilla de c columnas
      x.drawImage(im, (fi % c) * R.w, Math.floor(fi / c) * R.h, R.w, R.h, (W - R.w * s) / 2, (H - R.h * s) / 2, R.w * s, R.h * s);
      x.strokeStyle = '#3a8fc8'; x.lineWidth = 3; x.strokeRect((W - R.w * s) / 2 + 1.5, (H - R.h * s) / 2 + 1.5, R.w * s - 3, R.h * s - 3);
      k++;
    };
    im.onload = pinta;
    animRet.set(canvas, setInterval(() => { if (canvas.offsetParent) pinta(); }, 100));
  }
  function ultimoPj(fq) { const u = (PERFIL.ultimoPjFq || {})[fq]; if (u && PJ[u]) return u; const l = Object.keys(PJ).filter(k => fqDe(k) === fq); return PJ[PERFIL.ultimoPj] && fqDe(PERFIL.ultimoPj) === fq ? PERFIL.ultimoPj : (l.find(pjDesbloqueado) || l[0]); }

  function pantalla(id) {
    for (const p of document.querySelectorAll('.pantalla')) p.style.display = 'none';
    if (id) $(id).style.display = 'flex';
    const enJuego = G && !G.fin && !id;
    $('btn-pausa').style.display = enJuego ? 'block' : 'none';
    if (!enJuego) { $('btn-ult').style.display = 'none'; $('btn-tienda').style.display = 'none'; }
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
    tema();
    const fq = fqAct();
    $('menu-oro').textContent = mon();
    { const r = PARTIDA.hay() && PARTIDA.resumen(), b = $('btn-continuar');   // (0.22) partida guardada
      b.style.display = r ? '' : 'none';
      if (r) $('continuar-info').textContent = r.n + ' · ' + r.mapa + ' · Nv ' + r.nivel + ' · ' + r.t; }
    const pj = ultimoPj(fq);
    const lg = LOGO[fq]; $('menu-logo').innerHTML = lg[0] + '<span>' + lg[1] + '</span>'; $('menu-lema').textContent = lg[2];
    $('btn-altar').querySelector('span').textContent = fq === 'diablo' ? 'Herrería' : fq === 'ragnarok' ? 'Kafra' : 'Bahía';
    $('btn-altar').querySelector('i').textContent = fq === 'diablo' ? '⚒' : fq === 'ragnarok' ? '💰' : '🔧';
    const mf = $('menu-fq'); mf.innerHTML = '';
    for (const [id, f] of Object.entries(FRANQ)) {
      const b = document.createElement('button'); b.className = 'fq-btn' + (id === fq ? ' sel' : '') + (f.proximamente ? ' bloq' : '');
      b.innerHTML = `<b>${f.n}</b><small>${f.proximamente ? 'Próximamente' : f.sub}</small>`;
      b.onclick = () => { if (f.proximamente) return anunciar(f.n, f.roster ? 'Los mapas de Santuario llegan en la 0.14: sus 7 clases ya se juegan en Koprulu (Preparar → filtro Diablo)' : 'Llega en una próxima versión'); AUDIO.init(); AUDIO.sfx('clic'); PERFIL.fq = id; guardarPerfil(); prepRaza = null; menu(); };
      mf.appendChild(b);
    }
    $('btn-ro').style.display = fq === 'ragnarok' ? '' : 'none';   // (0.24) Ragnarok Survivor completo (ro/)
    retratoGrande($('menu-retrato'), PJ[pj].look);
    $('menu-pj-n').textContent = PJ[pj].n; $('menu-pj-s').textContent = PJ[pj].sub;
    const delFq = MAPAS.filter(m => m.fq === fq);
    $('menu-pie').textContent = `Partidas: ${PERFIL.partidas} · Enemigos derrotados: ${PERFIL.matados} · Mapas ganados (${FRANQ[fq].n}): ${delFq.filter(m => PERFIL.ganados[m.id]).length}/${delFq.length}`;
    $('m-sfx').textContent = AJ.sfx ? '🔊' : '🔇'; $('m-mus').style.opacity = AJ.musica ? 1 : 0.4;
    AUDIO.musicaInicia(fq === 'diablo' ? 'menu_d2' : fq === 'ragnarok' ? 'menu_ro' : 'menu_sc');
  }

  // ─── Preparar ───
  function preparar() {
    pantalla('preparar');
    const fq = fqAct();
    const um = (PERFIL.ultimoMapaFq || {})[fq] || PERFIL.ultimoMapa;
    prepMapa = MAPAS.findIndex(m => m.id === um && m.fq === fq);
    if (prepMapa < 0 || !mapaDesbloqueado(prepMapa)) prepMapa = MAPAS.findIndex(m => m.fq === fq);
    if (!PJ[prepPj]) prepPj = ultimoPj(fq);
    if (!prepFiltro || (prepFiltro !== 'todos' && (!FRANQ[prepFiltro] || (FRANQ[prepFiltro].proximamente && !FRANQ[prepFiltro].roster)))) prepFiltro = fq;
    if (prepRaza !== 'todas' && (!prepRaza || !RAZAS[prepRaza])) prepRaza = PJ[prepPj].raza;
    if (prepRaza !== 'todas' && prepFiltro !== 'todos' && RAZAS[prepRaza].fq !== prepFiltro) prepRaza = 'todas';
    pintarPreparar();
  }
  function pintarPreparar() {
    const fq = fqAct();
    $('prep-oro').textContent = mon();
    const mp = $('prep-mapas'); mp.innerHTML = '';
    MAPAS.forEach((m, i) => {
      if (m.fq !== fq) return;
      const ok = mapaDesbloqueado(i);
      const b = document.createElement('button');
      b.className = 'mapa' + (i === prepMapa ? ' sel' : '') + (ok ? '' : ' bloq');
      b.innerHTML = `<b>${ok ? '' : '🔒 '}${m.n}</b><span class="dif" style="color:${['#80ff80', '#c0ff70', '#ffe070', '#ffc050', '#ffa040', '#ff8040', '#ff6060', '#ff4080', '#ff40c0', '#d040ff', '#a040ff'][m.orden] || '#ff40c0'}">${m.dif}</span>${m.obj ? '<span class="obj">◆ ' + m.obj.texto + '</span>' : ''}${PERFIL.ganados[m.id] ? ' ✔' : ''}`;
      b.onclick = () => { if (!ok) return anunciar('Mapa bloqueado', 'Gana ' + MAPAS[mapaAnterior(i)].n + ' para abrirlo'); prepMapa = i; AUDIO.sfx('clic'); pintarPreparar(); };
      mp.appendChild(b);
    });
    const md = $('prep-modos'); md.innerHTML = '';
    for (const [id, n, d] of [['normal', 'Normal', '15 min · jefe final'], ['infinito', 'Infinito', 'sin final, jefes cada 5 min']]) {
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
    // roster completo con filtros: cualquier personaje vale en cualquier mapa (los de Diablo en StarCraft y al revés)
    const pasaFq = id => prepFiltro === 'todos' || fqDe(id) === prepFiltro;
    const tipoOk = (id, d, t) => t === 'todos' || (t === 'heroe' ? d.tipo === 'heroe' : t === 'unidad' ? d.tipo === 'unidad' : pjDesbloqueado(id));
    const pasaTipo = (id, d) => tipoOk(id, d, prepTipo);
    const cuantos = f => Object.entries(PJ).filter(([id, d]) => f(id, d)).length;
    const pestana = (cont, sel, html, fn, extra) => { const b = document.createElement('button'); b.className = 'pestana' + (sel ? ' sel' : '') + (extra || ''); b.innerHTML = html; b.onclick = fn; cont.appendChild(b); return b; };
    const fqs = $('prep-fqs'); fqs.innerHTML = '';
    pestana(fqs, prepFiltro === 'todos', `Todos<small>${cuantos(() => true)}</small>`, () => { prepFiltro = 'todos'; PERFIL.filtroFq = 'todos'; prepRaza = 'todas'; AUDIO.sfx('clic'); pintarPreparar(); });
    for (const [id, f] of Object.entries(FRANQ)) {
      if (f.proximamente && !f.roster) { pestana(fqs, false, `${f.n}<small>pronto</small>`, () => anunciar(f.n, 'Llega en una próxima versión'), ' bloq'); continue; }
      pestana(fqs, prepFiltro === id, `${f.n}<small>${cuantos(k => fqDe(k) === id)}</small>`, () => { prepFiltro = id; PERFIL.filtroFq = id; prepRaza = 'todas'; AUDIO.sfx('clic'); pintarPreparar(); });
    }
    const tp = $('prep-tipos'); tp.innerHTML = '';
    for (const [id, n] of [['todos', 'Todos'], ['unidad', 'Unidades'], ['heroe', 'Héroes'], ['libres', 'Desbloqueados']])
      pestana(tp, prepTipo === id, `${n}<small>${cuantos((k, d) => pasaFq(k) && tipoOk(k, d, id))}</small>`, () => { prepTipo = id; PERFIL.filtroTipo = id; AUDIO.sfx('clic'); pintarPreparar(); });
    const rz = $('prep-razas'); rz.innerHTML = '';
    pestana(rz, prepRaza === 'todas', 'Todas', () => { prepRaza = 'todas'; AUDIO.sfx('clic'); pintarPreparar(); });
    for (const [id, r] of Object.entries(RAZAS)) {
      if (prepFiltro !== 'todos' && r.fq !== prepFiltro) continue;
      if (!Object.entries(PJ).some(([k, d]) => d.raza === id && pasaTipo(k, d))) continue;
      const b = pestana(rz, prepRaza === id, r.n + (prepFiltro === 'todos' ? `<small>${FRANQ[r.fq].n}</small>` : ''), () => { prepRaza = id; AUDIO.sfx('clic'); pintarPreparar(); });
      b.style.color = r.c;
    }
    const pj = $('prep-pjs'); pj.innerHTML = '';
    for (const [id, d] of Object.entries(PJ)) {
      if (!pasaFq(id) || !pasaTipo(id, d)) continue;
      if (prepRaza !== 'todas' && d.raza !== prepRaza) continue;
      const ok = pjDesbloqueado(id);
      const b = document.createElement('button');
      b.className = 'pj' + (id === prepPj ? ' sel' : '') + (ok ? '' : ' bloq');
      const c = document.createElement('canvas'); c.width = c.height = 108;
      b.appendChild(c);
      const oculto = d.secreto && !ok;
      b.insertAdjacentHTML('beforeend', `<span>${oculto ? '???' : d.n}</span><span class="tipo">${d.tipo === 'heroe' ? '★' : ''}</span>${ok || oculto ? '' : d.vence ? '<span class="precio">🔒</span>' : `<span class="precio">${icoM(fqDe(id))}${d.precio}</span>`}`);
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
    const lkS = lookSkin(d.look, id);
    retratoGrande($('prep-retrato'), typeof RETRATOS_SC !== 'undefined' && RETRATOS_SC[lkS] ? lkS : d.look);
    $('prep-n').textContent = d.n; $('prep-s').textContent = d.sub + ' · ' + RAZAS[d.raza].n + (fqDe(id) !== fqAct() ? ' · ' + FRANQ[fqDe(id)].n : '');
    let h = `<div class="kit"><div class="nota">${d.d}</div><div class="nota">❤ ${d.vida} · 👢 ${d.vel} · 🛡 ${d.arm}</div>`;
    // skins: Clásico / Cartooned (se compran con la moneda de su franquicia)
    const skins = Object.keys(SKINS).filter(s => hayLookSkin(d.look, s));
    if (skins.length) {
      h += '<div class="sec">Aspecto</div><div class="skins">' + `<button class="skin${skinDe(id) ? '' : ' sel'}" data-s="">Clásico</button>` +
        skins.map(s => `<button class="skin${skinDe(id) === s ? ' sel' : ''}" data-s="${s}">${SKINS[s].n}${skinTiene(id, s) ? '' : ` <small>${icoM(fqDe(id))} ${skinPrecio(id, s)}</small>`}</button>`).join('') + '</div>';
    }
    h += '<div class="sec">Ataque inicial</div>' + lineaHab(d.kit[0]);
    if (d.d2) {   // (0.13) Diablo II: árbol de habilidades
      const c = D2_CLASES[id] || {};
      h += `<div class="sec">Árbol de habilidades · 1 punto por nivel · ${D2_RANURAS.act} activas + ${D2_RANURAS.pas} pasivas</div>`;
      (c.arboles || []).forEach((n, i) => { const ls = Object.keys(H).filter(k => H[k].d2 === id && H[k].ar === i); h += `<div class="nota"><b>${n}:</b> ${ls.map(k => (H[k].ult ? '★ ' : '') + H[k].n).join(' · ')}</div>`; });
      h += '<div class="nota">Maná, cinturón de pociones y atributos (auto o manual, en la pausa).</div>';
    } else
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
    for (const b of $('prep-info').querySelectorAll('.skin')) b.onclick = () => elegirSkin(id, b.dataset.s);
    const ok = pjDesbloqueado(id);
    const b = $('prep-jugar');
    if (!ok && d.vence) {
      const m = MAPAS.find(m => m.jefes.some(j => j[1] === d.vence) || (m.jefeExtra && m.jefeExtra[1] === d.vence));
      const extra = m && m.jefeExtra && m.jefeExtra[1] === d.vence;
      $('prep-info').querySelector('.kit').insertAdjacentHTML('afterbegin', `<div class="nota">🔒 Vence a ${JEFES[d.vence].n} ${m ? 'en ' + m.n : '(Actos III–V, llegan en la 0.15)'}${extra ? ' (sigue luchando tras ganar, o en Infinito: llega al minuto ' + m.jefeExtra[0] + ')' : ''} para desbloquearlo.</div>`);
      b.textContent = 'Bloqueado'; b.disabled = true; return;
    }
    b.textContent = ok ? '¡A la batalla!' : `Desbloquear (${icoM(fqDe(id))} ${d.precio})`;
    b.disabled = !ok && moneda(fqDe(id)) < d.precio;
  }
  function elegirSkin(id, s) {
    PERFIL.skins = PERFIL.skins || {}; PERFIL.skinAct = PERFIL.skinAct || {};
    if (s && !skinTiene(id, s)) {
      const fq = fqDe(id), pr = skinPrecio(id, s);
      if (moneda(fq) < pr) { AUDIO.sfx('aviso'); return anunciar(SKINS[s].n, `Te faltan ${pr - moneda(fq)} ${FRANQ[fq].nMoneda}`); }
      sumarMoneda(fq, -pr); PERFIL.skins[id + ':' + s] = true; AUDIO.sfx('oro');
      anunciar('¡Skin desbloqueada!', `${PJ[id].n} · ${SKINS[s].n}`);
    } else AUDIO.sfx('clic');
    if (s) PERFIL.skinAct[id] = s; else delete PERFIL.skinAct[id];
    guardarPerfil(); pintarPreparar();
  }
  function jugar() {
    if (!pjDesbloqueado(prepPj)) {
      const d = PJ[prepPj];
      if (d.vence || d.secreto) return;
      if (moneda(fqDe(prepPj)) < d.precio) return;
      sumarMoneda(fqDe(prepPj), -d.precio); PERFIL.pjs[prepPj] = true; guardarPerfil(); AUDIO.sfx('cofre'); anunciar(d.n + ' se une a ti', d.sub); pintarPreparar(); return;
    }
    AUDIO.init();
    const fq = fqAct();
    PERFIL.ultimoPjFq = Object.assign(PERFIL.ultimoPjFq || {}, { [fq]: prepPj }); PERFIL.ultimoMapaFq = Object.assign(PERFIL.ultimoMapaFq || {}, { [fq]: MAPAS[prepMapa].id });
    nuevaPartida(prepPj, prepMapa, prepModo);
    pantalla(null);
    anunciar(MAPAS[prepMapa].n, MAPAS[prepMapa].d);
  }

  // ─── Altar ───
  function altar() {
    pantalla('altar');
    tema();
    $('altar-oro').textContent = mon(); $('altar-t').textContent = FRANQ[fqAct()].altar;
    const l = $('altar-lista'); l.innerHTML = '';
    for (const [id, m] of Object.entries(MEJORAS)) {
      const n = PERFIL.mejoras[id] || 0, precio = Math.round(m.precio * (1 + n * 0.6));
      const div = document.createElement('div'); div.className = 'mejora';
      div.innerHTML = `<div class="t"><b>${ICO.html('mej', id, m.ico)} ${m.n}</b><span>${n}/${m.max}</span></div><div>${m.d}</div><div class="pips">${Array.from({ length: m.max }, (_, i) => `<span class="${i < n ? 'on' : ''}"></span>`).join('')}</div>`;
      const b = document.createElement('button'); b.className = 'btn chico';
      b.textContent = n >= m.max ? 'Completa' : icoM() + ' ' + precio; b.disabled = n >= m.max || moneda(fqAct()) < precio;
      b.onclick = () => { sumarMoneda(fqAct(), -precio); PERFIL.mejoras[id] = n + 1; guardarPerfil(); AUDIO.sfx('cofre'); altar(); };
      div.appendChild(b); l.appendChild(div);
    }
  }

  // ─── Opciones ───
  function opciones(desde) {
    volverOpciones = desde || 'menu';
    pantalla('opciones');
    $('op-sfx').checked = AJ.sfx; $('op-mus').checked = AJ.musica; $('op-volsfx').value = AJ.volSfx; $('op-volmus').value = AJ.volMus;
    $('op-num').checked = AJ.numeros; $('op-autoult').checked = AJ.autoUlt; $('op-autoaprender').checked = !!AJ.autoAprender; $('op-vib').checked = AJ.vibrar; $('op-joy').checked = AJ.joyFijo; $('op-cine').checked = AJ.cine !== false; $('op-consola').checked = AJ.consola !== false;
    $('op-sombras').checked = AJ.sombras; $('op-zoom').value = String(AJ.zoom); $('op-fps').value = String(AJ.fps);
    let info = {};
    try { info = NATIVO ? JSON.parse(NATIVO.updInfo()) : {}; } catch (e) { info = {}; }
    $('op-version').textContent = NATIVO ? `App build ${info.app || '?'} · contenido ${info.active || info.base || '?'}` : 'Versión web';
    $('op-upd').style.display = NATIVO && info.enabled ? '' : 'none';
  }
  function guardarOpciones() {
    AJ.sfx = $('op-sfx').checked; AJ.musica = $('op-mus').checked; AJ.volSfx = +$('op-volsfx').value; AJ.volMus = +$('op-volmus').value;
    AJ.numeros = $('op-num').checked; AJ.autoUlt = $('op-autoult').checked; AJ.autoAprender = $('op-autoaprender').checked; AJ.vibrar = $('op-vib').checked; AJ.joyFijo = $('op-joy').checked; AJ.cine = $('op-cine').checked; AJ.consola = $('op-consola').checked;
    AJ.sombras = $('op-sombras').checked; AJ.zoom = +$('op-zoom').value; AJ.fps = +$('op-fps').value;
    guardarAjustes(); AUDIO.volumen(); ajustarPantalla(); aplicarFps();
  }
  function aplicarFps() {
    try { if (NATIVO && NATIVO.setRefreshRate) NATIVO.setRefreshRate(AJ.fps || 0); } catch (e) { /* nada */ }
  }

  // ─── Subida de nivel ───
  function textoOpcion(o) {
    if (o.tipo === 'oro') { const f = FRANQ[G ? G.mapa.fq : 'starcraft']; return { ico: ICO.html('otros', f.moneda === 'min' ? 'oro_sc' : 'oro', f.icoMoneda), n: f.moneda === 'min' ? 'Cristales de mineral' : 'Bolsa de oro', d: '+' + o.v + ' de ' + f.nMoneda, tag: f.moneda === 'min' ? 'Minerales' : 'Oro' }; }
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
  // ─── Tiendas del mapa (Mercado Goblin, Laboratorio, mercenarios…) ───
  let tiendaAct = null;
  function botonTienda(t) {
    tiendaAct = t;
    const b = $('btn-tienda');
    if (!t) { b.style.display = 'none'; return; }
    b.querySelector('img').src = 'assets/iconos/' + t.btn + '.webp'; b.querySelector('span').textContent = t.n;
    b.style.display = 'flex';
  }
  function abrirTienda() {
    if (!G || G.fin || !tiendaAct || G.modal) return;
    pintarTienda(); modal('tienda'); AUDIO.sfx('clic');
  }
  function pintarTienda() {
    const t = tiendaAct, l = $('tienda-lista'), ico = icoM(G.mapa.fq), hechas = EVENTOS.misionesHechas();
    $('tienda-t').innerHTML = `<img class="btn-ico" src="assets/iconos/${t.btn}.webp" alt=""> ${t.n}`;
    $('tienda-oro').innerHTML = `Tienes ${ico} <b>${Math.floor(G.oroPartida)}</b> de oro de esta partida · Misiones secundarias completadas: ${hechas}<br>Lo que gastes aquí no se suma al oro del Altar al terminar.`;
    l.innerHTML = '';
    const tipo = Object.keys(TIENDAS).find(k => TIENDAS[k] === t);
    for (const a of EVENTOS.articulos(tipo)) {
      const pr = EVENTOS.precio(a.id), caro = G.oroPartida < pr;
      const n = EVENTOS.estado && EVENTOS.estado.comprados[a.id] || 0;
      const d = document.createElement('div'); d.className = 'item' + (a.bloq ? ' bloq' : caro ? ' caro' : '');
      d.innerHTML = `<img src="assets/iconos/${a.it.btn}.webp" alt=""><div><b>${a.it.n}${n && a.it.t === 'equipo' ? ' ×' + n : ''}</b>${a.bloq ? '🔒 Completa ' + a.it.req + ' misiones secundarias' : a.it.d}</div><div class="pr">${a.bloq ? '' : ico + ' ' + pr}</div>`;
      d.onclick = () => { if (a.bloq) return; if (EVENTOS.comprar(a.id)) pintarTienda(); else AUDIO.sfx('aviso'); };
      l.appendChild(d);
    }
  }
  function mostrarCofre(premios, oro) {
    const l = $('cofre-lista'); l.innerHTML = '';
    for (const o of premios) { const t = textoOpcion(o); l.insertAdjacentHTML('beforeend', `<div>${t.ico} <b>${t.n}</b> ${o.tipo === 'hab' || o.tipo === 'obj' ? '→ nivel ' + ((o.lvl || 0) + 1) : ''}</div>`); }
    l.insertAdjacentHTML('beforeend', `<div>${icoM(G.mapa.fq)} +${oro} de ${FRANQ[G.mapa.fq].nMoneda}</div>`);
    modal('cofre');
  }

  // ─── Pausa y fin ───
  function botonPausa() {
    if (!G || G.fin) return;
    if (G.modal === 'pausa') return cerrarModal('pausa');
    if (G.modal) return;
    D2.pausa(); pintarAuto();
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
    $('victoria-x').textContent = G.mapa.n + ' superado. ' + (mapaSiguiente(G.mapaIdx) >= 0 ? 'Nuevo mapa abierto: ' + MAPAS[mapaSiguiente(G.mapaIdx)].n + '.' : '¡Has ganado el último mapa!');
    modal('victoria');
  }
  function finPartida(gano, oro) {
    $('fin-t').textContent = gano ? '¡Victoria!' : 'Has caído';
    const t = Math.floor(G.t);
    $('fin-info').innerHTML = `${G.p.titulo} · ${MAPAS[G.mapaIdx].n}<br>⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · Nivel ${G.p.nivel} · ☠ ${G.kills}<br>Daño total: ${Math.round(G.danoHecho).toLocaleString('es')}<br><b style="color:var(--oro2)">${icoM(G.mapa.fq)} +${oro} de ${FRANQ[G.mapa.fq].nMoneda}</b>${gano && mapaSiguiente(G.mapaIdx) >= 0 && G.modo === 'normal' ? '<br>🔓 Nuevo mapa: ' + MAPAS[mapaSiguiente(G.mapaIdx)].n : ''}`;
    $('btn-ult').style.display = 'none'; $('btn-pausa').style.display = 'none';
    modal('fin');
  }

  function notas() {
    pantalla('notas');
    $('notas-texto').innerHTML = `
      <h3>Cómo se juega</h3>
      <p>Mueve con el dedo en cualquier parte de la pantalla (o WASD / mando). Tus ataques y habilidades se lanzan solos. Al subir de nivel eliges entre 3 mejoras: habilidades de tu propio personaje u objetos. Desde nivel ${NIVEL_ULT} aparece la <b>definitiva</b>: se usa con el botón ★ cuando está cargada.</p>
      <p>Algunos héroes de StarCraft tienen <b>destino</b> con su cinemática: Raynor sube a su buitre, Kerrigan pasa de Fantasma a Reina de Espadas, Fénix renace como Dragón, Tassadar elige entre Arconte y Templario Tétrico, Stukov y Duran muestran lo que de verdad son. Las 7 clases de Diablo II crecen con su árbol de habilidades, sus atributos y su equipo.</p>
      <p>Al ganar un mapa puedes <b>seguir luchando</b>: los enemigos se vuelven más duros y llegan más jefes.</p>
      <p>Los élites (brillo dorado) y los jefes sueltan cofres. Cada mapa dura 15 minutos y termina con un jefe; ganarlo abre el siguiente, más difícil. Los minerales (StarCraft) y el oro de Tristán (Diablo) sirven para desbloquear personajes y comprar mejoras en la Bahía de Ingeniería o la Herrería de Griswold.</p>
      <h3>Versión 0.24 · Llega Ragnarok: tercera franquicia y crossover total</h3>
      <p><b>Ragnarok</b> es la tercera franquicia del menú, junto a StarCraft y Diablo, con su interfaz, su moneda (zeny) y sus mejoras en la Kafra. Y todo cruza: las clases de Ragnarok juegan en Koprulu y en Santuario, y los héroes de StarCraft y las clases de Diablo II pelean en Rune-Midgard.</p>
      <p><b>12 clases</b> con sus sprites, habilidades, efectos y sonidos originales: Espadachín, Mago, Arquero, Acólito, Ladrón y Mercader, más Novato, Super Novice, Taekwon, Soul Linker, Ninja y Pistolero. Cada una tiene su definitiva (Magnum Break, Fire Wall, Arrow Shower, Heal… en grande).</p>
      <p><b>Cambio de clase como en RO:</b> al nivel 10 eliges tu 2ª clase (Caballero o Cruzado, Wizard o Sabio, Cazador o Bardo, Sacerdote o Monje, Asesino o Pícaro, Herrero o Alquimista); al 20 pasas a trascendente (Lord Knight, High Wizard…) y al 30 a tercera clase (Rune Knight, Warlock, Ranger, Arch Bishop…). Cada paso cambia tu aspecto, suma sus habilidades y cambia la definitiva. El Novato llega a Super Novice.</p>
      <p><b>10 mundos de Rune-Midgard</b>, con sus mapas originales, su música y sus monstruos: Campo de Prontera, Cloacas de Prontera, Bosque y Cueva de Payon, Aldea Orca, Desierto de Sograt, Costa de Comodo, Glast Heim, Pirámides de Morroc y Torre de Geffen. 93 monstruos y 31 jefes y MVP (Baphomet, Eddga, Orc Hero, Osiris, Phreeoni, Pharaoh, Dark Lord, Dracula…).</p>
      <p><b>Ragnarok Survivor completo</b> (0.55.1) también va dentro, tal cual se juega en su app: en el menú de Ragnarok, el botón <b>Prontera</b>. Para volver, el botón <b>◀ StarCraft · Diablo</b> de su menú, «Salir», o atrás en Android. Guarda aparte sus personajes: pásalos con Exportar en la app de Ragnarok e Importar aquí. Ya funcionan también la vibración y el exportar/importar.</p>
      <h3>Versión 0.23 · Adiós a Warcraft III: solo StarCraft y Diablo II</h3>
      <p><b>Warcraft III se retira del juego.</b> Sus sprites no se veían bien en movimiento, así que se van sus 56 personajes, sus 11 mapas, sus enemigos y jefes, sus cinemáticas, sus tiendas (Mercado Goblin y compañía), su consola, su música, sus voces, el modo Sheep Tag y la Oveja Rancia. Quedan <b>StarCraft: Brood War</b> (48 personajes, 11 mapas) y <b>Diablo II</b> (7 clases, 11 mapas de Santuario), lo que mejor se ve.</p>
      <p><b>Tu perfil:</b> el oro de Azeroth que tenías se convierte en minerales (1 a 1). Las mejoras compradas se conservan. Una partida guardada de la versión anterior no se puede continuar (cambió la lista de mapas).</p>
      <p><b>Objetos de la partida</b> con nombres e iconos de StarCraft (Mejora de Armas, Placas de Neoacero, Propulsores Iónicos, Amuleto Khaydarin, Lanzamisiles Hellfire…), con los mismos efectos. La mejora que revive ahora es el <b>Cristal Khalis</b>.</p>
      <p><b>Interfaz de Diablo II:</b> el menú de Santuario ya no usa los marcos de piedra de Warcraft, sino su propio estilo oscuro con bordes dorados. Los sonidos de la interfaz vienen del botón de StarCraft y de los santuarios de Diablo II.</p>
      <p><b>Fauna de Koprulu:</b> el huevo de pascua de las ovejas sigue en los planetas de StarCraft con su fauna (Rhynadon, Bengalas, Kakaru…); tócala muchas veces y verás. El mercader de Santuario sigue trayendo lo de la Liga Kel-Moriana, y los prisioneros liberados son soldados o fanáticos.</p>
      <p><b>Juego más ligero:</b> fuera casi 480 MB de sprites, mapas, íconos y audio de Warcraft III (el contenido pasa de 1,1 GB a unos 610 MB), así que la instalación y las actualizaciones son mucho más rápidas.</p>
      <h3>Versión 0.22 · Guardar y salir</h3>
      <p><b>Guardar y salir</b> (en la pausa): guarda la partida tal cual (héroe, nivel, habilidades, objetos, pociones, inventario y árbol de Diablo II, enemigos, jefes, campamentos, misiones, templos, mercader, reloj, oro y muertes) y vuelve al menú. El oro de la partida se cobra al terminarla.</p>
      <p><b>Continuar partida</b> (en el menú): la retoma donde la dejaste, con un par de segundos de respiro. Hay una partida guardada, como en Diablo II.</p>
      <p>Además se guarda sola cada minuto y al minimizar la app, por si el teléfono la cierra. El guardado automático no pisa otra partida que tengas guardada. Al ganar, morir o abandonar, la partida guardada se borra.</p>
      <h3>Versión 0.21 · Consolas originales de Warcraft III y StarCraft</h3>
      <p><b>Warcraft III:</b> la consola de piedra de cada raza (humanos, orcos, no-muertos y elfos nocturnos) con sus proporciones del juego: minimapa con los enemigos, los jefes y lo que ves; retrato animado del héroe con su vida y su maná debajo; ficha con nivel, experiencia, daño, armadura y velocidad; el inventario de 6 casillas con las pociones; y la tarjeta de órdenes 4×3 con las habilidades (con su recarga) y la definitiva abajo a la derecha. Arriba, la barra original: oro, muertes, reloj y nivel; «Menú» abre la pausa.</p>
      <p><b>StarCraft:</b> el panel de StarCraft Remastered de cada raza (terran, protoss y zerg): minimapa, pantalla central con la silueta del héroe, su vida, su energía, la experiencia con la barra de progreso original y las 6 casillas de consumibles; retrato y tarjeta de órdenes 3×3.</p>
      <p>Las habilidades sin maná o energía suficiente se ven azuladas, como en el original. Las consolas se pueden mover, escalar y hacer transparentes en el editor de HUD, y desactivar en Opciones («Consola original») para volver al HUD sencillo. Las clases de Diablo II siguen con su panel.</p>
      <h3>Versión 0.20 · Maná, energía y pociones en Warcraft y StarCraft</h3>
      <p><b>Maná (Warcraft III):</b> todos los héroes y las unidades lanzadoras (sacerdote, hechicera, chamán, necromante, banshee, druidas y dríada). Sube con el nivel. Cada habilidad que no es el ataque básico, ni pasiva, ni aura gasta maná; si no llega, espera a tenerlo.</p>
      <p><b>Energía (StarCraft):</b> solo los lanzadores, como en el original (médico, fantasma, espectro, crucero, nave de ciencia, reina, profanador, alto templario, arconte oscuro, árbitro, corsario y los héroes que lo son: Kerrigan, Stukov, Duran, Mengsk, DuGalle, Tassadar, Aldaris y Raszagal). Máximo 200. Los demás (marine, zerg, fanático…) no gastan nada.</p>
      <p><b>Pociones:</b> 6 casillas con hasta 5 por casilla. En Warcraft, con sus iconos originales (curación, curación mayor, maná, maná mayor, rejuvenecimiento menor y restauración); en StarCraft, consumibles de su estética (botiquín, nanobotiquín, célula de energía, cristal khaydarin, glándula de regeneración y matriz de restauración). Las sueltan los monstruos y los jefes y se compran en las tiendas. Se beben solas (vida baja o sin maná para lanzar) o tocándolas. Hasta la 0.21 van en una fila sobre las habilidades, con la barra de maná/energía; se pueden mover en el editor de HUD.</p>
      <h3>Versión 0.19 · Runas, palabras rúnicas, Cubo Horádrico y templos</h3>
      <p><b>Gemas y runas:</b> las 35 gemas (amatista, zafiro, esmeralda, rubí, diamante, topacio y cráneo, de fragmentada a perfecta) y las 33 runas (El a Zod) con sus iconos y lo que dan al engarzarlas en un arma, un yelmo o armadura, o un escudo, como en el original. Las runas altas son muy raras.</p>
      <p><b>Huecos:</b> los objetos normales y superiores pueden salir con huecos (los que permite su base). Toca una gema o runa en el inventario → «Engarzar en…».</p>
      <p><b>Palabras rúnicas del juego final:</b> pon las runas exactas, en orden, en un objeto normal con ese número de huecos: Acero, Sigilo, Hoja, Nadir, Maldad, Fuerza, Promesa de los ancianos, Rima, Blanco, Humo, Esplendor, Saber, Zarza, Espíritu, Perspicacia, Corazón de león, Honor, Gracia del rey, Viento, Corazón de roble, Llamada a las armas, Fe, Enigma, Infinito, Veneno, Caos, Exilio, Eternidad, Fortaleza, Juramento, Muerte y Silencio. La ficha de cada runa dice en qué palabras va.</p>
      <p><b>Cubo Horádrico:</b> aparece en el primer mapa del acto II que juegues con una clase de Diablo; luego se abre desde el Inventario. Recetas: 3 runas → la siguiente (con gema desde Thul, 2 desde Pul), 3 gemas → mejor calidad, pociones → rejuvenecimiento, 3 anillos ↔ amuleto, dar huecos a armas, armaduras, yelmos y escudos normales, rehacer mágicos y raros, y vaciar huecos con Hel.</p>
      <p><b>Templos</b> repartidos por los mapas de Santuario, con su nombre, su mensaje y su sonido del original: recarga, salud, maná, armadura, combate, resistencias, habilidad (+2 a todas), recarga de maná, experiencia, gema, monstruo, explosión y veneno. Valen para cualquier héroe.</p>
      <h3>Versión 0.18 · Mercaderes, apuestas y tienda entre franquicias</h3>
      <p><b>Un mercader en cada mapa de Santuario</b>, el del original de cada acto y con su voz en español: Gheed (acto I), Elzix (II), Alkor (III), Jamella (IV) y Anya (V). Acércate y toca su botón.</p>
      <p><b>Comprar:</b> armas y armaduras de tu nivel (normales, superiores y mágicas; solo las que tu clase puede usar), anillos y amuletos mágicos, pociones de todos los niveles y los <b>Tomos de habilidad</b>: +1 ranura activa o pasiva para esa clase, para siempre (hasta +3 de cada).</p>
      <p><b>Apostar:</b> compras un objeto sin identificar que puede salir mágico, raro, de conjunto o único. «Otros objetos» cambia la lista.</p>
      <p><b>Vender:</b> lo que llevas en el inventario, por oro de la partida. Los monstruos de Santuario sueltan oro más a menudo, como en el original.</p>
      <p><b>Tienda entre franquicias:</b> el mercader también trae lo del Mercado Goblin de Azeroth y de la Liga Kel-Moriana de Koprulu (sirve para cualquier héroe, también si juegas en Santuario con uno de Warcraft o StarCraft). Y si juegas con una clase de Diablo en Azeroth o Koprulu, Gheed viaja contigo.</p>
      <h3>Versión 0.17 · Rarezas, anillos y brillo del arma</h3>
      <p><b>Rarezas del original con sus colores:</b> mágicos (azul), raros (amarillo), de conjunto (verde) y únicos (dorado). Salen de las tablas reales: 817 afijos mágicos, los nombres de los raros, 278 únicos (Despedazador, la Piedra de Jordán, Penacho de Arlequín…) y 32 conjuntos con 127 piezas y sus bonos por piezas llevadas y de conjunto completo. Todo en español, con la ficha de propiedades como en el juego.</p>
      <p><b>Anillos y amuletos</b> (siempre mágicos o mejores) en sus ranuras del muñeco. Los élites y sobre todo los jefes sueltan mejores cosas.</p>
      <p><b>Las propiedades funcionan:</b> defensa y daño mejorados, vida, maná, atributos, resistencias, robo de vida, velocidad de ataque y de lanzamiento, correr más rápido, recuperación de golpes, regeneración, reducción de daño, espinas, golpe aplastante y mortal, heridas abiertas, oro y objetos mágicos, +habilidades (todas, de la clase, de una rama o una concreta).</p>
      <p><b>Restricciones de clase:</b> los objetos de clase (katares, orbes, yelmos de bárbaro, pieles de druida, escudos de paladín, cabezas reducidas, arcos y lanzas de amazona) solo los puede usar su clase. Los únicos y de conjunto piden también nivel.</p>
      <p><b>Brillo del arma como en MU Online:</b> el arma de tu personaje brilla con el color de su rareza, siguiendo su forma; cuantas más propiedades, más fuerte.</p>
      <p><b>Arreglo:</b> el recuadro del nivel («Nv») del panel de Diablo ya no se deforma, y los números del panel ya no tienen picos.</p>
      <h3>Versión 0.16 · Inventario de Diablo II</h3>
      <p><b>Inventario completo</b> (Minipanel → Inventario): el muñeco de equipo del original (yelmo, armadura, arma, escudo, guantes, cinto y botas; anillos y amuleto llegan con la 0.17) y la rejilla de 10×4 donde cada objeto ocupa su tamaño real. Toca un objeto para verlo: Equipar, Quitar, Beber o Tirar. «Equipar lo mejor» se pone lo que más defensa o daño da y puedes llevar.</p>
      <p><b>493 objetos base</b> sacados de las tablas originales, con su nombre en español, su icono, su defensa o daño y la Fuerza y Destreza que piden (en rojo si no llegas). Pueden salir superiores (+5–15 %). Cada clase empieza con su equipo del original.</p>
      <p><b>Hechizos</b> (los talismanes): pequeño 1×1, grande 1×2 y gran hechizo 1×3, con los afijos reales (vida, maná, resistencias, daño, fuerza, destreza, velocidad, oro, objetos mágicos y +1 a una rama de habilidades). Funcionan mientras estén en el inventario.</p>
      <p><b>Pociones por niveles:</b> menor, ligera, normal, gran y súper (vida y maná), rejuvenecimiento y rejuvenecimiento total; salen mejores en los mapas más duros. Al recoger una mejor, sustituye a la peor de su columna del cinturón. El cinto que lleves da 2, 3 o 4 filas.</p>
      <p><b>Botín en el suelo</b> como con Alt en el original: el icono del objeto y su nombre en color (blanco los normales, azul los mágicos), separados para que no se pisen. Se recoge al pasar por encima; si no cabe, se queda en el suelo.</p>
      <h3>Versión 0.15 · Santuario: actos III, IV y V</h3>
      <p><b>6 mapas nuevos sacados de los originales:</b> Travincal (el Alto Concilio de Zakarum), la Durance del Odio (Mefisto), las Llanuras de la Desesperación (Izual), el Santuario del Caos (Diablo), la Cumbre del Arreat (Nihlathak y los Antiguos) y la Cámara de la Piedra del Mundo (Baal). Santuario ya tiene sus 11 mapas, de Fácil a Apocalipsis.</p>
      <p><b>Monstruos de los actos III–V:</b> fetiches, celotas, hierofantes, miembros del Consejo, señores sangrientos, caballeros de la fatalidad y del olvido, señores de la ponzoña y del abismo, escupecadáveres, horrores helados, súcubos, esclavos del Infierno, hordas reanimadas, bestias de asedio, grandes profetas y esbirros de destrucción. Y los jefes únicos de cada zona: Endugu, Bremm, Wyand, Maffer, el Infectador de Almas, el Señor De Seis, Heladostein, Pindleskin…</p>
      <p><b>Jefes en grupo:</b> Ismail, Geleb y Toorc (el Concilio) y Talic, Madawc y Korlic (los Antiguos) salen a la vez; ganas cuando cae el último.</p>
      <p><b>Misiones con voz en español</b> de Ormus, Caín, Tyrael, Izual, los Antiguos y Anya, burlas de Mefisto, Izual, Diablo, Nihlathak y Baal, la música de cada zona (Kurast, la Durance, el Infierno, el Arreat, la Fortaleza de Baal) y los vídeos de los actos III, IV y V, más los finales tras vencer a Diablo y a Baal.</p>
      <p><b>Todas las clases ya se pueden ganar:</b> la Asesina venciendo al Concilio, el Paladín a Mefisto y el Druida a los Antiguos.</p>
      <h3>Versión 0.14 · Santuario: actos I y II</h3>
      <p><b>Diablo ya se juega:</b> en el menú eliges Diablo y entras en Santuario, con la moneda propia (oro de Tristán) y la Herrería.</p>
      <p><b>5 mapas sacados de los originales de Diablo II</b> (mismas piezas y paredes): el Cementerio (Cuervo Sangriento), la Torre Olvidada (la Condesa), las Catacumbas (Andariel), las Alcantarillas de Lut Gholein (Radament) y la Tumba de Tal Rasha (Duriel). Cada uno con sus monstruos reales (muertos hambrientos, caídos y sus chamanes, esqueletos, fantasmas, acechadoras, murciélagos, demonios espinosos, momias, desenvolvedores, víboras, escarabajos y saltadores) y dos jefes únicos antes del final.</p>
      <p><b>Música y sonidos originales:</b> cada zona con su tema del juego, música de jefe (la de Andariel, la de la cámara de Duriel…), muertes de los monstruos y las burlas de los jefes en español.</p>
      <p><b>Misiones con voz en español:</b> Kashya, el tomo mohoso, Akara, Deckard Caín, Atma, Jerhyn y Tyrael te cuentan la misión al entrar y al vencer al jefe (la primera vez), con el texto original. Además, los vídeos de los actos I y II.</p>
      <p><b>Clases por misión:</b> la Hechicera y el Bárbaro son libres. Vence a Cuervo Sangriento para la Amazona y a Radament para el Nigromante. La Asesina, el Paladín y el Druida llegan con los actos III–V (0.15).</p>
      <h3>Versión 0.13.3 · HUD de Diablo II, editor de HUD y Auto aprender</h3>
      <p><b>Panel de Diablo II fiel al original:</b> el ángel, las piezas centrales y el demonio en sus proporciones reales (sin estirar), con cada cosa en su sitio: los globos, la experiencia en la barra fina, las pasivas en la caja alargada, el cinturón en sus 4 huecos, el minipanel en su ventana y los botones de nivel sobre el panel (atributos a la izquierda, habilidades a la derecha). Las 6 activas van en una fila encima. Una sola barra de experiencia.</p>
      <p><b>Editor de HUD</b> (Pausa → Editar HUD): mueve, cambia el tamaño y la opacidad de cada parte del HUD en las tres franquicias (panel, habilidades, reloj, misiones, contadores, barra del jefe, botones y joystick). Se guarda para siempre.</p>
      <p><b>Auto aprender</b> (Pausa u Opciones, con su estado bien visible): en Warcraft y StarCraft elige solo la mejora al subir de nivel; en Diablo gasta los puntos del árbol. Cuando ya no queda nada que aprender: con poca vida, el Festín; si estás bien, recursos.</p>
      <p><b>Diablo más listo:</b> los atributos se adaptan a cómo juegas (si te quedas sin maná, más Energía; si recibes mucho daño, más Vitalidad; cuerpo a cuerpo, Fuerza; a distancia, Destreza) y los puntos van a las habilidades que más usas y a sus sinergias.</p>
      <p><b>Invocaciones:</b> se quedan quietas al golpear para que se vea su ataque; el Maestro de las Sombras y la Valquiria usan habilidades; como mucho 40 invocaciones a la vez y 5 trampas (como en Diablo II). El árbol de habilidades ya cabe en pantallas bajas.</p>
      <h3>Versión 0.13.2 · Arreglos de Diablo II</h3>
      <p><b>Hechicera:</b> el Teletransporte se cambia por <b>Hidra</b> (rama de Fuego): invoca hasta 3 cabezas de fuego que disparan solas a los enemigos cercanos, y suben con el Dominio del Fuego.</p>
      <p><b>Druida:</b> en forma de lobo u oso también ataca con sus garras (golpe físico automático, sin maná); el oso pega más fuerte y el lobo más rápido.</p>
      <p><b>Paladín:</b> sus auras se ven más grandes, al tamaño del original.</p>
      <p><b>Panel de Diablo II:</b> los globos ya no se cortan en pantalla completa (esquinas redondeadas y barra de gestos) y aparece el minipanel original: Personaje, Inventario (con el cinturón; el equipo llega en la 0.16), Árbol y Menú. Parpadeo y Paso Sombrío ya no te dejan fuera del mapa.</p>
      <h3>Versión 0.13.1 · Warcraft HD, camuflaje real y auditoría de ataques</h3>
      <p><b>Warcraft III en HD:</b> todos los personajes, enemigos y jefes de Warcraft con los modelos del mod 9th Release, dibujados al doble de resolución; y los mapas de Warcraft con su terreno, árboles y edificios en HD.</p>
      <p><b>Camuflaje de verdad:</b> la Fusión Sombría (Arquera y Cazadora) te vuelve invisible al segundo de dejar de atacar; el Viento Veloz de Grom, el Paso Sombrío de Akama, el Camuflaje del Fantasma y el Espectro y el Campo del Árbitro, a los 2 segundos; los Templarios Tétricos y Zeratul están siempre camuflados y solo aparecen al atacar. Invisible, los enemigos te pierden la pista y buscan por donde te vieron por última vez.</p>
      <p><b>Ataques con su gráfico original:</b> el Arconte ya ataca como en StarCraft (rayo y destello azul sobre el blanco); el Marine, Raynor, el Fantasma, el Hidralisco, el Explorador, el Corsario, el Crucero y el Espectro disparan como en el original (impacto directo), y el Guardián, el Devorador, la Valquiria, el Árbitro y el Atracador lanzan su proyectil real. En Warcraft: las novas (Abolir Magia, Ruptura Arcana, Lamento, Abanico de Cuchillas, Aullido de Terror, Abanico de Sombras), 15 habilidades de área, el Fusil, las curas, las ondas (Onda de Choque, Enjambre, Aliento de Fuego, Empalar), los tornados, las auras y los rayos con su textura real (Cadena de Relámpagos, Dedo de la Muerte, Quemadura de Maná…). Los 18 enemigos de Warcraft que disparan ya lanzan su proyectil original y el Torbellino usa la animación de giro.</p>
      <p><b>Tanque de Asedio:</b> el Modo Asedio ya no lo frena: mantiene su aspecto clásico y crece un 25 %. El tanque, Duke y el Atracador se mueven más rápido.</p>
      <h3>Versión 0.13 · Diablo II: las 7 clases</h3>
      <p><b>Amazona, Hechicera, Nigromante, Paladín, Bárbaro, Druida y Asesina</b>, con sus sprites originales en 8 direcciones, y sus proyectiles, auras, maldiciones y efectos reales de Diablo II. Ya se juegan en cualquier mapa de Warcraft y StarCraft (Preparar → filtro Diablo); los mapas de Santuario llegan en la 0.14.</p>
      <p><b>Árbol de habilidades de verdad:</b> 3 ramas por clase con la lista que elegiste (la tuya más la mía), 1 punto por nivel, filas que se abren a los niveles 1, 4, 8, 13 y 18, requisitos, hasta nivel 10 por habilidad y <b>sinergias</b>: las que se potencian con lo que llevas equipado brillan. Botón <b>Auto</b> y opción <b>Auto siempre</b>.</p>
      <p><b>6 ranuras activas + 6 pasivas</b> (equipas y quitas desde el árbol). <b>Atributos</b>: 5 puntos por nivel en Fuerza, Destreza, Vitalidad y Energía; automático por defecto, o a mano desde la pausa.</p>
      <p><b>Maná real</b> (cada habilidad cuesta; Calidez y Meditación lo recuperan) y <b>cinturón</b> de 4 columnas: pociones de vida, maná y rejuvenecimiento que sueltan los monstruos; se beben solas (vida &lt; 35 %, maná &lt; 20 %) o tocándolas.</p>
      <p><b>Panel de Diablo II:</b> el ángel y el demonio con los globos de vida y maná, la barra de habilidades, el cinturón y la experiencia. Los cadáveres sirven: Explosión de Cadáver, Revivir y el Centinela de la Muerte.</p>
      <h3>Versión 0.12 · StarCraft: cierre y refinamiento</h3>
      <p><b>16 unidades nuevas de StarCraft:</b> Tanque de Asedio (con Modo Asedio), Espectro, Valquiria, Crucero de Batalla, Nave de Ciencia, Reina, Guardián, Devorador, Profanador, Portanaves (lanza enjambres de Interceptores), Atracador (escarabajos), Explorador, Árbitro y Arconte Oscuro, todas en HD, con retrato animado, voces en español y su skin Cartooned. Las grandes se desbloquean con minerales.</p>
      <p><b>Unidades aéreas de verdad:</b> en Warcraft y en StarCraft, todo lo que vuela (tú, tus invocaciones y los enemigos) cruza acantilados, agua y edificios; solo el borde del mapa las detiene. Los enemigos de tierra te esperan en el último punto pisable.</p>
      <p><b>Invocaciones con cabeza:</b> ya no van todas amontonadas al mismo enemigo. Se reparten los objetivos, las de distancia guardan su rango, las de cuerpo a cuerpo rodean, se separan entre sí, forman alrededor del héroe y vuelven si se alejan.</p>
      <p><b>Misiones de StarCraft:</b> solo atacan los jugadores enemigos de la misión (los rescatables y neutrales ya no), y cada mapa tiene a su héroe enemigo en la base con su misión «Derrota a…»: el Cazador Asesino, Duke, Tassadar, Fénix, la Reina de Espadas, Alan Schezar, Mengsk, Kukulza, Tom Kazansky, DuGalle y Artanis.</p>
      <p>El Arconte (y Tassadar en Arconte) ya mira hacia donde se mueve: antes se veía siempre en la misma dirección.</p>
      <h3>Versión 0.11 · StarCraft Remastered</h3>
      <p><b>Sonido (0.9):</b> los 23 temas originales de StarCraft en el menú, cada mapa, los jefes y las pantallas de victoria y derrota de tu raza. Todas las voces de unidades y héroes en español latino del Remastered, y las cinemáticas de destino con los diálogos reales de la campaña (Mengsk abandonando a Kerrigan en Tarsonis, Aldaris acusando a Tassadar, el Adjutor en Mar Sara…).</p>
      <p><b>Gráficos HD (0.10):</b> todos los personajes, enemigos, jefes y efectos de StarCraft con los sprites HD del Remastered (el doble de detalle); los 11 mapas con el terreno HD y sus edificios y decorados; retratos HD animados en Preparar y en las cinemáticas.</p>
      <p><b>StarCraft más vivo (0.11):</b> las tropas y bases enemigas de cada misión ya no son decorado: los grupos duermen hasta que te acercas, los edificios se destruyen y los búnkeres, cañones de fotones, colonias hundidas y torretas disparan. Campos de minerales para extraer, géiseres de vespeno que recargan tu definitiva, balizas que dan poder, misiones secundarias en cada mapa y la tienda de la <b>Liga Kel-Moriana</b> (botiquines, estimulantes, Obuses U-238, Amuleto Khaydarin, minas araña, Baliza Nuclear, mercenarios y objetos especiales como el Cristal Khalis o el Artefacto Xel'Naga).</p>
      <p>Dos misiones nuevas: <b>La Instalación Jacobs</b> (recupera los discos de datos) y <b>Omega: El Último Asalto</b>, la batalla final de la Guerra del Brood.</p>
      <p><b>Skins Cartooned:</b> la versión caricatura de Carbot Animations para los 41 personajes y formas de StarCraft. Se compran con minerales en Preparar (Aspecto) y funcionan en cualquier mapa, también cruzando franquicias.</p>
      <h3>Versión 0.8.1 · Roster completo</h3>
      <p>En Preparar están todos los personajes de todas las franquicias a la vez, con filtros (Todos, Warcraft, StarCraft · Unidades, Héroes, Desbloqueados · raza). Cualquiera juega en cualquier mapa: los de Warcraft III en StarCraft y al revés, sin tener que activar nada.</p>
      <h3>Versión 0.8 · El mundo de Warcraft III cobra vida</h3>
      <p>Las criaturas que los mapas originales traían colocadas ya no son decorado: los <b>campamentos</b> (centauros, trols, gnolls, ogros, dragones…) duermen en su sitio (zzz) hasta que te acercas o les pegas, y si huyes vuelven a casa. Cada campamento limpio suelta oro y, si es grande, un cofre. Los <b>héroes enemigos</b> del mapa (Jaina, Antonidas, los Señores del Terror, Kel'Thuzad…) defienden su base.</p>
      <p>Los <b>edificios enemigos</b> se pueden destruir: las torres te disparan y los cuarteles y guaridas sacan tropas mientras estés cerca. Al caer desaparecen del mapa y dejan paso.</p>
      <p><b>Tiendas</b> con los objetos reales de Warcraft III, pagados con el oro de la partida: Mercado Goblin (pociones, pergaminos, Garras de Ataque, Anillo de Protección, Botas de Velocidad, Máscara de Sobi…), Laboratorio Goblin (Zapadores y Minas), Cámara Arcana (orbes) y Campamento de mercenarios. Si el mapa no tiene mercado, un mercader goblin ambulante te espera cerca del inicio. También funcionan las <b>fuentes</b> de vida y de maná, las <b>minas de oro</b>, los <b>Círculos de Poder</b>, las tiendas de campaña que se pueden saquear, las jaulas de prisioneros y las reliquias escondidas.</p>
      <p><b>Misiones secundarias</b> en cada mapa, con avisos de progreso: «Mata 30 centauros», «Destruye 8 edificios enemigos», «Limpia 5 campamentos», «Derrota a Antonidas», «Encuentra Frostmourne»… Dan oro y un cofre, y en total desbloquean <b>objetos especiales</b> en las tiendas: Yelmo de Valor, Corona de los Reyes, Capa de Llamas, Piedra Lunar, Ankh de Reencarnación y el Corazón de Searinox.</p>
      <p>Además: sprites sin trozos sueltos (adiós a las púas oscuras de la Cazadora y la sangre gigante), pasos al ritmo real del movimiento, giros suaves y golpes que se ven también caminando; balance de daño de todos los personajes (Fase 4); y el actualizador descarga el contenido en paquetes grandes y en paralelo (mucho más rápido).</p>
      <h3>Versión 0.7 · StarCraft</h3>
      <p>Llega <b>StarCraft: Brood War</b>. En el menú eliges la franquicia (Warcraft, StarCraft o Diablo, este próximamente): cada una tiene su interfaz, su moneda (oro o minerales), sus mapas y sus desbloqueos. Con el <b>Cruce de franquicias</b> (en Preparar) puedes llevar a cualquier personaje a cualquier mapa.</p>
      <p>32 personajes de StarCraft con los sprites, voces en español, íconos y retratos animados originales: 18 unidades (Soldado, Murciélago de Fuego, Médico, Buitre, Fantasma, Goliat, Zergling, Hidralisco, Ultralisco, Mutalisco, Merodeador, Terran Infestado, Fanático, Dragón, Alto Templario, Templario Tétrico, Arconte y Corsario) y héroes: Raynor, Kerrigan, Stukov, Fénix, Tassadar, Zeratul, Aldaris, Artanis y Raszagal. Vence a Duke, Duran, DuGalle, Mengsk, el Cazador Asesino, el Torrasque y Kukulza para jugar con ellos.</p>
      <p>Destinos con cinemática: Raynor vuelve a su buitre; Kerrigan sigue siendo Fantasma o se convierte en la Reina de Espadas; Fénix renace como Dragón; Tassadar se funde en Arconte o domina la Energía Tétrica; Stukov es infestado y Duran muestra su verdadera cara.</p>
      <p>9 mapas de misión sacados de la campaña original, con su terreno, edificios y colisiones exactas: Mar Sara, Antiga Prime (destruye los emisores), Tarsonis (llega a la evacuación), Char (protege la crisálida), Aiur, Shakuras (recoge los cristales), Braxis (escolta al científico), Korhal y la Caída de la Supermente. 27 jefes, de El Devorador a la Supermente.</p>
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
      <p>Warcraft III, StarCraft: Brood War y sus personajes son de Blizzard Entertainment. Proyecto de fans para uso personal, sin fines de lucro.</p>`;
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
  for (const id of ['op-sfx', 'op-mus', 'op-volsfx', 'op-volmus', 'op-num', 'op-autoult', 'op-autoaprender', 'op-vib', 'op-joy', 'op-cine', 'op-sombras', 'op-zoom', 'op-fps']) $(id).onchange = guardarOpciones;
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
  // (0.13.3) Auto aprender (las tres franquicias) con su estado bien visible, y el editor de HUD
  function pintarAuto() {
    const b = $('pausa-auto'); if (!b) return;
    const on = !!AJ.autoAprender;
    b.classList.toggle('on', on); b.innerHTML = on ? '✔ Auto aprender: <b>ACTIVADO</b>' : '✖ Auto aprender: <b>DESACTIVADO</b>';
  }
  $('pausa-auto').onclick = () => { AJ.autoAprender = !AJ.autoAprender; guardarAjustes(); AUDIO.sfx('clic'); pintarAuto(); anunciar('Auto aprender', AJ.autoAprender ? 'Activado: las mejoras y los puntos se eligen solos' : 'Desactivado: eliges tú al subir de nivel'); };
  $('pausa-hud').onclick = () => { AUDIO.sfx('clic'); HUDE.entrar(); };
  $('pausa-op').onclick = () => { $('pausa').style.display = 'none'; opciones('pausa'); };
  $('pausa-salir').onclick = () => { cerrarModal('pausa'); terminar(false); };
  $('pausa-guardar').onclick = () => PARTIDA.guardarYSalir();   // (0.22)
  $('btn-continuar').onclick = () => PARTIDA.continuar();
  $('cofre-ok').onclick = () => cerrarModal('cofre');
  $('tienda-ok').onclick = () => cerrarModal('tienda');
  $('btn-tienda').onclick = () => abrirTienda();
  $('fin-otra').onclick = () => { $('fin').style.display = 'none'; const m = G.mapaIdx, pj = G.pj, mo = G.modo; nuevaPartida(pj, m, mo); pantalla(null); };
  $('fin-menu').onclick = menu;
  $('btn-ro').onclick = () => { AUDIO.init(); AUDIO.sfx('clic'); AUDIO.musicaPara(); location.href = 'ro/index.html'; };   // (0.24) Ragnarok Survivor completo
  $('vic-fin').onclick = () => { cerrarModal('victoria'); terminar(true); };
  $('vic-seguir').onclick = () => { cerrarModal('victoria'); G.extra = true; UI.anunciar('Sigue la batalla', 'Los enemigos se hacen más fuertes…'); };

  return { modal, cerrarModal, botonTienda, abrirTienda, tema, pantalla, anunciar, menu, mostrarSubida, mostrarDestino, mostrarCofre, botonPausa, finPartida, aplicarFps, preparar, mostrarVictoria };
})();
