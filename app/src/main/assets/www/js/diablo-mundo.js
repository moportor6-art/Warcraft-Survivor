'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  SANTUARIO (0.14): actos I y II de Diablo II
//  Mapas horneados de los DS1/DT1 originales (js/diablo-mapas-datos.js), monstruos con sus sprites,
//  sonidos y música reales (js/diablo-audio-datos.js). Las clases se desbloquean venciendo a los jefes de misión.
// ═══════════════════════════════════════════════════════════════════════════
FRANQ.diablo.proximamente = false;
RAZAS.santuario = RAZAS.santuario || { n: 'Santuario', c: '#d04030', fq: 'diablo' };

// la Condesa usa el modelo de la Acechadora Oscura (en el original es la misma con otra paleta)
if (SPRITES_META.d2_acechador) SPRITES_META.d2_condesa = SPRITES_META.d2_acechador;

// ─── Monstruos ───
Object.assign(EN, {
  d2_zombi:         { n: 'Muerto Hambriento', vida: 22, vel: 48, dano: 8, r: 11, xp: 1, look: 'd2_zombi' },
  d2_caido:         { n: 'Caído', vida: 12, vel: 96, dano: 5, r: 9, xp: 1, look: 'd2_caido' },
  d2_chaman:        { n: 'Chamán Caído', vida: 18, vel: 70, dano: 5, r: 9, xp: 2, look: 'd2_chaman', dispara: { cd: 2.8, vel: 250, dano: 9, dist: 250, c: '#ff8040' } },
  d2_esqueleto:     { n: 'Esqueleto', vida: 20, vel: 74, dano: 7, r: 10, xp: 1, look: 'd2_esqueleto' },
  d2_esq_arquero:   { n: 'Arquero Esqueleto', vida: 16, vel: 70, dano: 6, r: 10, xp: 2, look: 'd2_esq_arquero', dispara: { cd: 2.4, vel: 380, dano: 7, dist: 280, c: '#e0d0a0' } },
  d2_fantasma:      { n: 'Fantasma', vida: 30, vel: 100, dano: 9, r: 10, xp: 2, look: 'd2_fantasma', filtro: 'opacity(0.8)' },
  d2_acechador:     { n: 'Acechadora Oscura', vida: 34, vel: 92, dano: 10, r: 10, xp: 2, look: 'd2_acechador' },
  d2_murcielago:    { n: 'Murciélago Lúgubre', vida: 14, vel: 140, dano: 6, r: 8, xp: 1, look: 'd2_murcielago', vuela: true },
  d2_espinoso:      { n: 'Demonio Espinoso', vida: 26, vel: 100, dano: 8, r: 9, xp: 2, look: 'd2_espinoso', dispara: { cd: 2.6, vel: 340, dano: 8, dist: 220, c: '#d0c090' } },
  d2_momia:         { n: 'Momia Seca', vida: 64, vel: 50, dano: 14, r: 12, xp: 3, look: 'd2_momia', pesado: true },
  d2_desenvolvedor: { n: 'Desenvolvedor', vida: 95, vel: 60, dano: 18, r: 13, xp: 4, look: 'd2_desenvolvedor', pesado: true },
  d2_vibora:        { n: 'Víbora de las Tumbas', vida: 52, vel: 86, dano: 14, r: 12, xp: 3, look: 'd2_vibora' },
  d2_escarabajo:    { n: 'Escarabajo de Arena', vida: 70, vel: 80, dano: 15, r: 12, xp: 3, look: 'd2_escarabajo', dispara: { cd: 3, vel: 300, dano: 12, dist: 200, c: '#a0c0ff' } },
  d2_saltador:      { n: 'Saltador de Arena', vida: 40, vel: 140, dano: 12, r: 10, xp: 2, look: 'd2_saltador' },
});
Object.assign(FX_ENEMIGO, { d2_chaman: 'm2_bola_fuego', d2_esq_arquero: 'm2_flecha', d2_espinoso: 'm2_daga', d2_escarabajo: 'm2_rayo' });

