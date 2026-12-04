'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  DATOS: habilidades, personajes (unidades y héroes), rutas de destino,
//  objetos, mejoras permanentes, enemigos y mapas.
//  Todo el juego lee de aquí: para agregar algo nuevo basta con una entrada.
// ═══════════════════════════════════════════════════════════════════════════

const RAZAS = {
  humano:   { n: 'Alianza',          c: '#4a7fe0' },
  orco:     { n: 'Horda',            c: '#d0473a' },
  nomuerto: { n: 'Plaga',            c: '#9b6fd6' },
  elfo:     { n: 'Elfos de la Noche', c: '#38b8a0' },
  taberna:  { n: 'Taberna',          c: '#e0a030' },
};

// ─── Habilidades ───────────────────────────────────────────────────────────
// t (tipo): tajo · disparo · cadena · area · aura · nova · orbita · onda · invocar · torbellino ·
//           cura · escudo · buff · pasiva · tornado · encanto · transmutar
// Valores base a nivel 1. 'mas' suma por nivel; el daño sube 28 % por nivel y la recarga baja 6 % por nivel.
// lento: fracción de velocidad que quita · aturde: segundos · quema/veneno: daño por segundo (fracción del daño)
const H = {
  // ── Unidades ──
  espadazo:   { n: 'Espadazo', ico: '⚔', t: 'tajo', c: '#dfe6f0', dano: 14, cd: 0.9, r: 72, d: 'Corte en arco frente al enemigo más cercano.' },
  defensa:    { n: 'Defensa', ico: '🛡', t: 'pasiva', st: { arm: 1.5, bloq: 0.12 }, d: 'Más armadura y bloquea parte del daño a distancia.' },
  golpe_escudo:{ n: 'Golpe con Escudo', ico: '◉', t: 'nova', c: '#9fc3ff', dano: 16, cd: 6, r: 95, aturde: 0.6, mas: { r: 8 }, d: 'Empuja y aturde a los que te rodean.' },
  fusil:      { n: 'Fusil', ico: '•', t: 'disparo', c: '#ffd27a', dano: 15, cd: 0.85, vel: 640, cant: 1, perf: 0, tam: 4, d: 'Disparo rápido al enemigo más cercano.' },
  rifles_largos:{ n: 'Rifles Largos', ico: '➹', t: 'pasiva', st: { dproy: 0.1, perf: 0.25 }, d: 'Las balas pegan más fuerte y atraviesan.' },
  granada:    { n: 'Pólvora Enana', ico: '✹', t: 'area', c: '#ff9a3c', dano: 22, cd: 4.5, r: 60, cant: 1, retraso: 0.5, mas: { cant: 0.5 }, d: 'Lanza cargas explosivas entre los enemigos.' },
  hachazo:    { n: 'Hachazo', ico: '🪓', t: 'tajo', c: '#e8c8a0', dano: 18, cd: 1.0, r: 74, d: 'Golpe pesado en arco.' },
  fuerza_berserker:{ n: 'Fuerza Berserker', ico: '💪', t: 'pasiva', st: { vida: 15, dano: 0.06 }, d: 'Más vida y más daño.' },
  saqueo:     { n: 'Saqueo', ico: '💰', t: 'pasiva', st: { oro: 0.12, robo: 0.01 }, d: 'Más oro y un poco de robo de vida.' },
  lanza_troll:{ n: 'Lanza Arrojadiza', ico: '➶', t: 'disparo', c: '#c9e07a', dano: 14, cd: 0.9, vel: 520, cant: 1, reb: 1, tam: 5, mas: { reb: 0.5 }, d: 'Lanzas que rebotan a otro enemigo.' },
  rabia_berserker:{ n: 'Rabia Berserker', ico: '😤', t: 'buff', c: '#ff5544', cd: 14, dur: 5, st: { cd: 0.35, vel: 0.1 }, mas: { dur: 0.6 }, d: 'Cada cierto tiempo, ataca mucho más rápido.' },
  regen_trol: { n: 'Regeneración Trol', ico: '✚', t: 'pasiva', st: { regen: 0.7 }, d: 'Regeneras vida sin parar.' },
  garras:     { n: 'Garras', ico: '〃', t: 'tajo', c: '#c8b8a0', dano: 10, cd: 0.6, r: 60, d: 'Zarpazos muy rápidos.' },
  canibalizar:{ n: 'Canibalizar', ico: '🍖', t: 'pasiva', st: { curaMatar: 0.6 }, d: 'Te curas al devorar a los que derrotas.' },
  frenesi_necrofago:{ n: 'Frenesí Necrófago', ico: '»', t: 'pasiva', st: { vel: 0.05, cd: 0.05 }, d: 'Te mueves y atacas más rápido.' },
  rayo_oscuro:{ n: 'Rayo Oscuro', ico: '☄', t: 'disparo', c: '#a070ff', dano: 14, cd: 1.0, vel: 460, cant: 1, tam: 6, d: 'Proyectil de energía oscura.' },
  levantar_muertos:{ n: 'Levantar Muertos', ico: '💀', t: 'invocar', cd: 9, cant: 2, mas: { cant: 0.5 }, inv: 'esqueleto', dur: 25, d: 'Levanta esqueletos que pelean por ti.' },
  maldicion:  { n: 'Maldición', ico: '☠', t: 'area', c: '#7a5aa0', dano: 8, cd: 5, r: 80, lento: 0.35, dur: 3, cant: 1, retraso: 0.2, d: 'Maldice una zona: ralentiza y daña.' },
  flecha:     { n: 'Flecha', ico: '➵', t: 'disparo', c: '#e8f0ff', dano: 13, cd: 0.7, vel: 620, cant: 1, tam: 4, d: 'Flechas certeras al más cercano.' },
  punteria:   { n: 'Puntería', ico: '◎', t: 'pasiva', st: { crit: 0.05, critM: 0.1 }, d: 'Más probabilidad y daño de crítico.' },
  fusion_sombria:{ n: 'Fusión Sombría', ico: '◐', t: 'escudo', c: '#7090ff', cd: 16, dur: 1.5, mas: { dur: 0.3 }, d: 'Te fundes con las sombras: nada te toca un momento.' },
  lanza_veneno:{ n: 'Lanza Envenenada', ico: '➶', t: 'disparo', c: '#8fe070', dano: 11, cd: 0.8, vel: 520, cant: 1, tam: 5, veneno: 0.5, lento: 0.2, dur: 2, d: 'Envenena y ralentiza.' },
  abolir_magia:{ n: 'Abolir Magia', ico: '✺', t: 'nova', c: '#b0ffd0', dano: 14, cd: 6, r: 110, lento: 0.3, dur: 2, mas: { r: 10 }, d: 'Onda que daña y frena a los cercanos.' },
  inmunidad:  { n: 'Inmunidad Mágica', ico: '◇', t: 'pasiva', st: { arm: 1, regen: 0.3 }, d: 'Armadura y regeneración.' },

  // ── Arthas (Paladín) ──
  martillo_luz:{ n: 'Martillo de la Luz', ico: '🔨', t: 'tajo', c: '#ffe9a0', dano: 17, cd: 1.0, r: 74, d: 'Golpes con el martillo bendecido.' },
  luz_sagrada:{ n: 'Luz Sagrada', ico: '✦', t: 'cura', c: '#fff2a0', cd: 7, cura: 0.08, dano: 26, r: 120, mas: { cura: 0.015, r: 8 }, d: 'Te cura y quema a los enemigos cercanos.' },
  escudo_divino:{ n: 'Escudo Divino', ico: '⛨', t: 'escudo', c: '#ffe066', cd: 18, dur: 2, mas: { dur: 0.5 }, d: 'Invulnerable durante unos segundos.' },
  aura_devocion:{ n: 'Aura de Devoción', ico: '✠', t: 'pasiva', st: { arm: 2 }, d: 'Mucha más armadura.' },
  resurreccion:{ n: 'Resurrección', ico: '☀', t: 'nova', ult: true, c: '#fff6c0', cd: 70, dano: 120, r: 260, cura: 1, inmune: 3, d: 'DEFINITIVA: vida al máximo, invulnerable y una explosión de Luz.' },
  nova_sagrada:{ n: 'Nova Sagrada', ico: '✦', t: 'cura', c: '#fff6c0', cd: 6, cura: 0.1, dano: 55, r: 170, mas: { cura: 0.015, r: 10 }, d: 'La Luz estalla a tu alrededor: cura mucho y arrasa.' },
  martillo_justicia:{ n: 'Martillo de Justicia', ico: '⚒', t: 'disparo', c: '#ffe680', dano: 30, cd: 3.5, vel: 420, cant: 1, tam: 9, aturde: 1, expl: 50, mas: { cant: 0.4 }, d: 'Lanza martillos sagrados que aturden.' },
  // ── Arthas (Caballero de la Muerte) ──
  frostmourne:{ n: 'Frostmourne', ico: '🗡', t: 'tajo', c: '#9fd8ff', dano: 22, cd: 0.95, r: 80, lento: 0.2, dur: 1.5, d: 'La espada maldita hiela lo que corta.' },
  espiral_muerte:{ n: 'Espiral de la Muerte', ico: '➰', t: 'disparo', c: '#8cff8c', dano: 34, cd: 2.2, vel: 380, cant: 1, tam: 8, busca: true, mas: { cant: 0.4 }, d: 'Espiral que persigue a su objetivo.' },
  pacto_muerte:{ n: 'Pacto de Muerte', ico: '⚰', t: 'cura', c: '#7aff9a', cd: 12, cura: 0.12, sacrifica: true, mas: { cura: 0.02 }, d: 'Sacrifica a un esbirro (si hay) y recupera vida.' },
  aura_profana:{ n: 'Aura Profana', ico: '☣', t: 'pasiva', st: { vel: 0.06, regen: 0.4 }, d: 'Más velocidad y regeneración.' },
  hendiente:  { n: 'Ataque Hendiente', ico: '⟆', t: 'pasiva', st: { hend: 0.18 }, prestado: true, d: 'Tus golpes cuerpo a cuerpo dañan también a los de alrededor.' },
  animar_muertos:{ n: 'Animar Muertos', ico: '☠', t: 'invocar', ult: true, cd: 60, cant: 6, inv: 'muerto', dur: 25, d: 'DEFINITIVA: levanta 6 guerreros muertos.' },
  aura_escarcha:{ n: 'Aura de Escarcha', ico: '❄', t: 'aura', c: '#bfe8ff', dano: 8, r: 120, lento: 0.35, mas: { r: 8 }, d: 'El frío de Rasganorte te envuelve.' },
  roba_almas: { n: 'Frostmourne Hambrienta', ico: '👻', t: 'pasiva', st: { almas: 0.08, robo: 0.02 }, d: 'Las almas de los caídos se levantan a tu servicio.' },

  // ── Jaina (Archimaga) ──
  arcano:     { n: 'Proyectil Arcano', ico: '✧', t: 'disparo', c: '#c79bff', dano: 13, cd: 0.85, vel: 520, cant: 1, tam: 5, d: 'Misiles de energía arcana.' },
  ventisca:   { n: 'Ventisca', ico: '🌨', t: 'area', c: '#bfe6ff', dano: 14, cd: 5, r: 85, cant: 1, olas: 4, retraso: 0.3, lento: 0.3, dur: 1.5, mas: { cant: 0.5, olas: 0.5 }, d: 'Oleadas de hielo caen sobre los enemigos.' },
  elemental_agua:{ n: 'Elemental de Agua', ico: '💧', t: 'invocar', cd: 12, cant: 1, mas: { cant: 0.3 }, inv: 'elemental_agua', dur: 30, d: 'Invoca un elemental que dispara agua.' },
  aura_brillo:{ n: 'Aura de Brillo', ico: '✶', t: 'pasiva', st: { cd: 0.06 }, d: 'Tus habilidades se recargan antes.' },
  tele_masivo:{ n: 'Ruptura Arcana', ico: '🌀', t: 'nova', ult: true, c: '#d0a8ff', cd: 55, dano: 70, r: 330, aturde: 3, d: 'DEFINITIVA: la magia de Dalaran congela todo a tu alrededor.' },

  // ── Muradin (Rey de la Montaña) ──
  martillo_enano:{ n: 'Martillo Enano', ico: '🔨', t: 'tajo', c: '#e8d8b0', dano: 19, cd: 1.05, r: 74, d: 'Golpes de martillo a dos manos.' },
  martillo_tormenta:{ n: 'Martillo de Tormenta', ico: '⚡', t: 'disparo', c: '#9fd4ff', dano: 30, cd: 3, vel: 450, cant: 1, tam: 9, aturde: 1, expl: 45, mas: { cant: 0.4 }, d: 'Martillo que aturde y estalla.' },
  atronar:    { n: 'Atronar', ico: '💥', t: 'nova', c: '#ffd08a', dano: 24, cd: 5, r: 120, lento: 0.4, dur: 2.5, mas: { r: 10 }, d: 'Golpe al suelo que frena a todos.' },
  golpe_aturdidor:{ n: 'Golpe Aturdidor', ico: '✪', t: 'pasiva', st: { atur: 0.06, dano: 0.03 }, d: 'Tus golpes pueden aturdir.' },
  avatar:     { n: 'Avatar', ico: '⛰', t: 'buff', ult: true, c: '#ffcf70', cd: 60, dur: 15, st: { arm: 15, dano: 0.6, area: 0.3 }, crece: 1.4, alt: true, d: 'DEFINITIVA: te vuelves de piedra: gigante, durísimo y letal.' },

  // ── Kael'thas (Mago de Sangre) ──
  bola_fuego: { n: 'Bola de Fuego', ico: '🔥', t: 'disparo', c: '#ff8a3c', dano: 14, cd: 0.9, vel: 500, cant: 1, tam: 6, quema: 0.3, d: 'Bolas de fuego que queman.' },
  ataque_llamas:{ n: 'Ataque de Llamas', ico: '🔥', t: 'area', c: '#ff6a2a', dano: 26, cd: 4.5, r: 80, cant: 1, retraso: 0.6, quema: 0.5, mas: { cant: 0.5 }, d: 'Columna de fuego que deja el suelo ardiendo.' },
  destierro:  { n: 'Destierro', ico: '◌', t: 'area', c: '#90ffb0', dano: 6, cd: 7, r: 100, cant: 1, retraso: 0, lento: 0.5, dur: 3, vulnera: 0.3, d: 'Los enemigos quedan etéreos: lentos y reciben más daño.' },
  sifon:      { n: 'Sifón de Maná', ico: '⇆', t: 'cadena', c: '#80c0ff', dano: 18, cd: 3, saltos: 2, r: 220, robo: 0.4, mas: { saltos: 0.5 }, d: 'Absorbe energía: daña y te cura.' },
  fenix:      { n: 'Fénix', ico: '🐦', t: 'invocar', ult: true, cd: 55, cant: 1, inv: 'fenix', dur: 30, d: 'DEFINITIVA: invoca un fénix ardiente.' },
  llamas_viles:{ n: 'Llamas Viles', ico: '🔥', t: 'area', c: '#7aff3c', dano: 40, cd: 4, r: 95, cant: 2, retraso: 0.5, quema: 0.6, mas: { cant: 0.5 }, d: 'Fuego vil: mucho más daño.' },

  // ── Grom (Maestro de Espadas) ──
  espada_orca:{ n: 'Espada de Grom', ico: '⚔', t: 'tajo', c: '#f0e0d0', dano: 15, cd: 0.75, r: 72, d: 'Tajos rapidísimos.' },
  imagen_reflejada:{ n: 'Imagen Reflejada', ico: '👥', t: 'invocar', cd: 12, cant: 1, mas: { cant: 0.5 }, inv: 'imagen', dur: 10, d: 'Copias tuyas que pelean un rato.' },
  golpe_critico:{ n: 'Golpe Crítico', ico: '✸', t: 'pasiva', st: { crit: 0.06, critM: 0.25 }, d: 'Críticos más frecuentes y brutales.' },
  viento_veloz:{ n: 'Viento Veloz', ico: '💨', t: 'buff', c: '#c0f0ff', cd: 12, dur: 3, st: { vel: 0.4, dano: 0.3 }, inmune: 1, mas: { dur: 0.4 }, d: 'Corres invisible e intocable y tu siguiente golpe pega más.' },
  torbellino: { n: 'Torbellino', ico: '🌪', t: 'torbellino', ult: true, c: '#e0e0ff', cd: 45, dano: 30, r: 120, dur: 6, d: 'DEFINITIVA: giras arrasando todo lo que tocas.' },
  torbellino_llamas:{ n: 'Torbellino Sangriento', ico: '🌪', t: 'torbellino', ult: true, c: '#ff5030', cd: 38, dano: 45, r: 140, dur: 7, quema: 0.4, d: 'DEFINITIVA: torbellino envuelto en sangre demoníaca.' },
  sangre_mannoroth:{ n: 'Sangre de Mannoroth', ico: '🩸', t: 'pasiva', st: { dano: 0.12, vel: 0.04 }, d: 'La sangre demoníaca hierve: más daño.' },
  grito_libertad:{ n: 'Grito de Libertad', ico: '📣', t: 'nova', c: '#ffcc66', dano: 60, cd: 9, r: 200, aturde: 1, mas: { r: 12 }, d: 'Libre de la maldición: tu grito derriba a todos.' },

  // ── Thrall (Vidente) ──
  rayo:       { n: 'Rayo', ico: '⚡', t: 'disparo', c: '#a8e0ff', dano: 13, cd: 0.85, vel: 650, cant: 1, tam: 4, d: 'Descargas eléctricas.' },
  cadena_relampagos:{ n: 'Cadena de Relámpagos', ico: '⚡', t: 'cadena', c: '#bfe8ff', dano: 24, cd: 3, saltos: 3, r: 230, mas: { saltos: 1 }, d: 'El rayo salta de enemigo en enemigo.' },
  espiritu_lobo:{ n: 'Espíritu Lobo', ico: '🐺', t: 'invocar', cd: 10, cant: 2, mas: { cant: 0.4 }, inv: 'lobo_espiritu', dur: 30, d: 'Invoca lobos espectrales.' },
  vision_lejana:{ n: 'Visión Lejana', ico: '👁', t: 'pasiva', st: { iman: 0.25, xp: 0.08 }, d: 'Ves y atraes la experiencia desde más lejos.' },
  terremoto:  { n: 'Terremoto', ico: '🌋', t: 'aura', ult: true, c: '#c09060', cd: 55, dano: 30, r: 260, lento: 0.5, dur: 10, d: 'DEFINITIVA: la tierra tiembla durante 10 s.' },

  // ── Cairne (Jefe Tauren) ──
  totem:      { n: 'Golpe de Tótem', ico: '🪵', t: 'tajo', c: '#d0b080', dano: 22, cd: 1.2, r: 82, d: 'Golpes enormes con el tótem.' },
  onda_choque:{ n: 'Onda de Choque', ico: '〰', t: 'onda', c: '#e0c090', dano: 30, cd: 4, ancho: 60, largo: 340, vel: 600, mas: { ancho: 6 }, d: 'Onda en línea que lo atraviesa todo.' },
  pisoton:    { n: 'Pisotón de Guerra', ico: '🦶', t: 'nova', c: '#e0c090', dano: 20, cd: 6, r: 130, aturde: 1.2, mas: { r: 8 }, d: 'Aturde a todos los cercanos.' },
  aura_resistencia:{ n: 'Aura de Resistencia', ico: '❯', t: 'pasiva', st: { vel: 0.05, cd: 0.04 }, d: 'Más velocidad de movimiento y de ataque.' },
  reencarnacion:{ n: 'Reencarnación', ico: '♻', t: 'reencarnar', ult: true, c: '#ffd070', cd: 150, d: 'DEFINITIVA (pasiva): al morir, renaces con toda tu vida.' },

  // ── Rokhan (Cazador de Sombras) ──
  lanza_vudu: { n: 'Lanza Vudú', ico: '➶', t: 'disparo', c: '#c0ff80', dano: 13, cd: 0.85, vel: 540, cant: 1, tam: 5, d: 'Lanzas con magia vudú.' },
  ola_curativa:{ n: 'Ola Curativa', ico: '💚', t: 'cura', c: '#80ff90', cd: 8, cura: 0.12, mas: { cura: 0.02 }, d: 'Una ola de curación.' },
  maleficio:  { n: 'Maleficio', ico: '🐸', t: 'area', c: '#a0ff60', dano: 10, cd: 7, r: 90, cant: 1, retraso: 0, aturde: 2, vulnera: 0.25, mas: { r: 8 }, d: 'Convierte a los enemigos en ranas indefensas.' },
  guardias_serpiente:{ n: 'Guardias Serpiente', ico: '🐍', t: 'invocar', cd: 9, cant: 2, mas: { cant: 0.5 }, inv: 'serpiente', dur: 20, d: 'Torretas que escupen a los enemigos.' },
  gran_vudu:  { n: 'Gran Vudú', ico: '🗿', t: 'escudo', ult: true, c: '#c0ff80', cd: 60, dur: 6, d: 'DEFINITIVA: invulnerable durante 6 s.' },
  lanzas_rebote:{ n: 'Lanzas Rebotantes', ico: '↯', t: 'pasiva', st: { perf: 0.5, dproy: 0.06 }, prestado: true, d: 'Tus proyectiles atraviesan a más enemigos.' },

  // ── Kel'Thuzad (Nigromante → Liche) ──
  rayo_escarcha:{ n: 'Rayo de Escarcha', ico: '❄', t: 'disparo', c: '#bfe8ff', dano: 13, cd: 0.9, vel: 480, cant: 1, tam: 6, lento: 0.3, dur: 1.5, d: 'Proyectiles que congelan.' },
  nova_escarcha:{ n: 'Nova de Escarcha', ico: '❄', t: 'area', c: '#cfeeff', dano: 30, cd: 4, r: 90, cant: 1, retraso: 0, lento: 0.5, dur: 2, mas: { cant: 0.5 }, d: 'Explosión helada sobre los enemigos.' },
  armadura_escarcha:{ n: 'Armadura de Escarcha', ico: '🧊', t: 'pasiva', st: { arm: 1.5, espinas: 0.25 }, d: 'Armadura helada: quien te golpea recibe daño.' },
  ritual_oscuro:{ n: 'Ritual Oscuro', ico: '🕯', t: 'cura', c: '#a080ff', cd: 10, cura: 0.1, sacrifica: true, mas: { cura: 0.02 }, d: 'Sacrifica esbirros (si hay) para recuperarte.' },
  muerte_descomposicion:{ n: 'Muerte y Descomposición', ico: '☣', t: 'aura', ult: true, c: '#80ff80', cd: 55, dano: 0, pct: 0.04, r: 240, dur: 8, d: 'DEFINITIVA: todo a tu alrededor se pudre (daño por % de vida).' },

  // ── Tichondrius (Señor del Terror) ──
  garras_terror:{ n: 'Garras del Terror', ico: '〃', t: 'tajo', c: '#d0a0ff', dano: 16, cd: 0.9, r: 74, d: 'Zarpazos demoníacos.' },
  enjambre_carronero:{ n: 'Enjambre Carroñero', ico: '🦇', t: 'onda', c: '#6a4a8a', dano: 26, cd: 4, ancho: 90, largo: 320, vel: 500, mas: { ancho: 10 }, d: 'Murciélagos que lo atraviesan todo.' },
  sueno:      { n: 'Sueño', ico: '💤', t: 'area', c: '#b0a0ff', dano: 0, cd: 8, r: 100, cant: 1, retraso: 0, aturde: 3, mas: { r: 10 }, d: 'Duerme a los enemigos de una zona.' },
  aura_vampirica:{ n: 'Aura Vampírica', ico: '🩸', t: 'pasiva', st: { robo: 0.03 }, d: 'Te curas con cada golpe.' },
  infernal:   { n: 'Infernal', ico: '☄', t: 'invocar', ult: true, cd: 60, cant: 1, inv: 'infernal', dur: 40, impacto: 160, d: 'DEFINITIVA: un Infernal cae del cielo.' },

  // ── Anub'arak (Señor de las Criptas) ──
  pinzas:     { n: 'Pinzas', ico: '⟨⟩', t: 'tajo', c: '#d0e0a0', dano: 18, cd: 1.05, r: 76, d: 'Tijeretazos con sus pinzas.' },
  empalar:    { n: 'Empalar', ico: '⇶', t: 'onda', c: '#c0a070', dano: 28, cd: 5, ancho: 60, largo: 330, vel: 700, aturde: 1, mas: { ancho: 6 }, d: 'Púas que salen del suelo en línea y aturden.' },
  caparazon:  { n: 'Caparazón de Púas', ico: '🦂', t: 'pasiva', st: { arm: 1.5, espinas: 0.35 }, d: 'Armadura con púas que devuelve daño.' },
  escarabajos:{ n: 'Escarabajos Carroñeros', ico: '🪲', t: 'invocar', cd: 7, cant: 2, mas: { cant: 0.6 }, inv: 'escarabajo', dur: 30, d: 'Escarabajos que salen de los caídos.' },
  langostas:  { n: 'Enjambre de Langostas', ico: '🦗', t: 'orbita', ult: true, c: '#c0d060', cd: 50, dano: 16, cant: 12, r: 140, dur: 12, robo: 0.3, d: 'DEFINITIVA: un enjambre devora a los enemigos y te cura.' },

  // ── Sylvanas (Forestal → Alma en Pena → Exploradora Oscura) ──
  flecha_forestal:{ n: 'Arco de Quel\'Thalas', ico: '➵', t: 'disparo', c: '#f0f8ff', dano: 14, cd: 0.65, vel: 660, cant: 1, tam: 4, d: 'Flechas rapidísimas.' },
  flecha_penetrante:{ n: 'Flecha Penetrante', ico: '➳', t: 'disparo', c: '#d0e8ff', dano: 24, cd: 2, vel: 720, cant: 1, perf: 6, tam: 6, mas: { cant: 0.4 }, d: 'Atraviesa filas enteras.' },
  lamento:    { n: 'Lamento', ico: '👻', t: 'nova', c: '#a0c0d0', dano: 18, cd: 6, r: 140, lento: 0.4, dur: 2, vulnera: 0.2, d: 'El grito de la banshee debilita a todos.' },
  silencio:   { n: 'Silencio', ico: '🔇', t: 'area', c: '#8090b0', dano: 10, cd: 7, r: 110, cant: 1, retraso: 0, aturde: 1.5, mas: { r: 10 }, d: 'Paraliza una zona.' },
  flecha_negra:{ n: 'Flecha Negra', ico: '🏹', t: 'pasiva', st: { almas: 0.07, dproy: 0.08 }, d: 'Quien muere por tus flechas se levanta como arquero esqueleto.' },
  encanto:    { n: 'Encanto', ico: '💜', t: 'encanto', ult: true, c: '#e0a0ff', cd: 40, cant: 1, d: 'DEFINITIVA: el enemigo más fuerte (no jefe) pasa a pelear por ti.' },

  // ── Illidan (Cazador de Demonios) ──
  gujas:      { n: 'Gujas de Guerra', ico: '⚚', t: 'tajo', c: '#a0ffa0', dano: 14, cd: 0.7, r: 72, d: 'Ataques dobles con las gujas.' },
  quemadura_mana:{ n: 'Quemadura de Maná', ico: '✷', t: 'cadena', c: '#80a0ff', dano: 30, cd: 3.5, saltos: 0, r: 260, mas: { saltos: 0.5 }, d: 'Quema la energía del enemigo.' },
  inmolacion: { n: 'Inmolación', ico: '🔥', t: 'aura', c: '#80ff60', dano: 12, r: 100, mas: { r: 8 }, d: 'Te envuelven llamas verdes.' },
  evasion:    { n: 'Evasión', ico: '↝', t: 'pasiva', st: { eva: 0.06 }, d: 'Esquivas parte de los golpes.' },
  metamorfosis:{ n: 'Metamorfosis', ico: '😈', t: 'buff', ult: true, c: '#80ff60', cd: 60, dur: 18, st: { vida: 200, dano: 0.4 }, arma: 'bola_caos', alt: true, d: 'DEFINITIVA: forma demoníaca: más vida y lanzas bolas de caos.' },
  bola_caos:  { n: 'Bola de Caos', ico: '☄', t: 'disparo', c: '#90ff50', dano: 30, cd: 0.8, vel: 520, cant: 1, tam: 9, expl: 50, d: 'Proyectiles de caos que estallan.' },
  forma_demonio:{ n: 'Forma Demoníaca', ico: '😈', t: 'pasiva', st: { vida: 40, dano: 0.1 }, d: 'El Cráneo de Gul\'dan te transformó.' },
  juramento:  { n: 'Juramento del Cazador', ico: '🗝', t: 'pasiva', st: { eva: 0.05, vel: 0.06 }, d: 'Fiel a tu juramento: más rápido y esquivo.' },

  // ── Tyrande (Sacerdotisa de la Luna) ──
  flecha_lunar:{ n: 'Flecha Lunar', ico: '☾', t: 'disparo', c: '#d8e0ff', dano: 13, cd: 0.75, vel: 620, cant: 1, tam: 5, d: 'Flechas bendecidas por Elune.' },
  buho:       { n: 'Búho Centinela', ico: '🦉', t: 'orbita', c: '#e0e8ff', dano: 12, cant: 1, r: 90, mas: { cant: 0.5 }, d: 'Búhos que giran a tu alrededor.' },
  flechas_abrasadoras:{ n: 'Flechas Abrasadoras', ico: '✴', t: 'pasiva', st: { dproy: 0.1, quemaP: 0.15 }, d: 'Tus flechas arden con luz lunar.' },
  aura_fidelidad:{ n: 'Aura de Fidelidad', ico: '☽', t: 'pasiva', st: { dano: 0.07 }, d: 'Más daño a distancia y cuerpo a cuerpo.' },
  lluvia_estrellas:{ n: 'Lluvia de Estrellas', ico: '🌠', t: 'area', ult: true, c: '#e8ecff', cd: 55, dano: 45, r: 70, cant: 3, olas: 14, retraso: 0.25, d: 'DEFINITIVA: las estrellas caen durante varios segundos.' },
  flechas_penetrantes:{ n: 'Flechas Penetrantes', ico: '➳', t: 'pasiva', st: { perf: 0.6 }, prestado: true, d: 'Tus flechas atraviesan a varios enemigos.' },

  // ── Malfurion (Guardián del Bosque) ──
  ataque_natural:{ n: 'Espina de Cenarius', ico: '🌿', t: 'disparo', c: '#a0ff90', dano: 14, cd: 0.9, vel: 500, cant: 1, tam: 6, d: 'Proyectiles de energía natural.' },
  raices:     { n: 'Raíces Enredadoras', ico: '🌱', t: 'area', c: '#80c060', dano: 14, cd: 5, r: 70, cant: 2, retraso: 0, aturde: 2, quema: 0.4, mas: { cant: 0.5 }, d: 'Raíces que atrapan y dañan.' },
  fuerza_naturaleza:{ n: 'Fuerza de la Naturaleza', ico: '🌳', t: 'invocar', cd: 10, cant: 2, mas: { cant: 0.5 }, inv: 'treant', dur: 30, d: 'Árboles vivientes que pelean contigo.' },
  aura_espinas:{ n: 'Aura de Espinas', ico: '🌵', t: 'pasiva', st: { espinas: 0.4, arm: 0.5 }, d: 'Quien te golpea se pincha.' },
  tranquilidad:{ n: 'Tranquilidad', ico: '🍃', t: 'cura', ult: true, c: '#a0ffb0', cd: 55, cura: 0.6, dur: 6, dano: 30, r: 200, d: 'DEFINITIVA: la naturaleza te cura poco a poco y daña a los cercanos.' },

  // ── Maiev (Celadora) ──
  umbra:      { n: 'Guja Lunar', ico: '☾', t: 'tajo', c: '#c0d0ff', dano: 15, cd: 0.8, r: 74, d: 'Cortes con su guja.' },
  abanico:    { n: 'Abanico de Cuchillas', ico: '✳', t: 'nova', c: '#d0d8ff', dano: 22, cd: 3.5, r: 140, mas: { r: 10 }, d: 'Cuchillas a tu alrededor.' },
  golpe_sombra:{ n: 'Golpe de Sombra', ico: '🗡', t: 'disparo', c: '#90a0ff', dano: 20, cd: 2.5, vel: 600, cant: 1, tam: 6, veneno: 0.8, lento: 0.3, dur: 3, mas: { cant: 0.4 }, d: 'Daga envenenada que ralentiza.' },
  parpadeo:   { n: 'Parpadeo', ico: '✧', t: 'buff', c: '#c0d0ff', cd: 9, dur: 0.6, salto: 140, inmune: 0.6, st: { vel: 0.5 }, d: 'Te teletransportas lejos del peligro.' },
  venganza:   { n: 'Avatar de la Venganza', ico: '👤', t: 'invocar', ult: true, cd: 55, cant: 1, inv: 'vengadora', dur: 25, d: 'DEFINITIVA: un avatar invoca espíritus de los caídos.' },

  // ── Vashj (Bruja del Mar) ──
  flecha_naga:{ n: 'Flecha Naga', ico: '➵', t: 'disparo', c: '#a0ffe0', dano: 12, cd: 0.75, vel: 600, cant: 1, tam: 4, d: 'Flechas del abismo.' },
  flecha_bifurcada:{ n: 'Flecha Bifurcada', ico: '⋔', t: 'disparo', c: '#a0e0ff', dano: 14, cd: 1.4, vel: 600, cant: 3, abanico: 0.5, tam: 4, mas: { cant: 0.5 }, d: 'Varias flechas en abanico.' },
  flechas_escarcha:{ n: 'Flechas de Escarcha', ico: '❄', t: 'pasiva', st: { lentoP: 0.12, dproy: 0.05 }, d: 'Tus proyectiles ralentizan.' },
  escudo_mana:{ n: 'Escudo de Maná', ico: '🔷', t: 'pasiva', st: { arm: 1.5, regen: 0.3 }, d: 'El maná te protege.' },
  tornado:    { n: 'Tornado', ico: '🌪', t: 'tornado', ult: true, c: '#c0e0ff', cd: 50, dano: 30, r: 120, dur: 14, d: 'DEFINITIVA: un tornado gigante recorre el campo.' },

  // ── Chen (Maestro Cervecero) ──
  baston:     { n: 'Bastón', ico: '🥢', t: 'tajo', c: '#e0c080', dano: 16, cd: 0.9, r: 76, d: 'Golpes de bastón.' },
  nube_ebria: { n: 'Nube Ebria', ico: '🍺', t: 'area', c: '#e0c060', dano: 6, cd: 6, r: 110, cant: 1, retraso: 0, lento: 0.45, dur: 4, vulnera: 0.15, d: 'Los enemigos se tambalean, lentos y torpes.' },
  aliento_fuego:{ n: 'Aliento de Fuego', ico: '🔥', t: 'onda', c: '#ff8040', dano: 22, cd: 4, ancho: 110, largo: 260, vel: 450, quema: 0.6, mas: { ancho: 10 }, d: 'Escupe fuego (y cerveza) en cono.' },
  sentido_ebrio:{ n: 'Sentido Ebrio', ico: '🍶', t: 'pasiva', st: { eva: 0.06, vida: 10 }, d: 'Esquivas tambaleándote.' },
  division:   { n: 'Tormenta, Tierra y Fuego', ico: '🐼', t: 'invocar', ult: true, cd: 60, cant: 3, inv: 'panda', dur: 25, d: 'DEFINITIVA: te divides en tres pandaren elementales.' },

  // ── Rexxar (Señor de las Bestias) ──
  hachas_rexxar:{ n: 'Hachas Gemelas', ico: '🪓', t: 'tajo', c: '#e0c0a0', dano: 17, cd: 0.95, r: 76, d: 'Golpes con dos hachas.' },
  oso:        { n: 'Invocar Oso', ico: '🐻', t: 'invocar', cd: 14, cant: 1, mas: { cant: 0.3 }, inv: 'oso', dur: 40, d: 'Un oso pardo pelea a tu lado.' },
  puercoespin:{ n: 'Invocar Puercoespín', ico: '🦔', t: 'invocar', cd: 11, cant: 1, mas: { cant: 0.4 }, inv: 'puercoespin', dur: 30, d: 'Lanza púas a distancia.' },
  halcon:     { n: 'Invocar Halcón', ico: '🦅', t: 'orbita', c: '#e0d0b0', dano: 14, cant: 1, r: 110, mas: { cant: 0.5 }, d: 'Halcones que te rodean.' },
  estampida:  { n: 'Estampida', ico: '🐗', t: 'area', ult: true, c: '#c09060', cd: 50, dano: 40, r: 60, cant: 4, olas: 12, retraso: 0.2, d: 'DEFINITIVA: una estampida de bestias.' },

  // ── Magtheridon (Señor del Abismo) ──
  hendidura:  { n: 'Hendidura', ico: '⟆', t: 'tajo', c: '#ff9070', dano: 20, cd: 1.1, r: 84, d: 'Tajos enormes.' },
  lluvia_fuego:{ n: 'Lluvia de Fuego', ico: '☄', t: 'area', c: '#ff7030', dano: 20, cd: 5, r: 90, cant: 1, olas: 4, retraso: 0.35, quema: 0.4, mas: { cant: 0.5 }, d: 'Meteoros caen en oleadas.' },
  aullido_terror:{ n: 'Aullido de Terror', ico: '😱', t: 'nova', c: '#ff8060', dano: 10, cd: 7, r: 160, lento: 0.35, dur: 3, vulnera: 0.2, d: 'Los enemigos tiemblan y reciben más daño.' },
  hendiente_abismo:{ n: 'Ataque Hendiente', ico: '⟆', t: 'pasiva', st: { hend: 0.22 }, d: 'Sus golpes alcanzan a todos los de alrededor.' },
  portal_condenatorio:{ n: 'Portal Condenatorio', ico: '🌀', t: 'invocar', ult: true, cd: 60, cant: 2, inv: 'guardia_vil', dur: 35, impacto: 120, d: 'DEFINITIVA: abre un portal del que salen guardias viles.' },

  // ── Manitas Goblin ──
  llave:      { n: 'Llave Inglesa', ico: '🔧', t: 'disparo', c: '#e0e0a0', dano: 13, cd: 0.9, vel: 500, cant: 1, tam: 5, reb: 1, d: 'Llaves que rebotan.' },
  cohetes:    { n: 'Cohetes de Racimo', ico: '🚀', t: 'area', c: '#ffb050', dano: 18, cd: 4, r: 55, cant: 3, retraso: 0.4, mas: { cant: 1 }, d: 'Lluvia de cohetes.' },
  fabrica:    { n: 'Fábrica de Bolsillo', ico: '🏭', t: 'invocar', cd: 8, cant: 2, mas: { cant: 0.6 }, inv: 'goblin_mecanico', dur: 20, d: 'Goblins mecánicos que explotan.' },
  ingenieria: { n: 'Ingeniería', ico: '⚙', t: 'pasiva', st: { area: 0.08, cd: 0.04 }, d: 'Mejoras: más área y recarga.' },
  robo_goblin:{ n: 'Robo-Goblin', ico: '🤖', t: 'buff', ult: true, c: '#c0c0c0', cd: 60, dur: 18, st: { arm: 10, vida: 150, dano: 0.3 }, crece: 1.1, look: 'tinker_robot', d: 'DEFINITIVA: armadura robótica pesada.' },

  // ── Señor del Fuego ──
  bola_lava:  { n: 'Bola de Lava', ico: '🔥', t: 'disparo', c: '#ff7020', dano: 15, cd: 0.95, vel: 460, cant: 1, tam: 7, quema: 0.3, d: 'Bolas de lava.' },
  quemar_alma:{ n: 'Quemar Alma', ico: '🔥', t: 'cadena', c: '#ff6030', dano: 18, cd: 3, saltos: 1, r: 240, quema: 1, mas: { saltos: 0.5 }, d: 'Prende fuego al alma del enemigo.' },
  engendro_lava:{ n: 'Engendro de Lava', ico: '🌋', t: 'invocar', cd: 10, cant: 2, mas: { cant: 0.5 }, inv: 'engendro_lava', dur: 25, d: 'Engendros de lava a distancia.' },
  incinerar:  { n: 'Incinerar', ico: '💥', t: 'pasiva', st: { explota: 0.25 }, d: 'Los enemigos estallan al morir.' },
  volcan:     { n: 'Volcán', ico: '🌋', t: 'area', ult: true, c: '#ff5010', cd: 55, dano: 50, r: 75, cant: 3, olas: 10, retraso: 0.3, quema: 0.5, d: 'DEFINITIVA: un volcán lanza rocas ardientes.' },

  // ── Alquimista Goblin ──
  punetazo_ogro:{ n: 'Puño del Ogro', ico: '👊', t: 'tajo', c: '#e0c0a0', dano: 18, cd: 1.0, r: 76, d: 'Su ogro golpea por él.' },
  bomba_acido:{ n: 'Bomba de Ácido', ico: '🧪', t: 'disparo', c: '#a0ff40', dano: 18, cd: 2.5, vel: 400, cant: 1, tam: 8, expl: 60, veneno: 0.6, vulnera: 0.15, mas: { cant: 0.4 }, d: 'Ácido que corroe la armadura.' },
  niebla_curativa:{ n: 'Niebla Curativa', ico: '💨', t: 'cura', c: '#a0ffa0', cd: 9, cura: 0.14, mas: { cura: 0.02 }, d: 'Una niebla que cura.' },
  furia_quimica:{ n: 'Furia Química', ico: '⚗', t: 'buff', c: '#ff9040', cd: 15, dur: 6, st: { vel: 0.2, cd: 0.3 }, mas: { dur: 0.6 }, d: 'Te mueves y atacas como loco.' },
  transmutar: { n: 'Transmutación', ico: '🪙', t: 'transmutar', ult: true, c: '#ffd700', cd: 45, r: 230, umbral: 0.5, d: 'DEFINITIVA: convierte en oro a los enemigos debilitados.' },
};

