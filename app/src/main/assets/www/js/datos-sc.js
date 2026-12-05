'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  STARCRAFT: razas, habilidades, personajes, enemigos, jefes y mapas de misión.
//  Usa el mismo motor que Warcraft; los sprites, mapas, íconos y voces originales
//  vienen de starcraft-datos.js (tools/starcraft/).
// ═══════════════════════════════════════════════════════════════════════════

// ─── Franquicias ───
const FRANQ = {
  warcraft:  { n: 'Warcraft',  sub: 'Azeroth', moneda: 'oro', icoMoneda: '🪙', nMoneda: 'oro', c: '#e0b040', altar: 'Altar de los Ancestros' },
  starcraft: { n: 'StarCraft', sub: 'Sector Koprulu', moneda: 'min', icoMoneda: '💎', nMoneda: 'minerales', c: '#4ac0ff', altar: 'Bahía de Ingeniería' },
  diablo:    { n: 'Diablo',    sub: 'Santuario', moneda: 'oroD', icoMoneda: '🟡', nMoneda: 'oro de Tristram', c: '#d04030', altar: 'Herrería de Griswold', proximamente: true },
};

Object.assign(RAZAS, {
  terran:  { n: 'Terran',  c: '#5aa8ff', fq: 'starcraft' },
  zerg:    { n: 'Zerg',    c: '#c060d0', fq: 'starcraft' },
  protoss: { n: 'Protoss', c: '#f0c840', fq: 'starcraft' },
});