// ─── Jefes (los únicos de cada zona y el jefe de misión al final) ───
const TINTE = { fuego: 'sepia(1) saturate(5) hue-rotate(-25deg)', hielo: 'hue-rotate(180deg) saturate(1.6)', rayo: 'sepia(1) saturate(4) hue-rotate(10deg) brightness(1.2)', veneno: 'hue-rotate(80deg) saturate(1.8)', sombra: 'brightness(0.6) saturate(1.4)', sangre: 'sepia(0.6) saturate(4) hue-rotate(-40deg)' };
Object.assign(JEFES, {
  // Acto I
  bishibosh:       { n: 'Bishibosh', vida: 1600, vel: 80, dano: 18, r: 14, look: 'd2_chaman', tam: 1.5, tamS: 1.5, filtro: TINTE.fuego, pat: ['anillo', 'invocar'], invoca: 'd2_caido' },
  cadaverfuego:    { n: 'Cadaverfuego', vida: 3200, vel: 60, dano: 26, r: 18, look: 'd2_zombi', tam: 1.6, tamS: 1.5, filtro: TINTE.veneno, pat: ['pisoton', 'invocar', 'lluvia'], invoca: 'd2_zombi' },
  cuervo_sangre:   { n: 'Cuervo Sangriento', vida: 6000, vel: 95, dano: 30, r: 16, look: 'd2_cuervo_sangre', tam: 1.3, tamS: 1.3, pat: ['lluvia', 'anillo', 'invocar'], invoca: 'd2_zombi', final: true },
  rakanishu:       { n: 'Rakanishu', vida: 1900, vel: 110, dano: 20, r: 12, look: 'd2_caido', tam: 1.6, tamS: 1.6, filtro: TINTE.rayo, pat: ['embestida', 'anillo', 'invocar'], invoca: 'd2_caido' },
  cuervo_frio:     { n: 'Cuervo Gélido', vida: 3800, vel: 95, dano: 26, r: 14, look: 'd2_cuervo_sangre', tam: 1.3, tamS: 1.3, filtro: TINTE.hielo, pat: ['lluvia', 'anillo'] },
  condesa:         { n: 'La Condesa', vida: 8000, vel: 90, dano: 32, r: 16, look: 'd2_condesa', tam: 1.3, tamS: 1.35, filtro: TINTE.sangre, pat: ['anillo', 'embestida', 'lluvia', 'invocar'], invoca: 'd2_fantasma', final: true },
  rompehuesos:     { n: 'Rompehuesos', vida: 2400, vel: 85, dano: 24, r: 14, look: 'd2_esqueleto', tam: 1.6, tamS: 1.5, filtro: TINTE.sombra, pat: ['embestida', 'invocar', 'pisoton'], invoca: 'd2_esqueleto' },
  ceniza_hueso:    { n: 'Ceniza de Hueso', vida: 4600, vel: 70, dano: 30, r: 14, look: 'd2_esq_arquero', tam: 1.5, tamS: 1.5, filtro: TINTE.fuego, pat: ['anillo', 'lluvia', 'invocar'], invoca: 'd2_esq_arquero' },
  andariel:        { n: 'Andariel, Doncella de la Angustia', vida: 11000, vel: 95, dano: 38, r: 22, look: 'd2_andariel', tam: 1.25, tamS: 1.25, pat: ['anillo', 'embestida', 'lluvia', 'anillo'], final: true },
  // Acto II
  ser_rastrero:    { n: 'Ser Rastrero', vida: 3000, vel: 60, dano: 26, r: 16, look: 'd2_momia', tam: 1.5, tamS: 1.5, filtro: TINTE.veneno, pat: ['pisoton', 'invocar', 'lluvia'], invoca: 'd2_momia' },
  piel_colmillo:   { n: 'Piel de Colmillo', vida: 5500, vel: 95, dano: 32, r: 16, look: 'd2_vibora', tam: 1.5, tamS: 1.4, filtro: TINTE.rayo, pat: ['embestida', 'anillo', 'lluvia'] },
  radament:        { n: 'Radament', vida: 14000, vel: 80, dano: 42, r: 20, look: 'd2_radament', tam: 1.25, tamS: 1.3, pat: ['invocar', 'anillo', 'lluvia', 'embestida'], invoca: 'd2_momia', final: true },
  escarabajo_rev:  { n: 'Escarabajo Reventón', vida: 4000, vel: 90, dano: 30, r: 16, look: 'd2_escarabajo', tam: 1.6, tamS: 1.5, filtro: TINTE.rayo, pat: ['anillo', 'embestida', 'invocar'], invoca: 'd2_escarabajo' },
  kaa:             { n: 'Antiguo Kaa el Desalmado', vida: 7500, vel: 70, dano: 38, r: 18, look: 'd2_desenvolvedor', tam: 1.5, tamS: 1.45, filtro: TINTE.sombra, pat: ['lluvia', 'invocar', 'pisoton'], invoca: 'd2_momia' },
  duriel:          { n: 'Duriel, Señor del Dolor', vida: 18000, vel: 105, dano: 52, r: 26, look: 'd2_duriel', tam: 1.15, tamS: 1.2, pat: ['embestida', 'pisoton', 'embestida', 'anillo'], final: true },
  // Actos III–V (0.15): ya se nombran porque desbloquean clases
  concilio:        { n: 'El Alto Concilio de Zakarum', vida: 22000, vel: 90, dano: 56, r: 18, look: 'd2_acechador', tam: 1.4, pat: ['anillo'] },
  mefisto:         { n: 'Mefisto, Señor del Odio', vida: 26000, vel: 90, dano: 60, r: 22, look: 'd2_acechador', tam: 1.4, pat: ['anillo'] },
  antiguos:        { n: 'Los Antiguos', vida: 30000, vel: 90, dano: 64, r: 22, look: 'd2_acechador', tam: 1.4, pat: ['anillo'] },
});