// ── La Oveja (personaje secreto) ──
H.cabezazo = { n: 'Cabezazo Lanoso', ico: '🐏', t: 'tajo', c: '#f8f4e8', dano: 30, cd: 0.8, r: 80, aturde: 0.5, d: 'Embiste con la cabeza: empuja y aturde.' };
H.balido = { n: 'Balido', ico: '📢', t: 'nova', c: '#fffbe8', dano: 40, cd: 4, r: 170, aturde: 1.5, mas: { r: 12 }, d: '¡BEEE! Aturde a todo lo que te rodea.' };
H.lana_acero = { n: 'Lana de Acero', ico: '🧶', t: 'pasiva', st: { arm: 3, regen: 1.5, vida: 30 }, d: 'Muchísima armadura y regeneración.' };
H.rebano = { n: 'Rebaño', ico: '🐑', t: 'invocar', cd: 6, cant: 3, mas: { cant: 1 }, inv: 'oveja_bomba', dur: 12, d: 'Ovejas que corren hacia los enemigos y explotan.' };
H.polimorfia = { n: 'Polimorfia Masiva', ico: '✨', t: 'polimorfia', ult: true, c: '#ffe0ff', cd: 45, dur: 5, d: 'DEFINITIVA: todos los enemigos en pantalla (jefes incluidos) se vuelven ovejas indefensas.' };