// ─── Habilidades de StarCraft ───
Object.assign(H, {
  // Terran · infantería
  gauss:         { n: 'Rifle Gauss', ico: '•', t: 'disparo', c: '#ffe080', dano: 11, cd: 0.5, vel: 760, cant: 1, tam: 3, d: 'Ráfagas rápidas del rifle del soldado.' },
  estimulantes:  { n: 'Paquetes de Estimulación', ico: '💉', t: 'buff', c: '#ff8080', cd: 12, dur: 4, st: { cd: 0.5, vel: 0.35 }, mas: { dur: 0.5 }, d: 'Te inyectas: disparas y corres mucho más rápido.' },
  escudo_combate:{ n: 'Escudo de Combate', ico: '🛡', t: 'pasiva', st: { vida: 20, arm: 1 }, d: 'Más vida y blindaje.' },
  obuses_u238:   { n: 'Obuses U-238', ico: '➹', t: 'pasiva', st: { dproy: 0.12, perf: 0.25 }, d: 'Balas más fuertes que atraviesan.' },
  lanzallamas:   { n: 'Lanzallamas Perdition', ico: '🔥', t: 'onda', c: '#ff8030', dano: 15, cd: 0.9, ancho: 70, largo: 120, vel: 420, quema: 0.4, mas: { ancho: 6 }, d: 'Chorro de fuego corto que lo atraviesa todo.' },
  napalm:        { n: 'Napalm', ico: '🔥', t: 'pasiva', st: { quemaP: 0.2, dano: 0.05 }, d: 'Tus llamas siguen quemando.' },
  bengala:       { n: 'Bengala Óptica', ico: '✺', t: 'area', c: '#fff6c0', dano: 6, cd: 7, r: 85, cant: 1, retraso: 0, aturde: 1.6, mas: { r: 8 }, d: 'Ciega a los enemigos de una zona.' },
  curar_medico:  { n: 'Curación', ico: '✚', t: 'cura', c: '#a0ffa0', cd: 5, cura: 0.07, mas: { cura: 0.012 }, d: 'Te curas poco a poco.' },
  restablecer:   { n: 'Restablecimiento', ico: '✧', t: 'pasiva', st: { regen: 0.8, vida: 10 }, d: 'Regeneración y más vida.' },
  rayo_medico:   { n: 'Láser Médico', ico: '•', t: 'disparo', c: '#c0ffc0', dano: 10, cd: 0.8, vel: 600, cant: 1, tam: 4, d: 'Un pulso de luz curativa que quema a los enemigos.' },
  granada_frag:  { n: 'Granadas de Fragmentación', ico: '✹', t: 'disparo', c: '#ffb060', dano: 17, cd: 1.0, vel: 520, cant: 1, tam: 6, expl: 34, d: 'Granadas que estallan al impactar.' },
  minas_arana:   { n: 'Minas Araña', ico: '🕷', t: 'invocar', cd: 8, cant: 2, mas: { cant: 0.6 }, inv: 'mina_arana', dur: 40, d: 'Siembra minas que saltan sobre los enemigos y explotan.' },
  propulsores:   { n: 'Empuje de Iones', ico: '»', t: 'pasiva', st: { vel: 0.12 }, d: 'Más velocidad.' },
  c10:           { n: 'Rifle C-10', ico: '◎', t: 'disparo', c: '#80e0ff', dano: 19, cd: 1.0, vel: 900, cant: 1, tam: 4, perf: 1, d: 'Disparos de francotirador que atraviesan.' },
  camuflaje:     { n: 'Camuflaje Personal', ico: '◐', t: 'buff', c: '#a0d0ff', cd: 15, dur: 5, invis: { espera: 2, dur: true }, mas: { dur: 1 }, d: 'Si dejas de atacar 2 segundos te camuflas: invisible hasta que vuelvas a disparar o se acabe la energía.' },
  bloqueo:       { n: 'Bloqueo', ico: '⛓', t: 'area', c: '#80c0ff', dano: 12, cd: 7, r: 70, cant: 1, retraso: 0.3, aturde: 2.4, mas: { cant: 0.4 }, d: 'Inutiliza a los enemigos de una zona.' },
  nuclear:       { n: 'Ataque Nuclear', ico: '☢', t: 'area', ult: true, c: '#fff0a0', dano: 320, cd: 60, r: 220, cant: 1, retraso: 2.2, d: 'DEFINITIVA: marcas un punto con el láser… y cae la bomba.' },
  canones_gemelos:{ n: 'Doble Cañón Automático', ico: '⁑', t: 'disparo', c: '#ffe080', dano: 10, cd: 0.6, vel: 700, cant: 2, tam: 3, abanico: 0.25, d: 'Dos cañones a la vez.' },
  hellfire:      { n: 'Misiles Hellfire', ico: '➶', t: 'disparo', c: '#ffa040', dano: 16, cd: 2.4, vel: 420, cant: 2, tam: 6, busca: true, expl: 26, mas: { cant: 0.5 }, d: 'Misiles que persiguen a su objetivo.' },
  blindaje_vehiculo:{ n: 'Chapado de Vehículos', ico: '⛨', t: 'pasiva', st: { arm: 2, vida: 15 }, d: 'Blindaje pesado.' },
  canon_arclite: { n: 'Cañón Arclite', ico: '💥', t: 'disparo', c: '#ffc060', dano: 26, cd: 1.3, vel: 600, cant: 1, tam: 7, expl: 34, d: 'Proyectiles explosivos del tanque de asedio.' },
  modo_asedio:   { n: 'Modo Asedio', ico: '⛬', t: 'buff', ult: true, c: '#ffc060', cd: 40, dur: 12, st: { dano: 0.9, area: 0.5, arm: 3 }, crece: 1.25, d: 'DEFINITIVA: el tanque se refuerza: un 25 % más grande, blindado y arrasa todo (sin perder velocidad).' },
  // Terran · naves
  laseres_ats:   { n: 'Baterías Láser ATS/ATA', ico: '≡', t: 'disparo', c: '#ff6060', dano: 9, cd: 0.35, vel: 800, cant: 1, tam: 3, d: 'Fuego constante de las baterías láser.' },
  matriz:        { n: 'Matriz Defensiva', ico: '⬡', t: 'escudo', c: '#80e0ff', cd: 16, dur: 2.5, mas: { dur: 0.4 }, d: 'Un campo de fuerza absorbe todo el daño un momento.' },
  yamato:        { n: 'Arma Yamato', ico: '☄', t: 'disparo', c: '#ff9040', dano: 140, cd: 9, vel: 380, cant: 1, tam: 12, expl: 70, perf: 4, mas: { cant: 0.3 }, d: 'El cañón del crucero: un disparo devastador.' },
  chapado_naves: { n: 'Chapado de Naves', ico: '⛨', t: 'pasiva', st: { arm: 2, vida: 30 }, d: 'Casco reforzado.' },
  flota:         { n: 'Flota de Batalla', ico: '✈', t: 'invocar', ult: true, cd: 60, cant: 3, inv: 'espectro', dur: 30, d: 'DEFINITIVA: llegan Espectros a escoltarte.' },
  // Raynor, Kerrigan, Stukov, Duran
  gauss_raynor:  { n: 'Rifle de Raynor', ico: '•', t: 'disparo', c: '#ffe080', dano: 13, cd: 0.45, vel: 780, cant: 1, tam: 3, d: 'El rifle del comandante de los Asaltantes.' },
  bombardeo:     { n: 'Bombardeo del Hyperion', ico: '🚀', t: 'area', ult: true, c: '#ff9040', dano: 55, cd: 55, r: 75, cant: 3, olas: 10, retraso: 0.25, d: 'DEFINITIVA: el Hyperion bombardea la zona desde la órbita.' },
  asaltantes:    { n: 'Asaltantes de Raynor', ico: '★', t: 'pasiva', st: { dano: 0.08, vel: 0.05 }, d: 'Los rebeldes pelean a tu lado: más daño y velocidad.' },
  onda_psi:      { n: 'Onda Psiónica', ico: '◉', t: 'nova', c: '#c080ff', dano: 26, cd: 6, r: 120, aturde: 0.6, mas: { r: 10 }, d: 'Tu poder psiónico revienta a los cercanos.' },
  garras_kerrigan:{ n: 'Garras de la Reina', ico: '〃', t: 'tajo', c: '#d0a0ff', dano: 24, cd: 0.75, r: 82, d: 'Zarpazos con sus alas de hueso.' },
  tormenta_psi:  { n: 'Tormenta Psiónica', ico: '⚡', t: 'area', c: '#a0c0ff', dano: 16, cd: 6, r: 85, cant: 1, olas: 4, retraso: 0.2, mas: { cant: 0.4, olas: 0.5 }, d: 'Una tormenta de energía cae sobre los enemigos.' },
  enjambre_reina:{ n: 'Enjambre de la Reina', ico: '🐛', t: 'invocar', ult: true, cd: 50, cant: 8, inv: 'zergling', dur: 30, d: 'DEFINITIVA: una oleada de zerglings acude a tu llamada.' },
  regen_zerg:    { n: 'Regeneración Zerg', ico: '✚', t: 'pasiva', st: { regen: 0.8 }, d: 'La carne zerg se cierra sola.' },
  tactica_ued:   { n: 'Táctica del DUT', ico: '★', t: 'pasiva', st: { crit: 0.05, critM: 0.15 }, d: 'Precisión militar del Directorio.' },
  infestar:      { n: 'Infestar', ico: '☣', t: 'invocar', cd: 9, cant: 2, mas: { cant: 0.5 }, inv: 'terran_infestado', dur: 25, d: 'Terran infestados corren hacia el enemigo y explotan.' },
  traicion:      { n: 'Traición', ico: '🎭', t: 'encanto', ult: true, c: '#e0a0ff', cd: 40, cant: 1, d: 'DEFINITIVA: el enemigo más fuerte (no jefe) se pasa a tu bando.' },
  // Zerg
  garras_zergling:{ n: 'Garras', ico: '〃', t: 'tajo', c: '#e0b0a0', dano: 8, cd: 0.42, r: 60, d: 'Zarpazos rapidísimos.' },
  glandulas:     { n: 'Glándulas Adrenales', ico: '»', t: 'pasiva', st: { cd: 0.08 }, d: 'Atacas aún más rápido.' },
  carga_metabolica:{ n: 'Carga Metabólica', ico: '💨', t: 'pasiva', st: { vel: 0.12 }, d: 'Corres más.' },
  espinas_aguja: { n: 'Púas', ico: '➶', t: 'disparo', c: '#e0e0a0', dano: 12, cd: 0.65, vel: 620, cant: 1, tam: 4, d: 'Escupes púas afiladas.' },
  aumento_muscular:{ n: 'Aumento Muscular', ico: '💪', t: 'pasiva', st: { vel: 0.08, dproy: 0.06 }, d: 'Más velocidad y fuerza.' },
  puas_estriadas:{ n: 'Púas Estriadas', ico: '➳', t: 'pasiva', st: { perf: 0.5, dproy: 0.06 }, d: 'Las púas atraviesan.' },
  kaiser:        { n: 'Cuchillas Káiser', ico: '⟆', t: 'tajo', c: '#f0e0c0', dano: 26, cd: 1.15, r: 90, d: 'Tajos enormes que barren todo.' },
  blindaje_quitinoso:{ n: 'Blindaje Quitinoso', ico: '⛨', t: 'pasiva', st: { arm: 2, vida: 20 }, d: 'Caparazón durísimo.' },
  sintesis_anabolica:{ n: 'Síntesis Anabólica', ico: '»', t: 'pasiva', st: { vel: 0.1, hend: 0.1 }, d: 'Más rápido y golpes que alcanzan a más.' },
  glave:         { n: 'Glave Wurm', ico: '⤳', t: 'disparo', c: '#a0ff80', dano: 13, cd: 0.9, vel: 520, cant: 1, tam: 5, reb: 2, mas: { reb: 0.5 }, d: 'Un gusano que rebota de enemigo en enemigo.' },
  caparazon_volador:{ n: 'Caparazón de Vuelo', ico: '🦇', t: 'pasiva', st: { vel: 0.08, eva: 0.05 }, d: 'Vuelas: más rápido y difícil de alcanzar.' },
  puas_subterraneas:{ n: 'Púas Subterráneas', ico: '⇶', t: 'onda', c: '#d0b080', dano: 22, cd: 2.2, ancho: 46, largo: 260, vel: 650, mas: { ancho: 5 }, d: 'Púas que salen del suelo en línea.' },
  madriguera:    { n: 'Madriguera', ico: '⛰', t: 'pasiva', st: { arm: 1.5, eva: 0.05 }, d: 'Enterrado, te cuesta más que te alcancen.' },
  explosion_infestada:{ n: 'Detonación', ico: '💥', t: 'nova', c: '#a0ff60', dano: 60, cd: 5, r: 110, mas: { r: 10 }, d: 'Detonas tu carga química (y sobrevives, de algún modo).' },
  carne_infestada:{ n: 'Carne Infestada', ico: '☣', t: 'pasiva', st: { vida: 30, regen: 0.4 }, d: 'Más vida y se regenera.' },
  renacer_torrasque:{ n: 'Renacer', ico: '♻', t: 'reencarnar', ult: true, c: '#ffd070', cd: 120, d: 'DEFINITIVA (pasiva): como el Torrasque, al morir vuelves a nacer.' },
  ensnare:       { n: 'Entrampar', ico: '🕸', t: 'area', c: '#c0e060', dano: 4, cd: 6, r: 95, cant: 1, retraso: 0, lento: 0.55, dur: 3, mas: { r: 8 }, d: 'Una baba pegajosa ralentiza a todos.' },
  enjambre_tetrico:{ n: 'Enjambre Tétrico', ico: '☁', t: 'escudo', c: '#c0a0e0', cd: 18, dur: 2.5, mas: { dur: 0.4 }, d: 'Una nube te protege de todo.' },
  // Protoss
  cuchillas_psi: { n: 'Cuchillas Psi', ico: '⚔', t: 'tajo', c: '#80d0ff', dano: 14, cd: 0.75, r: 74, d: 'Dos cuchillas de energía.' },
  carga_fanatico:{ n: 'Carga', ico: '🏃', t: 'buff', c: '#a0e0ff', cd: 10, dur: 2.5, st: { vel: 0.5, dano: 0.3 }, inmune: 0.4, mas: { dur: 0.4 }, d: 'Te lanzas contra el enemigo.' },
  mejora_piernas:{ n: 'Mejora de Piernas', ico: '»', t: 'pasiva', st: { vel: 0.1 }, d: 'Más velocidad.' },
  escudos_plasma:{ n: 'Escudos de Plasma', ico: '⬡', t: 'pasiva', st: { arm: 1, regen: 0.6 }, d: 'Los escudos se recargan solos.' },
  disruptor:     { n: 'Disruptor de Fase', ico: '●', t: 'disparo', c: '#80c0ff', dano: 20, cd: 1.15, vel: 520, cant: 1, tam: 7, expl: 22, d: 'Bolas de energía del dragón.' },
  carga_singularidad:{ n: 'Carga de Singularidad', ico: '➹', t: 'pasiva', st: { dproy: 0.12 }, d: 'Más alcance y daño.' },
  rayo_psionico: { n: 'Asalto Psi', ico: '✦', t: 'disparo', c: '#a0c0ff', dano: 12, cd: 0.85, vel: 560, cant: 1, tam: 5, d: 'Proyectiles de energía psiónica.' },
  alucinacion:   { n: 'Alucinación', ico: '👥', t: 'invocar', cd: 12, cant: 2, mas: { cant: 0.5 }, inv: 'imagen', dur: 12, d: 'Copias ilusorias que pelean un rato.' },
  retroalimentacion:{ n: 'Retroalimentación', ico: '⇆', t: 'cadena', c: '#80a0ff', dano: 26, cd: 3.5, saltos: 1, r: 260, mas: { saltos: 0.5 }, d: 'La energía del enemigo le revienta por dentro.' },
  amuleto_khaydarin:{ n: 'Amuleto Khaydarin', ico: '◇', t: 'pasiva', st: { cd: 0.07 }, d: 'Las habilidades se recargan antes.' },
  cuchillas_warp:{ n: 'Cuchillas Warp', ico: '⚚', t: 'tajo', c: '#b080ff', dano: 30, cd: 1.05, r: 76, d: 'Un tajo de energía tétrica.' },
  camuflaje_tetrico:{ n: 'Camuflaje Permanente', ico: '◐', t: 'pasiva', st: { eva: 0.05 }, invis: { espera: 1.5 }, d: 'Siempre camuflado: al atacar apareces y, en cuanto dejas de atacar, vuelves a ser invisible.' },
  sombra_tetrica:{ n: 'Paso Sombrío', ico: '✧', t: 'buff', c: '#b080ff', cd: 9, dur: 0.6, salto: 140, inmune: 0.6, st: { vel: 0.5 }, d: 'Te desvaneces y reapareces lejos.' },
  onda_arconte:  { n: 'Onda de Choque Psiónica', ico: '◉', t: 'disparo', c: '#a0d0ff', dano: 26, cd: 1.0, vel: 520, cant: 1, tam: 8, expl: 44, d: 'Descargas de energía pura que estallan.' },
  escudos_arconte:{ n: 'Escudos del Arconte', ico: '⬡', t: 'pasiva', st: { vida: 40, regen: 0.8 }, d: 'Un escudo de energía enorme.' },
  canon_neutrones:{ n: 'Bengala de Neutrones', ico: '✦', t: 'disparo', c: '#a0e0ff', dano: 8, cd: 0.45, vel: 700, cant: 1, tam: 4, expl: 20, d: 'Ráfagas que salpican a los cercanos.' },
  red_disruptora:{ n: 'Red Disruptora', ico: '🕸', t: 'area', c: '#a0e0ff', dano: 8, cd: 7, r: 95, cant: 1, retraso: 0, lento: 0.6, dur: 3, vulnera: 0.2, mas: { r: 8 }, d: 'Una red que inutiliza a los enemigos.' },
  vuelo_protoss: { n: 'Motores Gravitónicos', ico: '✈', t: 'pasiva', st: { vel: 0.1, eva: 0.04 }, d: 'Vuelas más rápido.' },
  fotones:       { n: 'Cañones Duales de Fotones', ico: '⁑', t: 'disparo', c: '#80d0ff', dano: 11, cd: 0.6, vel: 700, cant: 2, tam: 4, abanico: 0.2, d: 'Dos cañones de fotones.' },
  antimateria:   { n: 'Misiles Antimateria', ico: '➶', t: 'disparo', c: '#80ffff', dano: 16, cd: 2.2, vel: 460, cant: 2, tam: 6, busca: true, expl: 26, mas: { cant: 0.5 }, d: 'Misiles que buscan a su objetivo.' },
  // Héroes Protoss
  furia_khala:   { n: 'Furia del Khala', ico: '✪', t: 'buff', ult: true, c: '#ffe080', cd: 50, dur: 12, st: { dano: 0.5, cd: 0.35, vel: 0.15 }, inmune: 1, d: 'DEFINITIVA: el Khala te llena de fuerza: pegas más fuerte y más rápido.' },
  golpe_psi:     { n: 'Golpe Psiónico', ico: '◉', t: 'nova', c: '#80d0ff', dano: 22, cd: 5, r: 110, aturde: 0.8, mas: { r: 8 }, d: 'Una onda de energía aturde a los cercanos.' },
  sacrificio:    { n: 'Sacrificio de Tassadar', ico: '☀', t: 'nova', ult: true, c: '#ffffff', cd: 70, dano: 200, r: 320, cura: 1, inmune: 3, d: 'DEFINITIVA: canalizas la energía del Khala y del Vacío en una explosión enorme.' },
  energia_tetrica:{ n: 'Energía Tétrica', ico: '⚡', t: 'cadena', c: '#c080ff', dano: 30, cd: 2.5, saltos: 3, r: 250, mas: { saltos: 1 }, d: 'El poder de los Templarios Tétricos salta de enemigo en enemigo.' },
  campo_estasis: { n: 'Campo de Suspensión', ico: '❄', t: 'area', ult: true, c: '#80e0ff', dano: 40, cd: 45, r: 160, cant: 1, retraso: 0, aturde: 5, vulnera: 0.4, d: 'DEFINITIVA: congelas en el tiempo a todos los de una zona enorme.' },
  juicio:        { n: 'Juicio del Cónclave', ico: '🌠', t: 'area', ult: true, c: '#ffe080', cd: 55, dano: 45, r: 70, cant: 3, olas: 12, retraso: 0.25, d: 'DEFINITIVA: el Cónclave descarga su ira desde el cielo.' },
  flota_protoss: { n: 'Flota de Aiur', ico: '✈', t: 'invocar', ult: true, cd: 55, cant: 3, inv: 'corsario', dur: 30, d: 'DEFINITIVA: llegan Corsarios a tu lado.' },
  control_mental:{ n: 'Control Mental', ico: '🧠', t: 'encanto', ult: true, c: '#c080ff', cd: 40, cant: 1, d: 'DEFINITIVA: el enemigo más fuerte (no jefe) pasa a pelear por ti.' },
  vortice:       { n: 'Vórtice', ico: '🌀', t: 'area', c: '#a080ff', dano: 10, cd: 8, r: 100, cant: 1, retraso: 0, aturde: 2, mas: { r: 10 }, d: 'Un vórtice paraliza a los seres vivos de una zona.' },
});

