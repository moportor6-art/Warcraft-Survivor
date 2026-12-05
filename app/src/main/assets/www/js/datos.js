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
  legion:   { n: 'Legión Ardiente',  c: '#5ccf3a' },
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
  fusion_sombria:{ n: 'Fusión Sombría', ico: '◐', t: 'pasiva', c: '#7090ff', st: { eva: 0.02 }, invis: { espera: 1 }, d: 'Si dejas de atacar 1 segundo te fundes con las sombras: eres invisible y los enemigos te pierden la pista hasta que vuelvas a atacar.' },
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
  viento_veloz:{ n: 'Viento Veloz', ico: '💨', t: 'buff', c: '#c0f0ff', cd: 12, dur: 4, st: { vel: 0.4, dano: 0.3 }, invis: { espera: 2, dur: true }, mas: { dur: 0.6 }, d: 'Si dejas de atacar 2 segundos corres invisible y más rápido; tu primer golpe al salir pega más.' },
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
  maleficio:  { n: 'Maleficio', ico: '🐸', t: 'area', c: '#a0ff60', dano: 10, cd: 7, r: 90, cant: 1, retraso: 0, poli: 'rana', dur: 2.5, vulnera: 0.25, mas: { r: 8, dur: 0.3 }, d: 'Convierte a los enemigos en ranas indefensas.' },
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