// ─── Invocaciones (aliados) ───
const INVOC = {
  esqueleto:      { n: 'Esqueleto', vida: 50, dano: 8, vel: 160, cd: 0.9, r: 9, look: 'esqueleto' },
  muerto:         { n: 'Guerrero Muerto', vida: 90, dano: 14, vel: 170, cd: 0.8, r: 10, look: 'esqueleto' },
  espiritu:       { n: 'Espíritu de la Venganza', vida: 60, dano: 12, vel: 190, cd: 0.8, r: 9, look: 'espiritu_venganza' },
  alma:           { n: 'Alma Atormentada', vida: 60, dano: 12, vel: 175, cd: 0.8, r: 9, look: 'alma' },
  elemental_agua: { n: 'Elemental de Agua', vida: 120, dano: 14, vel: 130, cd: 1.1, r: 12, distancia: 260, proyC: '#6ab8ff', look: 'el_agua' },
  fenix:          { n: 'Fénix', vida: 400, dano: 30, vel: 200, cd: 0.9, r: 16, distancia: 280, proyC: '#ff9030', quema: 0.5, look: 'fenix', vuela: true },
  imagen:         { n: 'Imagen', vida: 60, dano: 10, vel: 210, cd: 0.6, r: 10, copia: true },
  lobo_espiritu:  { n: 'Lobo Espectral', vida: 80, dano: 11, vel: 200, cd: 0.8, r: 11, look: 'lobo_esp' },
  serpiente:      { n: 'Guardia Serpiente', vida: 70, dano: 10, vel: 0, cd: 0.9, r: 9, distancia: 260, proyC: '#c0ff80', look: 'serpiente', fijo: true },
  infernal:       { n: 'Infernal', vida: 700, dano: 35, vel: 120, cd: 1.1, r: 20, look: 'infernal', quemaAura: 10 },
  escarabajo:     { n: 'Escarabajo', vida: 45, dano: 9, vel: 180, cd: 0.8, r: 8, look: 'escarabajo' },
  treant:         { n: 'Treant', vida: 100, dano: 12, vel: 140, cd: 1, r: 12, look: 'treant' },
  vengadora:      { n: 'Avatar de la Venganza', vida: 500, dano: 28, vel: 180, cd: 0.8, r: 16, look: 'vengadora', invocaAlMatar: 'espiritu' },
  panda:          { n: 'Pandaren Elemental', vida: 350, dano: 26, vel: 180, cd: 0.8, r: 14, look: 'panda', looks: ['panda', 'panda_tierra', 'panda_fuego'] },
  oso:            { n: 'Oso Pardo', vida: 260, dano: 22, vel: 165, cd: 1, r: 15, look: 'oso' },
  puercoespin:    { n: 'Puercoespín', vida: 90, dano: 12, vel: 150, cd: 1, r: 10, distancia: 240, proyC: '#d0b090', look: 'puercoespin' },
  guardia_vil:    { n: 'Guardia Vil', vida: 300, dano: 26, vel: 170, cd: 0.9, r: 14, look: 'guardia_vil' },
  goblin_mecanico:{ n: 'Goblin Mecánico', vida: 40, dano: 30, vel: 210, cd: 0.5, r: 8, look: 'goblin_mec', explota: 55 },
  engendro_lava:  { n: 'Engendro de Lava', vida: 80, dano: 13, vel: 140, cd: 1, r: 10, distancia: 230, proyC: '#ff7020', look: 'engendro' },
  arquero_esq:    { n: 'Arquero Esqueleto', vida: 55, dano: 11, vel: 150, cd: 1, r: 9, distancia: 250, proyC: '#e0e0e0', look: 'arquero_esq' },
  encantado:      { n: 'Encantado', vida: 1, dano: 1, vel: 150, cd: 1, r: 10 },
  oveja_bomba:    { n: 'Oveja Bomba', vida: 30, dano: 60, vel: 230, cd: 0.3, r: 9, look: 'oveja', explota: 80 },
};

