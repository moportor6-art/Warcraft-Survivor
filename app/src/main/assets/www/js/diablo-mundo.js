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
Object.assign(EN, {
  // (0.15) actos III–V
  d2_fetiche:       { n: 'Fetiche', vida: 30, vel: 120, dano: 12, r: 8, xp: 2, look: 'd2_fetiche' },
  d2_zelote:        { n: 'Celota', vida: 80, vel: 90, dano: 20, r: 11, xp: 3, look: 'd2_zelote' },
  d2_hierofante:    { n: 'Hierofante', vida: 70, vel: 80, dano: 16, r: 11, xp: 3, look: 'd2_hierofante', dispara: { cd: 2.6, vel: 320, dano: 18, dist: 260, c: '#a0c0ff' } },
  d2_consejero:     { n: 'Miembro del Consejo', vida: 160, vel: 75, dano: 24, r: 12, xp: 6, look: 'd2_consejero', dispara: { cd: 3, vel: 300, dano: 24, dist: 280, c: '#ff9040' } },
  d2_senor_sangre:  { n: 'Señor Sangriento', vida: 140, vel: 85, dano: 26, r: 12, xp: 5, look: 'd2_senor_sangre', dispara: { cd: 3.2, vel: 280, dano: 22, dist: 240, c: '#ff5030' } },
  d2_caballero:     { n: 'Caballero de la Fatalidad', vida: 150, vel: 85, dano: 28, r: 12, xp: 5, look: 'd2_caballero' },
  d2_caballero_olv: { n: 'Caballero del Olvido', vida: 170, vel: 80, dano: 26, r: 12, xp: 6, look: 'd2_caballero', filtro: 'hue-rotate(200deg) saturate(1.4)', dispara: { cd: 3, vel: 300, dano: 26, dist: 260, c: '#c080ff' } },
  d2_senor_veneno:  { n: 'Señor de la Ponzoña', vida: 260, vel: 90, dano: 34, r: 15, xp: 8, look: 'd2_senor_veneno', pesado: true },
  d2_senor_abismo:  { n: 'Señor del Abismo', vida: 240, vel: 90, dano: 32, r: 15, xp: 8, look: 'd2_senor_veneno', filtro: 'sepia(1) saturate(4) hue-rotate(-25deg)', pesado: true },
  d2_escupidor:     { n: 'Escupecadáveres', vida: 110, vel: 70, dano: 20, r: 13, xp: 4, look: 'd2_escupidor', dispara: { cd: 2.8, vel: 260, dano: 22, dist: 240, c: '#90c040' } },
  d2_horror:        { n: 'Horror Helado', vida: 260, vel: 75, dano: 36, r: 15, xp: 8, look: 'd2_horror', pesado: true },
  d2_sucubo:        { n: 'Súcubo', vida: 150, vel: 120, dano: 28, r: 11, xp: 5, look: 'd2_sucubo', vuela: true },
  d2_esbirro:       { n: 'Esclavo del Infierno', vida: 180, vel: 95, dano: 32, r: 13, xp: 6, look: 'd2_esbirro' },
  d2_horda:         { n: 'Horda Reanimada', vida: 220, vel: 70, dano: 36, r: 13, xp: 7, look: 'd2_horda' },
  d2_bestia:        { n: 'Bestia de Asedio', vida: 420, vel: 70, dano: 46, r: 20, xp: 12, look: 'd2_bestia', pesado: true },
  d2_supervisor:    { n: 'Gran Profeta', vida: 300, vel: 80, dano: 30, r: 15, xp: 10, look: 'd2_supervisor', dispara: { cd: 3, vel: 300, dano: 30, dist: 260, c: '#ffd060' } },
  d2_esbirro_baal:  { n: 'Esbirro de Destrucción', vida: 340, vel: 105, dano: 44, r: 15, xp: 11, look: 'd2_esbirro_baal' },
});
Object.assign(FX_ENEMIGO, { d2_hierofante: 'm2_hielo', d2_consejero: 'm2_bola_fuego', d2_senor_sangre: 'm2_bola_fuego', d2_caballero_olv: 'm2_orbe', d2_escupidor: 'm2_veneno', d2_supervisor: 'm2_estrella' });
Object.assign(FX_ENEMIGO, { d2_chaman: 'm2_bola_fuego', d2_esq_arquero: 'm2_flecha', d2_espinoso: 'm2_daga', d2_escarabajo: 'm2_rayo' });