// ── Unidades básicas nuevas (0.4) ──
Object.assign(H, {
  // Alianza
  espada_caballero: { n: 'Espada del Caballero', ico: '⚔', t: 'tajo', c: '#e6ecf6', dano: 19, cd: 1.0, r: 78, d: 'Tajos desde el caballo.' },
  carga_caballero: { n: 'Carga', ico: '🐎', t: 'buff', c: '#d8e4ff', cd: 11, dur: 3, st: { vel: 0.45, dano: 0.25 }, inmune: 0.4, mas: { dur: 0.4 }, d: 'Galopa a toda velocidad y golpea más fuerte.' },
  barda: { n: 'Barda de Acero', ico: '🛡', t: 'pasiva', st: { arm: 2, vida: 20 }, d: 'El caballo acorazado aguanta mucho más.' },
  rayo_sagrado: { n: 'Proyectil Sagrado', ico: '✧', t: 'disparo', c: '#fff0b0', dano: 11, cd: 0.85, vel: 520, cant: 1, tam: 5, d: 'Proyectiles de luz.' },
  sanar: { n: 'Sanar', ico: '✚', t: 'cura', c: '#fff2a0', cd: 6, cura: 0.1, mas: { cura: 0.015 }, d: 'Te curas cada pocos segundos.' },
  fuego_interno: { n: 'Fuego Interno', ico: '🔆', t: 'pasiva', st: { dano: 0.08, arm: 1 }, d: 'Más daño y armadura.' },
  misil_hechicera: { n: 'Misil Arcano', ico: '✦', t: 'disparo', c: '#e0a0ff', dano: 12, cd: 0.85, vel: 520, cant: 1, tam: 5, d: 'Misiles de magia arcana.' },
  ralentizar: { n: 'Ralentizar', ico: '🐌', t: 'area', c: '#c8a0ff', dano: 6, cd: 5, r: 95, cant: 1, retraso: 0, lento: 0.5, dur: 3, mas: { r: 8 }, d: 'Los enemigos de una zona se vuelven muy lentos.' },
  polimorfia_h: { n: 'Polimorfia', ico: '🐑', t: 'area', c: '#ffd0ff', dano: 4, cd: 8, r: 70, cant: 1, retraso: 0, poli: 'oveja', dur: 3, vulnera: 0.2, mas: { r: 8, dur: 0.3 }, d: 'Convierte en ovejas a los enemigos de una zona.' },
  martillo_grifo: { n: 'Martillo de Tormenta', ico: '⚡', t: 'disparo', c: '#a8d8ff', dano: 18, cd: 1.1, vel: 520, cant: 1, tam: 7, perf: 2, d: 'Martillos que atraviesan a varios enemigos.' },
  martillos_rebote: { n: 'Martillos de Tormenta', ico: '↯', t: 'pasiva', st: { perf: 0.5, dproy: 0.08 }, d: 'Tus martillos atraviesan aún más.' },
  vuelo_grifo: { n: 'Jinete de Grifo', ico: '🦅', t: 'pasiva', st: { vel: 0.08, eva: 0.04 }, d: 'Vuelas: más rápido y difícil de alcanzar.' },
  // Horda
  espada_incursor: { n: 'Espada del Incursor', ico: '⚔', t: 'tajo', c: '#f0e0c8', dano: 16, cd: 0.85, r: 76, d: 'Tajos desde el lobo.' },
  red: { n: 'Red de Captura', ico: '🕸', t: 'area', c: '#d0c0a0', dano: 6, cd: 7, r: 70, cant: 1, retraso: 0, aturde: 2, mas: { r: 8 }, d: 'Atrapa a los enemigos de una zona.' },
  pillaje: { n: 'Pillaje', ico: '💰', t: 'pasiva', st: { oro: 0.12, vel: 0.06 }, d: 'Más oro y más velocidad.' },
  rayo_chaman: { n: 'Rayo del Chamán', ico: '⚡', t: 'disparo', c: '#a8e0ff', dano: 12, cd: 0.85, vel: 620, cant: 1, tam: 4, d: 'Rayos de los espíritus.' },
  ansia_sangre: { n: 'Ansia de Sangre', ico: '🩸', t: 'buff', c: '#ff5040', cd: 14, dur: 6, st: { cd: 0.3, dano: 0.15 }, crece: 1.15, mas: { dur: 0.6 }, d: 'Creces y atacas mucho más rápido un rato.' },
  escudo_relampago: { n: 'Escudo de Relámpagos', ico: '🌩', t: 'aura', c: '#a8e0ff', dano: 10, r: 80, mas: { r: 6 }, d: 'Un escudo eléctrico daña a los que te rodean.' },
  golpe_tauren: { n: 'Golpe de Tauren', ico: '🪵', t: 'tajo', c: '#e0c090', dano: 26, cd: 1.25, r: 86, d: 'Golpes enormes con el tótem.' },
  pulverizar: { n: 'Pulverizar', ico: '💥', t: 'pasiva', st: { hend: 0.2 }, d: 'Tus golpes alcanzan a todos los de alrededor.' },
  piel_tauren: { n: 'Resistencia Tauren', ico: '🐂', t: 'pasiva', st: { vida: 30, regen: 0.4 }, d: 'Más vida y regeneración.' },
  lanza_wyvern: { n: 'Lanza Envenenada', ico: '➶', t: 'disparo', c: '#a0e070', dano: 15, cd: 0.9, vel: 560, cant: 1, tam: 5, veneno: 0.5, d: 'Lanzas que envenenan.' },
  armas_envenenadas: { n: 'Armas Envenenadas', ico: '☠', t: 'pasiva', st: { lentoP: 0.12, dproy: 0.06 }, d: 'Tus lanzas ralentizan y pegan más.' },
  vuelo_wyvern: { n: 'Jinete de Wyvern', ico: '🐉', t: 'pasiva', st: { vel: 0.08, eva: 0.04 }, d: 'Vuelas: más rápido y difícil de alcanzar.' },
  // Plaga
  cuchilla_abom: { n: 'Cuchilla de Carnicero', ico: '🔪', t: 'tajo', c: '#d0e0a0', dano: 22, cd: 1.15, r: 80, d: 'Golpes de cuchilla.' },
  nube_enfermedad: { n: 'Nube de Enfermedad', ico: '☣', t: 'aura', c: '#a0d060', dano: 7, r: 90, lento: 0.15, mas: { r: 8 }, d: 'Una peste daña a los que se acercan.' },
  rayo_banshee: { n: 'Lamento Espectral', ico: '👻', t: 'disparo', c: '#c0d8e8', dano: 12, cd: 0.85, vel: 480, cant: 1, tam: 6, d: 'Proyectiles espectrales.' },
  maldicion_banshee: { n: 'Maldición', ico: '☠', t: 'area', c: '#9080b0', dano: 6, cd: 5, r: 90, cant: 1, retraso: 0.2, vulnera: 0.25, lento: 0.2, dur: 3, mas: { r: 8 }, d: 'Los malditos fallan y reciben más daño.' },
  concha_antimagia: { n: 'Concha Antimagia', ico: '◯', t: 'escudo', c: '#a0ffb0', cd: 15, dur: 1.6, mas: { dur: 0.3 }, d: 'Una burbuja te hace intocable un momento.' },
  telarana_disparo: { n: 'Púa de Cripta', ico: '➶', t: 'disparo', c: '#c0e080', dano: 15, cd: 0.95, vel: 500, cant: 1, tam: 6, d: 'Lanza púas a distancia.' },
  telarana: { n: 'Telaraña', ico: '🕸', t: 'area', c: '#e8f0e0', dano: 4, cd: 6, r: 75, cant: 1, retraso: 0, aturde: 1.6, mas: { r: 8 }, d: 'Atrapa a los enemigos en una telaraña.' },
  enterrarse: { n: 'Enterrarse', ico: '⛰', t: 'escudo', c: '#c0a070', cd: 14, dur: 1.5, mas: { dur: 0.3 }, d: 'Te escondes bajo tierra: nada te toca.' },
  garra_gargola: { n: 'Garras de Piedra', ico: '〃', t: 'tajo', c: '#b8b0c8', dano: 13, cd: 0.7, r: 68, d: 'Zarpazos en picada.' },
  forma_piedra: { n: 'Forma de Piedra', ico: '🗿', t: 'buff', c: '#b0a8a0', cd: 18, dur: 4, st: { arm: 12, regen: 6, vel: -0.6 }, alt: true, mas: { dur: 0.5 }, d: 'Te vuelves estatua: casi inmune y regeneras rapidísimo, pero lento.' },
  vuelo_gargola: { n: 'Alas de Gárgola', ico: '🦇', t: 'pasiva', st: { vel: 0.1, eva: 0.03 }, d: 'Vuelas: más rápido y esquivo.' },
  // Elfos de la Noche
  guja_lunar: { n: 'Guja Lunar', ico: '☾', t: 'disparo', c: '#d8e0ff', dano: 14, cd: 0.9, vel: 520, cant: 1, tam: 6, reb: 2, mas: { reb: 0.5 }, d: 'Gujas que rebotan entre enemigos.' },
  centinela: { n: 'Centinela', ico: '🦉', t: 'pasiva', st: { iman: 0.2, crit: 0.04 }, d: 'Un búho vigila: recoges desde más lejos y aciertas más críticos.' },
  zarpazo: { n: 'Zarpazo', ico: '🐾', t: 'tajo', c: '#e0d0b0', dano: 17, cd: 0.95, r: 76, d: 'Zarpazos de druida.' },
  rejuvenecer: { n: 'Rejuvenecer', ico: '🌿', t: 'cura', c: '#a0ffa0', cd: 8, cura: 0.12, mas: { cura: 0.02 }, d: 'La naturaleza te cura.' },
  forma_oso: { n: 'Forma de Oso', ico: '🐻', t: 'buff', c: '#c09060', cd: 22, dur: 12, st: { arm: 4, vida: 80, dano: 0.35 }, crece: 1.15, alt: true, mas: { dur: 1.5 }, d: 'Te conviertes en oso: mucha más vida, armadura y daño.' },
  rayo_talon: { n: 'Rayo Lunar', ico: '☄', t: 'disparo', c: '#c0b0ff', dano: 12, cd: 0.85, vel: 520, cant: 1, tam: 5, d: 'Proyectiles de energía lunar.' },
  ciclon: { n: 'Ciclón', ico: '🌀', t: 'area', c: '#d0f0ff', dano: 10, cd: 7, r: 75, cant: 1, retraso: 0, aturde: 2.2, mas: { r: 8 }, d: 'Un ciclón levanta a los enemigos de una zona.' },
  fuego_feerico: { n: 'Fuego Feérico', ico: '✨', t: 'area', c: '#ff90ff', dano: 6, cd: 5, r: 90, cant: 1, retraso: 0, vulnera: 0.3, dur: 4, mas: { r: 8 }, d: 'Marca a los enemigos: reciben mucho más daño.' },
  forma_cuervo_d: { n: 'Forma de Cuervo', vuela: true, ico: '🐦', t: 'buff', c: '#6070a0', cd: 16, dur: 5, st: { vel: 0.5, eva: 0.15 }, inmune: 0.5, alt: true, mas: { dur: 0.5 }, d: 'Vuelas como cuervo: rapidísimo y esquivo.' },
  puno_gigante: { n: 'Puño de Piedra', ico: '👊', t: 'tajo', c: '#c0b090', dano: 28, cd: 1.4, r: 90, empuje: 20, d: 'Puñetazos que lo arrollan todo.' },
  piel_endurecida: { n: 'Piel Endurecida', ico: '🪨', t: 'pasiva', st: { arm: 3, bloq: 0.1 }, d: 'Piel de roca: muchísima armadura.' },
  mofa: { n: 'Mofa', ico: '😤', t: 'nova', c: '#e0d0a0', dano: 14, cd: 6, r: 140, aturde: 0.8, mas: { r: 10 }, d: 'Provoca y aturde a los que te rodean.' },

  // ── Héroes de campaña (0.4) ──
  martillo_uther: { n: 'Martillo del Señor de la Luz', ico: '🔨', t: 'tajo', c: '#fff0b0', dano: 20, cd: 1.0, r: 80, d: 'El martillo del primer paladín.' },
  lanza_garithos: { n: 'Espada de Garithos', ico: '⚔', t: 'tajo', c: '#e8ecf6', dano: 21, cd: 1.0, r: 80, d: 'Golpes del gran mariscal a caballo.' },
  carga_garithos: { n: 'Carga de Caballería', ico: '🐎', t: 'buff', c: '#c8d8ff', cd: 10, dur: 3, st: { vel: 0.45, dano: 0.3 }, inmune: 0.6, mas: { dur: 0.4 }, d: 'Arrolla a los enemigos a galope.' },
  aura_mando: { n: 'Aura de Mando', ico: '🎖', t: 'pasiva', st: { dano: 0.08, arm: 1 }, d: 'Liderazgo: más daño y armadura.' },
  grito_garithos: { n: 'Grito de Guerra', ico: '📣', t: 'nova', c: '#ffd890', dano: 18, cd: 6, r: 130, aturde: 1, mas: { r: 8 }, d: 'Su grito aturde a los cercanos.' },
  refuerzos: { n: 'Refuerzos de Lordaeron', ico: '🏰', t: 'invocar', ult: true, cd: 55, cant: 4, inv: 'caballero', dur: 30, d: 'DEFINITIVA: llegan cuatro caballeros a ayudarte.' },
  ojo_arcano: { n: 'Ojo de la Tormenta', ico: '✧', t: 'disparo', c: '#c0a0ff', dano: 15, cd: 0.8, vel: 540, cant: 1, tam: 6, d: 'Proyectiles de magia arcana.' },
  explosion_arcana: { n: 'Explosión Arcana', ico: '✺', t: 'nova', c: '#d0b0ff', dano: 40, cd: 5, r: 140, mas: { r: 10 }, d: 'La magia estalla a tu alrededor.' },
  forma_cuervo: { n: 'Forma de Cuervo', vuela: true, ico: '🐦', t: 'buff', c: '#5060a0', cd: 14, dur: 5, st: { vel: 0.5, eva: 0.2 }, inmune: 1, alt: true, mas: { dur: 0.5 }, d: 'Te conviertes en cuervo: rapidísimo y esquivo.' },
  sabiduria_guardian: { n: 'Sabiduría del Guardián', ico: '📖', t: 'pasiva', st: { cd: 0.06, xp: 0.06 }, d: 'Recargas antes y aprendes más rápido.' },
  portal_oscuro: { n: 'El Portal Oscuro', ico: '🌀', t: 'invocar', ult: true, cd: 60, cant: 5, inv: 'grunt_aliado', dur: 30, impacto: 120, d: 'DEFINITIVA: abres el Portal Oscuro y llegan orcos a pelear por ti.' },
  explosion_vil: { n: 'Explosión Vil', ico: '✺', t: 'nova', c: '#70ff40', dano: 70, cd: 4.5, r: 160, quema: 0.4, mas: { r: 10 }, d: 'El poder de Sargeras estalla a tu alrededor.' },
  vision_profeta: { n: 'Visión del Profeta', ico: '👁', t: 'pasiva', st: { xp: 0.1, iman: 0.3, eva: 0.05 }, d: 'Ves el futuro: aprendes más, esquivas y recoges desde lejos.' },
  hoja_akama: { n: 'Hoja de Akama', ico: '🗡', t: 'tajo', c: '#c0e0ff', dano: 16, cd: 0.75, r: 74, d: 'Cortes rápidos del anciano draenei.' },
  paso_sombrio: { n: 'Paso Sombrío', ico: '👤', t: 'buff', c: '#7080c0', cd: 10, dur: 4, st: { vel: 0.4, dano: 0.35 }, invis: { espera: 2, dur: true }, mas: { dur: 0.5 }, d: 'Si dejas de atacar 2 segundos te fundes con las sombras (invisible); tu primer golpe al salir pega más.' },
  abanico_sombras: { n: 'Abanico de Sombras', ico: '✳', t: 'nova', c: '#8090d0', dano: 22, cd: 4, r: 120, veneno: 0.5, mas: { r: 10 }, d: 'Cuchillas envenenadas a tu alrededor.' },
  sabiduria_ancestral: { n: 'Sabiduría Ancestral', ico: '🌀', t: 'pasiva', st: { regen: 0.6, eva: 0.04 }, d: 'Regeneras y esquivas.' },
  espiritus_ashtongue: { n: 'Espíritus Ashtongue', ico: '👻', t: 'invocar', ult: true, cd: 50, cant: 6, inv: 'espiritu', dur: 25, d: 'DEFINITIVA: los espíritus de tu tribu pelean por ti.' },
  arco_shandris: { n: 'Arco de la Centinela', ico: '➵', t: 'disparo', c: '#e8f0ff', dano: 15, cd: 0.6, vel: 680, cant: 1, tam: 4, d: 'Flechas rapidísimas.' },
  flecha_buscadora: { n: 'Flecha Buscadora', ico: '➰', t: 'disparo', c: '#c0e0ff', dano: 30, cd: 2.4, vel: 520, cant: 1, tam: 6, busca: true, mas: { cant: 0.4 }, d: 'Flechas que persiguen a su objetivo.' },
  precision_centinela: { n: 'Precisión', ico: '◎', t: 'pasiva', st: { crit: 0.06, dproy: 0.08 }, d: 'Más críticos y daño a distancia.' },
  aura_tirador: { n: 'Aura de Tirador', ico: '☽', t: 'pasiva', st: { dano: 0.07, vel: 0.04 }, d: 'Más daño y velocidad.' },
  lluvia_flechas: { n: 'Lluvia de Flechas', ico: '🏹', t: 'area', ult: true, c: '#e8f0ff', cd: 50, dano: 30, r: 55, cant: 4, olas: 10, retraso: 0.2, d: 'DEFINITIVA: una lluvia de flechas cae sobre los enemigos.' },

  // ── La Legión Ardiente (se desbloquean al vencerlos) ──
  fuego_vil_kj: { n: 'Fuego Vil', ico: '☄', t: 'disparo', c: '#60ff40', dano: 22, cd: 0.8, vel: 520, cant: 1, tam: 8, expl: 40, d: 'Proyectiles de fuego vil que estallan.' },
  nova_sombria: { n: 'Nova de Sombras', ico: '✺', t: 'nova', c: '#a060ff', dano: 45, cd: 5, r: 150, vulnera: 0.2, mas: { r: 10 }, d: 'Una onda oscura debilita a todos.' },
  aura_engano: { n: 'El Engañador', ico: '👁', t: 'pasiva', st: { dano: 0.12, robo: 0.02 }, d: 'Más daño y robo de vida.' },
  legion_ardiente: { n: 'La Legión Ardiente', ico: '🔥', t: 'invocar', ult: true, cd: 60, cant: 2, inv: 'infernal', dur: 40, impacto: 180, d: 'DEFINITIVA: dos Infernales caen del cielo.' },
  tridente: { n: 'Tridente del Destructor', ico: '🔱', t: 'tajo', c: '#90ff60', dano: 28, cd: 1.1, r: 92, d: 'Golpes enormes con su arma.' },
  golpe_destructor: { n: 'Golpe del Destructor', ico: '〰', t: 'onda', c: '#80ff40', dano: 40, cd: 4, ancho: 80, largo: 320, vel: 600, mas: { ancho: 8 }, d: 'Una onda vil que lo atraviesa todo.' },
  sangre_demonio: { n: 'Sangre Demoníaca', ico: '🩸', t: 'pasiva', st: { dano: 0.12, vida: 30 }, d: 'Su sangre hierve: más daño y vida.' },
  furia_destructor: { n: 'Furia del Destructor', ico: '😈', t: 'buff', ult: true, c: '#80ff40', cd: 55, dur: 15, st: { arm: 8, dano: 0.6, area: 0.3 }, crece: 1.3, d: 'DEFINITIVA: creces y lo destrozas todo.' },
  garra_profanador: { n: 'Garras del Profanador', ico: '〃', t: 'tajo', c: '#a0c0ff', dano: 24, cd: 0.9, r: 86, d: 'Zarpazos del señor de la Legión.' },
  dedo_muerte: { n: 'Dedo de la Muerte', ico: '☝', t: 'cadena', c: '#80ff60', dano: 90, cd: 5, saltos: 0, r: 320, mas: { saltos: 0.5 }, d: 'Un rayo que fulmina al enemigo.' },
  aura_profanacion: { n: 'Aura de Profanación', ico: '☣', t: 'aura', c: '#60ff60', dano: 12, r: 110, lento: 0.2, mas: { r: 8 }, d: 'Todo lo que te rodea se marchita.' },
  tormenta_fuego: { n: 'Lluvia de Fuego Infernal', ico: '☄', t: 'area', ult: true, c: '#70ff40', cd: 55, dano: 55, r: 80, cant: 4, olas: 12, retraso: 0.3, quema: 0.5, d: 'DEFINITIVA: el cielo arde sobre los enemigos.' },
});