// ─── Personajes ────────────────────────────────────────────────────────────
// kit: [ataque, habilidad, habilidad, habilidad] (las de su juego) · ult: definitiva (héroes, desde nivel 6)
// rasgo: pasiva prestada de otro héroe para equilibrar a los que lo tienen difícil en un survivor
// destino: rutas a elegir (o evolución automática si solo hay una) según la historia del héroe
// cine: cinemática de cine.js que se juega antes de elegir (destino), tras elegir (opción) o al llegar (etapa2)
const PJ = {
  // ═══ Unidades básicas (gratis) ═══
  soldado:   { n: 'Soldado', sub: 'Infantería de la Alianza', raza: 'humano', tipo: 'unidad', vida: 140, vel: 150, arm: 2, kit: ['espadazo', 'defensa', 'golpe_escudo'], look: 'soldado', d: 'Aguanta como nadie. Ideal para empezar.' },
  fusilero:  { n: 'Fusilero', sub: 'Tirador enano', raza: 'humano', tipo: 'unidad', vida: 100, vel: 145, arm: 0, kit: ['fusil', 'rifles_largos', 'granada'], look: 'fusilero', d: 'Dispara desde lejos con pólvora enana.' },
  grunt:     { n: 'Grunt', sub: 'Guerrero orco', raza: 'orco', tipo: 'unidad', vida: 160, vel: 145, arm: 1, kit: ['hachazo', 'fuerza_berserker', 'saqueo'], look: 'grunt', d: 'Fuerza bruta y saqueo.' },
  cazador:   { n: 'Cazador de Cabezas', sub: 'Lancero trol', raza: 'orco', tipo: 'unidad', vida: 110, vel: 155, arm: 0, kit: ['lanza_troll', 'rabia_berserker', 'regen_trol'], look: 'cazador', d: 'Lanzas que rebotan y regeneración trol.' },
  necrofago: { n: 'Necrófago', sub: 'Carroñero de la Plaga', raza: 'nomuerto', tipo: 'unidad', vida: 120, vel: 168, arm: 0, kit: ['garras', 'canibalizar', 'frenesi_necrofago'], look: 'necrofago', d: 'Rápido y se cura devorando.' },
  necromante:{ n: 'Necromante', sub: 'Brujo del Culto', raza: 'nomuerto', tipo: 'unidad', vida: 90, vel: 148, arm: 0, kit: ['rayo_oscuro', 'levantar_muertos', 'maldicion'], look: 'necromante', d: 'Levanta esqueletos y maldice.' },
  arquera:   { n: 'Arquera', sub: 'Centinela kaldorei', raza: 'elfo', tipo: 'unidad', vida: 95, vel: 162, arm: 0, kit: ['flecha', 'punteria', 'fusion_sombria'], look: 'arquera', d: 'Rápida y certera.' },
  driada:    { n: 'Dríade', sub: 'Hija de Cenarius', raza: 'elfo', tipo: 'unidad', vida: 105, vel: 165, arm: 1, kit: ['lanza_veneno', 'abolir_magia', 'inmunidad'], look: 'driada', d: 'Veneno, lentitud y resistencia.' },

  // ═══ Héroes de la Alianza ═══
  arthas: { n: 'Arthas', sub: 'Príncipe de Lordaeron · Paladín', raza: 'humano', tipo: 'heroe', precio: 0, vida: 150, vel: 150, arm: 3,
    kit: ['martillo_luz', 'luz_sagrada', 'escudo_divino', 'aura_devocion'], ult: 'resurreccion', look: 'arthas_paladin',
    d: 'Empieza como paladín. A nivel 10 decide su destino: la Luz o Frostmourne.',
    destino: { nivel: 10, cine: 'arthas', titulo: 'Frostmourne te llama', texto: 'En Rasganorte, la espada rúnica espera. Tus hombres están cansados y el enemigo no muere...',
      opciones: [
        { id: 'luz', n: 'Seguir la Luz', sub: 'Paladín Supremo', d: 'Rechazas la espada. Luz Sagrada se vuelve Nova Sagrada, ganas Martillo de Justicia, más armadura y más vida.',
          look: 'arthas_supremo', cine: 'arthas_luz', cambia: { luz_sagrada: 'nova_sagrada' }, agrega: ['martillo_justicia'], stats: { arm: 3, vida: 40 }, titulo: 'Arthas, Paladín Supremo' },
        { id: 'muerte', n: 'Tomar Frostmourne', sub: 'Caballero de la Muerte', d: 'La espada te consume: Espiral de la Muerte, Pacto de Muerte, Aura Profana, Ataque Hendiente y Animar Muertos. Más daño, menos cura.',
          look: 'arthas_dk', cine: 'arthas_muerte', cambia: { martillo_luz: 'frostmourne', luz_sagrada: 'espiral_muerte', escudo_divino: 'pacto_muerte', aura_devocion: 'aura_profana' }, agrega: ['hendiente'], ult: 'animar_muertos', stats: { dano: 0.2, arm: -1 }, titulo: 'Arthas, Caballero de la Muerte' },
      ],
      etapa2: { nivel: 20, de: 'muerte', cine: 'arthas_rey', n: 'El Rey Exánime', d: 'Te fundes con el Trono Helado: Aura de Escarcha y Frostmourne roba las almas de los caídos.', look: 'rey_exanime', agrega: ['aura_escarcha', 'roba_almas'], stats: { vida: 80, dano: 0.15 }, titulo: 'Arthas, el Rey Exánime' } } },
  jaina: { n: 'Jaina', sub: 'Archimaga de Dalaran', raza: 'humano', tipo: 'heroe', precio: 300, vida: 95, vel: 150, arm: 0,
    kit: ['arcano', 'ventisca', 'elemental_agua', 'aura_brillo'], ult: 'tele_masivo', look: 'jaina', d: 'Ventiscas y elementales de agua.' },
  muradin: { n: 'Muradin', sub: 'Rey de la Montaña', raza: 'humano', tipo: 'heroe', precio: 350, vida: 165, vel: 140, arm: 3,
    kit: ['martillo_enano', 'martillo_tormenta', 'atronar', 'golpe_aturdidor'], ult: 'avatar', look: 'muradin', d: 'Martillos, aturdimientos y forma de Avatar.' },
  kael: { n: 'Kael\'thas', sub: 'Mago de Sangre', raza: 'humano', tipo: 'heroe', precio: 450, vida: 100, vel: 150, arm: 0,
    kit: ['bola_fuego', 'ataque_llamas', 'destierro', 'sifon'], ult: 'fenix', look: 'kael', d: 'Fuego y magia de sangre. A nivel 10 elige: magia vil o Quel\'Thalas.',
    destino: { nivel: 10, cine: 'kael', titulo: 'El hambre de magia', texto: 'Tu pueblo sufre sin el Pozo del Sol. Illidan te ofrece el poder vil...',
      opciones: [
        { id: 'vil', n: 'Aceptar la magia vil', sub: 'Príncipe Vil', d: 'Ataque de Llamas se vuelve Llamas Viles; el sifón cura más. Pierdes vida máxima.', look: 'kael_vil', cine: 'kael_vil', cambia: { ataque_llamas: 'llamas_viles' }, stats: { dano: 0.2, vida: -20, robo: 0.03 }, titulo: 'Kael\'thas, Príncipe Vil' },
        { id: 'fiel', n: 'Fiel a Quel\'Thalas', sub: 'Guardián del Fénix', d: 'Más área, recarga y vida.', look: 'kael', stats: { area: 0.25, cd: 0.1, vida: 30 }, titulo: 'Kael\'thas, Guardián del Sol' },
      ] } },

  // ═══ Héroes de la Horda ═══
  grom: { n: 'Grom', sub: 'Maestro de Espadas', raza: 'orco', tipo: 'heroe', precio: 300, vida: 130, vel: 160, arm: 1,
    kit: ['espada_orca', 'imagen_reflejada', 'golpe_critico', 'viento_veloz'], ult: 'torbellino', look: 'grom', d: 'Críticos y torbellino. A nivel 10, Mannoroth le ofrece su sangre.',
    destino: { nivel: 10, cine: 'grom', titulo: 'La sangre de Mannoroth', texto: 'En Vallefresno, el foso de sangre demoníaca brilla. Tus guerreros están agotados...',
      opciones: [
        { id: 'beber', n: 'Beber la sangre', sub: 'Berserker demoníaco', d: 'Mucho más daño y Torbellino Sangriento, pero menos armadura. A nivel 20 llega la redención.', look: 'grom_sangre', cine: 'grom_beber', agrega: ['sangre_mannoroth'], ult: 'torbellino_llamas', stats: { dano: 0.25, arm: -2 }, titulo: 'Grom, Hijo de la Sangre' },
        { id: 'honor', n: 'Rechazar la sangre', sub: 'Espadachín de honor', d: 'Más crítico, evasión y velocidad.', look: 'grom', stats: { crit: 0.08, eva: 0.06, vel: 0.08 }, titulo: 'Grom, Espada de Honor' },
      ],
      etapa2: { nivel: 20, de: 'beber', cine: 'grom_redencion', n: 'Redención', d: 'Matas a Mannoroth y liberas a la Horda: ganas Grito de Libertad.', look: 'grom', agrega: ['grito_libertad'], stats: { arm: 3, vida: 60 }, titulo: 'Grom Hellscream, el Libertador' } } },
  thrall: { n: 'Thrall', sub: 'Vidente', raza: 'orco', tipo: 'heroe', precio: 350, vida: 115, vel: 150, arm: 1,
    kit: ['rayo', 'cadena_relampagos', 'espiritu_lobo', 'vision_lejana'], ult: 'terremoto', look: 'thrall', d: 'Relámpagos, lobos y terremotos.' },
  cairne: { n: 'Cairne', sub: 'Jefe Tauren', raza: 'orco', tipo: 'heroe', precio: 400, vida: 190, vel: 140, arm: 2,
    kit: ['totem', 'onda_choque', 'pisoton', 'aura_resistencia'], ult: 'reencarnacion', look: 'cairne', d: 'Enorme. Si cae, renace.' },
  rokhan: { n: 'Rokhan', sub: 'Cazador de Sombras', raza: 'orco', tipo: 'heroe', precio: 400, vida: 110, vel: 155, arm: 0,
    kit: ['lanza_vudu', 'ola_curativa', 'maleficio', 'guardias_serpiente'], ult: 'gran_vudu', rasgo: 'lanzas_rebote', look: 'rokhan', d: 'Vudú, serpientes y curación.' },

  // ═══ Héroes de la Plaga ═══
  kelthuzad: { n: 'Kel\'Thuzad', sub: 'Nigromante → Liche', raza: 'nomuerto', tipo: 'heroe', precio: 350, vida: 100, vel: 145, arm: 1,
    kit: ['rayo_escarcha', 'nova_escarcha', 'armadura_escarcha', 'ritual_oscuro'], ult: 'muerte_descomposicion', look: 'kelthuzad_vivo', d: 'Hielo y muerte. A nivel 10 renace como Liche.',
    destino: { nivel: 10, cine: 'kelthuzad', titulo: 'El Pozo del Sol', texto: 'Arthas sumerge tus restos en el Pozo del Sol. Vuelves... como algo más.',
      opciones: [ { id: 'liche', n: 'Renacer como Liche', sub: 'Liche', d: 'Más vida, más armadura y novas más grandes.', look: 'kelthuzad', stats: { vida: 60, arm: 2, area: 0.2 }, titulo: 'Kel\'Thuzad, el Liche' } ] } },
  tichondrius: { n: 'Tichondrius', sub: 'Señor del Terror', raza: 'nomuerto', tipo: 'heroe', precio: 400, vida: 125, vel: 150, arm: 1,
    kit: ['garras_terror', 'enjambre_carronero', 'sueno', 'aura_vampirica'], ult: 'infernal', look: 'tichondrius', d: 'Vampirismo y un Infernal.' },
  anubarak: { n: 'Anub\'arak', sub: 'Señor de las Criptas', raza: 'nomuerto', tipo: 'heroe', precio: 450, vida: 175, vel: 135, arm: 3,
    kit: ['pinzas', 'empalar', 'caparazon', 'escarabajos'], ult: 'langostas', look: 'anubarak', d: 'Púas, escarabajos y un enjambre de langostas.' },
  sylvanas: { n: 'Sylvanas', sub: 'Forestal → Alma en Pena', raza: 'nomuerto', tipo: 'heroe', precio: 500, vida: 105, vel: 160, arm: 0,
    kit: ['flecha_forestal', 'flecha_penetrante', 'lamento', 'silencio'], ult: 'encanto', look: 'sylvanas_viva', d: 'Muere a nivel 10 y vuelve como banshee; a nivel 20, Reina Alma en Pena.',
    destino: { nivel: 10, cine: 'sylvanas', titulo: 'La caída de Quel\'Thalas', texto: 'Arthas te arranca el alma y te convierte en banshee...',
      opciones: [ { id: 'banshee', n: 'Alma en Pena', sub: 'Banshee', d: 'Te vuelves etérea: más evasión y Flecha Negra.', look: 'sylvanas_banshee', agrega: ['flecha_negra'], stats: { eva: 0.08 }, titulo: 'Sylvanas, Alma en Pena' } ],
      etapa2: { nivel: 20, de: 'banshee', cine: 'sylvanas_reina', n: 'Reina Alma en Pena', d: 'Recuperas tu cuerpo y te liberas del Rey Exánime: Exploradora Oscura.', look: 'sylvanas_oscura', stats: { dano: 0.2, vida: 50, proy: 1 }, titulo: 'Sylvanas, la Reina Alma en Pena' } } },

  // ═══ Héroes de los Elfos de la Noche ═══
  illidan: { n: 'Illidan', sub: 'Cazador de Demonios', raza: 'elfo', tipo: 'heroe', precio: 450, vida: 130, vel: 165, arm: 1,
    kit: ['gujas', 'quemadura_mana', 'inmolacion', 'evasion'], ult: 'metamorfosis', look: 'illidan', d: 'Ágil e inmolante. A nivel 10, el Cráneo de Gul\'dan.',
    destino: { nivel: 10, cine: 'illidan', titulo: 'El Cráneo de Gul\'dan', texto: 'El cráneo susurra. Con su poder podrías destruir a la Legión... o convertirte en ella.',
      opciones: [
        { id: 'craneo', n: 'Consumir el Cráneo', sub: 'Forma demoníaca', d: 'Te vuelves demonio para siempre: Forma Demoníaca (más vida y daño) y todo tu fuego abarca más área.', look: 'illidan_demonio', cine: 'illidan_craneo', agrega: ['forma_demonio'], stats: { area: 0.2, eva: -0.03 }, titulo: 'Illidan, el Traidor' },
        { id: 'juramento', n: 'Mantener el juramento', sub: 'Cazador de Demonios', d: 'Fiel a tu juramento: más evasión, velocidad y recarga.', look: 'illidan', agrega: ['juramento'], stats: { cd: 0.08 }, titulo: 'Illidan, el Cazador' },
      ] } },
  tyrande: { n: 'Tyrande', sub: 'Sacerdotisa de la Luna', raza: 'elfo', tipo: 'heroe', precio: 350, vida: 110, vel: 155, arm: 1,
    kit: ['flecha_lunar', 'buho', 'flechas_abrasadoras', 'aura_fidelidad'], ult: 'lluvia_estrellas', rasgo: 'flechas_penetrantes', look: 'tyrande', d: 'Flechas lunares y una lluvia de estrellas.' },
  malfurion: { n: 'Malfurion', sub: 'Guardián del Bosque', raza: 'elfo', tipo: 'heroe', precio: 400, vida: 115, vel: 150, arm: 1,
    kit: ['ataque_natural', 'raices', 'fuerza_naturaleza', 'aura_espinas'], ult: 'tranquilidad', look: 'malfurion', d: 'Raíces, treants y espinas.' },
  maiev: { n: 'Maiev', sub: 'Celadora', raza: 'elfo', tipo: 'heroe', precio: 450, vida: 120, vel: 160, arm: 2,
    kit: ['umbra', 'abanico', 'golpe_sombra', 'parpadeo'], ult: 'venganza', look: 'maiev', d: 'Cuchillas en abanico y parpadeo.' },

  // ═══ Héroes de la Taberna ═══
  vashj: { n: 'Lady Vashj', sub: 'Bruja del Mar', raza: 'taberna', tipo: 'heroe', precio: 500, vida: 110, vel: 150, arm: 1,
    kit: ['flecha_naga', 'flecha_bifurcada', 'flechas_escarcha', 'escudo_mana'], ult: 'tornado', look: 'vashj', d: 'Flechas en abanico y un tornado.' },
  chen: { n: 'Chen', sub: 'Maestro Cervecero', raza: 'taberna', tipo: 'heroe', precio: 500, vida: 155, vel: 150, arm: 2,
    kit: ['baston', 'nube_ebria', 'aliento_fuego', 'sentido_ebrio'], ult: 'division', look: 'chen', d: 'Cerveza, fuego y tres pandas.' },
  rexxar: { n: 'Rexxar', sub: 'Señor de las Bestias', raza: 'taberna', tipo: 'heroe', precio: 500, vida: 150, vel: 150, arm: 1,
    kit: ['hachas_rexxar', 'oso', 'puercoespin', 'halcon'], ult: 'estampida', look: 'rexxar', d: 'Un ejército de bestias.' },
  magtheridon: { n: 'Magtheridon', sub: 'Señor del Abismo', raza: 'taberna', tipo: 'heroe', precio: 600, vida: 200, vel: 135, arm: 3,
    kit: ['hendidura', 'lluvia_fuego', 'aullido_terror', 'hendiente_abismo'], ult: 'portal_condenatorio', look: 'magtheridon', d: 'El dueño original del Ataque Hendiente.' },
  tinker: { n: 'Gazlowe', sub: 'Manitas Goblin', raza: 'taberna', tipo: 'heroe', precio: 550, vida: 120, vel: 150, arm: 2,
    kit: ['llave', 'cohetes', 'fabrica', 'ingenieria'], ult: 'robo_goblin', look: 'tinker', d: 'Cohetes y goblins mecánicos.' },
  firelord: { n: 'Señor del Fuego', sub: 'Elemental de lava', raza: 'taberna', tipo: 'heroe', precio: 550, vida: 125, vel: 145, arm: 1,
    kit: ['bola_lava', 'quemar_alma', 'engendro_lava', 'incinerar'], ult: 'volcan', look: 'firelord', d: 'Todo arde y explota.' },
  oveja: { n: 'La Oveja', sub: 'Personaje secreto', raza: 'taberna', tipo: 'heroe', secreto: true, vida: 260, vel: 175, arm: 6,
    kit: ['cabezazo', 'balido', 'lana_acero', 'rebano'], ult: 'polimorfia', look: 'oveja', d: 'Venciste a la Oveja Rancia. Ahora es tuya. Bee.',
    destino: { nivel: 10, titulo: 'La lana se pudre', texto: 'Algo rancio despierta en tu interior...',
      opciones: [ { id: 'rancia', n: 'Oveja Rancia', sub: 'Forma definitiva', d: 'Creces y todo se duplica: vida, daño y armadura.', look: 'oveja', crece: 1.6, stats: { vida: 260, dano: 1, arm: 6, area: 0.3 }, titulo: 'La Oveja Rancia' } ] } },
  alquimista: { n: 'Alquimista', sub: 'Goblin sobre su ogro', raza: 'taberna', tipo: 'heroe', precio: 550, vida: 160, vel: 145, arm: 2,
    kit: ['punetazo_ogro', 'bomba_acido', 'niebla_curativa', 'furia_quimica'], ult: 'transmutar', look: 'alquimista', d: 'Ácido, curación y oro.' },
};