// ─── Invocaciones de StarCraft ───
Object.assign(INVOC, {
  mina_arana:       { n: 'Mina Araña', vida: 30, dano: 70, vel: 230, cd: 0.3, r: 8, look: 'mina_arana', explota: 70 },
  terran_infestado: { n: 'Terran Infestado', vida: 40, dano: 90, vel: 210, cd: 0.3, r: 9, look: 'sc_plaga', explota: 85 },
  zergling:         { n: 'Zergling', vida: 60, dano: 10, vel: 220, cd: 0.45, r: 9, look: 'sc_zergling' },
  espectro:         { n: 'Espectro', vida: 220, dano: 20, vel: 220, cd: 0.8, r: 14, distancia: 270, proyC: '#ff6060', look: 't_espectro', vuela: true },
  corsario:         { n: 'Corsario', vida: 200, dano: 16, vel: 230, cd: 0.5, r: 14, distancia: 260, proyC: '#80e0ff', look: 'sc_corsario', vuela: true },
});

// ─── Personajes de StarCraft ───
Object.assign(PJ, {
  // ═══ Terran ═══
  sc_marine:     { n: 'Soldado', sub: 'Marine de la Confederación', raza: 'terran', tipo: 'unidad', vida: 120, vel: 150, arm: 1, kit: ['gauss', 'estimulantes', 'escudo_combate'], look: 'sc_marine', d: 'Rifle rápido y estimulantes.' },
  sc_murcielago: { n: 'Murciélago de Fuego', sub: 'Infantería pesada', raza: 'terran', tipo: 'unidad', vida: 170, vel: 140, arm: 2, kit: ['lanzallamas', 'estimulantes', 'napalm'], look: 'sc_murcielago', d: 'Quema todo lo que tiene delante.' },
  sc_medico:     { n: 'Médico', sub: 'Apoyo de campo', raza: 'terran', tipo: 'unidad', vida: 100, vel: 150, arm: 1, kit: ['rayo_medico', 'curar_medico', 'bengala', 'restablecer'], look: 'sc_medico', d: 'Se cura sola y ciega a los enemigos.' },
  sc_buitre:     { n: 'Buitre', sub: 'Moto de exploración', raza: 'terran', tipo: 'unidad', vida: 120, vel: 190, arm: 0, kit: ['granada_frag', 'minas_arana', 'propulsores'], look: 'sc_buitre', d: 'Rapidísimo, granadas y minas araña.', esc: 0.85 },
  sc_fantasma:   { n: 'Fantasma', sub: 'Agente psiónico', raza: 'terran', tipo: 'unidad', vida: 95, vel: 152, arm: 0, kit: ['c10', 'camuflaje', 'bloqueo'], look: 'sc_fantasma', d: 'Francotirador invisible que inmoviliza.' },
  sc_goliat:     { n: 'Goliat', sub: 'Andador de asalto', raza: 'terran', tipo: 'unidad', vida: 210, vel: 130, arm: 2, kit: ['canones_gemelos', 'hellfire', 'blindaje_vehiculo'], look: 'sc_goliat', d: 'Cañones dobles y misiles que persiguen.', esc: 0.85 },
  raynor: { n: 'Jim Raynor', sub: 'Comandante de los Asaltantes', raza: 'terran', tipo: 'heroe', precio: 300, vida: 160, vel: 152, arm: 2,
    kit: ['gauss_raynor', 'estimulantes', 'asaltantes', 'obuses_u238'], ult: 'bombardeo', look: 'raynor', d: 'El antiguo comisario de Mar Sara. A nivel 10 vuelve a su buitre.',
    destino: { nivel: 10, cine: 'sc_raynor', titulo: 'De vuelta a la moto', texto: 'El Hyperion espera en órbita. Mar Sara ya no es tu hogar…',
      opciones: [
        { id: 'buitre', n: 'Raynor en su Buitre', sub: 'Comandante rebelde', d: 'Montas en tu buitre: Granadas de Fragmentación y Minas Araña, mucha más velocidad.',
          look: 'raynor_buitre', cine: 'sc_raynor_buitre', cambia: { gauss_raynor: 'granada_frag', estimulantes: 'minas_arana' }, agrega: ['propulsores'], stats: { vel: 0.25, vida: 30 }, titulo: 'Raynor, el Rebelde' },
      ] } },
  kerrigan: { n: 'Sarah Kerrigan', sub: 'Fantasma de los Hijos de Korhal', raza: 'terran', tipo: 'heroe', precio: 450, vida: 120, vel: 155, arm: 1,
    kit: ['c10', 'camuflaje', 'bloqueo', 'onda_psi'], ult: 'nuclear', look: 'kerrigan', d: 'La mejor agente psiónica. En Tarsonis, su destino cambiará para siempre.',
    destino: { nivel: 10, cine: 'sc_kerrigan', titulo: 'Abandonada en Tarsonis', texto: 'Mengsk ha dado la orden de retirada. Los zerg te rodean y nadie viene a por ti…',
      opciones: [
        { id: 'fantasma', n: 'Fantasma Leal', sub: 'Agente de élite', d: 'Sobrevives sola: más críticos, Bloqueo más grande y la bomba nuclear cae antes.', look: 'kerrigan', cine: 'sc_kerrigan_fantasma', agrega: ['tactica_ued'], stats: { crit: 0.08, cd: 0.15 }, titulo: 'Kerrigan, la Fantasma' },
        { id: 'reina', n: 'Reina de Espadas', sub: 'La Reina de los zerg', d: 'La Supermente te transforma: garras, Tormenta Psiónica, regeneración y un enjambre a tus órdenes.',
          look: 'reina_espadas', cine: 'sc_kerrigan_reina', cambia: { c10: 'garras_kerrigan', bloqueo: 'tormenta_psi', camuflaje: 'enjambre_tetrico' }, agrega: ['regen_zerg'], ult: 'enjambre_reina', stats: { vida: 80, dano: 0.2, arm: 2 }, titulo: 'Kerrigan, la Reina de Espadas' },
      ] } },
  stukov: { n: 'Alexei Stukov', sub: 'Vicealmirante del DUT', raza: 'terran', tipo: 'heroe', precio: 500, vida: 130, vel: 150, arm: 2,
    kit: ['c10', 'tactica_ued', 'bloqueo', 'escudo_combate'], ult: 'nuclear', look: 'stukov', d: 'El estratega del Directorio. A nivel 10, los zerg lo reclaman.',
    destino: { nivel: 10, cine: 'sc_stukov', titulo: 'La infestación', texto: 'Duran te disparó por la espalda. Y ahora, algo vive dentro de ti…',
      opciones: [
        { id: 'infestado', n: 'Stukov Infestado', sub: 'Mitad zerg', d: 'Infestas terran que explotan, te regeneras y tu bloqueo se vuelve Entrampar.', look: 'stukov_inf', cine: 'sc_stukov_inf', cambia: { bloqueo: 'ensnare' }, agrega: ['infestar', 'regen_zerg'], stats: { vida: 60, dano: 0.1 }, titulo: 'Stukov Infestado' },
      ] } },
  duran: { n: 'Samir Duran', sub: 'El Traidor', raza: 'terran', tipo: 'heroe', vence: 'samir_duran', vida: 120, vel: 158, arm: 1,
    kit: ['c10', 'camuflaje', 'bloqueo', 'tactica_ued'], ult: 'traicion', look: 'duran', d: 'Nunca sabes de qué lado está. A nivel 10 muestra su verdadera cara.',
    destino: { nivel: 10, cine: 'sc_duran', titulo: 'La máscara cae', texto: 'Al servicio de Kerrigan… o de alguien mucho más antiguo.',
      opciones: [
        { id: 'plagado', n: 'Duran Plagado', sub: 'Siervo de los Xel\'Naga oscuros', d: 'Energía Tétrica y Regeneración Zerg; tus disparos atraviesan más.', look: 'duran_plagado', cine: 'sc_duran_plagado', agrega: ['energia_tetrica', 'regen_zerg'], stats: { dproy: 0.15, vida: 40 }, titulo: 'Duran Plagado' },
      ] } },
  duke: { n: 'Edmund Duke', sub: 'General de la Guardia Alfa', raza: 'terran', tipo: 'heroe', vence: 'edmund_duke', vida: 260, vel: 150, arm: 4, esc: 0.8,
    kit: ['canon_arclite', 'blindaje_vehiculo', 'hellfire', 'chapado_naves'], ult: 'modo_asedio', look: 'duke', d: 'Un tanque de asedio con un general dentro. Despliégate y nada sobrevive.' },
  mengsk: { n: 'Arcturus Mengsk', sub: 'Emperador del Dominio', raza: 'terran', tipo: 'heroe', vuela: true, vence: 'mengsk_jefe', vida: 300, vel: 105, arm: 4, esc: 0.55,
    kit: ['laseres_ats', 'matriz', 'yamato', 'chapado_naves'], ult: 'flota', look: 'mengsk', d: 'El crucero Leviatán: láseres, Arma Yamato y una flota a sus órdenes.' },
  dugalle: { n: 'Gerard DuGalle', sub: 'Almirante del DUT', raza: 'terran', tipo: 'heroe', vuela: true, vence: 'dugalle_jefe', vida: 280, vel: 108, arm: 4, esc: 0.55,
    kit: ['laseres_ats', 'yamato', 'matriz', 'tactica_ued'], ult: 'nuclear', look: 'dugalle', d: 'El crucero Aleksander, buque insignia del Directorio.' },
  // ═══ Zerg ═══
  sc_zergling:   { n: 'Zergling', sub: 'Criatura del Enjambre', raza: 'zerg', tipo: 'unidad', vida: 100, vel: 178, arm: 0, kit: ['garras_zergling', 'glandulas', 'carga_metabolica'], look: 'sc_zergling', d: 'Rapidísimo y ataca sin parar.' },
  sc_hidralisco: { n: 'Hidralisco', sub: 'Escupidor de púas', raza: 'zerg', tipo: 'unidad', vida: 120, vel: 148, arm: 1, kit: ['espinas_aguja', 'aumento_muscular', 'puas_estriadas'], look: 'sc_hidralisco', d: 'Púas a distancia que atraviesan.' },
  sc_ultralisco: { n: 'Ultralisco', sub: 'Bestia de asalto', raza: 'zerg', tipo: 'unidad', vida: 280, vel: 140, arm: 3, kit: ['kaiser', 'blindaje_quitinoso', 'sintesis_anabolica'], look: 'sc_ultralisco', d: 'Enorme: barre filas enteras.', esc: 0.8 },
  sc_mutalisco:  { n: 'Mutalisco', sub: 'Criatura voladora', raza: 'zerg', tipo: 'unidad', vuela: true, vida: 120, vel: 175, arm: 0, kit: ['glave', 'regen_zerg', 'caparazon_volador'], look: 'sc_mutalisco', d: 'Gusanos que rebotan entre enemigos.' },
  sc_merodeador: { n: 'Merodeador', sub: 'Acechador enterrado', raza: 'zerg', tipo: 'unidad', vida: 140, vel: 140, arm: 1, kit: ['puas_subterraneas', 'madriguera', 'regen_zerg'], look: 'sc_merodeador', d: 'Púas que salen del suelo en línea.' },
  sc_plaga:      { n: 'Terran Infestado', sub: 'Bomba viviente', raza: 'zerg', tipo: 'unidad', vida: 130, vel: 160, arm: 0, kit: ['explosion_infestada', 'carne_infestada', 'regen_zerg'], look: 'sc_plaga', d: 'Detonaciones enormes a su alrededor.' },
  cazador_asesino: { n: 'Cazador Asesino', sub: 'Hidralisco legendario', raza: 'zerg', tipo: 'heroe', vence: 'cazador_asesino_j', vida: 170, vel: 155, arm: 2,
    kit: ['espinas_aguja', 'puas_estriadas', 'aumento_muscular', 'regen_zerg'], ult: 'enjambre_reina', look: 'cazador_asesino', d: 'El hidralisco que cazó a cientos de marines.' },
  torrasque: { n: 'El Torrasque', sub: 'Ultralisco inmortal', raza: 'zerg', tipo: 'heroe', vence: 'torrasque_j', vida: 360, vel: 145, arm: 4, esc: 0.8,
    kit: ['kaiser', 'blindaje_quitinoso', 'sintesis_anabolica', 'regen_zerg'], ult: 'renacer_torrasque', look: 'torrasque', d: 'No se le puede matar: siempre vuelve a nacer.' },
  kukulza: { n: 'Kukulza', sub: 'Mutalisco legendario', raza: 'zerg', tipo: 'heroe', vuela: true, vence: 'kukulza_j', vida: 170, vel: 182, arm: 1,
    kit: ['glave', 'caparazon_volador', 'regen_zerg', 'ensnare'], ult: 'enjambre_reina', look: 'kukulza', d: 'Sus gusanos rebotan por todo el campo.' },
  // ═══ Protoss ═══
  sc_fanatico:   { n: 'Fanático', sub: 'Guerrero del Khala', raza: 'protoss', tipo: 'unidad', vida: 160, vel: 152, arm: 1, kit: ['cuchillas_psi', 'carga_fanatico', 'escudos_plasma'], look: 'sc_fanatico', d: 'Cuchillas psiónicas y carga.' },
  sc_dragon:     { n: 'Dragón', sub: 'Andador cibernético', raza: 'protoss', tipo: 'unidad', vida: 180, vel: 138, arm: 2, kit: ['disruptor', 'carga_singularidad', 'escudos_plasma'], look: 'sc_dragon', d: 'Bolas de energía que estallan.' },
  sc_alto_templario: { n: 'Alto Templario', sub: 'Maestro psiónico', raza: 'protoss', tipo: 'unidad', vida: 90, vel: 140, arm: 0, kit: ['rayo_psionico', 'tormenta_psi', 'alucinacion', 'amuleto_khaydarin'], look: 'sc_alto_templario', d: 'Tormentas psiónicas devastadoras.' },
  sc_tetrico:    { n: 'Templario Tétrico', sub: 'Asesino del Vacío', raza: 'protoss', tipo: 'unidad', vida: 110, vel: 160, arm: 0, kit: ['cuchillas_warp', 'camuflaje_tetrico', 'sombra_tetrica'], look: 'sc_tetrico', d: 'Invisible y letal.' },
  sc_arconte:    { n: 'Arconte', sub: 'Energía psiónica pura', raza: 'protoss', tipo: 'unidad', vida: 230, vel: 140, arm: 2, kit: ['onda_arconte', 'escudos_arconte', 'escudos_plasma'], look: 'sc_arconte', d: 'Descargas enormes que estallan.', esc: 0.8 },
  // ── 0.12: más unidades ──
  sc_tanque:     { n: 'Tanque de Asedio', sub: 'Blindado Arclite', raza: 'terran', tipo: 'unidad', vida: 240, vel: 150, arm: 3, kit: ['canon_arclite', 'asedio_tanque', 'blindaje_vehiculo'], look: 'sc_tanque', d: 'Cañón explosivo y modo asedio.', esc: 0.85 },
  sc_espectro:   { n: 'Espectro', sub: 'Caza de superioridad', raza: 'terran', tipo: 'unidad', vuela: true, vida: 150, vel: 185, arm: 1, kit: ['laser_rafaga', 'misiles_gemini', 'camuflaje', 'propulsores'], look: 'sc_espectro', d: 'Vuela sobre todo: láser rápido, misiles y camuflaje.', esc: 0.85 },
  sc_valkiria:   { n: 'Valquiria', sub: 'Fragata', raza: 'terran', tipo: 'unidad', vuela: true, vida: 200, vel: 170, arm: 2, kit: ['cohetes_halo', 'chapado_naves', 'propulsores'], look: 'sc_valkiria', d: 'Salvas de cohetes que barren enjambres.', esc: 0.85 },
  sc_crucero:    { n: 'Crucero de Batalla', sub: 'Nave capital', raza: 'terran', tipo: 'unidad', precio: 400, vuela: true, vida: 330, vel: 120, arm: 4, kit: ['laseres_ats', 'yamato', 'chapado_naves', 'matriz'], ult: 'bombardeo', look: 'sc_crucero', d: 'Una fortaleza voladora con el Arma Yamato.', esc: 0.75 },
  sc_nave_ciencia:{ n: 'Nave de Ciencia', sub: 'Apoyo científico', raza: 'terran', tipo: 'unidad', precio: 250, vuela: true, vida: 170, vel: 160, arm: 1, kit: ['irradiar', 'matriz', 'onda_psi'], ult: 'nuclear', look: 'sc_nave_ciencia', d: 'Irradia, protege y descarga pulsos electromagnéticos.', esc: 0.8 },
  sc_guardian:   { n: 'Guardián', sub: 'Cangrejo volador', raza: 'zerg', tipo: 'unidad', vuela: true, vida: 220, vel: 120, arm: 2, kit: ['espora_acida', 'caparazon_volador', 'regen_zerg'], look: 'sc_guardian', d: 'Ácido de largo alcance desde el aire.', esc: 0.8 },
  sc_devorador:  { n: 'Devorador', sub: 'Depredador aéreo', raza: 'zerg', tipo: 'unidad', vuela: true, vida: 230, vel: 140, arm: 2, kit: ['esporas_dev', 'caparazon_volador', 'regen_zerg'], look: 'sc_devorador', d: 'Esporas que debilitan a todo lo que tocan.', esc: 0.8 },
  sc_reina:      { n: 'Reina', sub: 'Reina del nido', raza: 'zerg', tipo: 'unidad', precio: 250, vuela: true, vida: 160, vel: 170, arm: 1, kit: ['crias_reina', 'ensnare', 'parasito', 'regen_zerg'], ult: 'enjambre_reina', look: 'sc_reina', d: 'Engendra crías, atrapa y marca a los enemigos.', esc: 0.85 },
  sc_profanador: { n: 'Profanador', sub: 'Lanzador de plagas', raza: 'zerg', tipo: 'unidad', precio: 250, vida: 170, vel: 140, arm: 1, kit: ['plaga', 'enjambre_tetrico', 'consumir', 'madriguera'], ult: 'enjambre_reina', look: 'sc_profanador', d: 'Plaga, Enjambre Tétrico y Consumir.', esc: 0.85 },
  sc_portanaves: { n: 'Portanaves', sub: 'Nave nodriza', raza: 'protoss', tipo: 'unidad', precio: 450, vuela: true, vida: 340, vel: 110, arm: 4, kit: ['interceptores', 'escudos_plasma', 'vuelo_protoss'], ult: 'flota_protoss', look: 'sc_portanaves', d: 'Una bestia: lanza enjambres de Interceptores que hacen el trabajo por ti.', esc: 0.7 },
  sc_atracador:  { n: 'Atracador', sub: 'Máquina de asedio', raza: 'protoss', tipo: 'unidad', precio: 250, vida: 260, vel: 125, arm: 3, kit: ['escarabajo', 'escudos_plasma', 'capacidad_esc'], ult: 'juicio', look: 'sc_atracador', d: 'Lento, pero sus escarabajos lo arrasan todo.', esc: 0.85 },
  sc_explorador: { n: 'Explorador', sub: 'Caza protoss', raza: 'protoss', tipo: 'unidad', vuela: true, vida: 170, vel: 175, arm: 2, kit: ['fotones', 'antimateria', 'vuelo_protoss'], look: 'sc_explorador', d: 'Fotones y misiles antimateria desde el aire.', esc: 0.85 },
  sc_arbitro:    { n: 'Árbitro', sub: 'Nave de los Judicadores', raza: 'protoss', tipo: 'unidad', precio: 300, vuela: true, vida: 220, vel: 140, arm: 2, kit: ['rayo_arbitro', 'campo_camuflaje', 'vortice', 'escudos_plasma'], ult: 'campo_estasis', look: 'sc_arbitro', d: 'Camufla, paraliza y congela el tiempo.', esc: 0.8 },
  sc_arconte_oscuro:{ n: 'Arconte Oscuro', sub: 'Fusión de templarios tétricos', raza: 'protoss', tipo: 'unidad', precio: 300, vida: 230, vel: 140, arm: 2, kit: ['retroalimentacion', 'maelstrom', 'escudos_arconte'], ult: 'control_mental', look: 'sc_arconte_oscuro', d: 'Vorágine, Retroalimentación y Control Mental.', esc: 0.9 },
  sc_corsario:   { n: 'Corsario', sub: 'Nave de apoyo', raza: 'protoss', tipo: 'unidad', vuela: true, vida: 120, vel: 178, arm: 1, kit: ['canon_neutrones', 'red_disruptora', 'vuelo_protoss'], look: 'sc_corsario', d: 'Ráfagas que salpican y redes que paralizan.', esc: 0.85 },
  fenix: { n: 'Fénix', sub: 'Pretor de Aiur', raza: 'protoss', tipo: 'heroe', precio: 300, vida: 170, vel: 152, arm: 2,
    kit: ['cuchillas_psi', 'carga_fanatico', 'golpe_psi', 'escudos_plasma'], ult: 'furia_khala', look: 'sc_fenix', d: 'El gran guerrero de Aiur. Ni la muerte lo detiene.',
    destino: { nivel: 10, cine: 'sc_fenix', titulo: 'El caído regresa', texto: 'Caíste defendiendo Antioch. Pero tu voluntad sigue viva dentro de un cuerpo de metal…',
      opciones: [
        { id: 'dragon', n: 'Fénix el Dragón', sub: 'Guerrero inmortal', d: 'Vuelves como Dragón: Disruptor de Fase, más vida y escudos.', look: 'fenix_dragon', cine: 'sc_fenix_dragon', cambia: { cuchillas_psi: 'disruptor', carga_fanatico: 'carga_singularidad' }, stats: { vida: 70, arm: 2 }, titulo: 'Fénix, el Dragón' },
      ] } },
  tassadar: { n: 'Tassadar', sub: 'Ejecutor de la flota', raza: 'protoss', tipo: 'heroe', precio: 550, vida: 120, vel: 145, arm: 1,
    kit: ['rayo_psionico', 'tormenta_psi', 'alucinacion', 'retroalimentacion'], ult: 'sacrificio', look: 'tassadar', d: 'Templario que se atrevió a aprender del Vacío.',
    destino: { nivel: 10, cine: 'sc_tassadar', titulo: 'El Khala y el Vacío', texto: 'El Cónclave te llama hereje. Zeratul te ofrece el poder de los Tétricos…',
      opciones: [
        { id: 'arconte', n: 'Arconte', sub: 'Fusión con Zeratul', d: 'Te fundes en un Arconte: Onda de Choque Psiónica, escudos enormes.', look: 'tassadar_arconte', cine: 'sc_tassadar_arconte', cambia: { rayo_psionico: 'onda_arconte', alucinacion: 'escudos_arconte' }, stats: { vida: 90, dano: 0.15 }, titulo: 'Tassadar, el Arconte', esc: 0.8 },
        { id: 'tetrico', n: 'Energía Tétrica', sub: 'Puente entre Khala y Vacío', d: 'Dominas ambas energías: Energía Tétrica y un Sacrificio más grande.', look: 'tassadar', cine: 'sc_tassadar_tetrico', agrega: ['energia_tetrica'], stats: { area: 0.2, cd: 0.1 }, titulo: 'Tassadar de Aiur' },
      ] } },
  zeratul: { n: 'Zeratul', sub: 'Prelado de los Tétricos', raza: 'protoss', tipo: 'heroe', precio: 450, vida: 130, vel: 160, arm: 1,
    kit: ['cuchillas_warp', 'camuflaje_tetrico', 'sombra_tetrica', 'energia_tetrica'], ult: 'campo_estasis', look: 'zeratul', d: 'Mató a un cerebrado con su espada. Nadie lo ve llegar.' },
  aldaris: { n: 'Aldaris', sub: 'Juez del Cónclave', raza: 'protoss', tipo: 'heroe', precio: 400, vida: 110, vel: 142, arm: 1,
    kit: ['rayo_psionico', 'tormenta_psi', 'retroalimentacion', 'amuleto_khaydarin'], ult: 'juicio', look: 'aldaris', d: 'El juez de la ley de los Protoss.' },
  artanis: { n: 'Artanis', sub: 'Jerarca de los Daelaam', raza: 'protoss', tipo: 'heroe', vuela: true, precio: 600, vida: 170, vel: 165, arm: 2, esc: 0.8,
    kit: ['fotones', 'antimateria', 'vuelo_protoss', 'escudos_plasma'], ult: 'flota_protoss', look: 'artanis', d: 'Su explorador abre fuego desde el aire.' },
  raszagal: { n: 'Raszagal', sub: 'Matriarca de los Tétricos', raza: 'protoss', tipo: 'heroe', vuela: true, precio: 500, vida: 130, vel: 175, arm: 1, esc: 0.85,
    kit: ['canon_neutrones', 'red_disruptora', 'vortice', 'vuelo_protoss'], ult: 'control_mental', look: 'raszagal', d: 'La milenaria líder de Shakuras.' },
});