// ── Modo Sheep Tag ──
H.granja = { n: 'Construir Granja', ico: '🏠', t: 'granja', ult: true, cd: 2.2, d: 'Levanta una granja: los lobos no pueden pasar y tienen que romperla.' };
const SHEEPTAG = { duracion: 10 * 60, vidas: 3, vel: 195, granjaVida: 220, maxGranjas: 45 };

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
  caballero:      { n: 'Caballero', vida: 220, dano: 20, vel: 190, cd: 0.9, r: 14, look: 'caballero' },
  grunt_aliado:   { n: 'Grunt', vida: 180, dano: 18, vel: 170, cd: 0.9, r: 12, look: 'grunt' },
};

// ─── Personajes ────────────────────────────────────────────────────────────
// kit: [ataque, habilidad, habilidad, habilidad] (las de su juego) · ult: definitiva (héroes, desde nivel 6)
// rasgo: pasiva prestada de otro héroe para equilibrar a los que lo tienen difícil en un survivor
// vence: jefe que hay que derrotar para desbloquearlo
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
  caballero: { n: 'Caballero', sub: 'Caballería de Lordaeron', raza: 'humano', tipo: 'unidad', vida: 170, vel: 165, arm: 3, kit: ['espada_caballero', 'carga_caballero', 'barda'], look: 'caballero', d: 'Rápido, duro y con carga.' },
  sacerdote: { n: 'Sacerdote', sub: 'Clérigo de la Luz', raza: 'humano', tipo: 'unidad', vida: 85, vel: 145, arm: 0, kit: ['rayo_sagrado', 'sanar', 'fuego_interno'], look: 'sacerdote', d: 'Se cura solo y pega con luz.' },
  hechicera: { n: 'Hechicera', sub: 'Maga de Dalaran', raza: 'humano', tipo: 'unidad', vida: 85, vel: 150, arm: 0, kit: ['misil_hechicera', 'ralentizar', 'polimorfia_h'], look: 'hechicera', d: 'Frena y anula a las hordas.' },
  jinete_grifo: { n: 'Jinete de Grifo', sub: 'Enano del Nido del Águila', raza: 'humano', tipo: 'unidad', vuela: true, vida: 150, vel: 170, arm: 1, kit: ['martillo_grifo', 'martillos_rebote', 'vuelo_grifo'], look: 'jinete_grifo', d: 'Martillos que atraviesan filas.' },
  incursor:  { n: 'Incursor', sub: 'Jinete de lobo', raza: 'orco', tipo: 'unidad', vida: 150, vel: 178, arm: 1, kit: ['espada_incursor', 'red', 'pillaje'], look: 'incursor', d: 'Veloz, atrapa con redes y saquea.' },
  chaman:    { n: 'Chamán', sub: 'Lanzador de hechizos orco', raza: 'orco', tipo: 'unidad', vida: 95, vel: 150, arm: 0, kit: ['rayo_chaman', 'ansia_sangre', 'escudo_relampago'], look: 'chaman', d: 'Relámpagos y Ansia de Sangre.' },
  tauren:    { n: 'Tauren', sub: 'Guerrero de Mulgore', raza: 'orco', tipo: 'unidad', vida: 220, vel: 135, arm: 2, kit: ['golpe_tauren', 'pulverizar', 'piel_tauren'], look: 'tauren', d: 'Enorme: golpea a todos a la vez.' },
  jinete_wyvern: { n: 'Jinete de Wyvern', sub: 'Lancero aéreo', raza: 'orco', tipo: 'unidad', vuela: true, vida: 130, vel: 175, arm: 0, kit: ['lanza_wyvern', 'armas_envenenadas', 'vuelo_wyvern'], look: 'jinete_wyvern', d: 'Lanzas envenenadas desde el aire.' },
  abominacion_j: { n: 'Abominación', sub: 'Carne cosida de la Plaga', raza: 'nomuerto', tipo: 'unidad', vida: 230, vel: 130, arm: 2, kit: ['cuchilla_abom', 'nube_enfermedad', 'canibalizar'], look: 'abominacion_j', d: 'Lenta, enorme y apestosa.' },
  banshee:   { n: 'Banshee', sub: 'Espíritu de elfa', raza: 'nomuerto', tipo: 'unidad', vida: 85, vel: 160, arm: 0, kit: ['rayo_banshee', 'maldicion_banshee', 'concha_antimagia'], look: 'banshee', d: 'Maldice y se vuelve intocable.' },
  demonio_cripta: { n: 'Demonio de Cripta', sub: 'Arácnido nerubiano', raza: 'nomuerto', tipo: 'unidad', vida: 130, vel: 140, arm: 1, kit: ['telarana_disparo', 'telarana', 'enterrarse'], look: 'demonio_cripta', d: 'Púas, telarañas y se entierra.' },
  gargola_j: { n: 'Gárgola', sub: 'Bestia alada de piedra', raza: 'nomuerto', tipo: 'unidad', vuela: true, vida: 120, vel: 185, arm: 1, kit: ['garra_gargola', 'forma_piedra', 'vuelo_gargola'], look: 'gargola_j', d: 'Rapidísima; se vuelve piedra para sanar.' },
  cazadora:  { n: 'Cazadora', sub: 'Jinete de sable de la noche', raza: 'elfo', tipo: 'unidad', vida: 140, vel: 170, arm: 1, kit: ['guja_lunar', 'centinela', 'fusion_sombria'], look: 'cazadora', d: 'Gujas que rebotan de enemigo en enemigo.' },
  druida_garra: { n: 'Druida de la Garra', sub: 'Cambiaformas', raza: 'elfo', tipo: 'unidad', vida: 120, vel: 150, arm: 1, kit: ['zarpazo', 'rejuvenecer', 'forma_oso'], look: 'druida_garra', d: 'Se cura y se vuelve oso.' },
  druida_talon: { n: 'Druida del Talón', sub: 'Cambiaformas', raza: 'elfo', tipo: 'unidad', vida: 90, vel: 155, arm: 0, kit: ['rayo_talon', 'ciclon', 'fuego_feerico', 'forma_cuervo_d'], look: 'druida_talon', d: 'Ciclones, Fuego Feérico y forma de cuervo.' },
  gigante_j: { n: 'Gigante de la Montaña', sub: 'Guardián de piedra', raza: 'elfo', tipo: 'unidad', vida: 280, vel: 125, arm: 3, kit: ['puno_gigante', 'piel_endurecida', 'mofa'], look: 'gigante_j', d: 'Un muro de piedra que aturde.' },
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
      etapa2: { nivel: 20, de: 'muerte', cine: 'arthas_rey', n: 'El Rey Exánime', d: 'Te fundes con el Trono Helado: Aura de Escarcha y Frostmourne roba las almas de los caídos.', look: 'arthas_rey', agrega: ['aura_escarcha', 'roba_almas'], stats: { vida: 80, dano: 0.15 }, titulo: 'Arthas, el Rey Exánime' } } },
  jaina: { n: 'Jaina', sub: 'Archimaga de Dalaran', raza: 'humano', tipo: 'heroe', precio: 300, vida: 95, vel: 150, arm: 0,
    kit: ['arcano', 'ventisca', 'elemental_agua', 'aura_brillo'], ult: 'tele_masivo', look: 'jaina', d: 'Ventiscas y elementales de agua.' },
  muradin: { n: 'Muradin', sub: 'Rey de la Montaña', raza: 'humano', tipo: 'heroe', precio: 350, vida: 165, vel: 140, arm: 3,
    kit: ['martillo_enano', 'martillo_tormenta', 'atronar', 'golpe_aturdidor'], ult: 'avatar', look: 'muradin', d: 'Martillos, aturdimientos y forma de Avatar.' },
  uther: { n: 'Uther', sub: 'El Señor de la Luz', raza: 'humano', tipo: 'heroe', precio: 450, vida: 175, vel: 145, arm: 4,
    kit: ['martillo_uther', 'luz_sagrada', 'martillo_justicia', 'aura_devocion'], ult: 'resurreccion', look: 'uther', d: 'El primer paladín: aguanta, cura y aturde.' },
  garithos: { n: 'Garithos', sub: 'Gran Mariscal', raza: 'humano', tipo: 'heroe', precio: 400, vida: 180, vel: 165, arm: 3,
    kit: ['lanza_garithos', 'carga_garithos', 'aura_mando', 'grito_garithos'], ult: 'refuerzos', look: 'garithos', d: 'Caballería, cargas y refuerzos.' },
  medivh: { n: 'Medivh', sub: 'El Último Guardián', raza: 'humano', tipo: 'heroe', precio: 600, vida: 110, vel: 150, arm: 1,
    kit: ['ojo_arcano', 'explosion_arcana', 'forma_cuervo', 'sabiduria_guardian'], ult: 'portal_oscuro', look: 'medivh', d: 'Magia arcana y forma de cuervo. A nivel 10, la sombra de Sargeras.',
    destino: { nivel: 10, cine: 'medivh', titulo: 'La sombra de Sargeras', texto: 'El titán caído aún vive dentro de ti. Puedes abrazar su poder... o redimirte como el Profeta.',
      opciones: [
        { id: 'profeta', n: 'El Profeta', sub: 'Último Guardián', d: 'Te redimes: Visión del Profeta, más área y recarga.', look: 'medivh', cine: 'medivh_profeta', agrega: ['vision_profeta'], stats: { area: 0.15, cd: 0.1 }, titulo: 'Medivh, el Profeta' },
        { id: 'sargeras', n: 'Poseído por Sargeras', sub: 'Avatar de la Legión', d: 'Sargeras toma el control: Explosión Arcana se vuelve Explosión Vil y todo pega más. Pierdes vida.', look: 'medivh_vil', cine: 'medivh_sargeras', cambia: { explosion_arcana: 'explosion_vil' }, stats: { dano: 0.25, vida: -20 }, titulo: 'Medivh, el Poseído' },
      ] } },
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
  shandris: { n: 'Shandris', sub: 'General de las Centinelas', raza: 'elfo', tipo: 'heroe', precio: 400, vida: 110, vel: 165, arm: 0,
    kit: ['arco_shandris', 'flecha_buscadora', 'precision_centinela', 'aura_tirador'], ult: 'lluvia_flechas', look: 'shandris', d: 'La mejor arquera de Kalimdor.' },
  akama: { n: 'Akama', sub: 'Anciano de los Ashtongue', raza: 'elfo', tipo: 'heroe', precio: 500, vida: 130, vel: 160, arm: 1,
    kit: ['hoja_akama', 'paso_sombrio', 'abanico_sombras', 'sabiduria_ancestral'], ult: 'espiritus_ashtongue', look: 'akama', d: 'Sombras, veneno y los espíritus de su tribu.' },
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
  // ═══ La Legión Ardiente: se desbloquean al vencerlos ═══
  mannoroth_j: { n: 'Mannoroth', sub: 'El Destructor', raza: 'legion', tipo: 'heroe', vence: 'mannoroth', vida: 260, vel: 140, arm: 4,
    kit: ['tridente', 'golpe_destructor', 'aullido_terror', 'sangre_demonio'], ult: 'furia_destructor', look: 'mannoroth', d: 'El señor del abismo que maldijo a los orcos.' },
  archimonde_j: { n: 'Archimonde', sub: 'El Profanador', raza: 'legion', tipo: 'heroe', vence: 'archimonde', vida: 240, vel: 145, arm: 3,
    kit: ['garra_profanador', 'dedo_muerte', 'lluvia_fuego', 'aura_profanacion'], ult: 'tormenta_fuego', look: 'archimonde', d: 'El conquistador de mundos.' },
  kiljaeden_j: { n: 'Kil\'jaeden', sub: 'El Engañador', raza: 'legion', tipo: 'heroe', vence: 'kiljaeden', vida: 230, vel: 150, arm: 3,
    kit: ['fuego_vil_kj', 'nova_sombria', 'lluvia_fuego', 'aura_engano'], ult: 'legion_ardiente', look: 'kiljaeden', d: 'El señor de la Legión que corrompió a los orcos y creó al Rey Exánime.' },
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
  lobo_st:  { n: 'Lobo', vida: 1e9, vel: 150, dano: 1, r: 12, xp: 0, look: 'lobo', st: true },
  pastor:   { n: 'Lobo Pastor', vida: 1e9, vel: 200, dano: 1, r: 15, xp: 0, look: 'lobo_escarcha', st: true, rompe: 3 },
  oveja_exp:{ n: 'Oveja Explosiva', vida: 400, vel: 150, dano: 40, r: 10, xp: 3, look: 'oveja', explota: 110 },
  satiro_hyjal:{ n: 'Sátiro Infernal', vida: 110, vel: 105, dano: 18, r: 13, xp: 4, look: 'satiro' },
  // ── 0.5: Los Baldíos ──
  arpia:      { n: 'Arpía', vida: 30, vel: 120, dano: 8, r: 11, xp: 2, look: 'arpia', vuela: true },
  arpia_bruja:{ n: 'Bruja Arpía', vida: 34, vel: 100, dano: 8, r: 11, xp: 3, look: 'arpia_bruja', vuela: true, dispara: { cd: 2.6, vel: 270, dano: 9, dist: 270, c: '#c0a0ff' } },
  jabaespin:  { n: 'Jabaespín', vida: 40, vel: 86, dano: 10, r: 12, xp: 2, look: 'jabaespin' },
  // ── El Templo Perdido ──
  troll_bosque:{ n: 'Trol del Bosque', vida: 50, vel: 90, dano: 12, r: 12, xp: 2, look: 'troll_bosque', dispara: { cd: 2.4, vel: 330, dano: 10, dist: 250, c: '#d0e0a0' } },
  troll_oscuro:{ n: 'Trol Oscuro', vida: 60, vel: 98, dano: 13, r: 12, xp: 3, look: 'troll_oscuro' },
  troll_sacerdote:{ n: 'Sacerdote Sombrío', vida: 45, vel: 72, dano: 10, r: 12, xp: 3, look: 'troll_sacerdote', dispara: { cd: 2.6, vel: 260, dano: 13, dist: 290, c: '#a060ff' } },
  osolechuza: { n: 'Osolechuza', vida: 150, vel: 70, dano: 18, r: 17, xp: 6, look: 'osolechuza', pesado: true },
  golem_roca: { n: 'Gólem de Roca', vida: 200, vel: 60, dano: 20, r: 18, xp: 7, look: 'golem_roca', pesado: true },
  // ── Las Islas Abruptas (nagas) ──
  murgul:     { n: 'Múrgul Saqueador', vida: 55, vel: 100, dano: 13, r: 12, xp: 2, look: 'murgul' },
  naga_mirmidon:{ n: 'Mirmidón Naga', vida: 130, vel: 92, dano: 19, r: 15, xp: 5, look: 'naga_mirmidon' },
  naga_sirena:{ n: 'Sirena Naga', vida: 60, vel: 80, dano: 12, r: 12, xp: 4, look: 'naga_sirena', dispara: { cd: 2.4, vel: 300, dano: 15, dist: 290, c: '#a0f0ff' } },
  draco_presa:{ n: 'Draco Mordedor', vida: 110, vel: 84, dano: 16, r: 15, xp: 5, look: 'draco_presa', dispara: { cd: 3, vel: 280, dano: 16, dist: 230, c: '#80ffc0' } },
  // ── Dalaran asediada ──
  mago_kirin: { n: 'Mago del Kirin Tor', vida: 70, vel: 82, dano: 14, r: 12, xp: 4, look: 'mago_kirin', dispara: { cd: 2.3, vel: 330, dano: 17, dist: 300, c: '#c0a0ff' } },
  limo:       { n: 'Limo Tóxico', vida: 160, vel: 70, dano: 20, r: 16, xp: 5, look: 'limo' },
  elemental_mar:{ n: 'Elemental de Agua', vida: 180, vel: 78, dano: 22, r: 16, xp: 6, look: 'elemental_mar', dispara: { cd: 2.8, vel: 300, dano: 20, dist: 270, c: '#6ab8ff' } },
  golem_hierro:{ n: 'Gólem de Hierro', vida: 420, vel: 64, dano: 30, r: 20, xp: 12, look: 'golem_hierro', pesado: true },
  // ── La Montaña del Dragón ──
  dragonet_verde:{ n: 'Dragonet Verde', vida: 120, vel: 120, dano: 20, r: 14, xp: 5, look: 'dragonet_verde', vuela: true, dispara: { cd: 2.6, vel: 320, dano: 18, dist: 260, c: '#90ff60' } },
  dragonet_rojo:{ n: 'Dragonet Rojo', vida: 130, vel: 120, dano: 22, r: 14, xp: 5, look: 'dragonet_rojo', vuela: true, dispara: { cd: 2.6, vel: 320, dano: 20, dist: 260, c: '#ff7030' } },
  dragonet_negro:{ n: 'Dragonet Negro', vida: 140, vel: 125, dano: 24, r: 14, xp: 6, look: 'dragonet_negro', vuela: true },
  dracoide:   { n: 'Dracónido', vida: 220, vel: 92, dano: 28, r: 16, xp: 7, look: 'dracoide' },
  dracoide_azul:{ n: 'Dracónido Azul', vida: 200, vel: 88, dano: 24, r: 16, xp: 7, look: 'dracoide_azul', dispara: { cd: 2.8, vel: 320, dano: 24, dist: 260, c: '#a0d0ff' } },
  dragon_verde:{ n: 'Dragón Verde', vida: 700, vel: 95, dano: 40, r: 26, xp: 20, look: 'dragon_verde', vuela: true, pesado: true, dispara: { cd: 3, vel: 320, dano: 34, dist: 300, c: '#90ff60' } },
  // ── Terrallende ──
  abisal:     { n: 'Abisario', vida: 260, vel: 90, dano: 30, r: 16, xp: 7, look: 'abisal' },
  acechador_vil:{ n: 'Acechador Vil', vida: 200, vel: 135, dano: 28, r: 14, xp: 6, look: 'acechador_vil' },
  orco_vil:   { n: 'Orco Vil', vida: 300, vel: 100, dano: 34, r: 15, xp: 8, look: 'orco_vil' },
  sin_rostro: { n: 'Sin Rostro', vida: 600, vel: 70, dano: 44, r: 22, xp: 15, look: 'sin_rostro', pesado: true },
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
  // ── 0.5 ──
  reina_arpia:{ n: 'Reina Arpía', vida: 2400, vel: 110, dano: 20, r: 24, look: 'reina_arpia', tam: 1.9, tamS: 1.5, pat: ['invocar', 'embestida', 'anillo'], invoca: 'arpia' },
  jefe_jabaespin:{ n: 'Jefe Jabaespín', vida: 3800, vel: 85, dano: 26, r: 28, look: 'jefe_jabaespin', tam: 1.8, tamS: 1.5, pat: ['embestida', 'pisoton', 'invocar'], invoca: 'jabaespin' },
  hidra:      { n: 'La Hidra de los Baldíos', vida: 8000, vel: 75, dano: 32, r: 34, look: 'hidra', tam: 2.4, tamS: 1.7, pat: ['anillo', 'lluvia', 'embestida', 'pisoton'], final: true },
  golem_granito:{ n: 'Guardián de Granito', vida: 5000, vel: 60, dano: 32, r: 32, look: 'golem_granito', tam: 2.2, tamS: 1.8, pat: ['pisoton', 'anillo'] },
  troll_oscuro_sac:{ n: 'Sumo Sacerdote Amani', vida: 6000, vel: 80, dano: 28, r: 24, look: 'troll_oscuro_sac', tam: 2, tamS: 1.8, pat: ['anillo', 'invocar', 'lluvia'], invoca: 'troll_oscuro' },
  troll_hielo:{ n: 'Señor de la Guerra Trol', vida: 12000, vel: 95, dano: 38, r: 28, look: 'troll_hielo', tam: 2.4, tamS: 2, pat: ['embestida', 'invocar', 'pisoton', 'anillo'], invoca: 'troll_bosque', final: true },
  guardia_real:{ n: 'Guardia Real Naga', vida: 10000, vel: 88, dano: 38, r: 30, look: 'guardia_real', tam: 2, tamS: 1.5, pat: ['embestida', 'anillo', 'pisoton'] },
  gigante_mar:{ n: 'Gigante del Mar', vida: 13000, vel: 78, dano: 42, r: 34, look: 'gigante_mar', tam: 2.2, tamS: 1.6, pat: ['pisoton', 'embestida', 'invocar'], invoca: 'murgul' },
  vashj_jefe: { n: 'Lady Vashj', vida: 26000, vel: 95, dano: 46, r: 30, look: 'vashj', tam: 2.4, tamS: 2, pat: ['anillo', 'lluvia', 'invocar', 'embestida'], invoca: 'naga_mirmidon', final: true },
  golem_hierro_j:{ n: 'Gólem Arcano de Dalaran', vida: 18000, vel: 70, dano: 48, r: 34, look: 'golem_hierro', tam: 2.4, tamS: 1.6, pat: ['pisoton', 'embestida', 'anillo'] },
  revenant:   { n: 'Revenant de las Mareas', vida: 20000, vel: 90, dano: 50, r: 30, look: 'revenant', tam: 2.2, tamS: 1.8, pat: ['lluvia', 'anillo', 'invocar'], invoca: 'elemental_mar' },
  antonidas:  { n: 'Archimago Antonidas', vida: 34000, vel: 100, dano: 56, r: 26, look: 'antonidas', tam: 1.8, tamS: 2.2, pat: ['anillo', 'lluvia', 'invocar', 'anillo', 'embestida'], invoca: 'mago_kirin', final: true },
  dragon_rojo:{ n: 'Dragón Rojo', vida: 40000, vel: 100, dano: 62, r: 36, look: 'dragon_rojo', tam: 2.2, tamS: 1.4, pat: ['lluvia', 'anillo', 'embestida'], vuela: true },
  dragon_negro:{ n: 'Dragón Negro', vida: 48000, vel: 105, dano: 68, r: 38, look: 'dragon_negro', tam: 2.3, tamS: 1.5, pat: ['lluvia', 'embestida', 'anillo', 'invocar'], invoca: 'dragonet_negro' },
  dragon_abisal:{ n: 'Dragón Abisal', vida: 75000, vel: 110, dano: 76, r: 42, look: 'dragon_abisal', tam: 2.6, tamS: 1.7, pat: ['lluvia', 'anillo', 'embestida', 'invocar', 'pisoton'], invoca: 'dracoide', final: true },
  magtheridon_j:{ n: 'Magtheridon, Señor del Abismo', vida: 70000, vel: 95, dano: 80, r: 36, look: 'magtheridon', tam: 2.2, tamS: 2.2, pat: ['lluvia', 'pisoton', 'embestida', 'invocar'], invoca: 'orco_vil' },
  dragon_azul:{ n: 'Dragón Azul de Terrallende', vida: 80000, vel: 105, dano: 82, r: 40, look: 'dragon_azul', tam: 2.4, tamS: 1.5, pat: ['anillo', 'lluvia', 'embestida'] },
  illidan_jefe:{ n: 'Illidan Tempestira', vida: 120000, vel: 125, dano: 90, r: 30, look: 'illidan_demonio', tam: 2, tamS: 2.4, pat: ['embestida', 'anillo', 'lluvia', 'invocar', 'embestida', 'pisoton'], invoca: 'acechador_vil', final: true },
  kiljaeden:  { n: 'Kil\'jaeden el Engañador', vida: 90000, vel: 100, dano: 70, r: 44, look: 'kiljaeden', tam: 2.4, tamS: 1.8, pat: ['lluvia', 'anillo', 'invocar', 'embestida', 'pisoton'], invoca: 'apocaliptico' },
  archimonde: { n: 'Archimonde el Profanador', vida: 60000, vel: 95, dano: 64, r: 46, look: 'archimonde', tam: 2.6, tamS: 1.9, pat: ['lluvia', 'anillo', 'embestida', 'invocar', 'pisoton'], invoca: 'infernal_en', final: true },
};