// ─── Objetos (los comparten todos; hasta 6) ───
const OBJ = {
  garras:     { n: 'Garras de Ataque', ico: '🗡', st: { dano: 0.1 }, d: '+10 % de daño por nivel.' },
  anillo_prot:{ n: 'Anillo de Protección', ico: '💍', st: { arm: 1.5 }, d: '+1.5 de armadura por nivel.' },
  botas:      { n: 'Botas de Velocidad', ico: '👢', st: { vel: 0.08 }, d: '+8 % de velocidad por nivel.' },
  anillo_regen:{ n: 'Anillo de Regeneración', ico: '💚', st: { regen: 0.4 }, d: '+0.4 de vida por segundo por nivel.' },
  periapto:   { n: 'Periapto de Vitalidad', ico: '❤', st: { vida: 25 }, d: '+25 de vida máxima por nivel.' },
  mascara:    { n: 'Máscara de la Muerte', ico: '💀', st: { robo: 0.025 }, d: 'Robas 2.5 % del daño como vida.' },
  orbe_fuego: { n: 'Orbe de Fuego', ico: '🔮', st: { area: 0.12 }, d: '+12 % de área por nivel.' },
  tomo:       { n: 'Tomo de Experiencia', ico: '📘', st: { xp: 0.1 }, d: '+10 % de experiencia por nivel.' },
  colgante:   { n: 'Colgante de Maná', ico: '🔷', st: { cd: 0.06 }, d: '-6 % de recarga por nivel.' },
  talisman:   { n: 'Talismán de Evasión', ico: '🍀', st: { eva: 0.04 }, d: '+4 % de evasión por nivel.' },
  gema:       { n: 'Gema de Visión Verdadera', ico: '💎', st: { iman: 0.3 }, d: '+30 % de radio para recoger.' },
  medallon:   { n: 'Medallón de Coraje', ico: '🏅', st: { crit: 0.04, critM: 0.1 }, d: '+4 % de crítico por nivel.' },
  bolsa:      { n: 'Bolsa del Mercader Goblin', ico: '💰', st: { oro: 0.15 }, d: '+15 % de oro por nivel.' },
  cuerno:     { n: 'Cuerno de la Horda', ico: '📯', st: { proy: 0.34, dproy: 0.04 }, d: 'Proyectiles extra (1 cada 3 niveles).' },
};