// ─── Enemigos de StarCraft ───
Object.assign(EN, {
  // Zerg
  z_zergling:  { n: 'Zergling', vida: 20, vel: 118, dano: 7, r: 9, xp: 1, look: 'z_zergling' },
  z_cria:      { n: 'Cría', vida: 14, vel: 110, dano: 6, r: 8, xp: 1, look: 'z_cria' },
  z_hidra:     { n: 'Hidralisco', vida: 38, vel: 84, dano: 9, r: 11, xp: 2, look: 'z_hidra', dispara: { cd: 2.2, vel: 360, dano: 9, dist: 260, c: '#e0e0a0' } },
  z_muta:      { n: 'Mutalisco', vida: 60, vel: 120, dano: 11, r: 12, xp: 3, look: 'z_muta', vuela: true, dispara: { cd: 2.6, vel: 300, dano: 11, dist: 240, c: '#a0ff80' } },
  z_ultra:     { n: 'Ultralisco', vida: 260, vel: 76, dano: 24, r: 20, xp: 10, look: 'z_ultra', pesado: true, escS: 0.75 },
  z_guardian:  { n: 'Guardián', vida: 150, vel: 58, dano: 20, r: 16, xp: 7, look: 'z_guardian', vuela: true, dispara: { cd: 3.4, vel: 240, dano: 22, dist: 330, c: '#c0ff60' } },
  z_corruptor: { n: 'Corruptor', vida: 90, vel: 66, dano: 12, r: 12, xp: 4, look: 'z_corruptor', dispara: { cd: 3.5, vel: 220, dano: 14, dist: 260, c: '#a080ff' } },
  z_plaga:     { n: 'Terran Infestado', vida: 35, vel: 135, dano: 30, r: 10, xp: 3, look: 'z_plaga', explota: 70 },
  z_merodeador:{ n: 'Merodeador', vida: 110, vel: 70, dano: 18, r: 14, xp: 5, look: 'z_merodeador', dispara: { cd: 2.8, vel: 380, dano: 18, dist: 260, c: '#d0b080' } },
  z_devorador: { n: 'Devorador', vida: 190, vel: 80, dano: 22, r: 16, xp: 8, look: 'z_devorador', vuela: true, dispara: { cd: 3, vel: 280, dano: 20, dist: 260, c: '#c0ff40' } },
  z_reina:     { n: 'Reina', vida: 120, vel: 95, dano: 12, r: 13, xp: 5, look: 'z_reina', vuela: true, dispara: { cd: 3.2, vel: 260, dano: 14, dist: 280, c: '#c0e060' } },
  // Terran
  t_marine:    { n: 'Marine', vida: 30, vel: 80, dano: 8, r: 10, xp: 1, look: 't_marine', dispara: { cd: 1.8, vel: 520, dano: 6, dist: 240, c: '#ffe080' } },
  t_murcielago:{ n: 'Murciélago de Fuego', vida: 50, vel: 86, dano: 12, r: 11, xp: 2, look: 't_murcielago' },
  t_medico:    { n: 'Médico', vida: 40, vel: 82, dano: 6, r: 10, xp: 2, look: 't_medico' },
  t_fantasma:  { n: 'Fantasma', vida: 45, vel: 84, dano: 10, r: 10, xp: 3, look: 't_fantasma', dispara: { cd: 2.6, vel: 640, dano: 14, dist: 300, c: '#80e0ff' } },
  t_buitre:    { n: 'Buitre', vida: 70, vel: 135, dano: 12, r: 13, xp: 3, look: 't_buitre', dispara: { cd: 2.4, vel: 380, dano: 13, dist: 230, c: '#ffb060' } },
  t_goliat:    { n: 'Goliat', vida: 160, vel: 70, dano: 18, r: 15, xp: 6, look: 't_goliat', pesado: true, dispara: { cd: 2.4, vel: 420, dano: 14, dist: 280, c: '#ffe080' } },
  t_tanque:    { n: 'Tanque de Asedio', vida: 220, vel: 58, dano: 22, r: 18, xp: 9, look: 't_tanque', pesado: true, escS: 0.8, dispara: { cd: 3.2, vel: 380, dano: 26, dist: 340, c: '#ffc060' } },
  t_espectro:  { n: 'Espectro', vida: 110, vel: 120, dano: 14, r: 14, xp: 5, look: 't_espectro', vuela: true, dispara: { cd: 2.2, vel: 420, dano: 13, dist: 270, c: '#ff6060' } },
  t_valkiria:  { n: 'Valkiria', vida: 180, vel: 105, dano: 18, r: 16, xp: 7, look: 't_valkiria', vuela: true, dispara: { cd: 3, vel: 360, dano: 18, dist: 280, c: '#ffa040' } },
  t_crucero:   { n: 'Crucero de Batalla', vida: 700, vel: 52, dano: 34, r: 28, xp: 20, look: 't_crucero', vuela: true, pesado: true, escS: 0.55, dispara: { cd: 2.4, vel: 420, dano: 26, dist: 320, c: '#ff6060' } },
  // Protoss
  p_fanatico:  { n: 'Fanático', vida: 70, vel: 88, dano: 14, r: 11, xp: 2, look: 'p_fanatico' },
  p_dragon:    { n: 'Dragón', vida: 110, vel: 76, dano: 16, r: 15, xp: 4, look: 'p_dragon', dispara: { cd: 2.4, vel: 380, dano: 16, dist: 290, c: '#80c0ff' } },
  p_templario: { n: 'Alto Templario', vida: 60, vel: 64, dano: 10, r: 11, xp: 4, look: 'p_templario', dispara: { cd: 3, vel: 300, dano: 18, dist: 300, c: '#a0c0ff' } },
  p_tetrico:   { n: 'Templario Tétrico', vida: 90, vel: 105, dano: 24, r: 11, xp: 4, look: 'p_tetrico', invisible: true },
  p_arconte:   { n: 'Arconte', vida: 320, vel: 80, dano: 26, r: 18, xp: 10, look: 'p_arconte', pesado: true, escS: 0.75, dispara: { cd: 2.4, vel: 360, dano: 24, dist: 220, c: '#a0d0ff' } },
  p_explorador:{ n: 'Explorador', vida: 140, vel: 110, dano: 16, r: 15, xp: 6, look: 'p_explorador', vuela: true, dispara: { cd: 2.4, vel: 420, dano: 16, dist: 280, c: '#80d0ff' } },
  p_reaver:    { n: 'Reaver', vida: 260, vel: 46, dano: 34, r: 18, xp: 10, look: 'p_reaver', pesado: true, escS: 0.8, dispara: { cd: 4, vel: 220, dano: 40, dist: 300, c: '#ffd080' } },
  p_corsario:  { n: 'Corsario', vida: 90, vel: 125, dano: 10, r: 13, xp: 4, look: 'p_corsario', vuela: true, dispara: { cd: 1.6, vel: 480, dano: 8, dist: 240, c: '#a0e0ff' } },
  p_sonda:     { n: 'Sonda', vida: 25, vel: 100, dano: 6, r: 10, xp: 1, look: 'p_sonda' },
  p_arbitro:   { n: 'Árbitro', vida: 250, vel: 80, dano: 18, r: 18, xp: 9, look: 'p_arbitro', vuela: true, escS: 0.7, dispara: { cd: 2.6, vel: 380, dano: 18, dist: 290, c: '#80c0ff' } },
});