// ─── Mapas (cada uno, una dificultad) ───
// oleadas: [minuto desde, lista de enemigos] · jefes: [minuto, id]
const MAPAS = [
  { id: 'lordaeron', n: 'Costas de Lordaeron', dif: 'Fácil', mult: 1, c: '#5c8a3a', suelo: ['#4f7d33', '#5e8f3c', '#46702d'], deco: ['arbol', 'arbol', 'roca', 'flor', 'arbusto', 'hongo'],
    d: 'Pastos verdes, kobolds y gnolls. Hogger espera al final.',
    oleadas: [[0, ['kobold', 'lobo']], [2, ['kobold', 'gnoll', 'murloc']], [4, ['gnoll', 'gnoll_arq', 'murloc', 'lobo']], [7, ['bandido', 'gnoll', 'gnoll_arq']], [10, ['bandido', 'ogro', 'gnoll_arq', 'lobo']], [13, ['ogro', 'bandido', 'gnoll']]],
    jefes: [[5, 'rey_murloc'], [10, 'jefe_ogro'], [15, 'hogger']] },
  { id: 'baldios', n: 'Los Baldíos', dif: 'Fácil +', mult: 1.2, c: '#b09050', suelo: ['#9a8050', '#a88c58', '#8c7448'], deco: ['roca', 'arbusto', 'hueso', 'roca'],
    d: 'La larga marcha de Thrall: arpías, jabaespines y una hidra.', fuente: 'Orc02',
    oleadas: [[0, ['jabaespin', 'arpia']], [2, ['jabaespin', 'arpia', 'centauro']], [4, ['arpia_bruja', 'jabaespin', 'arpia']], [7, ['centauro', 'arpia_bruja', 'jabaespin']], [10, ['ogro', 'centauro', 'arpia_bruja']], [13, ['ogro', 'centauro', 'arpia', 'arpia_bruja']]],
    jefes: [[5, 'reina_arpia'], [10, 'jefe_jabaespin'], [15, 'hidra']] },
  { id: 'stratholme', n: 'Stratholme en llamas', dif: 'Normal', mult: 1.45, c: '#7a5a4a', suelo: ['#5a4a40', '#665446', '#4e4038'], deco: ['ruina', 'casa_q', 'fuego', 'hueso', 'roca'],
    d: 'La ciudad apestada. Mal\'Ganis te espera.',
    oleadas: [[0, ['zombi']], [1.5, ['zombi', 'esqueleto']], [3, ['necro_en', 'esqueleto', 'zombi']], [5, ['necro_en', 'necromante_en', 'gargola']], [8, ['abominacion', 'gargola', 'necro_en']], [11, ['abominacion', 'arana', 'necromante_en', 'gargola']]],
    jefes: [[5, 'abom_gig'], [10, 'sumo_nigro'], [15, 'malganis']] },
  { id: 'templo', n: 'El Templo Perdido', dif: 'Normal +', mult: 1.7, c: '#4a7a4a', suelo: ['#3f6a3a', '#4a7642', '#365c32'], deco: ['arbol', 'roca', 'arbusto', 'ruina'],
    d: 'Mapa de enfrentamiento: trols Amani, osolechuzas y gólems en las ruinas.', fuente: '(4)LostTemple',
    oleadas: [[0, ['troll_bosque', 'troll_oscuro']], [2, ['troll_bosque', 'troll_oscuro', 'lobo']], [4, ['troll_sacerdote', 'troll_oscuro', 'osolechuza']], [7, ['osolechuza', 'troll_sacerdote', 'troll_bosque']], [10, ['golem_roca', 'troll_oscuro', 'troll_sacerdote']], [13, ['golem_roca', 'osolechuza', 'troll_bosque', 'troll_sacerdote']]],
    jefes: [[5, 'golem_granito'], [10, 'troll_oscuro_sac'], [15, 'troll_hielo']] },
  { id: 'vallefresno', n: 'Vallefresno', dif: 'Difícil', mult: 2, c: '#3a6a5a', suelo: ['#2f5a4c', '#386656', '#284e42'], deco: ['arbol_v', 'arbol_v', 'roca', 'flor_v', 'luz'],
    d: 'El bosque sagrado corrompido por la Legión.',
    oleadas: [[0, ['satiro']], [2, ['satiro', 'satiro_br']], [4, ['furbolg', 'satiro', 'centauro']], [7, ['centauro', 'cazador_vil', 'satiro_br']], [10, ['guardia_vil_en', 'cazador_vil', 'furbolg']], [13, ['guardia_vil_en', 'infernal_en', 'centauro']]],
    jefes: [[5, 'ursa'], [10, 'khan'], [15, 'mannoroth']] },
  { id: 'costa_naga', n: 'Las Islas Abruptas', dif: 'Difícil +', mult: 2.35, c: '#3a8a90', suelo: ['#5a7a6a', '#668472', '#4e6e60'], deco: ['roca', 'arbusto', 'luz', 'roca'],
    d: 'Las nagas de Lady Vashj surgen del mar.', fuente: 'NightElfX01',
    oleadas: [[0, ['murloc', 'murgul']], [2, ['murgul', 'naga_mirmidon']], [4, ['naga_sirena', 'murgul', 'naga_mirmidon']], [7, ['draco_presa', 'naga_sirena', 'naga_mirmidon']], [10, ['draco_presa', 'naga_mirmidon', 'naga_sirena', 'murgul']], [13, ['naga_mirmidon', 'draco_presa', 'naga_sirena']]],
    jefes: [[5, 'guardia_real'], [10, 'gigante_mar'], [15, 'vashj_jefe']] },
  { id: 'rasganorte', n: 'Rasganorte', dif: 'Pesadilla', mult: 2.7, c: '#9ab8d0', suelo: ['#cfdde8', '#bfd0de', '#dbe6ee'], deco: ['pino_n', 'pino_n', 'hielo', 'roca_n', 'hueso'],
    d: 'Hielo eterno, nerubianos y un wyrm de escarcha.',
    oleadas: [[0, ['lobo_escarcha', 'necro_en']], [2, ['nerubiano', 'lobo_escarcha']], [4, ['nerubiano', 'arana', 'wendigo']], [7, ['wendigo', 'wyrm', 'nerubiano']], [10, ['gigante', 'wyrm', 'arana']], [13, ['gigante', 'wendigo', 'wyrm', 'nerubiano']]],
    jefes: [[5, 'rey_nerub'], [10, 'wendigo_rey'], [15, 'sapphiron']] },
  { id: 'dalaran', n: 'Dalaran asediada', dif: 'Pesadilla +', mult: 3.1, c: '#8a70c0', suelo: ['#6a6070', '#74687a', '#5e5666'], deco: ['ruina', 'luz', 'roca', 'fuego'],
    d: 'La ciudad de los magos defiende sus secretos con gólems y elementales.', fuente: 'Undead07',
    oleadas: [[0, ['mago_kirin', 'zombi']], [2, ['mago_kirin', 'limo']], [4, ['elemental_mar', 'mago_kirin', 'limo']], [7, ['golem_hierro', 'elemental_mar', 'mago_kirin']], [10, ['golem_hierro', 'elemental_mar', 'limo', 'mago_kirin']], [13, ['golem_hierro', 'elemental_mar', 'mago_kirin']]],
    jefes: [[5, 'golem_hierro_j'], [10, 'revenant'], [15, 'antonidas']] },
  { id: 'hyjal', n: 'Monte Hyjal', dif: 'Infierno', mult: 3.6, c: '#8a3a2a', suelo: ['#4a3a30', '#553f32', '#3f312a'], deco: ['arbol_q', 'fuego', 'roca', 'crater', 'fuego'],
    d: 'La batalla final contra la Legión Ardiente.',
    oleadas: [[0, ['satiro_hyjal', 'cazador_vil']], [2, ['guardia_vil_en', 'cazador_vil']], [4, ['infernal_en', 'guardia_vil_en', 'satiro_hyjal']], [7, ['apocaliptico', 'guardia_vil_en', 'cazador_vil']], [10, ['apocaliptico', 'infernal_en', 'guardia_vil_en']], [13, ['apocaliptico', 'infernal_en', 'cazador_vil', 'guardia_vil_en']]],
    jefes: [[5, 'azgalor'], [10, 'kazrogal'], [15, 'archimonde']], jefeExtra: [20, 'kiljaeden'] },
  { id: 'montana_dragon', n: 'La Montaña del Dragón', dif: 'Infierno +', mult: 4.3, c: '#a04030', suelo: ['#5a3a30', '#664236', '#4e322a'], deco: ['roca', 'fuego', 'crater', 'hueso'],
    d: 'Mapa de enfrentamiento: el nido de los dragones.', fuente: '(4)DragonMountain',
    oleadas: [[0, ['dragonet_verde', 'dragonet_rojo']], [2, ['dracoide', 'dragonet_verde']], [4, ['dracoide', 'dracoide_azul', 'dragonet_rojo']], [7, ['dragonet_negro', 'dracoide', 'dracoide_azul']], [10, ['dragon_verde', 'dragonet_negro', 'dracoide']], [13, ['dragon_verde', 'dracoide_azul', 'dragonet_negro', 'dracoide']]],
    jefes: [[5, 'dragon_rojo'], [10, 'dragon_negro'], [15, 'dragon_abisal']] },
  { id: 'terrallende', n: 'Terrallende', dif: 'Apocalipsis', mult: 5.2, c: '#6a3a8a', suelo: ['#4a3a50', '#54425a', '#403246'], deco: ['crater', 'roca', 'fuego', 'luz'],
    d: 'El mundo roto de Illidan. Lo último que verás.', fuente: 'HumanX04',
    oleadas: [[0, ['acechador_vil', 'abisal']], [2, ['orco_vil', 'acechador_vil']], [4, ['abisal', 'orco_vil', 'acechador_vil']], [7, ['sin_rostro', 'orco_vil', 'abisal']], [10, ['sin_rostro', 'orco_vil', 'acechador_vil', 'abisal']], [13, ['sin_rostro', 'apocaliptico', 'orco_vil', 'acechador_vil']]],
    jefes: [[5, 'magtheridon_j'], [10, 'dragon_azul'], [15, 'illidan_jefe']] },
];

// ─── Dificultad (se elige al preparar la partida; multiplica a los enemigos y al oro) ───
const DIFICULTADES = {
  normal:  { n: 'Normal', m: 1, oro: 1, d: 'Como siempre' },
  heroico: { n: 'Heroico', m: 1.7, oro: 1.6, d: 'Enemigos ×1.7 · oro ×1.6' },
  mitico:  { n: 'Mítico', m: 2.8, oro: 2.4, d: 'Enemigos ×2.8 · oro ×2.4' },
};

const DURACION = 15 * 60;
const MINUTO_OVEJA = 30;      // la Oveja Rancia llega al minuto 30 (si sigues luchando tras la victoria o en Infinito)    // segundos de una partida normal (el jefe final llega al minuto 15)
const NIVEL_ULT = 6;          // nivel en que se ofrece la definitiva (como en Warcraft III)
const MAX_HAB = 5, MAX_ULT = 3, MAX_OBJ = 6, MAX_OBJ_NIVEL = 5;

// Sprites renderizados de Warcraft III (cuando los haya): id de look → archivo en assets/sprites/
// Mientras esté vacío, todo se dibuja por código (arte.js).
const SPRITES = {};