// ─── Mejoras permanentes (Altar de los Ancestros) ───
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
  revivir:{ n: 'Ankh de Reencarnación', ico: '☥', max: 1, precio: 900, st: { revivir: 1 }, d: 'Revives una vez por partida' },
  suerte: { n: 'Suerte', ico: '🍀', max: 5, precio: 150, st: { suerte: 0.06 }, d: 'Más cofres y mejores cartas' },
};

// ─── Enemigos ───
// forma: humanoide · bestia · arana · volador · elemental · ogro (humanoide grande)
const EN = {
  kobold:   { n: 'Kobold', vida: 14, vel: 70, dano: 6, r: 10, xp: 1, look: 'kobold' },
  gnoll:    { n: 'Gnoll', vida: 22, vel: 74, dano: 8, r: 11, xp: 1, look: 'gnoll' },
  gnoll_arq:{ n: 'Gnoll Arquero', vida: 18, vel: 66, dano: 7, r: 11, xp: 2, look: 'gnoll_arq', dispara: { cd: 2.6, vel: 260, dano: 7, dist: 260, c: '#e0d0a0' } },
  lobo:     { n: 'Lobo', vida: 18, vel: 105, dano: 7, r: 11, xp: 1, look: 'lobo' },
  murloc:   { n: 'Múrloc', vida: 16, vel: 92, dano: 6, r: 10, xp: 1, look: 'murloc' },
  bandido:  { n: 'Bandido', vida: 34, vel: 80, dano: 10, r: 11, xp: 2, look: 'bandido' },
  ogro:     { n: 'Ogro', vida: 120, vel: 62, dano: 16, r: 18, xp: 6, look: 'ogro', pesado: true },
  zombi:    { n: 'Aldeano Apestado', vida: 26, vel: 60, dano: 8, r: 11, xp: 1, look: 'zombi' },
  esqueleto:{ n: 'Esqueleto', vida: 30, vel: 82, dano: 9, r: 11, xp: 2, look: 'esqueleto' },
  necro_en: { n: 'Necrófago', vida: 34, vel: 110, dano: 9, r: 11, xp: 2, look: 'necrofago' },
  necromante_en: { n: 'Acólito del Culto', vida: 30, vel: 64, dano: 8, r: 11, xp: 3, look: 'acolito', dispara: { cd: 2.8, vel: 240, dano: 10, dist: 280, c: '#b080ff' } },
  abominacion:{ n: 'Abominación', vida: 180, vel: 60, dano: 20, r: 20, xp: 8, look: 'abominacion', pesado: true },
  gargola:  { n: 'Gárgola', vida: 40, vel: 125, dano: 10, r: 12, xp: 3, look: 'gargola', vuela: true },
  arana:    { n: 'Araña de Cripta', vida: 70, vel: 78, dano: 13, r: 15, xp: 4, look: 'arana_cripta', dispara: { cd: 3.2, vel: 280, dano: 12, dist: 240, c: '#c0e080' } },
  satiro:   { n: 'Sátiro', vida: 44, vel: 92, dano: 12, r: 12, xp: 2, look: 'satiro' },
  satiro_br:{ n: 'Sátiro Embaucador', vida: 40, vel: 70, dano: 10, r: 12, xp: 3, look: 'satiro_br', dispara: { cd: 2.5, vel: 260, dano: 12, dist: 280, c: '#90ff60' } },
  furbolg:  { n: 'Furbolg', vida: 110, vel: 72, dano: 16, r: 16, xp: 5, look: 'furbolg', pesado: true },
  centauro: { n: 'Centauro', vida: 80, vel: 100, dano: 14, r: 16, xp: 4, look: 'centauro', dispara: { cd: 2.4, vel: 340, dano: 12, dist: 300, c: '#e0d0b0' } },
  cazador_vil:{ n: 'Cazador Vil', vida: 70, vel: 128, dano: 14, r: 13, xp: 4, look: 'cazador_vil' },
  nerubiano:{ n: 'Guerrero Nerubiano', vida: 90, vel: 88, dano: 15, r: 14, xp: 4, look: 'nerubiano' },
  wendigo:  { n: 'Wendigo', vida: 120, vel: 80, dano: 17, r: 16, xp: 5, look: 'wendigo' },
  lobo_escarcha:{ n: 'Lobo de Escarcha', vida: 60, vel: 125, dano: 12, r: 12, xp: 3, look: 'lobo_escarcha' },
  gigante:  { n: 'Gigante de Escarcha', vida: 420, vel: 52, dano: 28, r: 26, xp: 15, look: 'gigante', pesado: true },
  wyrm:     { n: 'Wyrm de Escarcha', vida: 150, vel: 105, dano: 18, r: 18, xp: 8, look: 'wyrm', vuela: true, dispara: { cd: 3, vel: 300, dano: 16, dist: 280, c: '#bfe8ff' } },
  guardia_vil_en:{ n: 'Guardia Vil', vida: 160, vel: 92, dano: 20, r: 16, xp: 6, look: 'guardia_vil' },
  infernal_en:{ n: 'Infernal', vida: 300, vel: 70, dano: 26, r: 22, xp: 10, look: 'infernal', pesado: true },
  apocaliptico:{ n: 'Guardia Apocalíptico', vida: 380, vel: 85, dano: 30, r: 22, xp: 14, look: 'apocaliptico', vuela: true, dispara: { cd: 3, vel: 320, dano: 24, dist: 300, c: '#ff6030' } },
  oveja_exp:{ n: 'Oveja Explosiva', vida: 400, vel: 150, dano: 40, r: 10, xp: 3, look: 'oveja', explota: 110 },
  satiro_hyjal:{ n: 'Sátiro Infernal', vida: 110, vel: 105, dano: 18, r: 13, xp: 4, look: 'satiro' },
};