// ─── Jefes de StarCraft ───
Object.assign(JEFES, {
  el_devorador_j:    { n: 'El Devorador', vida: 1800, vel: 140, dano: 18, r: 18, look: 'el_devorador', tam: 2.2, tamS: 2, pat: ['embestida', 'invocar', 'embestida'], invoca: 'z_zergling' },
  cazador_asesino_j: { n: 'Cazador Asesino', vida: 3600, vel: 95, dano: 24, r: 20, look: 'cazador_asesino', tam: 2, tamS: 1.9, pat: ['anillo', 'invocar', 'lluvia'], invoca: 'z_hidra' },
  kukulza_j:         { n: 'Kukulza', vida: 6500, vel: 120, dano: 30, r: 24, look: 'kukulza', tam: 2, tamS: 1.8, vuela: true, pat: ['anillo', 'embestida', 'invocar', 'lluvia'], invoca: 'z_muta', final: true },
  alan_schezar_j:    { n: 'Alan Schezar', vida: 4000, vel: 80, dano: 26, r: 22, look: 'alan_schezar', tam: 1.8, tamS: 1.6, pat: ['anillo', 'lluvia', 'embestida'] },
  tom_kazansky_j:    { n: 'Tom Kazansky', vida: 5000, vel: 120, dano: 28, r: 22, look: 'tom_kazansky', tam: 1.8, tamS: 1.5, vuela: true, pat: ['anillo', 'embestida', 'invocar'], invoca: 't_espectro' },
  edmund_duke:       { n: 'General Edmund Duke', vida: 11000, vel: 70, dano: 38, r: 30, look: 'duke', tam: 1.8, tamS: 1.4, pat: ['lluvia', 'anillo', 'invocar', 'pisoton'], invoca: 't_marine', final: true },
  yggdrasill_j:      { n: 'Yggdrasill', vida: 7000, vel: 60, dano: 26, r: 30, look: 'yggdrasill', tam: 1.8, tamS: 1.2, vuela: true, pat: ['invocar', 'invocar', 'anillo'], invoca: 'z_zergling' },
  mojo_j:            { n: 'Mojo', vida: 9000, vel: 120, dano: 34, r: 26, look: 'mojo', tam: 1.8, tamS: 1.3, vuela: true, pat: ['anillo', 'embestida', 'lluvia'] },
  gantrithor_j:      { n: 'Gantrithor', vida: 16000, vel: 55, dano: 40, r: 38, look: 'gantrithor', tam: 1.6, tamS: 0.9, vuela: true, pat: ['anillo', 'invocar', 'lluvia', 'anillo'], invoca: 'p_corsario', final: true },
  matriarca_j:       { n: 'La Matriarca', vida: 12000, vel: 100, dano: 36, r: 24, look: 'matriarca', tam: 1.8, tamS: 1.5, vuela: true, pat: ['invocar', 'lluvia', 'anillo'], invoca: 'z_cria' },
  torrasque_j:       { n: 'El Torrasque', vida: 18000, vel: 85, dano: 48, r: 32, look: 'torrasque', tam: 2, tamS: 1.3, pat: ['embestida', 'pisoton', 'embestida'] },
  reina_espadas_j:   { n: 'Kerrigan, la Reina de Espadas', vida: 30000, vel: 115, dano: 52, r: 24, look: 'reina_espadas', tam: 2, tamS: 2.2, pat: ['anillo', 'lluvia', 'invocar', 'embestida', 'pisoton'], invoca: 'z_zergling', final: true },
  warbringer_j:      { n: 'Warbringer', vida: 20000, vel: 55, dano: 54, r: 30, look: 'warbringer', tam: 1.8, tamS: 1.4, pat: ['lluvia', 'anillo', 'pisoton'] },
  danimoth_j:        { n: 'Danimoth', vida: 24000, vel: 85, dano: 54, r: 30, look: 'danimoth', tam: 1.8, tamS: 1.2, vuela: true, pat: ['anillo', 'invocar', 'lluvia'], invoca: 'p_fanatico' },
  arconte_tassadar_j:{ n: 'El Arconte de Tassadar y Zeratul', vida: 42000, vel: 95, dano: 62, r: 30, look: 'tassadar_arconte', tam: 2, tamS: 1.6, pat: ['anillo', 'lluvia', 'embestida', 'invocar', 'pisoton'], invoca: 'p_tetrico', final: true },
  duran_plagado_j:   { n: 'Duran Plagado', vida: 30000, vel: 120, dano: 60, r: 22, look: 'duran_plagado', tam: 2, tamS: 2.2, pat: ['anillo', 'embestida', 'lluvia'] },
  kerrigan_shakuras: { n: 'Kukulza Guardián', vida: 36000, vel: 70, dano: 62, r: 30, look: 'z_guardian', tam: 2, tamS: 1.6, vuela: true, pat: ['lluvia', 'anillo', 'invocar'], invoca: 'z_muta' },
  daggoth_j:         { n: 'Daggoth, el Cerebrado', vida: 50000, vel: 0, dano: 66, r: 40, look: 'daggoth', tam: 1.6, tamS: 1.3, fijo: true, pat: ['anillo', 'invocar', 'lluvia', 'invocar'], invoca: 'z_hidra', final: true },
  samir_duran:       { n: 'Samir Duran', vida: 36000, vel: 115, dano: 64, r: 22, look: 'duran', tam: 2, tamS: 2.2, pat: ['anillo', 'embestida', 'lluvia', 'invocar'], invoca: 't_fantasma' },
  hyperion_j:        { n: 'Norad III', vida: 44000, vel: 60, dano: 70, r: 40, look: 'norad', tam: 1.6, tamS: 0.8, vuela: true, pat: ['lluvia', 'anillo', 'invocar'], invoca: 't_valkiria' },
  dugalle_jefe:      { n: 'Almirante Gerard DuGalle', vida: 60000, vel: 60, dano: 76, r: 42, look: 'dugalle', tam: 1.6, tamS: 0.85, vuela: true, pat: ['lluvia', 'anillo', 'invocar', 'embestida'], invoca: 't_espectro', final: true },
  gui_montag_j:      { n: 'Gui Montag', vida: 40000, vel: 110, dano: 70, r: 24, look: 'gui_montag', tam: 2, tamS: 2.2, pat: ['embestida', 'anillo', 'pisoton'] },
  norad_j:           { n: 'Norad II', vida: 55000, vel: 60, dano: 78, r: 40, look: 'norad', tam: 1.6, tamS: 0.85, vuela: true, pat: ['lluvia', 'anillo', 'invocar'], invoca: 't_marine' },
  mengsk_jefe:       { n: 'Emperador Arcturus Mengsk', vida: 85000, vel: 62, dano: 84, r: 44, look: 'mengsk', tam: 1.7, tamS: 0.9, vuela: true, pat: ['lluvia', 'anillo', 'invocar', 'embestida', 'lluvia'], invoca: 't_espectro', final: true },
  zasz_j:            { n: 'Zasz, el Cerebrado', vida: 70000, vel: 0, dano: 80, r: 40, look: 'cerebrado', tam: 1.6, tamS: 1.3, fijo: true, pat: ['anillo', 'invocar', 'lluvia'], invoca: 'z_ultra' },
  daggoth_final:     { n: 'Daggoth', vida: 80000, vel: 0, dano: 84, r: 40, look: 'daggoth', tam: 1.6, tamS: 1.3, fijo: true, pat: ['anillo', 'invocar', 'lluvia'], invoca: 'z_guardian' },
  supermente_j:      { n: 'La Supermente', vida: 160000, vel: 0, dano: 96, r: 70, look: 'supermente', tam: 1.4, tamS: 1.2, fijo: true, pat: ['anillo', 'lluvia', 'invocar', 'anillo', 'invocar'], invoca: 'z_ultra', final: true },
});

