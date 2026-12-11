'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  DATOS: habilidades, personajes (unidades y héroes), rutas de destino,
//  objetos, mejoras permanentes, enemigos y mapas.
//  Todo el juego lee de aquí: para agregar algo nuevo basta con una entrada.
// ═══════════════════════════════════════════════════════════════════════════

const RAZAS = {};   // las añade cada franquicia (datos-sc.js, diablo-clases.js)

// ─── Habilidades ───────────────────────────────────────────────────────────
// t (tipo): tajo · disparo · cadena · area · aura · nova · orbita · onda · invocar · torbellino ·
//           cura · escudo · buff · pasiva · tornado · encanto · transmutar
// Valores base a nivel 1. 'mas' suma por nivel; el daño sube 28 % por nivel y la recarga baja 6 % por nivel.
// lento: fracción de velocidad que quita · aturde: segundos · quema/veneno: daño por segundo (fracción del daño)
const H = {};   // (0.23) las habilidades vienen de datos-sc.js (StarCraft) y diablo-clases.js (Diablo II)

// ─── Invocaciones (aliados) ───
const INVOC = {   // genéricas del motor; cada franquicia añade las suyas
  imagen:         { n: 'Imagen', vida: 60, dano: 10, vel: 210, cd: 0.6, r: 10, copia: true },
  encantado:      { n: 'Encantado', vida: 1, dano: 1, vel: 150, cd: 1, r: 10 },
};

// ─── Personajes ────────────────────────────────────────────────────────────
// kit: [ataque, habilidad, habilidad, habilidad] (las de su juego) · ult: definitiva (héroes, desde nivel 6)
// rasgo: pasiva prestada de otro héroe para equilibrar a los que lo tienen difícil en un survivor
// vence: jefe que hay que derrotar para desbloquearlo
// destino: rutas a elegir (o evolución automática si solo hay una) según la historia del héroe
// cine: cinemática de cine.js que se juega antes de elegir (destino), tras elegir (opción) o al llegar (etapa2)
const PJ = {};   // (0.23) Warcraft III se retiró: los personajes vienen de datos-sc.js y diablo-clases.js

// ─── Objetos (los comparten todos; hasta 6) ───
const OBJ = {
  garras:     { n: 'Mejora de Armas', ico: '🗡', st: { dano: 0.1 }, d: '+10 % de daño por nivel.' },
  anillo_prot:{ n: 'Placas de Neoacero', ico: '💍', st: { arm: 1.5 }, d: '+1.5 de armadura por nivel.' },
  botas:      { n: 'Propulsores Iónicos', ico: '👢', st: { vel: 0.08 }, d: '+8 % de velocidad por nivel.' },
  anillo_regen:{ n: 'Glándula de Regeneración', ico: '💚', st: { regen: 0.4 }, d: '+0.4 de vida por segundo por nivel.' },
  periapto:   { n: 'Caparazón Reforzado', ico: '❤', st: { vida: 25 }, d: '+25 de vida máxima por nivel.' },
  mascara:    { n: 'Implante de Consumo', ico: '💀', st: { robo: 0.025 }, d: 'Robas 2.5 % del daño como vida.' },
  orbe_fuego: { n: 'Emisor de Irradiación', ico: '🔮', st: { area: 0.12 }, d: '+12 % de área por nivel.' },
  tomo:       { n: 'Banco de Datos de Combate', ico: '📘', st: { xp: 0.1 }, d: '+10 % de experiencia por nivel.' },
  colgante:   { n: 'Amuleto Khaydarin', ico: '🔷', st: { cd: 0.06 }, d: '-6 % de recarga por nivel.' },
  talisman:   { n: 'Generador de Camuflaje', ico: '🍀', st: { eva: 0.04 }, d: '+4 % de evasión por nivel.' },
  gema:       { n: 'Escáner de Detección', ico: '💎', st: { iman: 0.3 }, d: '+30 % de radio para recoger.' },
  medallon:   { n: 'Mira Táctica', ico: '🏅', st: { crit: 0.04, critM: 0.1 }, d: '+4 % de crítico por nivel.' },
  bolsa:      { n: 'Contrato de la Liga Kel-Moriana', ico: '💰', st: { oro: 0.15 }, d: '+15 % de oro por nivel.' },
  cuerno:     { n: 'Lanzamisiles Hellfire', ico: '📯', st: { proy: 0.34, dproy: 0.04 }, d: 'Proyectiles extra (1 cada 3 niveles).' },
};