// Jefes: patrones de ataque (embestida, anillo, invocar, lluvia, pisoton)
const JEFES = {
  rey_murloc: { n: 'Rey Múrloc Mrgl', vida: 1600, vel: 85, dano: 18, r: 24, look: 'rey_murloc', tam: 2.1, tamS: 1.6, pat: ['invocar', 'embestida'], invoca: 'murloc' },
  jefe_ogro:  { n: 'Jefe Ogro Mok\'Nathal', vida: 3200, vel: 70, dano: 26, r: 30, look: 'jefe_ogro', tam: 1.7, tamS: 1.4, pat: ['pisoton', 'embestida'] },
  hogger:     { n: 'Hogger, el Gran Gnoll', vida: 6000, vel: 80, dano: 30, r: 30, look: 'hogger', tam: 2.6, tamS: 1.9, pat: ['embestida', 'invocar', 'pisoton'], invoca: 'gnoll', final: true },
  abom_gig:   { n: 'Abominación Colosal', vida: 4500, vel: 60, dano: 30, r: 34, look: 'abominacion', tam: 1.7, tamS: 1.6, pat: ['anillo', 'pisoton'] },
  sumo_nigro: { n: 'Sumo Sacerdote del Culto', vida: 5000, vel: 70, dano: 26, r: 22, look: 'acolito', tam: 2, tamS: 1.9, pat: ['anillo', 'invocar'], invoca: 'esqueleto' },
  malganis:   { n: 'Mal\'Ganis', vida: 11000, vel: 95, dano: 36, r: 30, look: 'tichondrius', tam: 2.2, tamS: 1.6, pat: ['embestida', 'anillo', 'invocar', 'lluvia'], invoca: 'gargola', final: true },
  ursa:       { n: 'Anciano Furbolg Ursa', vida: 8000, vel: 80, dano: 34, r: 30, look: 'ursa', tam: 1.9, tamS: 1.5, pat: ['pisoton', 'embestida'] },
  khan:       { n: 'Khan Centauro', vida: 9000, vel: 110, dano: 34, r: 28, look: 'khan', tam: 1.9, tamS: 1.4, pat: ['anillo', 'embestida', 'invocar'], invoca: 'centauro' },
  mannoroth:  { n: 'Mannoroth el Destructor', vida: 20000, vel: 90, dano: 44, r: 38, look: 'mannoroth', tam: 2.4, tamS: 1.3, pat: ['lluvia', 'pisoton', 'embestida', 'anillo'], final: true },
  rey_nerub:  { n: 'Rey Nerubiano', vida: 14000, vel: 85, dano: 40, r: 32, look: 'rey_nerub', tam: 2.1, tamS: 1.6, pat: ['invocar', 'embestida', 'anillo'], invoca: 'nerubiano' },
  wendigo_rey:{ n: 'Señor Wendigo', vida: 16000, vel: 85, dano: 42, r: 32, look: 'wendigo_rey', tam: 2.2, tamS: 1.6, pat: ['pisoton', 'embestida'] },
  sapphiron:  { n: 'Sapphiron, Wyrm de Escarcha', vida: 34000, vel: 95, dano: 52, r: 42, look: 'wyrm', tam: 2.6, tamS: 1.5, pat: ['anillo', 'lluvia', 'embestida', 'invocar'], invoca: 'lobo_escarcha', final: true },
  azgalor:    { n: 'Azgalor', vida: 24000, vel: 90, dano: 52, r: 36, look: 'azgalor', tam: 2.2, tamS: 1.3, pat: ['lluvia', 'pisoton', 'invocar'], invoca: 'guardia_vil_en' },
  kazrogal:   { n: 'Kaz\'rogal', vida: 26000, vel: 95, dano: 56, r: 36, look: 'apocaliptico', tam: 2, tamS: 1.3, pat: ['embestida', 'anillo', 'pisoton'] },
  oveja_rancia: { n: 'La Oveja Rancia', vida: 250000, def: 0.75, vel: 150, dano: 90, r: 30, look: 'oveja', tam: 3, tamS: 4, pat: ['embestida', 'balido', 'explosion'], invoca: 'oveja_exp', oveja: true },
  archimonde: { n: 'Archimonde el Profanador', vida: 60000, vel: 95, dano: 64, r: 46, look: 'archimonde', tam: 2.6, tamS: 1.9, pat: ['lluvia', 'anillo', 'embestida', 'invocar', 'pisoton'], invoca: 'infernal_en', final: true },
};