// ─── Mapas de misión (mapas originales de la campaña) ───
// obj: objetivo de la misión. Sin obj: sobrevive y vence al jefe final.
// jefes reforzados para las misiones nuevas (0.11)
JEFES.schezar_jacobs = Object.assign({}, JEFES.alan_schezar_j, { vida: JEFES.alan_schezar_j.vida * 5, dano: JEFES.alan_schezar_j.dano * 2.2, final: false });
JEFES.duke_jacobs = Object.assign({}, JEFES.edmund_duke, { n: 'General Edmund Duke (Escuadrón Alfa)', vida: 65000, dano: 82, final: true });
const MAPAS_SC = [
  { id: 'mar_sara', fq: 'starcraft', n: 'Mar Sara: El Páramo', dif: 'Fácil', mult: 1, c: '#a07050', suelo: ['#6a5040', '#735845', '#5e4838'], deco: ['roca'],
    d: 'Los zerg han llegado a la colonia de Mar Sara. Aguanta hasta que el Comisario Raynor reciba refuerzos.', fuente: 'terran01',
    oleadas: [[0, ['z_zergling']], [2, ['z_zergling', 'z_cria']], [4, ['z_zergling', 'z_hidra']], [7, ['z_hidra', 'z_zergling', 'z_plaga']], [10, ['z_hidra', 'z_muta', 'z_zergling']], [13, ['z_muta', 'z_hidra', 'z_plaga']]],
    jefes: [[5, 'el_devorador_j'], [10, 'cazador_asesino_j'], [15, 'kukulza_j']] },
  { id: 'antiga', fq: 'starcraft', n: 'Antiga Prime: La Revuelta', dif: 'Fácil +', mult: 1.2, c: '#8a6040', suelo: ['#6a5040', '#735845', '#5e4838'], deco: ['roca'],
    d: 'Destruye los tres emisores psiónicos de la Confederación mientras sus tropas te persiguen.', fuente: 'terran05',
    obj: { t: 'destruir', n: 'Emisores psiónicos', look: 'emisor', cant: 3, vida: 1600, texto: 'Destruye los emisores psiónicos' },
    oleadas: [[0, ['t_marine']], [2, ['t_marine', 't_murcielago']], [4, ['t_marine', 't_medico', 't_buitre']], [7, ['t_fantasma', 't_buitre', 't_murcielago']], [10, ['t_goliat', 't_marine', 't_fantasma']], [13, ['t_goliat', 't_tanque', 't_medico', 't_marine']]],
    jefes: [[5, 'alan_schezar_j'], [10, 'tom_kazansky_j'], [15, 'edmund_duke']] },
  { id: 'tarsonis', fq: 'starcraft', n: 'Tarsonis: Nueva Gettysburg', dif: 'Normal', mult: 1.45, c: '#6a7080', suelo: ['#505860', '#5a626a', '#464e56'], deco: ['roca'],
    d: 'La capital confederada cae ante los zerg y los protoss. Sobrevive y llega al punto de evacuación.', fuente: 'terran11',
    obj: { t: 'escapar', min: 13, n: 'Nave de evacuación', texto: 'Llega al punto de evacuación' },
    oleadas: [[0, ['z_zergling', 'z_cria']], [2, ['z_zergling', 'z_hidra']], [4, ['p_fanatico', 'z_hidra', 'z_zergling']], [7, ['p_dragon', 'p_fanatico', 'z_muta']], [10, ['p_dragon', 'z_ultra', 'z_hidra', 'p_explorador']], [13, ['p_arconte', 'z_ultra', 'p_dragon']]],
    jefes: [[5, 'yggdrasill_j'], [10, 'mojo_j'], [15, 'gantrithor_j']] },
  { id: 'char', fq: 'starcraft', n: 'Char: Agente del Enjambre', dif: 'Normal +', mult: 1.7, c: '#6a3020', suelo: ['#3a2a28', '#44302c', '#322422'], deco: ['roca'],
    d: 'Protege la crisálida de Kerrigan hasta que eclosione. Los terran de Duke vienen a destruirla.', fuente: 'zerg04',
    obj: { t: 'proteger', n: 'La Crisálida', look: 'crisalida', vida: 9000, texto: 'Protege la crisálida' },
    oleadas: [[0, ['t_marine', 't_murcielago']], [2, ['t_marine', 't_medico', 't_murcielago']], [4, ['t_buitre', 't_goliat', 't_marine']], [7, ['t_goliat', 't_fantasma', 't_espectro']], [10, ['t_tanque', 't_goliat', 't_espectro', 't_marine']], [13, ['t_tanque', 't_valkiria', 't_goliat', 't_fantasma']]],
    jefes: [[5, 'matriarca_j'], [10, 'torrasque_j'], [15, 'reina_espadas_j']] },
  { id: 'aiur', fq: 'starcraft', n: 'Aiur: La Invasión', dif: 'Difícil', mult: 2, c: '#3a6a3a', suelo: ['#2f5a2c', '#386636', '#284e26'], deco: ['roca'],
    d: 'El Enjambre cae sobre el mundo natal de los Protoss. Sus guerreros defienden cada palmo de tierra.', fuente: 'zerg09',
    oleadas: [[0, ['p_fanatico', 'p_sonda']], [2, ['p_fanatico', 'p_dragon']], [4, ['p_templario', 'p_fanatico', 'p_dragon']], [7, ['p_tetrico', 'p_dragon', 'p_explorador']], [10, ['p_arconte', 'p_reaver', 'p_fanatico']], [13, ['p_arconte', 'p_reaver', 'p_tetrico', 'p_explorador']]],
    jefes: [[5, 'warbringer_j'], [10, 'danimoth_j'], [15, 'arconte_tassadar_j']] },
  { id: 'shakuras', fq: 'starcraft', n: 'Shakuras: Las Dunas', dif: 'Difícil +', mult: 2.35, c: '#4a5a8a', suelo: ['#3a4060', '#444a6a', '#323858'], deco: ['roca'],
    d: 'Recupera los cristales Uraj y Khalis esparcidos por las dunas antes de que el Enjambre los destruya.', fuente: 'protoss02',
    obj: { t: 'recolectar', n: 'Cristales Xel\'Naga', cant: 6, cada: 2, texto: 'Recoge los cristales' },
    oleadas: [[0, ['z_zergling', 'z_hidra']], [2, ['z_hidra', 'z_merodeador']], [4, ['z_merodeador', 'z_muta', 'z_zergling']], [7, ['z_ultra', 'z_hidra', 'z_corruptor']], [10, ['z_guardian', 'z_ultra', 'z_merodeador', 'z_devorador']], [13, ['z_ultra', 'z_guardian', 'z_devorador', 'z_hidra']]],
    jefes: [[5, 'duran_plagado_j'], [10, 'kerrigan_shakuras'], [15, 'daggoth_j']] },
  { id: 'braxis', fq: 'starcraft', n: 'Braxis: Primer Ataque', dif: 'Pesadilla', mult: 2.7, c: '#a0b0c0', suelo: ['#c8d0d8', '#bcc6ce', '#d4dce2'], deco: ['roca'],
    d: 'El Directorio de la Tierra llega al sector. Escolta al científico del DUT hasta el emisor.', fuente: 'expterran01',
    obj: { t: 'escolta', n: 'Científico del DUT', look: 't_vce', vida: 3000, min: 12, texto: 'Escolta al científico' },
    oleadas: [[0, ['t_marine', 'z_zergling']], [2, ['t_marine', 't_medico', 'z_hidra']], [4, ['t_goliat', 't_fantasma', 'z_hidra']], [7, ['t_valkiria', 't_goliat', 'z_muta']], [10, ['t_tanque', 't_valkiria', 'z_ultra']], [13, ['t_tanque', 't_crucero', 't_goliat', 'z_ultra']]],
    jefes: [[5, 'samir_duran'], [10, 'hyperion_j'], [15, 'dugalle_jefe']] },
  { id: 'korhal', fq: 'starcraft', n: 'Korhal: La Caída del Emperador', dif: 'Pesadilla +', mult: 3.1, c: '#c07030', suelo: ['#a06030', '#aa6a3a', '#905528'], deco: ['roca'],
    d: 'El asalto final contra el Dominio de Mengsk en Augustgrad.', fuente: 'expterran04',
    oleadas: [[0, ['t_marine', 't_murcielago']], [2, ['t_marine', 't_medico', 't_fantasma']], [4, ['t_goliat', 't_buitre', 't_medico']], [7, ['t_tanque', 't_valkiria', 't_goliat']], [10, ['t_crucero', 't_tanque', 't_fantasma']], [13, ['t_crucero', 't_valkiria', 't_tanque', 't_goliat']]],
    jefes: [[5, 'gui_montag_j'], [10, 'norad_j'], [15, 'mengsk_jefe']] },
  { id: 'supermente', fq: 'starcraft', n: 'Aiur: La Caída de la Supermente', dif: 'Infierno', mult: 3.6, c: '#5a8a3a', suelo: ['#2f5a2c', '#386636', '#284e26'], deco: ['roca'],
    d: 'El corazón del Enjambre. Abre paso entre los cerebrados y destruye a la Supermente.', fuente: 'protoss10',
    obj: { t: 'matar', texto: 'Destruye a la Supermente' },
    oleadas: [[0, ['z_zergling', 'z_hidra']], [2, ['z_hidra', 'z_muta', 'z_plaga']], [4, ['z_ultra', 'z_hidra', 'z_merodeador']], [7, ['z_guardian', 'z_ultra', 'z_devorador']], [10, ['z_ultra', 'z_guardian', 'z_corruptor', 'z_reina']], [13, ['z_ultra', 'z_guardian', 'z_devorador', 'z_merodeador']]],
    jefes: [[5, 'zasz_j'], [10, 'daggoth_final'], [15, 'supermente_j']] },
  // ── 0.11: más misiones del Remastered ──
  { id: 'jacobs', fq: 'starcraft', n: 'La Instalación Jacobs', dif: 'Infierno +', mult: 4, c: '#7a8a9a', suelo: ['#4a5058', '#545a62', '#40464e'], deco: ['roca'],
    d: 'Raynor asalta la instalación confederada de Jacobs. Recupera los discos de datos mientras la seguridad te acorrala.', fuente: 'terran04',
    obj: { t: 'recolectar', n: 'Discos de datos', cant: 6, cada: 2, texto: 'Recupera los discos de datos' },
    oleadas: [[0, ['t_marine', 't_murcielago']], [2, ['t_marine', 't_medico', 't_fantasma']], [4, ['t_goliat', 't_buitre', 't_fantasma']], [7, ['t_tanque', 't_goliat', 't_espectro']], [10, ['t_crucero', 't_tanque', 't_valkiria']], [13, ['t_crucero', 't_tanque', 't_fantasma', 't_goliat']]],
    jefes: [[5, 'schezar_jacobs'], [10, 'norad_j'], [15, 'duke_jacobs']] },
  { id: 'omega', fq: 'starcraft', n: 'Omega: El Último Asalto', dif: 'Apocalipsis', mult: 4.6, c: '#8a5aa0', suelo: ['#505860', '#5a626a', '#464e56'], deco: ['roca'],
    d: 'La última batalla de la Guerra del Brood: el Directorio, el Dominio y los Protoss se unen contra la Reina de Espadas.', fuente: 'expzerg10',
    oleadas: [[0, ['t_marine', 'p_fanatico']], [2, ['t_goliat', 'p_dragon', 't_medico']], [4, ['p_arconte', 't_tanque', 'p_fanatico']], [7, ['t_valkiria', 'p_corsario', 't_goliat', 'p_reaver']], [10, ['t_crucero', 'p_arbitro', 'p_arconte']], [13, ['t_crucero', 'p_reaver', 't_tanque', 'p_arconte', 'p_tetrico']]],
    jefes: [[5, 'samir_duran'], [10, 'hyperion_j'], [15, 'dugalle_jefe']] },
];
for (const m of MAPAS) if (!m.fq) m.fq = 'warcraft';
MAPAS.push(...MAPAS_SC);
// orden dentro de cada franquicia (para la dificultad y para abrir el siguiente mapa)
{ const n = {}; for (const m of MAPAS) m.orden = n[m.fq] = (n[m.fq] ?? -1) + 1; }