// ─── Mapas: actos I y II ───
const MAPAS_D2 = [
  { id: 'cementerio', fq: 'diablo', n: 'Acto I: El Cementerio', dif: 'Fácil', mult: 1, c: '#5a6a3a', suelo: ['#3a4030', '#444a36', '#34392a'], deco: [], acto: 1,
    d: 'Cuervo Sangriento, antes capitana de las arpías, ha levantado a los muertos del cementerio de las Hermanas.',
    oleadas: [[0, ['d2_zombi', 'd2_caido']], [2, ['d2_zombi', 'd2_caido', 'd2_chaman']], [4, ['d2_zombi', 'd2_esqueleto', 'd2_esq_arquero']], [7, ['d2_fantasma', 'd2_zombi', 'd2_esq_arquero']], [10, ['d2_fantasma', 'd2_acechador', 'd2_esqueleto', 'd2_zombi']], [13, ['d2_fantasma', 'd2_acechador', 'd2_chaman', 'd2_esq_arquero']]],
    jefes: [[5, 'bishibosh'], [10, 'cadaverfuego'], [15, 'cuervo_sangre']] },
  { id: 'torre', fq: 'diablo', n: 'Acto I: La Torre Olvidada', dif: 'Fácil +', mult: 1.2, c: '#6a4a3a', suelo: ['#3a3030', '#443636', '#342a2a'], deco: [], acto: 1,
    d: 'En la cripta bajo la torre, la Condesa sigue bañándose en la sangre de sus víctimas.',
    oleadas: [[0, ['d2_caido', 'd2_murcielago']], [2, ['d2_caido', 'd2_chaman', 'd2_acechador']], [4, ['d2_acechador', 'd2_esq_arquero', 'd2_murcielago']], [7, ['d2_fantasma', 'd2_acechador', 'd2_chaman']], [10, ['d2_fantasma', 'd2_acechador', 'd2_esqueleto', 'd2_murcielago']], [13, ['d2_fantasma', 'd2_acechador', 'd2_esq_arquero', 'd2_esqueleto']]],
    jefes: [[5, 'rakanishu'], [10, 'cuervo_frio'], [15, 'condesa']] },
  { id: 'catacumbas', fq: 'diablo', n: 'Acto I: Las Catacumbas', dif: 'Normal', mult: 1.45, c: '#6a3a3a', suelo: ['#3a2a2a', '#443030', '#342424'], deco: [], acto: 1,
    d: 'Andariel, la Doncella de la Angustia, ha corrompido el Monasterio de las Hermanas del Ojo Ciego.',
    oleadas: [[0, ['d2_acechador', 'd2_murcielago']], [2, ['d2_acechador', 'd2_caido', 'd2_chaman']], [4, ['d2_fantasma', 'd2_esqueleto', 'd2_acechador']], [7, ['d2_fantasma', 'd2_acechador', 'd2_esq_arquero', 'd2_chaman']], [10, ['d2_fantasma', 'd2_acechador', 'd2_esqueleto', 'd2_esq_arquero']], [13, ['d2_acechador', 'd2_fantasma', 'd2_chaman', 'd2_esq_arquero', 'd2_murcielago']]],
    jefes: [[5, 'rompehuesos'], [10, 'ceniza_hueso'], [15, 'andariel']] },
  { id: 'alcantarillas', fq: 'diablo', n: 'Acto II: Las Alcantarillas de Lut Gholein', dif: 'Normal +', mult: 1.7, c: '#4a5a4a', suelo: ['#303830', '#364036', '#2a322a'], deco: [], acto: 2,
    d: 'Radament, el sirviente de los Horadrim corrompido, resucita a los muertos bajo la ciudad.',
    oleadas: [[0, ['d2_espinoso', 'd2_esqueleto']], [2, ['d2_espinoso', 'd2_momia', 'd2_esq_arquero']], [4, ['d2_momia', 'd2_esqueleto', 'd2_espinoso', 'd2_murcielago']], [7, ['d2_momia', 'd2_vibora', 'd2_esq_arquero']], [10, ['d2_momia', 'd2_vibora', 'd2_espinoso', 'd2_desenvolvedor']], [13, ['d2_desenvolvedor', 'd2_vibora', 'd2_momia', 'd2_esq_arquero']]],
    jefes: [[5, 'ser_rastrero'], [10, 'piel_colmillo'], [15, 'radament']] },
  { id: 'tumba', fq: 'diablo', n: 'Acto II: La Tumba de Tal Rasha', dif: 'Difícil', mult: 2, c: '#8a6a3a', suelo: ['#4a3a28', '#544030', '#403224'], deco: [], acto: 2,
    d: 'Duriel, el Señor del Dolor, guarda la cámara donde Tal Rasha encerró a Baal.',
    oleadas: [[0, ['d2_vibora', 'd2_saltador']], [2, ['d2_vibora', 'd2_escarabajo', 'd2_momia']], [4, ['d2_escarabajo', 'd2_saltador', 'd2_desenvolvedor']], [7, ['d2_desenvolvedor', 'd2_vibora', 'd2_escarabajo', 'd2_saltador']], [10, ['d2_desenvolvedor', 'd2_escarabajo', 'd2_vibora', 'd2_momia']], [13, ['d2_desenvolvedor', 'd2_vibora', 'd2_escarabajo', 'd2_saltador', 'd2_momia']]],
    jefes: [[5, 'escarabajo_rev'], [10, 'kaa'], [15, 'duriel']] },
];
MAPAS.push(...MAPAS_D2);
{ const n = {}; for (const m of MAPAS) m.orden = n[m.fq] = (n[m.fq] ?? -1) + 1; }