// ─── Jefes (los únicos de cada zona y el jefe de misión al final) ───
const TINTE = { fuego: 'sepia(1) saturate(5) hue-rotate(-25deg)', hielo: 'hue-rotate(180deg) saturate(1.6)', rayo: 'sepia(1) saturate(4) hue-rotate(10deg) brightness(1.2)', veneno: 'hue-rotate(80deg) saturate(1.8)', sombra: 'brightness(0.6) saturate(1.4)', sangre: 'sepia(0.6) saturate(4) hue-rotate(-40deg)' };
Object.assign(JEFES, {
  // Acto I
  bishibosh:       { n: 'Bishibosh', vida: 1600, vel: 80, dano: 18, r: 14, look: 'd2_chaman', tam: 1.5, tamS: 1.5, filtro: TINTE.fuego, pat: ['anillo', 'invocar'], invoca: 'd2_caido' },
  cadaverfuego:    { n: 'Fuego de Cadáveres', vida: 3200, vel: 60, dano: 26, r: 18, look: 'd2_zombi', tam: 1.6, tamS: 1.5, filtro: TINTE.veneno, pat: ['pisoton', 'invocar', 'lluvia'], invoca: 'd2_zombi' },
  cuervo_sangre:   { n: 'Cuervo Sangriento', vida: 6000, vel: 95, dano: 30, r: 16, look: 'd2_cuervo_sangre', tam: 1.3, tamS: 1.3, pat: ['lluvia', 'anillo', 'invocar'], invoca: 'd2_zombi', final: true },
  rakanishu:       { n: 'Rakanishu', vida: 1900, vel: 110, dano: 20, r: 12, look: 'd2_caido', tam: 1.6, tamS: 1.6, filtro: TINTE.rayo, pat: ['embestida', 'anillo', 'invocar'], invoca: 'd2_caido' },
  cuervo_frio:     { n: 'Cuervo Frío', vida: 3800, vel: 95, dano: 26, r: 14, look: 'd2_cuervo_sangre', tam: 1.3, tamS: 1.3, filtro: TINTE.hielo, pat: ['lluvia', 'anillo'] },
  condesa:         { n: 'La Condesa', vida: 8000, vel: 90, dano: 32, r: 16, look: 'd2_condesa', tam: 1.3, tamS: 1.35, filtro: TINTE.sangre, pat: ['anillo', 'embestida', 'lluvia', 'invocar'], invoca: 'd2_fantasma', final: true },
  rompehuesos:     { n: 'Quebrantahuesos', vida: 2400, vel: 85, dano: 24, r: 14, look: 'd2_esqueleto', tam: 1.6, tamS: 1.5, filtro: TINTE.sombra, pat: ['embestida', 'invocar', 'pisoton'], invoca: 'd2_esqueleto' },
  ceniza_hueso:    { n: 'Ceniza de Hueso', vida: 4600, vel: 70, dano: 30, r: 14, look: 'd2_esq_arquero', tam: 1.5, tamS: 1.5, filtro: TINTE.fuego, pat: ['anillo', 'lluvia', 'invocar'], invoca: 'd2_esq_arquero' },
  andariel:        { n: 'Andariel, Doncella de la Angustia', vida: 11000, vel: 95, dano: 38, r: 22, look: 'd2_andariel', tam: 1.25, tamS: 1.25, pat: ['anillo', 'embestida', 'lluvia', 'anillo'], final: true },
  // Acto II
  ser_rastrero:    { n: 'Ser Rastrero', vida: 3000, vel: 60, dano: 26, r: 16, look: 'd2_momia', tam: 1.5, tamS: 1.5, filtro: TINTE.veneno, pat: ['pisoton', 'invocar', 'lluvia'], invoca: 'd2_momia' },
  piel_colmillo:   { n: 'Piel Dentada', vida: 5500, vel: 95, dano: 32, r: 16, look: 'd2_vibora', tam: 1.5, tamS: 1.4, filtro: TINTE.rayo, pat: ['embestida', 'anillo', 'lluvia'] },
  radament:        { n: 'Radament', vida: 14000, vel: 80, dano: 42, r: 20, look: 'd2_radament', tam: 1.25, tamS: 1.3, pat: ['invocar', 'anillo', 'lluvia', 'embestida'], invoca: 'd2_momia', final: true },
  escarabajo_rev:  { n: 'Gran Estallido', vida: 4000, vel: 90, dano: 30, r: 16, look: 'd2_escarabajo', tam: 1.6, tamS: 1.5, filtro: TINTE.rayo, pat: ['anillo', 'embestida', 'invocar'], invoca: 'd2_escarabajo' },
  kaa:             { n: 'El anciano Kaa, el Desalmado', vida: 7500, vel: 70, dano: 38, r: 18, look: 'd2_desenvolvedor', tam: 1.5, tamS: 1.45, filtro: TINTE.sombra, pat: ['lluvia', 'invocar', 'pisoton'], invoca: 'd2_momia' },
  duriel:          { n: 'Duriel, Señor del Dolor', vida: 18000, vel: 105, dano: 52, r: 26, look: 'd2_duriel', tam: 1.15, tamS: 1.2, pat: ['embestida', 'pisoton', 'embestida', 'anillo'], final: true },
  // ── Acto III ──
  endugu:          { n: 'Hechicero Curandero Endugu', vida: 8500, vel: 95, dano: 40, r: 12, look: 'd2_fetiche', tam: 1.8, tamS: 1.8, filtro: TINTE.fuego, pat: ['anillo', 'invocar', 'lluvia'], invoca: 'd2_fetiche' },
  bremm:           { n: 'Bremm, Puño de Chispas', vida: 15000, vel: 80, dano: 46, r: 16, look: 'd2_consejero', tam: 1.4, tamS: 1.4, filtro: TINTE.rayo, pat: ['anillo', 'lluvia', 'invocar'], invoca: 'd2_zelote' },
  // el Concilio: Ismail, Geleb y Toorc a la vez; la victoria llega al caer los tres
  concilio:        { n: 'Ismail, Mano Vil', vida: 11000, vel: 85, dano: 50, r: 16, look: 'd2_consejero', tam: 1.4, tamS: 1.4, filtro: TINTE.veneno, pat: ['anillo', 'lluvia', 'invocar'], invoca: 'd2_zelote', final: true, grupo: ['geleb', 'toorc'] },
  geleb:           { n: 'Geleb, Dedo Ardiente', vida: 11000, vel: 85, dano: 50, r: 16, look: 'd2_consejero', tam: 1.4, tamS: 1.4, filtro: TINTE.fuego, pat: ['lluvia', 'anillo'] },
  toorc:           { n: 'Toorc, Puño de Hielo', vida: 11000, vel: 85, dano: 50, r: 16, look: 'd2_consejero', tam: 1.4, tamS: 1.4, filtro: TINTE.hielo, pat: ['anillo', 'embestida'] },
  wyand:           { n: 'Wyand, el Vaciador', vida: 11000, vel: 85, dano: 46, r: 16, look: 'd2_consejero', tam: 1.4, tamS: 1.4, filtro: TINTE.sombra, pat: ['lluvia', 'invocar', 'anillo'], invoca: 'd2_senor_sangre' },
  maffer:          { n: 'Maffer, Mano de Dragón', vida: 19000, vel: 85, dano: 54, r: 16, look: 'd2_consejero', tam: 1.4, tamS: 1.4, filtro: TINTE.fuego, pat: ['anillo', 'lluvia', 'embestida'] },
  mefisto:         { n: 'Mefisto, Señor del Odio', vida: 34000, vel: 95, dano: 58, r: 22, look: 'd2_mefisto', tam: 1.2, tamS: 1.25, pat: ['anillo', 'lluvia', 'invocar', 'anillo'], invoca: 'd2_senor_sangre', final: true },
  // ── Acto IV ──
  campeon_fatal:   { n: 'Caballero de la Fatalidad (Campeón)', vida: 13000, vel: 95, dano: 50, r: 16, look: 'd2_caballero', tam: 1.6, tamS: 1.5, filtro: TINTE.sangre, pat: ['embestida', 'pisoton', 'invocar'], invoca: 'd2_caballero' },
  campeon_ponzona: { n: 'Señor de la Ponzoña (Campeón)', vida: 22000, vel: 90, dano: 58, r: 18, look: 'd2_senor_veneno', tam: 1.4, tamS: 1.35, filtro: TINTE.veneno, pat: ['anillo', 'embestida', 'lluvia'] },
  izual:           { n: 'Izual, el Ángel Caído', vida: 36000, vel: 110, dano: 64, r: 22, look: 'd2_izual', tam: 1.2, tamS: 1.25, pat: ['embestida', 'anillo', 'pisoton', 'lluvia'], final: true },
  infectador:      { n: 'Infectador de Almas', vida: 20000, vel: 105, dano: 58, r: 18, look: 'd2_senor_veneno', tam: 1.4, tamS: 1.35, filtro: TINTE.sangre, pat: ['embestida', 'anillo', 'invocar'], invoca: 'd2_senor_veneno' },
  de_seis:         { n: 'Señor De Seis', vida: 34000, vel: 95, dano: 64, r: 18, look: 'd2_caballero', tam: 1.5, tamS: 1.45, filtro: TINTE.sombra, pat: ['lluvia', 'invocar', 'anillo', 'pisoton'], invoca: 'd2_caballero' },
  diablo:          { n: 'Diablo, Señor del Terror', vida: 60000, vel: 105, dano: 72, r: 26, look: 'd2_diablo', tam: 1.15, tamS: 1.2, pat: ['anillo', 'embestida', 'lluvia', 'pisoton', 'anillo'], final: true },
  // ── Acto V ──
  heladostein:     { n: 'Heladostein', vida: 26000, vel: 90, dano: 60, r: 18, look: 'd2_horror', tam: 1.5, tamS: 1.45, filtro: TINTE.hielo, pat: ['pisoton', 'invocar', 'anillo'], invoca: 'd2_horror' },
  nihlathak:       { n: 'Nihlathak', vida: 42000, vel: 95, dano: 66, r: 16, look: 'd2_nihlathak', tam: 1.4, tamS: 1.4, pat: ['lluvia', 'invocar', 'anillo', 'anillo'], invoca: 'd2_horda' },
  // los Antiguos: Talic, Madawc y Korlic a la vez
  antiguos:        { n: 'Talic, el Defensor', vida: 30000, vel: 110, dano: 70, r: 20, look: 'd2_talic', tam: 1.25, tamS: 1.3, pat: ['embestida', 'pisoton', 'embestida'], final: true, grupo: ['madawc', 'korlic'] },
  madawc:          { n: 'Madawc, el Guardián', vida: 30000, vel: 100, dano: 66, r: 20, look: 'd2_madawc', tam: 1.25, tamS: 1.3, pat: ['lluvia', 'anillo'] },
  korlic:          { n: 'Korlic, el Protector', vida: 30000, vel: 100, dano: 74, r: 20, look: 'd2_korlic', tam: 1.25, tamS: 1.3, pat: ['embestida', 'pisoton'] },
  pindleskin:      { n: 'Pindleskin', vida: 40000, vel: 95, dano: 70, r: 16, look: 'd2_horda', tam: 1.6, tamS: 1.5, filtro: TINTE.sombra, pat: ['embestida', 'invocar', 'pisoton'], invoca: 'd2_horda' },
  destructor:      { n: 'Destructor Ruidoso', vida: 70000, vel: 90, dano: 80, r: 18, look: 'd2_horror', tam: 1.6, tamS: 1.5, filtro: TINTE.rayo, pat: ['anillo', 'lluvia', 'pisoton'] },
  baal:            { n: 'Baal, Señor de la Destrucción', vida: 120000, vel: 115, dano: 90, r: 26, look: 'd2_baal', tam: 1.15, tamS: 1.2, pat: ['anillo', 'lluvia', 'invocar', 'embestida', 'anillo'], invoca: 'd2_esbirro_baal', final: true },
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
  // ── 0.15: actos III, IV y V ──
  { id: 'travincal', fq: 'diablo', n: 'Acto III: Travincal', dif: 'Difícil +', mult: 2.35, c: '#4a6a3a', suelo: ['#303a28', '#36402c', '#2a3224'], deco: [], acto: 3,
    d: 'El Alto Concilio de Zakarum, corrompido por Mefisto, gobierna Kurast desde el templo de Travincal.',
    oleadas: [[0, ['d2_fetiche', 'd2_zelote']], [2, ['d2_zelote', 'd2_hierofante', 'd2_fetiche']], [4, ['d2_zelote', 'd2_hierofante', 'd2_fetiche']], [7, ['d2_zelote', 'd2_hierofante', 'd2_consejero']], [10, ['d2_zelote', 'd2_hierofante', 'd2_consejero', 'd2_fetiche']], [13, ['d2_zelote', 'd2_consejero', 'd2_hierofante']]],
    jefes: [[5, 'endugu'], [10, 'bremm'], [15, 'concilio']] },
  { id: 'durance', fq: 'diablo', n: 'Acto III: La Durance del Odio', dif: 'Pesadilla', mult: 2.7, c: '#5a3a3a', suelo: ['#302828', '#362c2c', '#2a2222'], deco: [], acto: 3,
    d: 'En lo más hondo de la Durance, Mefisto, el Señor del Odio, espera a sus hermanos rodeado de un foso de sangre.',
    oleadas: [[0, ['d2_senor_sangre', 'd2_fantasma']], [2, ['d2_senor_sangre', 'd2_zelote', 'd2_fantasma']], [4, ['d2_senor_sangre', 'd2_hierofante', 'd2_fetiche']], [7, ['d2_senor_sangre', 'd2_consejero', 'd2_fantasma']], [10, ['d2_senor_sangre', 'd2_consejero', 'd2_zelote']], [13, ['d2_senor_sangre', 'd2_consejero', 'd2_hierofante', 'd2_fantasma']]],
    jefes: [[5, 'wyand'], [10, 'maffer'], [15, 'mefisto']] },
  { id: 'llanuras', fq: 'diablo', n: 'Acto IV: Las Llanuras de la Desesperación', dif: 'Pesadilla +', mult: 3.1, c: '#6a4a3a', suelo: ['#3a3028', '#40342c', '#342a24'], deco: [], acto: 4,
    d: 'Izual, el ángel que traicionó a los suyos, vaga por las llanuras del Infierno encerrado en un cuerpo de demonio.',
    oleadas: [[0, ['d2_caballero', 'd2_escupidor']], [2, ['d2_caballero', 'd2_escupidor', 'd2_senor_abismo']], [4, ['d2_caballero', 'd2_senor_veneno', 'd2_escupidor']], [7, ['d2_caballero', 'd2_senor_abismo', 'd2_senor_veneno']], [10, ['d2_caballero', 'd2_senor_veneno', 'd2_senor_abismo', 'd2_escupidor']], [13, ['d2_senor_veneno', 'd2_senor_abismo', 'd2_caballero']]],
    jefes: [[5, 'campeon_fatal'], [10, 'campeon_ponzona'], [15, 'izual']] },
  { id: 'santuario_caos', fq: 'diablo', n: 'Acto IV: El Santuario del Caos', dif: 'Infierno', mult: 3.6, c: '#8a3a20', suelo: ['#3a2018', '#40241c', '#341a14'], deco: [], acto: 4,
    d: 'Sobre un río de lava, el Señor del Terror aguarda en el corazón del Santuario del Caos.',
    oleadas: [[0, ['d2_caballero_olv', 'd2_caballero']], [2, ['d2_caballero_olv', 'd2_senor_veneno', 'd2_caballero']], [4, ['d2_senor_veneno', 'd2_senor_abismo', 'd2_caballero_olv']], [7, ['d2_senor_veneno', 'd2_caballero_olv', 'd2_escupidor', 'd2_caballero']], [10, ['d2_senor_veneno', 'd2_senor_abismo', 'd2_caballero_olv', 'd2_caballero']], [13, ['d2_senor_veneno', 'd2_senor_abismo', 'd2_caballero_olv']]],
    jefes: [[5, 'infectador'], [10, 'de_seis'], [15, 'diablo']] },
  { id: 'cumbre', fq: 'diablo', n: 'Acto V: La Cumbre del Arreat', dif: 'Infierno +', mult: 4.3, c: '#a0b0c0', suelo: ['#8a9098', '#949aa2', '#80868e'], deco: [], acto: 5,
    d: 'En la cima del monte Arreat, los espíritus de los Antiguos ponen a prueba a quien quiera entrar en la montaña sagrada.',
    oleadas: [[0, ['d2_esbirro', 'd2_sucubo']], [2, ['d2_esbirro', 'd2_horror', 'd2_sucubo']], [4, ['d2_horda', 'd2_horror', 'd2_esbirro']], [7, ['d2_bestia', 'd2_horda', 'd2_sucubo', 'd2_supervisor']], [10, ['d2_bestia', 'd2_horror', 'd2_supervisor', 'd2_esbirro']], [13, ['d2_bestia', 'd2_horda', 'd2_supervisor', 'd2_sucubo']]],
    jefes: [[5, 'heladostein'], [10, 'nihlathak'], [15, 'antiguos']] },
  { id: 'piedra', fq: 'diablo', n: 'Acto V: La Cámara de la Piedra del Mundo', dif: 'Apocalipsis', mult: 5.2, c: '#a02020', suelo: ['#401818', '#481c1c', '#3a1414'], deco: [], acto: 5,
    d: 'Baal, el Señor de la Destrucción, quiere corromper la Piedra del Mundo. Es el último de los Males Primordiales.',
    oleadas: [[0, ['d2_esbirro_baal', 'd2_esbirro']], [2, ['d2_esbirro_baal', 'd2_horda', 'd2_sucubo']], [4, ['d2_esbirro_baal', 'd2_horror', 'd2_supervisor']], [7, ['d2_esbirro_baal', 'd2_bestia', 'd2_horda', 'd2_sucubo']], [10, ['d2_esbirro_baal', 'd2_horror', 'd2_supervisor', 'd2_bestia']], [13, ['d2_esbirro_baal', 'd2_bestia', 'd2_horda', 'd2_supervisor', 'd2_horror']]],
    jefes: [[5, 'pindleskin'], [10, 'destructor'], [15, 'baal']] },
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
  const VIDEO_ACTO = { 1: 'd2intro', 2: 'act02start', 3: 'act03start', 4: 'act04start', 5: 'd2x_intro' };
  const VIDEO_FIN = { santuario_caos: 'act04end', piedra: 'd2x_out' };   // tras vencer a Diablo y a Baal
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
    const id = G.mapa.id, v = VIDEO_FIN[id];
    setTimeout(() => G && dialogo(id + '_fin', () => {
      if (!v || !G) return;
      PERFIL.d2vistos = PERFIL.d2vistos || {};
      if (!PERFIL.d2vistos['video_' + v]) { PERFIL.d2vistos['video_' + v] = 1; guardarPerfil(); video(v); }
    }), 1200);
  }
  return { dialogo, video, alEmpezar, alVencerJefe, get activo() { return !!dlg; } };
})();
{
  const np = nuevaPartida;
  nuevaPartida = function (...a) { const r = np.apply(this, a); D2MISION.alEmpezar(); return r; };
  // jefes en grupo (el Concilio, los Antiguos): salen juntos y la victoria llega cuando cae el último
  const gj = generarJefe;
  generarJefe = function (id) {
    const e = gj.apply(this, arguments), d = JEFES[id];
    if (e && d && d.grupo) {
      e.grupoId = id;
      d.grupo.forEach((otro, i) => {
        const o = gj.call(this, otro);
        if (!o) return;
        const a = (i + 1) * 2.1; o.x = e.x + Math.cos(a) * 90; o.y = e.y + Math.sin(a) * 60;
        if (MAPA.activo && !MAPA.alcanzable(o.x, o.y)) { o.x = e.x; o.y = e.y; }
        o.grupoId = id; o.final = false;
      });
      G.jefe = e;
      UI.anunciar(d.n.split(',')[0] + ' y los suyos', '¡Jefes finales!');
    }
    return e;
  };
  const jm = jefeMuerto;
  jefeMuerto = function (e) {
    if (e.grupoId) {
      const vivos = G.en.filter(o => o !== e && o.grupoId === e.grupoId && o.vida > 0);
      if (vivos.length) { e.final = false; if (G.jefe === e) G.jefe = vivos[0]; }
      else { e.final = true; e.jefe = e.grupoId; }
    }
    const r = jm.apply(this, arguments); D2MISION.alVencerJefe(e); return r;
  };
}