// Franquicia de un personaje o de un mapa
// ─── 0.12: habilidades de las unidades nuevas ───
Object.assign(H, {
  asedio_tanque: { n: 'Modo Asedio', ico: '⛬', t: 'buff', c: '#ffc060', cd: 18, dur: 6, st: { dano: 0.7, area: 0.4, arm: 2 }, crece: 1.25, mas: { dur: 0.6 }, d: 'Unos segundos de potencia de asedio: el tanque crece un 25 % y su cañón arrasa (sin frenarse).' },
  laser_rafaga:  { n: 'Láser de Ráfaga', ico: '≡', t: 'disparo', c: '#ff5050', dano: 12, cd: 0.45, vel: 820, cant: 1, tam: 3, d: 'El láser del Espectro contra objetivos de tierra.' },
  misiles_gemini:{ n: 'Misiles Gemini', ico: '➶', t: 'disparo', c: '#ffd080', dano: 14, cd: 1.6, vel: 520, cant: 2, tam: 5, busca: true, expl: 18, mas: { cant: 0.5 }, d: 'Pares de misiles que persiguen a su blanco.' },
  cohetes_halo:  { n: 'Cohetes Halo', ico: '✺', t: 'disparo', c: '#ffb060', dano: 9, cd: 1.4, vel: 560, cant: 4, tam: 5, abanico: 0.5, expl: 34, mas: { cant: 1 }, d: 'Salvas de cohetes que estallan en área.' },
  irradiar:      { n: 'Irradiar', ico: '☢', t: 'area', c: '#a0ff60', dano: 8, cd: 7, r: 90, cant: 1, retraso: 0, quema: 0.8, dur: 4, mas: { r: 8 }, d: 'Radiación que quema a todo lo vivo de una zona.' },
  espora_acida:  { n: 'Espora Ácida', ico: '●', t: 'disparo', c: '#b0e060', dano: 30, cd: 1.8, vel: 380, cant: 1, tam: 8, expl: 40, lento: 0.2, d: 'El Guardián escupe ácido de largo alcance.' },
  esporas_dev:   { n: 'Esporas Corrosivas', ico: '●', t: 'disparo', c: '#e0a060', dano: 20, cd: 1.2, vel: 460, cant: 1, tam: 7, expl: 30, vulnera: 0.15, d: 'Ácido que debilita: los alcanzados reciben más daño.' },
  crias_reina:   { n: 'Engendrar Crías', ico: '🐛', t: 'invocar', cd: 8, cant: 2, mas: { cant: 0.5 }, inv: 'cria_reina', dur: 18, d: 'Las crías revientan del cuerpo del enemigo y pelean por ti.' },
  parasito:      { n: 'Parásito', ico: '◎', t: 'area', c: '#c060ff', dano: 6, cd: 6, r: 110, cant: 1, retraso: 0, vulnera: 0.25, dur: 6, mas: { r: 8 }, d: 'Marcas a los enemigos: reciben más daño.' },
  plaga:         { n: 'Plaga', ico: '☣', t: 'area', c: '#d06040', dano: 6, cd: 6, r: 100, cant: 1, retraso: 0, quema: 1, dur: 5, mas: { r: 10 }, d: 'Una nube corrosiva que va consumiendo a los enemigos.' },
  consumir:      { n: 'Consumir', ico: '✚', t: 'cadena', c: '#a0ff80', dano: 22, cd: 4, saltos: 1, r: 240, robo: 0.6, mas: { saltos: 0.5 }, d: 'Absorbes la vida de un enemigo para recuperarte.' },
  interceptores: { n: 'Interceptores', ico: '✈', t: 'invocar', cd: 5, cant: 4, mas: { cant: 1 }, inv: 'interceptor', dur: 14, d: 'El Portanaves lanza su enjambre de Interceptores.' },
  escarabajo:    { n: 'Escarabajo', ico: '◍', t: 'disparo', c: '#ffe060', dano: 70, cd: 2.4, vel: 220, cant: 1, tam: 9, busca: true, expl: 70, mas: { expl: 6 }, d: 'Escarabajos lentos que arrasan todo al llegar.' },
  capacidad_esc: { n: 'Capacidad de Escarabajos', ico: '◍', t: 'pasiva', st: { dproy: 0.1, area: 0.08 }, d: 'Más y mejores escarabajos.' },
  rayo_arbitro:  { n: 'Cañón de Fase', ico: '⁑', t: 'disparo', c: '#80d0ff', dano: 14, cd: 0.8, vel: 700, cant: 1, tam: 5, d: 'El arma del Árbitro.' },
  campo_camuflaje:{ n: 'Campo de Camuflaje', ico: '◐', t: 'buff', c: '#a0c0ff', cd: 14, dur: 5, invis: { espera: 2, dur: true }, mas: { dur: 1 }, d: 'Si dejas de atacar 2 segundos tu campo de distorsión te camufla hasta que vuelvas a atacar.' },
  maelstrom:     { n: 'Vorágine', ico: '🌀', t: 'area', c: '#c080ff', dano: 12, cd: 7, r: 110, cant: 1, retraso: 0, aturde: 2.2, mas: { r: 10 }, d: 'Una tormenta psiónica que paraliza a los seres vivos.' },
});
Object.assign(INVOC, {
  cria_reina:  { n: 'Cría', vida: 60, dano: 9, vel: 200, cd: 0.5, r: 8, look: 'z_cria' },
  interceptor: { n: 'Interceptor', vida: 50, dano: 7, vel: 300, cd: 0.45, r: 8, distancia: 170, proyC: '#80e0ff', look: 'sc_interceptor', vuela: true },
});