// ─── Clases: la Hechicera y el Bárbaro libres; las otras cinco, por misión ───
Object.assign(PJ.d2_amazona, { vence: 'cuervo_sangre' });
Object.assign(PJ.d2_nigromante, { vence: 'radament' });
Object.assign(PJ.d2_asesina, { vence: 'concilio' });
Object.assign(PJ.d2_paladin, { vence: 'mefisto' });
Object.assign(PJ.d2_druida, { vence: 'antiguos' });

// ─── Misiones: vídeo del acto, diálogo al entrar y al vencer al jefe (voz y texto originales en español) ───
const D2MISION = (() => {
  const VIDEO_ACTO = { 1: 'd2intro', 2: 'act02start' };
  let dlg = null;   // diálogo en curso
  const $ = id => document.getElementById(id);
  function crear() {
    if ($('d2dlg')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div id="d2dlg" class="d2dlg" style="display:none"><div class="d2dlg-caja"><canvas id="d2dlg-npc" width="160" height="200"></canvas>
        <div class="d2dlg-der"><div id="d2dlg-n" class="d2dlg-n"></div><div class="d2dlg-ventana"><div id="d2dlg-t" class="d2dlg-t"></div></div></div>
        <button id="d2dlg-saltar" class="d2dlg-btn">Continuar ▸</button></div></div>
      <div id="d2vid" class="d2vid" style="display:none"><video id="d2vid-v" playsinline preload="auto"></video><button id="d2vid-saltar" class="d2dlg-btn">Saltar ▸</button></div>`);
    $('d2dlg-saltar').onclick = () => cerrar();
    $('d2vid-saltar').onclick = () => finVideo();
    $('d2vid-v').onended = () => finVideo();
  }
  function pausar(si, id) { if (G) { G.pausa = si; G.modal = si ? id : null; } if (typeof ENTRADA !== 'undefined' && si) ENTRADA.soltar(); }
  // ── vídeo ──
  let finV = null;
  function video(nombre, alTerminar) {
    crear();
    const v = $('d2vid-v'); finV = alTerminar;
    $('d2vid').style.display = 'flex'; pausar(true, 'd2vid'); AUDIO.silencio(true);
    v.src = 'assets/cine/d2/' + nombre + '.webm'; v.muted = !AJ.sfx; v.currentTime = 0;
    v.play().catch(() => finVideo());
  }
  function finVideo() {
    const v = $('d2vid-v'); try { v.pause(); } catch (e) { /* nada */ } v.removeAttribute('src'); v.load();
    $('d2vid').style.display = 'none'; AUDIO.silencio(false); pausar(false);
    const f = finV; finV = null; f && f();
  }
  // ── diálogo ──
  function dialogo(id, alTerminar) {
    const d = typeof D2_DIALOGOS !== 'undefined' && D2_DIALOGOS[id];
    if (!d) { alTerminar && alTerminar(); return; }
    crear();
    $('d2dlg-n').textContent = d.n;
    $('d2dlg-t').innerHTML = d.t.map(p => '<p>' + p + '</p>').join('');
    $('d2dlg-t').style.transform = 'translateY(0)';
    $('d2dlg-npc').style.display = d.look ? '' : 'none';
    if (d.look) ARTE.precargar([d.look]);
    $('d2dlg').style.display = 'flex'; pausar(true, 'd2dlg'); AUDIO.musicaBaja(true);
    dlg = { d, t0: performance.now(), fin: alTerminar, voz: false };
    dlg.voz = AUDIO.dialogo(d.voz, () => { if (dlg && dlg.d === d) dlg.acabo = true; });
    requestAnimationFrame(paso);
  }
  function paso(ahora) {
    if (!dlg) return;
    const d = dlg.d, t = (ahora - dlg.t0) / 1000;
    // el texto sube despacio, al ritmo de la voz, como en el original
    const caja = $('d2dlg-t'), ven = caja.parentElement, sobra = Math.max(0, caja.scrollHeight - ven.clientHeight);
    const k = Math.min(1, Math.max(0, (t - 2) / Math.max(1, d.dur - 5)));
    caja.style.transform = 'translateY(' + (-sobra * k) + 'px)';
    const c = $('d2dlg-npc');
    if (d.look && c.style.display !== 'none') {
      const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
      ARTE.sprite(x, d.look, 'stand', t, Math.PI * 0.6, c.width / 2, c.height * 0.9, 3.2, { sinCruce: true });
    }
    $('d2dlg-saltar').textContent = (dlg.acabo || (!dlg.voz && t > d.dur)) ? 'Continuar ▸' : 'Saltar ▸';
    requestAnimationFrame(paso);
  }
  function cerrar() {
    if (!dlg) return;
    const f = dlg.fin; dlg = null;
    AUDIO.dialogoPara(); AUDIO.musicaBaja(false);
    $('d2dlg').style.display = 'none'; pausar(false);
    f && f();
  }
  // ── enganches con la partida ──
  function alEmpezar() {
    if (!G || G.mapa.fq !== 'diablo' || G.modo === 'sheeptag' || AJ.cine === false) return;
    PERFIL.d2vistos = PERFIL.d2vistos || {};
    const m = G.mapa, vid = VIDEO_ACTO[m.acto];
    const ini = () => { if (!PERFIL.d2vistos[m.id]) { PERFIL.d2vistos[m.id] = 1; guardarPerfil(); setTimeout(() => G && G.mapa === m && dialogo(m.id + '_ini'), 400); } };
    if (vid && !PERFIL.d2vistos['video_' + vid]) { PERFIL.d2vistos['video_' + vid] = 1; guardarPerfil(); setTimeout(() => G && G.mapa === m && video(vid, ini), 300); }
    else ini();
  }
  function alVencerJefe(e) {
    if (!G || G.mapa.fq !== 'diablo' || !e.final || AJ.cine === false) return;
    setTimeout(() => G && dialogo(G.mapa.id + '_fin'), 1200);
  }
  return { dialogo, video, alEmpezar, alVencerJefe, get activo() { return !!dlg; } };
})();
{
  const np = nuevaPartida;
  nuevaPartida = function (...a) { const r = np.apply(this, a); D2MISION.alEmpezar(); return r; };
  const jm = jefeMuerto;
  jefeMuerto = function (e) { const r = jm.apply(this, arguments); D2MISION.alVencerJefe(e); return r; };
}