// ─── Mejoras permanentes (Bahía de Ingeniería / Herrería de Griswold) ───
const MEJORAS = {
  vida:   { n: 'Vitalidad', ico: '❤', max: 5, precio: 120, st: { vida: 15 }, d: '+15 de vida máxima' },
  dano:   { n: 'Fuerza', ico: '🗡', max: 5, precio: 150, st: { dano: 0.05 }, d: '+5 % de daño' },
  arm:    { n: 'Armadura', ico: '🛡', max: 5, precio: 130, st: { arm: 1 }, d: '+1 de armadura' },
  vel:    { n: 'Botas', ico: '👢', max: 5, precio: 110, st: { vel: 0.04 }, d: '+4 % de velocidad' },
  cd:     { n: 'Brillo', ico: '✶', max: 5, precio: 160, st: { cd: 0.03 }, d: '-3 % de recarga' },
  area:   { n: 'Alcance', ico: '◎', max: 5, precio: 140, st: { area: 0.05 }, d: '+5 % de área' },
  xp:     { n: 'Sabiduría', ico: '📘', max: 5, precio: 140, st: { xp: 0.06 }, d: '+6 % de experiencia' },
  oro:    { n: 'Codicia', ico: '💰', max: 5, precio: 120, st: { oro: 0.1 }, d: '+10 % de oro' },
  iman:   { n: 'Atracción', ico: '🧲', max: 5, precio: 90, st: { iman: 0.1 }, d: '+10 % de radio de recoger' },
  regen:  { n: 'Regeneración', ico: '✚', max: 5, precio: 120, st: { regen: 0.2 }, d: '+0.2 de vida por segundo' },
  revivir:{ n: 'Cristal Khalis', ico: '☥', max: 1, precio: 900, st: { revivir: 1 }, d: 'Revives una vez por partida' },
  suerte: { n: 'Suerte', ico: '🍀', max: 5, precio: 150, st: { suerte: 0.06 }, d: 'Más cofres y mejores cartas' },
};

// ─── Enemigos ───
// forma: humanoide · bestia · arana · volador · elemental · ogro (humanoide grande)
const EN = {   // plantillas del motor (los jefes y los héroes del mapa cambian su aspecto); los enemigos de verdad los añade cada franquicia
  kobold:   { n: 'Criatura', vida: 14, vel: 70, dano: 6, r: 10, xp: 1, look: null },
  ogro:     { n: 'Criatura grande', vida: 120, vel: 62, dano: 16, r: 18, xp: 6, look: null, pesado: true },
  gargola:  { n: 'Criatura voladora', vida: 40, vel: 125, dano: 10, r: 12, xp: 3, look: null, vuela: true },
};

// Jefes: patrones de ataque (embestida, anillo, invocar, lluvia, pisoton)
const JEFES = {};   // los añade cada franquicia

// ─── Mapas (cada uno, una dificultad) ───
// oleadas: [minuto desde, lista de enemigos] · jefes: [minuto, id]
const MAPAS = [];   // (0.23) sin mapas de Warcraft III: los añaden datos-sc.js y diablo-mundo.js

// ─── Dificultad (se elige al preparar la partida; multiplica a los enemigos y al oro) ───
const DIFICULTADES = {
  normal:  { n: 'Normal', m: 1, oro: 1, d: 'Como siempre' },
  heroico: { n: 'Heroico', m: 1.7, oro: 1.6, d: 'Enemigos ×1.7 · oro ×1.6' },
  mitico:  { n: 'Mítico', m: 2.8, oro: 2.4, d: 'Enemigos ×2.8 · oro ×2.4' },
};

const DURACION = 15 * 60;
const NIVEL_ULT = 6;          // nivel en que se ofrece la definitiva
const MAX_HAB = 5, MAX_ULT = 3, MAX_OBJ = 6, MAX_OBJ_NIVEL = 5;

// Reserva por si algún look no tiene sprite: se dibuja por código (arte.js).
const SPRITES = {};