// ─── Skins (0.11): la versión Cartooned (Carbot) de StarCraft Remastered, se compra con minerales ───
const SKINS = {
  cb: { n: 'Cartooned', sufijo: '_cb', d: 'La versión caricatura de Carbot Animations (StarCraft Remastered).', precio: { unidad: 150, heroe: 350 } },
};
function skinPrecio(pjId, s) { const d = PJ[pjId]; return SKINS[s].precio[d && d.tipo === 'unidad' ? 'unidad' : 'heroe']; }
function skinTiene(pjId, s) { return !!(PERFIL.skins && PERFIL.skins[pjId + ':' + s]); }
function skinDe(pjId) { const s = (PERFIL.skinAct || {})[pjId]; return s && SKINS[s] && skinTiene(pjId, s) ? s : null; }
function hayLookSkin(look, s) { return typeof SPRITES_META !== 'undefined' && !!SPRITES_META[look + SKINS[s].sufijo]; }
// El look con la skin activa del personaje (si esa forma tiene versión con skin)
function lookSkin(look, pjId) { const s = pjId && skinDe(pjId); return s && hayLookSkin(look, s) ? look + SKINS[s].sufijo : look; }
function fqDe(pjId) { const p = PJ[pjId]; return (p && RAZAS[p.raza] && RAZAS[p.raza].fq) || 'warcraft'; }

// Siguiente / anterior mapa de la misma franquicia (índices de MAPAS; -1 si no hay)
function mapaSiguiente(i) { const fq = MAPAS[i].fq; for (let j = i + 1; j < MAPAS.length; j++) if (MAPAS[j].fq === fq) return j; return -1; }
function mapaAnterior(i) { const fq = MAPAS[i].fq; for (let j = i - 1; j >= 0; j--) if (MAPAS[j].fq === fq) return j; return -1; }
// Escala de dibujo de los personajes grandes (naves, tanques, ultraliscos…)
const ESC_LOOK = { sc_buitre: 0.85, raynor_buitre: 0.85, sc_goliat: 0.85, duke: 0.8, duke_asedio: 0.8, mengsk: 0.55, dugalle: 0.55, sc_ultralisco: 0.8, torrasque: 0.8,
  sc_arconte: 0.8, tassadar_arconte: 0.8, artanis: 0.8, raszagal: 0.85, sc_corsario: 0.85, t_espectro: 0.8, sc_mutalisco: 0.9, kukulza: 0.9 };