// ─── Mapas (cada uno, una dificultad) ───
// oleadas: [minuto desde, lista de enemigos] · jefes: [minuto, id]
const MAPAS = [
  { id: 'lordaeron', n: 'Costas de Lordaeron', dif: 'Fácil', mult: 1, c: '#5c8a3a', suelo: ['#4f7d33', '#5e8f3c', '#46702d'], deco: ['arbol', 'arbol', 'roca', 'flor', 'arbusto', 'hongo'],
    d: 'Pastos verdes, kobolds y gnolls. Hogger espera al final.',
    oleadas: [[0, ['kobold', 'lobo']], [2, ['kobold', 'gnoll', 'murloc']], [4, ['gnoll', 'gnoll_arq', 'murloc', 'lobo']], [7, ['bandido', 'gnoll', 'gnoll_arq']], [10, ['bandido', 'ogro', 'gnoll_arq', 'lobo']], [13, ['ogro', 'bandido', 'gnoll']]],
    jefes: [[5, 'rey_murloc'], [10, 'jefe_ogro'], [15, 'hogger']] },
  { id: 'stratholme', n: 'Stratholme en llamas', dif: 'Normal', mult: 1.45, c: '#7a5a4a', suelo: ['#5a4a40', '#665446', '#4e4038'], deco: ['ruina', 'casa_q', 'fuego', 'hueso', 'roca'],
    d: 'La ciudad apestada. Mal\'Ganis te espera.',
    oleadas: [[0, ['zombi']], [1.5, ['zombi', 'esqueleto']], [3, ['necro_en', 'esqueleto', 'zombi']], [5, ['necro_en', 'necromante_en', 'gargola']], [8, ['abominacion', 'gargola', 'necro_en']], [11, ['abominacion', 'arana', 'necromante_en', 'gargola']]],
    jefes: [[5, 'abom_gig'], [10, 'sumo_nigro'], [15, 'malganis']] },
  { id: 'vallefresno', n: 'Vallefresno', dif: 'Difícil', mult: 2, c: '#3a6a5a', suelo: ['#2f5a4c', '#386656', '#284e42'], deco: ['arbol_v', 'arbol_v', 'roca', 'flor_v', 'luz'],
    d: 'El bosque sagrado corrompido por la Legión.',
    oleadas: [[0, ['satiro']], [2, ['satiro', 'satiro_br']], [4, ['furbolg', 'satiro', 'centauro']], [7, ['centauro', 'cazador_vil', 'satiro_br']], [10, ['guardia_vil_en', 'cazador_vil', 'furbolg']], [13, ['guardia_vil_en', 'infernal_en', 'centauro']]],
    jefes: [[5, 'ursa'], [10, 'khan'], [15, 'mannoroth']] },
  { id: 'rasganorte', n: 'Rasganorte', dif: 'Pesadilla', mult: 2.7, c: '#9ab8d0', suelo: ['#cfdde8', '#bfd0de', '#dbe6ee'], deco: ['pino_n', 'pino_n', 'hielo', 'roca_n', 'hueso'],
    d: 'Hielo eterno, nerubianos y un wyrm de escarcha.',
    oleadas: [[0, ['lobo_escarcha', 'necro_en']], [2, ['nerubiano', 'lobo_escarcha']], [4, ['nerubiano', 'arana', 'wendigo']], [7, ['wendigo', 'wyrm', 'nerubiano']], [10, ['gigante', 'wyrm', 'arana']], [13, ['gigante', 'wendigo', 'wyrm', 'nerubiano']]],
    jefes: [[5, 'rey_nerub'], [10, 'wendigo_rey'], [15, 'sapphiron']] },
  { id: 'hyjal', n: 'Monte Hyjal', dif: 'Infierno', mult: 3.6, c: '#8a3a2a', suelo: ['#4a3a30', '#553f32', '#3f312a'], deco: ['arbol_q', 'fuego', 'roca', 'crater', 'fuego'],
    d: 'La batalla final contra la Legión Ardiente.',
    oleadas: [[0, ['satiro_hyjal', 'cazador_vil']], [2, ['guardia_vil_en', 'cazador_vil']], [4, ['infernal_en', 'guardia_vil_en', 'satiro_hyjal']], [7, ['apocaliptico', 'guardia_vil_en', 'cazador_vil']], [10, ['apocaliptico', 'infernal_en', 'guardia_vil_en']], [13, ['apocaliptico', 'infernal_en', 'cazador_vil', 'guardia_vil_en']]],
    jefes: [[5, 'azgalor'], [10, 'kazrogal'], [15, 'archimonde']] },
];

const DURACION = 15 * 60;
const MINUTO_OVEJA = 30;      // la Oveja Rancia llega al minuto 30 (si sigues luchando tras la victoria o en Infinito)    // segundos de una partida normal (el jefe final llega al minuto 15)
const NIVEL_ULT = 6;          // nivel en que se ofrece la definitiva (como en Warcraft III)
const MAX_HAB = 5, MAX_ULT = 3, MAX_OBJ = 6, MAX_OBJ_NIVEL = 5;

// Sprites renderizados de Warcraft III (cuando los haya): id de look → archivo en assets/sprites/
// Mientras esté vacío, todo se dibuja por código (arte.js).
const SPRITES = {};
