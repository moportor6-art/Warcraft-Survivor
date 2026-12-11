'use strict';
// Datos del juego: clases, habilidades, cartas, monstruos y oleadas.
// El arte real (sprites del data.grf) se conecta después; mientras, cada monstruo tiene color y forma de relleno.

// Tipos de habilidad (los mueve juego.js):
//  cerca: golpe al enemigo más cercano · arco: golpe en abanico al frente · aura: pulso alrededor
//  proyectil: dispara a los más cercanos · lluvia: área sobre un enemigo · muro: zona fija que daña
//  curar: recupera vida · pasiva: solo modificadores
const HABILIDADES = {
  golpe:        { nombre: 'Ataque básico',      tipo: 'cerca', fis: true, dano: 20, cd: 0.7, alcance: 70, max: 5, impacto: 'hit', escImp: 1.0, sonImp: 'ef_hit2.wav', desc: 'Golpea al enemigo más cercano.' },
  primeros:     { nombre: 'Primeros auxilios',  tipo: 'curar', cura: 4, cd: 6, max: 5, efecto: 'cure', esc: 0.6, sonido: '_heal_effect.wav', desc: 'Recupera vida cada pocos segundos.' },
  // Espadachín
  bash:         { nombre: 'Bash',               tipo: 'arco', fis: true, dano: 22, cd: 1.1, alcance: 85, angulo: 1.6, max: 5, impacto: 'hit', escImp: 0.8, sonido: 'ef_bash.wav', desc: 'Golpe fuerte en abanico al frente.' },
  magnum:       { nombre: 'Magnum Break',       tipo: 'aura', dano: 18, cd: 3.5, radio: 95, color: '#ff7a2a', empuje: 60, max: 5, efecto: 'firehit1', esc: 1.3, sonido: 'ef_magnumbreak.wav', desc: 'Explosión de fuego a tu alrededor que empuja.' },
  recuperacion: { nombre: 'Increase HP Recovery', tipo: 'pasiva', mods: { hpRegen: 0.8 }, max: 5, desc: '+0.8 vida por segundo por nivel.' },
  maestria:     { nombre: 'Maestría con espada', tipo: 'pasiva', mods: { danoFis: 0.08 }, max: 5, desc: '+8% de daño físico por nivel.' },
  // Mago
  firebolt:     { nombre: 'Fire Bolt',          tipo: 'proyectil', dano: 18, cd: 1.3, n: 1, vel: 330, color: '#ff5a1f', max: 5, vuelo: 'fire', escVuelo: 0.3, impacto: 'firehit2', escImp: 0.45, sonido: 'ef_firearrow.wav', desc: 'Lanza 1 rayo de fuego más por nivel.' },
  coldbolt:     { nombre: 'Cold Bolt',          tipo: 'proyectil', dano: 13, cd: 1.6, n: 1, vel: 300, color: '#7fd4ff', lento: 0.5, max: 5, impacto: 'icecrash', escImp: 0.35, sonido: 'ef_icearrow.wav', desc: 'Rayos de hielo que ralentizan.' },
  firewall:     { nombre: 'Fire Wall',          tipo: 'muro', dano: 8, cd: 5, dura: 3, largo: 110, color: '#ff8c1a', max: 5, efecto: 'firewall', esc: 0.55, sonido: 'ef_firewall.wav', desc: 'Muro de fuego frente a ti.' },
  // Arquero
  doble:        { nombre: 'Double Strafe',      tipo: 'proyectil', fis: true, dano: 14, cd: 0.8, n: 2, perfora: 2, vel: 480, color: '#e8d9a0', max: 5, flecha: true, sonido: 'arrow.wav', sonImp: '_hit_arrow.wav', desc: 'Dos flechas rápidas al más cercano; atraviesan enemigos.' },
  lluvia:       { nombre: 'Arrow Shower',       tipo: 'lluvia', fis: true, dano: 20, cd: 1.9, radio: 90, color: '#e8d9a0', max: 5, efecto: 'arrowstorm', esc: 0.7, sonido: 'arrowstorm.wav', desc: 'Lluvia de flechas sobre un grupo.' },
  carga:        { nombre: 'Charge Arrow',       tipo: 'proyectil', fis: true, dano: 24, cd: 1.9, n: 1, perfora: 3, vel: 420, color: '#ffe066', empuje: 90, max: 5, flecha: true, impacto: 'windhit', escImp: 0.6, sonido: 'charge.wav', desc: 'Flecha que empuja lejos y atraviesa enemigos.' },
  // Acólito
  luz:          { nombre: 'Holy Light',         tipo: 'proyectil', dano: 24, cd: 1.0, n: 1, vel: 360, color: '#fff6b0', max: 5, impacto: 'holyhit', escImp: 0.55, sonido: 'cru_holy cross.wav', desc: 'Rayo de luz sagrada.' },
  heal:         { nombre: 'Heal',               tipo: 'curar', cura: 12, cd: 5, max: 5, efecto: 'recovery', esc: 0.45, sonido: '_heal_effect.wav', desc: 'Curación poderosa.' },
  ruwach:       { nombre: 'Ruwach',             tipo: 'aura', dano: 14, cd: 1.55, radio: 98, color: '#bfe6ff', max: 5, efecto: 'spell', esc: 1.1, sonido: 'ef_ruwach.wav', desc: 'Aura sagrada que quema a los cercanos.' },
  // Ladrón
  envenenar:    { nombre: 'Envenom',            tipo: 'cerca', fis: true, dano: 16, cd: 0.6, alcance: 70, veneno: 10, max: 5, impacto: 'invenom', escImp: 0.5, sonido: 'thief_invenom.wav', desc: 'Golpe rápido que envenena.' },
  srecovery:    { nombre: 'Increase SP Recovery', tipo: 'pasiva', mods: { spRegen: 0.6 }, max: 5, desc: '+0.6 SP por segundo por nivel.' },
  owl:          { nombre: "Owl's Eye",          tipo: 'pasiva', mods: { dex: 1 }, max: 10, desc: '+1 Destreza por nivel.' },
  vulture:      { nombre: "Vulture's Eye",      tipo: 'pasiva', mods: { velProy: 0.04, dex: 1 }, max: 10, desc: '+4% velocidad de proyectil y +1 Destreza por nivel.' },
  demonbane:    { nombre: 'Demon Bane',         tipo: 'pasiva', mods: { dano: 0.03 }, max: 5, desc: '+3% de daño por nivel (contra no-muertos y demonios cuando llegue el sistema de razas).' },
  divine:       { nombre: 'Divine Protection',  tipo: 'pasiva', mods: { reduc: 0.03 }, max: 5, desc: '-3% de daño recibido por nivel.' },
  overcharge:   { nombre: 'Overcharge',         tipo: 'pasiva', mods: { zenyPct: 0.06 }, max: 5, desc: '+6% de zeny por nivel.' },
  doblegolpe:   { nombre: 'Double Attack',      tipo: 'pasiva', mods: { doble: 0.1 }, max: 5, desc: '10% por nivel de golpear dos veces.' },
  piedra:       { nombre: 'Throw Stone',        tipo: 'proyectil', fis: true, dano: 15, cd: 0.55, n: 2, vel: 400, color: '#a89c8a', max: 5, impacto: 'earthhit', escImp: 0.45, sonImp: '_stone.wav', desc: 'Lanza dos piedras a la vez, sin parar.' },
  // Mercader
  mammonite:    { nombre: 'Mammonite',          tipo: 'cerca', fis: true, dano: 40, cd: 1.4, alcance: 75, max: 5, impacto: 'steal_coin', escImp: 0.6, sonido: 'ef_coin.wav', desc: 'Golpe enorme pagado con zeny.' },
  carro:        { nombre: 'Cart Revolution',    tipo: 'arco', fis: true, dano: 26, cd: 2, alcance: 110, angulo: 6.3, empuje: 50, max: 5, efecto: 'cartrevolution', esc: 0.9, sonido: 'bowling_bash.wav', desc: 'Gira el carro y golpea todo alrededor.' },
  descuento:    { nombre: 'Descuento',          tipo: 'pasiva', mods: { botin: 0.1 }, max: 5, desc: '+10% de experiencia y botín por nivel.' },
  // ---- Segundas clases ----
  // Caballero
  bowling:      { nombre: 'Bowling Bash',       tipo: 'arco', fis: true, dano: 40, cd: 1.6, alcance: 95, angulo: 1.3, empuje: 70, max: 5, efecto: 'bowling', esc: 0.8, sonido: 'knight_bowling_bash.wav', desc: 'Golpe que arrastra y empuja a los enemigos.' },
  brandish:     { nombre: 'Brandish Spear',     tipo: 'arco', fis: true, dano: 30, cd: 2.2, alcance: 130, angulo: 1.9, max: 5, efecto: 'brandish', esc: 0.9, sonido: 'knight_brandish_spear.wav', desc: 'Lanzazo en un gran abanico al frente.' },
  quicken:      { nombre: 'Two-Hand Quicken',   tipo: 'buff', mods: { aspd: 0.08 }, dura: 8, cd: 15, max: 5, efecto: 'twohand', esc: 0.6, sonido: 'knight_twohandquicken.wav', desc: 'Por 8 s: +8% de velocidad de ataque por nivel.' },
  // Wizard
  stormgust:    { nombre: 'Storm Gust',         tipo: 'lluvia', dano: 22, cd: 3.5, radio: 110, lento: 0.5, max: 5, efecto: 'stormgust', esc: 0.9, sonido: 'wizard_stormgust.wav', desc: 'Ventisca que congela y ralentiza un área grande.' },
  meteor:       { nombre: 'Meteor Storm',       tipo: 'lluvia', dano: 35, cd: 3, radio: 70, n: 3, max: 5, efecto: 'meteor1', esc: 0.7, sonido: 'wizard_meteor.wav', desc: 'Lluvia de meteoros: 1 meteoro más cada 2 niveles.' },
  vermilion:    { nombre: 'Lord of Vermilion',  tipo: 'lluvia', dano: 28, cd: 5, radio: 150, max: 5, efecto: 'lord', esc: 0.45, sonido: 'ef_thunderstorm.wav', desc: 'Tormenta de rayos en un área enorme.' },
  // Cazador
  blitz:        { nombre: 'Blitz Beat',         tipo: 'halcon', dano: 32, cd: 1.8, vel: 360, rebotes: 3, max: 5, sonido: 'hunter_blitzbeat.wav', impacto: 'hit', escImp: 0.5, desc: 'Tu halcón ataca y salta a otro enemigo.' },
  landmine:     { nombre: 'Land Mine',          tipo: 'trampa', fis: true, dano: 45, cd: 2.5, radio: 45, max: 5, efecto: 'landmine', esc: 0.6, sonExp: 'hunter_landmine.wav', desc: 'Mina que explota al pisarla.' },
  claymore:     { nombre: 'Claymore Trap',      tipo: 'trampa', fis: true, dano: 38, cd: 3.5, radio: 75, max: 5, efecto: 'claymore', esc: 0.8, sonExp: 'hunter_claymoretrap.wav', desc: 'Trampa con explosión amplia.' },
  // Sacerdote
  magnus:       { nombre: 'Magnus Exorcismus',  tipo: 'zona', dano: 14, cd: 7, radio: 90, dura: 4, max: 5, efecto: 'magnus', esc: 0.8, sonido: 'priest_magnus.wav', color: '#e8e2ff', desc: 'Cruz sagrada que castiga el área por 4 s.' },
  sanctuary:    { nombre: 'Sanctuary',          tipo: 'zona', dano: 6, cura: 5, cd: 10, radio: 80, dura: 5, enJugador: true, max: 5, efecto: 'sanctuary', esc: 0.7, sonido: 'priest_sanctuary.wav', color: '#bfffd8', desc: 'Zona santa: te cura y daña a los monstruos.' },
  kyrie:        { nombre: 'Kyrie Eleison',      tipo: 'escudo', absorbe: 30, cd: 12, max: 5, efecto: 'kyrie', esc: 0.6, sonido: 'priest_kyrie_eleison_a.wav', desc: 'Escudo que absorbe 30 de daño por nivel.' },
  // Asesino
  sonic:        { nombre: 'Sonic Blow',         tipo: 'cerca', fis: true, dano: 85, cd: 1.5, alcance: 95, max: 5, impacto: 'sonicblow', escImp: 0.6, sonido: 'assasin_sonicblow.wav', desc: 'Ráfaga de 8 cortes con las katar.' },
  crossimpact:  { nombre: 'Cross Impact',       tipo: 'cerca', fis: true, dano: 140, cd: 2.6, alcance: 110, max: 5, impacto: 'crossimpact_t', escImp: 0.9, sonido: 'assasin_sonicblow.wav', desc: 'Guillotine Cross: 7 tajos cruzados con una potencia enorme (efecto original del cliente).' },
  rollingcutter: { nombre: 'Rolling Cutter',    tipo: 'aura', fis: true, dano: 30, cd: 2.2, radio: 110, color: '#9ad0ff', max: 5, efecto: 'rollingcutter', esc: 1.1, sonido: 'assasin_sonicblow.wav', desc: 'Guillotine Cross: cuchillas giratorias a tu alrededor que cortan a todos los cercanos.' },
  venomdust:    { nombre: 'Venom Dust',         tipo: 'zona', dano: 6, veneno: 8, cd: 4, radio: 90, dura: 5, max: 5, efecto: 'venomdust', esc: 1.0, sonido: 'assasin_venomdust.wav', color: '#c86bff', desc: 'Nube venenosa que envenena el área.' },
  katar:        { nombre: 'Katar Mastery',      tipo: 'pasiva', mods: { crit: 0.04, danoFis: 0.04 }, max: 5, desc: '+4% crítico y +4% daño físico por nivel.' },
  // Herrero
  hammerfall:   { nombre: 'Hammer Fall',        tipo: 'aura', fis: true, dano: 20, cd: 3, radio: 100, aturdir: 1.5, max: 5, efecto: 'black_hammerfall', esc: 0.7, sonido: 'black_hammerfall.wav', desc: 'Martillazo que aturde a los cercanos.' },
  adrenaline:   { nombre: 'Adrenaline Rush',    tipo: 'buff', mods: { aspd: 0.08 }, dura: 10, cd: 16, max: 5, efecto: 'adrenaline', esc: 0.6, sonido: 'black_adrenalinerush.wav', desc: 'Por 10 s: +8% de velocidad de ataque por nivel.' },
  maximize:     { nombre: 'Maximize Power',     tipo: 'buff', mods: { danoFis: 0.1 }, dura: 10, cd: 18, max: 5, efecto: 'maximizepower', esc: 0.5, sonido: 'black_maximize_power_sword.wav', desc: 'Por 10 s: +10% de daño físico por nivel.' },
};

// 0.16: evoluciones (como en Vampire Survivors): habilidad al máximo + una pasiva de tu clase aprendida (nivel 3+) = versión evolucionada
const EVO_PASIVA_MIN = 3;
const EVOLUCIONES = [
  { hab: 'bash', pasiva: 'maestria', nombre: 'Bash Supremo' }, { hab: 'magnum', pasiva: 'recuperacion', nombre: 'Magnum Break Infernal' },
  { hab: 'firebolt', pasiva: 'srecovery', nombre: 'Fire Bolt Ígneo' }, { hab: 'coldbolt', pasiva: 'srecovery', nombre: 'Cold Bolt Glacial' },
  { hab: 'doble', pasiva: 'owl', nombre: 'Double Strafe Perfecto' }, { hab: 'lluvia', pasiva: 'vulture', nombre: 'Arrow Shower Tormenta' }, { hab: 'carga', pasiva: 'owl', nombre: 'Charge Arrow Letal' },
  { hab: 'luz', pasiva: 'demonbane', nombre: 'Holy Light Divina' }, { hab: 'ruwach', pasiva: 'divine', nombre: 'Ruwach Radiante' },
  { hab: 'envenenar', pasiva: 'doblegolpe', nombre: 'Envenom Mortal' }, { hab: 'piedra', pasiva: 'doblegolpe', nombre: 'Lluvia de Piedras' },
  { hab: 'mammonite', pasiva: 'overcharge', nombre: 'Mammonite de Oro' }, { hab: 'carro', pasiva: 'descuento', nombre: 'Cart Revolution Mayor' },
  { hab: 'bowling', pasiva: 'maestria', nombre: 'Bowling Bash Arrasador' }, { hab: 'brandish', pasiva: 'recuperacion', nombre: 'Brandish Spear Real' },
  { hab: 'stormgust', pasiva: 'srecovery', nombre: 'Storm Gust Polar' }, { hab: 'meteor', pasiva: 'srecovery', nombre: 'Meteor Storm Apocalíptico' }, { hab: 'vermilion', pasiva: 'srecovery', nombre: 'Lord of Vermilion Supremo' },
  { hab: 'blitz', pasiva: 'owl', nombre: 'Blitz Beat Fénix' }, { hab: 'landmine', pasiva: 'vulture', nombre: 'Land Mine Explosiva' }, { hab: 'claymore', pasiva: 'owl', nombre: 'Claymore Devastador' },
  { hab: 'magnus', pasiva: 'divine', nombre: 'Magnus Exorcismus Sagrado' }, { hab: 'sanctuary', pasiva: 'demonbane', nombre: 'Sanctuary Eterno' },
  { hab: 'sonic', pasiva: 'katar', nombre: 'Sonic Blow Fantasma' }, { hab: 'crossimpact', pasiva: 'katar', nombre: 'Cross Impact Letal' }, { hab: 'rollingcutter', pasiva: 'katar', nombre: 'Rolling Cutter Tormenta' }, { hab: 'venomdust', pasiva: 'katar', nombre: 'Venom Dust Plaga' },
  { hab: 'hammerfall', pasiva: 'overcharge', nombre: 'Hammer Fall Titán' },
];
// 0.16.1: objetos del suelo (como en RO: Carne, Lupa, Botella de fuego) y descartes por subida
const OBJETOS_SUELO = { pollo: { nombre: 'Carne', txt: '¡Carne: recuperas vida!' }, iman: { nombre: 'Lupa', txt: '¡Lupa: atraes todo el botín!' }, bomba: { nombre: 'Botella de fuego', txt: '¡Botella de fuego: explota en toda la pantalla!' } };
const DESTIERROS_BASE = 3;

const CLASES = {
  novice:   { nombre: 'Novato',      color: '#d9b38c', habs: ['golpe', 'primeros'] },
  swordman: { nombre: 'Espadachín',  color: '#5b7bd5', habs: ['bash', 'magnum', 'maestria', 'recuperacion'], desc: 'Cuerpo a cuerpo y mucha vida.', mods: { vidaMax: 40 } , segunda: 'knight' },
  mage:     { nombre: 'Mago',        color: '#9b59d0', habs: ['firebolt', 'coldbolt', 'firewall', 'srecovery'], desc: 'Magia a distancia y en área.' , segunda: 'wizard' },
  archer:   { nombre: 'Arquero',     color: '#4caf50', habs: ['doble', 'lluvia', 'carga', 'owl', 'vulture'], desc: 'Flechas rápidas y lejanas.', mods: { vidaMax: 40 }, segunda: 'hunter' },
  acolyte:  { nombre: 'Acólito',     color: '#f0e6c8', habs: ['luz', 'heal', 'ruwach', 'demonbane', 'divine'], desc: 'Luz sagrada y curación.' , segunda: 'priest' },
  thief:    { nombre: 'Ladrón',      color: '#6d6d6d', habs: ['envenenar', 'doblegolpe', 'piedra'], desc: 'Rápido, veneno y golpes dobles.', mods: { vel: 0.1, vidaMax: 40 } , segunda: 'assassin' },
  merchant: { nombre: 'Mercader',    color: '#c9873a', habs: ['mammonite', 'carro', 'descuento', 'overcharge'], desc: 'Golpes caros y más botín.', segunda: 'blacksmith' },
  // Segundas clases (nivel 40): conservan las habilidades de su primera clase
  knight:     { nombre: 'Caballero', base: 'swordman', habs: ['bowling', 'brandish', 'quicken'], desc: 'Bowling Bash y lanza: el muro del grupo.', mods: { vidaMax: 120 }, trans: 'lordknight' },
  wizard:     { nombre: 'Wizard',    base: 'mage',     habs: ['stormgust', 'meteor', 'vermilion'], desc: 'Magia de área devastadora.', mods: { vidaMax: 40 }, trans: 'highwizard' },
  hunter:     { nombre: 'Cazador',   base: 'archer',   habs: ['blitz', 'landmine', 'claymore'], desc: 'Halcón y trampas.', mods: { vidaMax: 200 }, trans: 'sniper' },
  priest:     { nombre: 'Sacerdote', base: 'acolyte',  habs: ['magnus', 'sanctuary', 'kyrie'], desc: 'Exorcismo, santuario y escudo divino.', mods: { vidaMax: 70 }, trans: 'highpriest' },
  assassin:   { nombre: 'Asesino',   base: 'thief',    habs: ['sonic', 'venomdust', 'katar'], desc: 'Katar, críticos y veneno.', mods: { vidaMax: 160, vel: 0.1 }, trans: 'assassincross' },
  blacksmith: { nombre: 'Herrero',   base: 'merchant', habs: ['hammerfall', 'adrenaline', 'maximize'], desc: 'Martillo, furia y fuerza al máximo.', mods: { vidaMax: 90 }, trans: 'whitesmith' },
  // Trascendentes (después de Renacer): la 2ª clase llega como su versión trans, con las mismas habilidades y más poder
  lordknight:    { nombre: 'Lord Knight',    base: 'swordman', habs: ['bowling', 'brandish', 'quicken'], desc: 'Caballero trascendente.', mods: { vidaMax: 200, dano: 0.1 } },
  highwizard:    { nombre: 'High Wizard',    base: 'mage',     habs: ['stormgust', 'meteor', 'vermilion'], desc: 'Wizard trascendente.', mods: { vidaMax: 80, dano: 0.15 } },
  sniper:        { nombre: 'Sniper',         base: 'archer',   habs: ['blitz', 'landmine', 'claymore'], desc: 'Cazador trascendente.', mods: { vidaMax: 260, dano: 0.12 } },
  highpriest:    { nombre: 'High Priest',    base: 'acolyte',  habs: ['magnus', 'sanctuary', 'kyrie'], desc: 'Sacerdote trascendente.', mods: { vidaMax: 120, dano: 0.12 } },
  assassincross: { nombre: 'Assassin Cross', base: 'thief',    habs: ['sonic', 'venomdust', 'katar', 'crossimpact', 'rollingcutter'], desc: 'Asesino trascendente.', mods: { vidaMax: 220, vel: 0.1, dano: 0.12 } },
  whitesmith:    { nombre: 'Whitesmith',     base: 'merchant', habs: ['hammerfall', 'adrenaline', 'maximize'], desc: 'Herrero trascendente.', mods: { vidaMax: 150, dano: 0.1 } },
};
const NIVEL_SEGUNDA_CLASE = 40;
const NIVEL_TERCERA_CLASE = 40;   // 0.36: de la clase trascendente a la tercera clase
// Combos de cartas: tener todas las cartas del combo da un bono extra
const COMBOS = [
  { nombre: 'Praderas de Prontera', cartas: ['poring', 'drops', 'lunatic'], mods: { expPct: 0.1, luk: 5 }, desc: '+10% experiencia, +5 Suerte' },
  { nombre: 'Metamorfosis',         cartas: ['fabre', 'pupa'],              mods: { vidaMax: 80, vit: 2 },   desc: '+80 vida, +2 Vitalidad' },
  { nombre: 'Enjambre',             cartas: ['chonchon', 'rocker', 'mantis'], mods: { agi: 5, aspd: 0.08 }, desc: '+5 Agilidad, +8% vel. de ataque' },
  { nombre: 'Cazadores del bosque', cartas: ['andre', 'hydra', 'smokie'], mods: { dano: 0.12 },             desc: '+12% de todo el daño' },
];
const PROB_CARTA = 0.006;   // que un monstruo suelte su carta (los que tienen carta)
const NIVEL_CAMBIO_CLASE = 10;

// Atributos de Ragnarok: cada elección suma +3 puntos.
// Atributos con su nombre claro y el de RO al lado; 'mejor' = a qué clases conviene (se muestra al subir de nivel y en la pausa)
const ATRIBUTOS = {
  str: { nombre: 'Fuerza',       ro: 'STR', desc: '+3% daño físico por punto',                          mejor: 'Espadachín, Caballero, Mercader, Herrero' },
  agi: { nombre: 'Agilidad',     ro: 'AGI', desc: '+3% vel. de ataque y +1% de movimiento por punto',   mejor: 'Ladrón, Asesino, Caballero, Cazador' },
  vit: { nombre: 'Vitalidad',    ro: 'VIT', desc: '+8 vida máxima y más regeneración por punto',        mejor: 'todas (aguantar): Espadachín, Acólito' },
  int: { nombre: 'Inteligencia', ro: 'INT', desc: '+3% daño mágico y +2% área por punto',               mejor: 'Mago, Wizard, Acólito, Sacerdote' },
  dex: { nombre: 'Destreza',     ro: 'DEX', desc: '+2% daño y +3% vel. de proyectil por punto',         mejor: 'Arquero, Cazador, Mago, Wizard' },
  luk: { nombre: 'Suerte',       ro: 'LUK', desc: '+1.5% de crítico por punto; más cartas y pociones',  mejor: 'Ladrón, Asesino, Herrero' },
};
// Clase meta (perfil de build): a qué 2ª clase quieres llegar. El Auto elige según 'pesos' (build clásica de RO).
const METAS = {
  knight:     { base: 'swordman', build: 'FUE-AGI', pesos: { agi: 4, str: 3, vit: 3, dex: 1 },   desc: 'Cuerpo a cuerpo rápido y fuerte' },
  wizard:     { base: 'mage',     build: 'INT-DES', pesos: { int: 5, dex: 3, vit: 1 },           desc: 'Magia fuerte y rápida' },
  hunter:     { base: 'archer',   build: 'DES-AGI', pesos: { dex: 5, agi: 3, vit: 2, luk: 1 },           desc: 'Flechas a distancia y halcón' },
  priest:     { base: 'acolyte',  build: 'INT-VIT', pesos: { int: 4, vit: 3, dex: 2 },           desc: 'Luz sagrada, curación y aguante' },
  assassin:   { base: 'thief',    build: 'AGI-FUE', pesos: { agi: 5, str: 3, vit: 2, luk: 2 },           desc: 'Muy rápido, críticos y veneno' },
  blacksmith: { base: 'merchant', build: 'FUE-DES', pesos: { str: 4, dex: 3, vit: 2 },           desc: 'Golpes pesados y más botín' },
};
const PUNTOS_ATRIBUTO = 3;
// ---- Nivel de Job y SP (0.11) ----
// Job: Novato hasta 10, 1ª clase hasta 50, 2ª clase hasta 50 y trans hasta 70 (como RO). Cada nivel de Job da 1 punto de habilidad.
const jobMax = id => { const c = CLASES[id] || CLASES.novice; return id === 'novice' ? 10 : c.base ? (c.trans ? 50 : 50) : 50; };
const expJob = n => Math.round(expBase(n) * 0.8);
// SP que gasta cada habilidad al lanzarse sola (el ataque básico es gratis)
// 0.43: pausa global tras lanzar una habilidad (s): normal (cd corto) 0.25, media 0.45, única/pesada (cd largo) 0.8; el básico y los buffs no la usan
const gcdDe = h => { const c = h.cd || 1; return c >= 8 ? 0.8 : c >= 3 ? 0.45 : 0.25; };
const costoSP = id => { const h = HABILIDADES[id]; return !h || h.tipo === 'pasiva' || id === 'golpe' ? 0 : Math.max(1, Math.round(1 + (h.cd || 1) * 1.2)); };
// Requisito de una habilidad de clase para subirla: la anterior de su lista al nivel 3 (como el árbol de RO)
function reqHabilidad(clase, id) {
  const cl = CLASES[clase] || CLASES.novice, lista = cl.habs.filter(k => HABILIDADES[k].tipo !== 'pasiva'), i = lista.indexOf(id);
  return i > 0 ? { id: lista[i - 1], nivel: 3 } : null;
}
// ---- Nivel base permanente (0.10.6) y puntos de estadística como en RO pre-renewal ----
const NIVEL_MAX = 99;
// Exp que pide el nivel base n para pasar al n+1. Calibrado: nivel 10 en 1-2 salidas, 40 en ~12, 99 a largo plazo.
const expBase = n => Math.round(20 + 11 * Math.pow(n, 1.38));
const puntosPorNivel = n => Math.floor(n / 5) + 3;          // puntos de estadística al llegar al nivel n
const costoStat = v => Math.floor((v - 1) / 10) + 2;        // subir un atributo de v a v+1 (fórmula de RO)
const STAT_MAX = 99;
const NIVELES_MUNDO = { prt_fild08: [1, 15], prt_sewb4: [10, 25], pay_fild08: [20, 35], gef_fild10: [30, 50], moc_fild17: [35, 55], glast_01: [50, 70], moc_pryd01: [55, 75], pay_dun00: [35, 55], gef_dun00: [50, 70], cmd_fild01: [35, 55] };
// Si tu nivel base pasa el máximo del mapa por más de 10, la exp baja 25% por cada 5 niveles de más (mínimo 10%)
function factorExpMapa(mapa, nivel) {
  const r = NIVELES_MUNDO[mapa]; if (!r) return 1;
  const sobra = nivel - (r[1] + 10);
  return sobra > 0 ? Math.max(0.1, 1 - 0.25 * Math.ceil(sobra / 5)) : 1;
}

// Cartas: mejoras pasivas (hasta 3 de cada una).
const CARTAS = {
  poring:   { nombre: 'Carta Poring',   mods: { luk: 2, vidaMax: 10 },      desc: '+2 Suerte, +10 vida', clases: ['thief', 'merchant'] },
  fabre:    { nombre: 'Carta Fabre',    mods: { vit: 1, vidaMax: 25 },      desc: '+1 Vitalidad, +25 vida', clases: ['swordman', 'acolyte'] },
  lunatic:  { nombre: 'Carta Lunatic',  mods: { crit: 0.04 },               desc: '+4% de crítico', clases: ['thief', 'archer'] },
  andre:    { nombre: 'Carta Andre',    mods: { danoFis: 0.12 },            desc: '+12% daño físico', clases: ['swordman', 'thief', 'merchant'] },
  hydra:    { nombre: 'Carta Hydra',    mods: { dano: 0.08 },               desc: '+8% todo el daño', clases: null },
  chonchon: { nombre: 'Carta Chonchon', mods: { agi: 1, vel: 0.06 },        desc: '+1 Agilidad, +6% movimiento', clases: ['thief', 'archer', 'swordman'] },
  pupa:     { nombre: 'Carta Pupa',     mods: { vidaMax: 50 },              desc: '+50 vida máxima', clases: ['swordman', 'acolyte'] },
  whisper:  { nombre: 'Carta Whisper',  mods: { esquiva: 0.06 },            desc: '+6% de esquivar golpes', clases: ['thief', 'archer'] },
  drops:    { nombre: 'Carta Drops',    mods: { dex: 2 },                   desc: '+2 Destreza', clases: ['archer', 'mage'] },
  rocker:   { nombre: 'Carta Rocker',   mods: { dex: 1, danoFis: 0.05 },    desc: '+1 Destreza, +5% daño físico', clases: ['archer', 'swordman'] },
  zerom:    { nombre: 'Carta Zerom',    mods: { dex: 3 },                   desc: '+3 Destreza', clases: ['archer', 'mage'] },
  mantis:   { nombre: 'Carta Mantis',   mods: { str: 3 },                   desc: '+3 Fuerza', clases: ['swordman', 'merchant', 'thief'] },
  marc:     { nombre: 'Carta Marc',     mods: { iman: 0.3 },                desc: '+30% radio para recoger', clases: null },
  smokie:   { nombre: 'Carta Smokie',   mods: { area: 0.1 },                desc: '+10% área de habilidades', clases: ['mage', 'acolyte'] },
};
// 0.19: prefijo y sufijo de las cartas insertadas en una pieza: 1ª carta → prefijo, 2ª carta → sufijo («Brutal Knife [3] de Vitalidad»)
const CARTA_NOMBRE = {
  poring: ['Afortunado', 'de la Suerte'], fabre: ['Robusto', 'de Vitalidad'], lunatic: ['Certero', 'del Crítico'], andre: ['Brutal', 'de Fuerza'],
  hydra: ['Venenoso', 'de la Hidra'], chonchon: ['Veloz', 'del Viento'], pupa: ['Vital', 'de Vida'], whisper: ['Espectral', 'del Espectro'],
  drops: ['Preciso', 'de Destreza'], rocker: ['Rítmico', 'del Rocker'], zerom: ['Hábil', 'de Pericia'], mantis: ['Feroz', 'de la Mantis'],
  marc: ['Magnético', 'del Imán'], smokie: ['Astuto', 'del Mapache'],
};
for (const k in CARTA_NOMBRE) if (CARTAS[k]) { CARTAS[k].pref = CARTA_NOMBRE[k][0]; CARTAS[k].suf = CARTA_NOMBRE[k][1]; }
const MAX_CARTA = 3;

// Monstruos. forma: dibujo de relleno hasta tener los sprites reales.
const MONSTRUOS = {
  poring:    { nombre: 'Poring',     vida: 18,  vel: 42, dano: 4,  exp: 1, tam: 14, color: '#ff9cc2', forma: 'gota' },
  lunatic:   { nombre: 'Lunatic',    vida: 22,  vel: 62, dano: 5,  exp: 1, tam: 13, color: '#f4f4f4', forma: 'conejo' },
  fabre:     { nombre: 'Fabre',      vida: 30,  vel: 34, dano: 5,  exp: 2, tam: 13, color: '#9ccc4a', forma: 'gusano' },
  drops:     { nombre: 'Drops',      vida: 40,  vel: 45, dano: 7,  exp: 2, tam: 14, color: '#ffa94a', forma: 'gota' },
  chonchon:  { nombre: 'Chonchon',   vida: 30,  vel: 85, dano: 6,  exp: 2, tam: 11, color: '#3a3a3a', forma: 'insecto' },
  pupa:      { nombre: 'Pupa',       vida: 110, vel: 18, dano: 6,  exp: 4, tam: 15, color: '#c9b27a', forma: 'gusano' },
  rocker:    { nombre: 'Rocker',     vida: 75,  vel: 58, dano: 9,  exp: 3, tam: 15, color: '#8fae3a', forma: 'insecto' },
  poporing:  { nombre: 'Poporing',   vida: 95,  vel: 48, dano: 10, exp: 4, tam: 15, color: '#7bd36b', forma: 'gota' },
  savage:    { nombre: 'Savage Babe', vida: 120, vel: 72, dano: 11, exp: 5, tam: 15, color: '#9a6a44', forma: 'bestia' },
  wolf:      { nombre: 'Lobo',       vida: 170, vel: 88, dano: 14, exp: 6, tam: 17, color: '#8d8d9a', forma: 'bestia' },
  // Jefes
  angeling:  { nombre: 'Angeling',   vida: 1800,  vel: 50, dano: 18, exp: 60,  tam: 30, color: '#ffd6e8', forma: 'gota', alas: '#ffffff', jefe: true },
  deviling:  { nombre: 'Deviling',   vida: 4500,  vel: 58, dano: 26, exp: 120, tam: 32, color: '#5a4a6a', forma: 'gota', alas: '#2a1a2a', jefe: true },
  baphomet:  { nombre: 'Baphomet',   vida: 14000, vel: 62, dano: 40, exp: 400, tam: 44, color: '#3b2a24', forma: 'demonio', jefe: true, mvp: true },
  // ---- Alcantarillas de Prontera ----
  thief_bug_larva:  { nombre: 'Thief Bug Egg', vida: 20, vel: 40, dano: 5, exp: 1, tam: 11, color: '#c9b27a', forma: 'gusano' },
  plankton:         { nombre: 'Plankton',      vida: 26, vel: 45, dano: 6, exp: 1, tam: 12, color: '#7fd0c0', forma: 'gota' },
  thief_bug:        { nombre: 'Thief Bug',     vida: 40, vel: 75, dano: 7, exp: 2, tam: 13, color: '#4a3a2a', forma: 'insecto' },
  farmiliar:        { nombre: 'Familiar',      vida: 45, vel: 85, dano: 8, exp: 2, tam: 13, color: '#5a4a6a', forma: 'insecto' },
  tarou:            { nombre: 'Tarou',         vida: 55, vel: 70, dano: 8, exp: 2, tam: 12, color: '#8a7a6a', forma: 'bestia' },
  thief_bug_female: { nombre: 'Thief Bug ♀',  vida: 90, vel: 70, dano: 10, exp: 4, tam: 15, color: '#6a4a3a', forma: 'insecto' },
  thief_bug_male:   { nombre: 'Thief Bug ♂',  vida: 130, vel: 75, dano: 13, exp: 5, tam: 16, color: '#3a2a2a', forma: 'insecto' },
  poison_spore:     { nombre: 'Poison Spore',  vida: 85, vel: 40, dano: 11, exp: 4, tam: 15, color: '#8a4ab0', forma: 'gota' },
  thief_bug_male_j: { spr: 'thief_bug_male', nombre: 'Thief Bug ♂ gigante', vida: 2200, vel: 60, dano: 20, exp: 70, tam: 28, escala: 1.8, color: '#3a2a2a', forma: 'insecto', jefe: true },
  thief_bug_female_j: { spr: 'thief_bug_female', nombre: 'Thief Bug ♀ gigante', vida: 4500, vel: 62, dano: 26, exp: 120, tam: 28, escala: 1.9, color: '#6a4a3a', forma: 'insecto', jefe: true },
  golden_bug:       { nombre: 'Golden Thief Bug', vida: 15000, vel: 70, dano: 42, exp: 420, tam: 40, color: '#e8c23a', forma: 'insecto', jefe: true, mvp: true },
  // ---- Bosque de Payon ----
  spore:            { nombre: 'Spore',         vida: 30, vel: 40, dano: 6, exp: 1, tam: 13, color: '#c9a2d0', forma: 'gota' },
  wilow:            { nombre: 'Willow',        vida: 40, vel: 35, dano: 7, exp: 2, tam: 15, color: '#6a5a3a', forma: 'gusano' },
  smokie:           { nombre: 'Smokie',        vida: 60, vel: 60, dano: 9, exp: 2, tam: 13, color: '#8a6a4a', forma: 'bestia' },
  horn:             { nombre: 'Horn',          vida: 80, vel: 50, dano: 10, exp: 3, tam: 15, color: '#9a8a3a', forma: 'insecto' },
  bigfoot:          { nombre: 'Bigfoot',       vida: 160, vel: 55, dano: 13, exp: 5, tam: 18, color: '#6a4a2a', forma: 'bestia' },
  elder_wilow:      { nombre: 'Elder Willow',  vida: 140, vel: 40, dano: 14, exp: 5, tam: 17, color: '#7a3a2a', forma: 'gusano' },
  vagabond_wolf:    { nombre: 'Vagabond Wolf', vida: 2600, vel: 85, dano: 24, exp: 80, tam: 26, color: '#7a7a8a', forma: 'bestia', jefe: true },
  moonlight:        { nombre: 'Moonlight Flower', vida: 9000, vel: 75, dano: 32, exp: 260, tam: 32, color: '#ffd0e0', forma: 'demonio', jefe: true, mvp: true },
  eddga:            { nombre: 'Eddga',         vida: 16000, vel: 72, dano: 44, exp: 450, tam: 44, color: '#d87a2a', forma: 'bestia', jefe: true, mvp: true },
  // ---- Aldea Orca de Geffen ----
  orc_baby:         { nombre: 'Orc Baby',      vida: 40, vel: 50, dano: 7, exp: 2, tam: 12, color: '#6a8a3a', forma: 'bestia' },
  orc_lady:         { nombre: 'Orc Lady',      vida: 70, vel: 55, dano: 9, exp: 3, tam: 14, color: '#7a9a4a', forma: 'bestia' },
  ork_warrior:      { nombre: 'Orc Warrior',   vida: 110, vel: 60, dano: 12, exp: 4, tam: 16, color: '#4a6a2a', forma: 'bestia' },
  orc_archer:       { nombre: 'Orc Archer',    vida: 90, vel: 58, dano: 12, exp: 4, tam: 15, color: '#5a7a3a', forma: 'bestia' },
  orc_skeleton:     { nombre: 'Orc Skeleton',  vida: 120, vel: 55, dano: 13, exp: 5, tam: 16, color: '#d8d0b8', forma: 'bestia' },
  orc_zombie:       { nombre: 'Orc Zombie',    vida: 150, vel: 45, dano: 14, exp: 5, tam: 16, color: '#5a6a4a', forma: 'bestia' },
  high_orc:         { nombre: 'High Orc',      vida: 200, vel: 62, dano: 17, exp: 7, tam: 18, color: '#3a5a2a', forma: 'bestia' },
  high_orc_j:       { spr: 'high_orc', nombre: 'High Orc gigante', vida: 3200, vel: 60, dano: 28, exp: 100, tam: 32, escala: 1.7, color: '#3a5a2a', forma: 'bestia', jefe: true },
  orc_lord:         { nombre: 'Orc Lord',      vida: 11000, vel: 65, dano: 38, exp: 320, tam: 40, color: '#5a3a2a', forma: 'demonio', jefe: true, mvp: true },
  ork_hero:         { nombre: 'Orc Hero',      vida: 18000, vel: 68, dano: 48, exp: 500, tam: 44, color: '#2a4a1a', forma: 'demonio', jefe: true, mvp: true },
  // ---- Desierto de Morroc ----
  desert_wolf_b:    { nombre: 'Baby Desert Wolf', vida: 35, vel: 70, dano: 7, exp: 2, tam: 12, color: '#d8b070', forma: 'bestia' },
  muka:             { nombre: 'Muka',          vida: 60, vel: 35, dano: 9, exp: 2, tam: 14, color: '#4a8a3a', forma: 'gusano' },
  hode:             { nombre: 'Hode',          vida: 90, vel: 45, dano: 11, exp: 3, tam: 15, color: '#b88a4a', forma: 'gusano' },
  scorpion:         { nombre: 'Scorpion',      vida: 80, vel: 65, dano: 12, exp: 3, tam: 14, color: '#c86a2a', forma: 'insecto' },
  condor:           { nombre: 'Condor',        vida: 70, vel: 80, dano: 10, exp: 3, tam: 15, color: '#8a6a4a', forma: 'insecto' },
  sand_man:         { nombre: 'Sandman',       vida: 150, vel: 50, dano: 14, exp: 5, tam: 17, color: '#d8c08a', forma: 'demonio' },
  pecopeco:         { nombre: 'Peco Peco',     vida: 130, vel: 85, dano: 13, exp: 5, tam: 17, color: '#e8c23a', forma: 'bestia' },
  frilldora:        { nombre: 'Frilldora',     vida: 160, vel: 70, dano: 15, exp: 6, tam: 17, color: '#7a9a4a', forma: 'bestia' },
  desert_wolf:      { nombre: 'Desert Wolf',   vida: 190, vel: 90, dano: 17, exp: 7, tam: 17, color: '#c89a5a', forma: 'bestia' },
  frilldora_j:      { spr: 'frilldora', nombre: 'Frilldora gigante', vida: 3200, vel: 70, dano: 28, exp: 100, tam: 32, escala: 1.7, color: '#7a9a4a', forma: 'bestia', jefe: true },
  osiris:           { nombre: 'Osiris',        vida: 12000, vel: 70, dano: 40, exp: 340, tam: 40, color: '#d8c08a', forma: 'demonio', jefe: true, mvp: true },
  phreeoni:         { nombre: 'Phreeoni',      vida: 18000, vel: 62, dano: 48, exp: 500, tam: 46, color: '#c89a5a', forma: 'bestia', jefe: true, mvp: true },
  // ---- Glast Heim ----
  ghoul:            { nombre: 'Ghoul',         vida: 160, vel: 45, dano: 15, exp: 6, tam: 16, color: '#6a7a5a', forma: 'demonio' },
  mummy:            { nombre: 'Mummy',         vida: 180, vel: 45, dano: 15, exp: 6, tam: 16, color: '#c8b890', forma: 'demonio' },
  wraith:           { nombre: 'Wraith',        vida: 200, vel: 70, dano: 18, exp: 7, tam: 17, color: '#4a4a6a', forma: 'demonio' },
  evil_druid:       { nombre: 'Evil Druid',    vida: 230, vel: 55, dano: 20, exp: 8, tam: 17, color: '#3a5a3a', forma: 'demonio' },
  raydric:          { nombre: 'Raydric',       vida: 320, vel: 65, dano: 24, exp: 10, tam: 18, color: '#3a3a4a', forma: 'demonio' },
  khalitzburg:      { nombre: 'Khalitzburg',   vida: 380, vel: 60, dano: 26, exp: 11, tam: 19, color: '#d8d0c0', forma: 'demonio' },
  bloody_knight:    { nombre: 'Bloody Knight', vida: 6000, vel: 65, dano: 38, exp: 200, tam: 34, color: '#8a1a1a', forma: 'demonio', jefe: true },
  raydric_j:        { spr: 'raydric', nombre: 'Raydric gigante', vida: 8000, vel: 62, dano: 40, exp: 240, tam: 34, escala: 1.8, color: '#3a3a4a', forma: 'demonio', jefe: true },
  segador:          { nombre: 'El Segador', vida: 150000, vel: 100, dano: 60, exp: 0, tam: 34, escala: 1.7, color: '#101018', forma: 'demonio', jefe: true, oculto: true, fantasma: true },   // 0.19: no sale en oleadas; llega si te quedas demasiado
  dark_lord:        { nombre: 'Dark Lord',     vida: 24000, vel: 66, dano: 58, exp: 700, tam: 46, color: '#2a1a2a', forma: 'demonio', jefe: true, mvp: true },
  // 0.23: mazmorras (Pirámides, Cueva de Payon, Dungeon de Geffen) y Playa de Comodo
  matyr:            { nombre: 'Marduk', vida: 158, vel: 63, dano: 14, exp: 6, tam: 16, color: '#c9a24a', forma: 'demonio' },
  drainliar:        { nombre: 'Drainliar', vida: 143, vel: 56, dano: 13, exp: 5, tam: 14, color: '#5a3a6a', forma: 'bestia' },
  requiem:          { nombre: 'Requiem', vida: 167, vel: 45, dano: 15, exp: 6, tam: 16, color: '#6a3a8a', forma: 'demonio' },
  // 0.46: arqueros y magos de RO (disparan de lejos; ver RANGO y ATQ en combate.js)
  goblin_archer:    { nombre: 'Goblin Archer',    vida: 70,  vel: 58, dano: 9,  exp: 3,  tam: 13, color: '#6a8a3a', forma: 'bestia' },
  kobold_archer:    { nombre: 'Kobold Archer',    vida: 85,  vel: 58, dano: 11, exp: 4,  tam: 13, color: '#c05a3a', forma: 'bestia' },
  wootan_shooter:   { nombre: 'Wootan Shooter',   vida: 100, vel: 58, dano: 12, exp: 5,  tam: 16, color: '#8a6a3a', forma: 'bestia' },
  stone_shooter:    { nombre: 'Stone Shooter',    vida: 110, vel: 50, dano: 14, exp: 5,  tam: 16, color: '#9a6a3a', forma: 'bestia' },
  gargoyle:         { nombre: 'Gargoyle',         vida: 140, vel: 58, dano: 18, exp: 7,  tam: 17, color: '#6a6a8a', forma: 'demonio' },
  raydric_archer:   { nombre: 'Raydric Archer',   vida: 160, vel: 58, dano: 20, exp: 8,  tam: 18, color: '#3a3a4a', forma: 'demonio' },
  penomena:         { nombre: 'Penomena',         vida: 150, vel: 55, dano: 19, exp: 9,  tam: 17, color: '#7a4a9a', forma: 'bestia' },
  evil_cloud_hermit: { nombre: 'Evil Cloud Hermit', vida: 230, vel: 52, dano: 17, exp: 10, tam: 20, color: '#8a8a9a', forma: 'demonio' },
  dark_priest:      { nombre: 'Dark Priest',      vida: 300, vel: 55, dano: 26, exp: 14, tam: 19, color: '#2a1a3a', forma: 'demonio' },
  // 0.47: el resto de monstruos con ataque a distancia de rAthena (vida/daño/exp por nivel)
  mandragora: { nombre: 'Mandragora', vida: 32, vel: 55, dano: 4, exp: 3, tam: 15, color: '#5a8a3a', forma: 'bestia' },
  hydra: { nombre: 'Hydra', vida: 38, vel: 55, dano: 5, exp: 3, tam: 16, color: '#3a7ab0', forma: 'bestia' },
  rotar_zairo: { nombre: 'Rotar Zairo', vida: 68, vel: 55, dano: 9, exp: 4, tam: 17, color: '#8aa0d0', forma: 'demonio' },
  cruiser: { nombre: 'Cruiser', vida: 94, vel: 55, dano: 12, exp: 5, tam: 17, color: '#9a9aa0', forma: 'demonio' },
  mole: { nombre: 'Mole', vida: 97, vel: 55, dano: 13, exp: 5, tam: 15, color: '#8a6a4a', forma: 'bestia' },
  megalith: { nombre: 'Megalith', vida: 122, vel: 55, dano: 16, exp: 7, tam: 19, color: '#8a8a8a', forma: 'demonio' },
  antique_firelock: { nombre: 'Antique Firelock', vida: 127, vel: 55, dano: 16, exp: 7, tam: 17, color: '#6a6a8a', forma: 'demonio' },
  live_peach_tree: { nombre: 'Live Peach Tree', vida: 143, vel: 55, dano: 19, exp: 8, tam: 20, color: '#5a8a4a', forma: 'bestia' },
  parasite: { nombre: 'Parasite', vida: 132, vel: 55, dano: 17, exp: 7, tam: 17, color: '#9a5a8a', forma: 'bestia' },
  drosera: { nombre: 'Drosera', vida: 124, vel: 55, dano: 16, exp: 7, tam: 17, color: '#4a8a4a', forma: 'bestia' },
  kavac: { nombre: 'Kavac', vida: 162, vel: 55, dano: 21, exp: 9, tam: 17, color: '#7a9ac0', forma: 'bestia' },
  gazeti: { nombre: 'Gazeti', vida: 148, vel: 55, dano: 19, exp: 8, tam: 19, color: '#6a9ad0', forma: 'demonio' },
  beholder: { nombre: 'Beholder', vida: 151, vel: 55, dano: 20, exp: 8, tam: 19, color: '#9a7a5a', forma: 'demonio' },
  seeker: { nombre: 'Seeker', vida: 176, vel: 55, dano: 23, exp: 10, tam: 19, color: '#7a5a9a', forma: 'demonio' },
  nepenthes: { nombre: 'Nepenthes', vida: 202, vel: 55, dano: 26, exp: 11, tam: 19, color: '#7a4a9a', forma: 'bestia' },
  ragged_zombie: { nombre: 'Ragged Zombie', vida: 202, vel: 55, dano: 26, exp: 11, tam: 17, color: '#5a6a4a', forma: 'demonio' },
  isis:             { nombre: 'Isis', vida: 193, vel: 59, dano: 17, exp: 8, tam: 19, color: '#7a4a9a', forma: 'demonio' },
  anubis:           { nombre: 'Anubis', vida: 255, vel: 63, dano: 23, exp: 10, tam: 19, color: '#3a3a5a', forma: 'demonio' },
  skeleton:         { nombre: 'Skeleton', vida: 112, vel: 59, dano: 10, exp: 4, tam: 16, color: '#d8d4c0', forma: 'demonio' },
  zombie:           { nombre: 'Zombie', vida: 123, vel: 45, dano: 11, exp: 4, tam: 16, color: '#6a8a5a', forma: 'demonio' },
  munak:            { nombre: 'Munak', vida: 156, vel: 59, dano: 14, exp: 6, tam: 16, color: '#8a6a8a', forma: 'demonio' },
  zombie_prisoner:  { nombre: 'Zombie Prisoner', vida: 207, vel: 49, dano: 19, exp: 8, tam: 16, color: '#5a7a5a', forma: 'demonio' },
  skel_prisoner:    { nombre: 'Skeleton Prisoner', vida: 204, vel: 49, dano: 18, exp: 8, tam: 16, color: '#c8c4b0', forma: 'demonio' },
  nine_tail:        { nombre: 'Nine Tail', vida: 202, vel: 63, dano: 18, exp: 8, tam: 16, color: '#e8a04a', forma: 'bestia' },
  golem:            { nombre: 'Golem', vida: 145, vel: 52, dano: 13, exp: 6, tam: 19, color: '#8a7a6a', forma: 'demonio' },
  whisper:          { nombre: 'Whisper', vida: 165, vel: 63, dano: 15, exp: 6, tam: 14, color: '#9ab0d0', forma: 'demonio' },
  giearth:          { nombre: 'Giearth', vida: 154, vel: 59, dano: 14, exp: 6, tam: 14, color: '#8a6a3a', forma: 'demonio' },
  geographer:       { nombre: 'Geographer', vida: 213, vel: 45, dano: 19, exp: 9, tam: 16, color: '#4a8a3a', forma: 'bestia' },
  stem_worm:        { nombre: 'Stem Worm', vida: 178, vel: 59, dano: 16, exp: 7, tam: 16, color: '#5a9a4a', forma: 'insecto' },
  marc:             { nombre: 'Marc', vida: 169, vel: 63, dano: 15, exp: 7, tam: 16, color: '#4a7ab0', forma: 'bestia' },
  kukre:            { nombre: 'Kukre', vida: 114, vel: 63, dano: 10, exp: 4, tam: 14, color: '#d87a5a', forma: 'insecto' },
  cornutus:         { nombre: 'Cornutus', vida: 141, vel: 59, dano: 13, exp: 5, tam: 14, color: '#4a90c0', forma: 'insecto' },
  strouf:           { nombre: 'Strouf', vida: 196, vel: 63, dano: 18, exp: 8, tam: 19, color: '#3a7ab0', forma: 'bestia' },
  merman:           { nombre: 'Merman', vida: 207, vel: 58, dano: 19, exp: 8, tam: 16, color: '#3a9ab0', forma: 'demonio' },
  pasana:           { nombre: 'Pasana', vida: 224, vel: 62, dano: 20, exp: 9, tam: 16, color: '#d86a3a', forma: 'demonio' },
  isis_j:           { spr: 'isis', nombre: 'Isis gigante', vida: 3088, vel: 51, dano: 29, exp: 112, tam: 32, escala: 1.8, color: '#7a4a9a', forma: 'demonio', jefe: true },
  munak_j:          { spr: 'munak', nombre: 'Munak gigante', vida: 2496, vel: 51, dano: 24, exp: 84, tam: 29, escala: 1.8, color: '#8a6a8a', forma: 'demonio', jefe: true },
  nine_tail_j:      { spr: 'nine_tail', nombre: 'Nine Tail gigante', vida: 3232, vel: 55, dano: 31, exp: 112, tam: 29, escala: 1.8, color: '#e8a04a', forma: 'bestia', jefe: true },
  golem_j:          { spr: 'golem', nombre: 'Golem gigante', vida: 2320, vel: 48, dano: 22, exp: 84, tam: 32, escala: 1.8, color: '#8a7a6a', forma: 'demonio', jefe: true },
  strouf_j:         { spr: 'strouf', nombre: 'Strouf gigante', vida: 3136, vel: 55, dano: 31, exp: 112, tam: 32, escala: 1.8, color: '#3a7ab0', forma: 'bestia', jefe: true },
  merman_j:         { spr: 'merman', nombre: 'Merman gigante', vida: 3312, vel: 50, dano: 32, exp: 112, tam: 29, escala: 1.8, color: '#3a9ab0', forma: 'demonio', jefe: true },
  pharaoh:          { nombre: 'Pharaoh',       vida: 26000, vel: 64, dano: 62, exp: 800, tam: 46, color: '#e0c060', forma: 'demonio', jefe: true, mvp: true },
  // 0.51: minijefes de RO que faltaban (sprites originales; habilidades de mob_skill_db en combate.js)
  mavka:    { nombre: 'Mavka',  vida: 7800,  vel: 52, dano: 26, exp: 220, tam: 30, color: '#4a7a3a', forma: 'demonio', jefe: true },
  violy:    { nombre: 'Violy',  vida: 9200,  vel: 58, dano: 34, exp: 300, tam: 28, color: '#5a3a7a', forma: 'demonio', jefe: true },
  dimik:    { nombre: 'Dimik',  vida: 11000, vel: 60, dano: 36, exp: 340, tam: 30, color: '#8a8a9a', forma: 'demonio', jefe: true },
  doppelganger:     { nombre: 'Doppelganger',  vida: 22000, vel: 70, dano: 56, exp: 650, tam: 40, color: '#3a2a4a', forma: 'demonio', jefe: true, mvp: true },
  dracula:          { nombre: 'Dracula',       vida: 28000, vel: 66, dano: 64, exp: 850, tam: 44, color: '#3a1a2a', forma: 'demonio', jefe: true, mvp: true },
  drake:            { nombre: 'Drake',         vida: 17000, vel: 74, dano: 46, exp: 480, tam: 40, color: '#8aa0a0', forma: 'demonio', jefe: true, mvp: true },
};

// Mundos de Rune-Midgard: cada mapa es un nivel de dificultad con sus monstruos, jefes y música (BGM del mapa en RO).
// mult: multiplica vida, daño y experiencia de sus monstruos.  oleadas: qué sale desde cada segundo.  jefes: a qué segundo aparecen.
const MUNDOS = [
  { id: 'prt_fild08', nombre: 'Campo de Prontera', dif: 1, bgm: '12', mult: { vida: 1, dano: 1, exp: 1 },
    oleadas: [ { desde: 0, ids: ['poring', 'lunatic'] }, { desde: 60, ids: ['poring', 'lunatic', 'fabre'] }, { desde: 150, ids: ['fabre', 'drops', 'chonchon'] },
               { desde: 270, ids: ['drops', 'chonchon', 'pupa', 'rocker', 'mandragora'] }, { desde: 420, ids: ['rocker', 'poporing', 'pupa'] },
               { desde: 540, ids: ['poporing', 'savage', 'rocker'] }, { desde: 660, ids: ['savage', 'wolf', 'poporing'] } ],
    jefes: [ { t: 240, id: 'angeling' }, { t: 480, id: 'deviling' }, { t: 720, id: 'baphomet' } ] },
  { id: 'prt_sewb4', nombre: 'Alcantarillas de Prontera', dif: 2, bgm: '19', mult: { vida: 1.4, dano: 1.3, exp: 1.3 },
    oleadas: [ { desde: 0, ids: ['thief_bug_larva', 'plankton'] }, { desde: 60, ids: ['thief_bug_larva', 'thief_bug', 'plankton'] },
               { desde: 180, ids: ['thief_bug', 'farmiliar', 'tarou'] }, { desde: 330, ids: ['thief_bug_female', 'tarou', 'poison_spore', 'hydra'] },
               { desde: 480, ids: ['thief_bug_female', 'thief_bug_male', 'poison_spore'] }, { desde: 640, ids: ['thief_bug_male', 'poison_spore', 'farmiliar'] } ],
    jefes: [ { t: 240, id: 'thief_bug_male_j' }, { t: 480, id: 'thief_bug_female_j' }, { t: 720, id: 'golden_bug' } ] },
  { id: 'pay_fild08', nombre: 'Bosque de Payon', dif: 2, bgm: '03', mult: { vida: 1.6, dano: 1.4, exp: 1.5 },
    oleadas: [ { desde: 0, ids: ['spore', 'wilow'] }, { desde: 60, ids: ['spore', 'wilow', 'poporing'] }, { desde: 180, ids: ['poporing', 'horn', 'smokie'] },
               { desde: 330, ids: ['horn', 'smokie', 'bigfoot', 'mole'] }, { desde: 480, ids: ['bigfoot', 'elder_wilow', 'live_peach_tree', 'drosera'] }, { desde: 640, ids: ['elder_wilow', 'wolf', 'bigfoot'] } ],
    jefes: [ { t: 240, id: 'vagabond_wolf' }, { t: 480, id: 'moonlight' }, { t: 720, id: 'eddga' } ] },
  { id: 'gef_fild10', nombre: 'Aldea Orca de Geffen', dif: 3, bgm: '35', mult: { vida: 2.3, dano: 1.8, exp: 2 },
    oleadas: [ { desde: 0, ids: ['orc_baby', 'orc_lady'] }, { desde: 60, ids: ['orc_baby', 'orc_lady', 'ork_warrior'] }, { desde: 180, ids: ['ork_warrior', 'orc_archer', 'goblin_archer'] },
               { desde: 330, ids: ['orc_skeleton', 'orc_zombie', 'ork_warrior', 'parasite'] }, { desde: 480, ids: ['orc_zombie', 'high_orc', 'orc_archer', 'kobold_archer'] }, { desde: 640, ids: ['high_orc', 'orc_skeleton', 'ork_warrior'] } ],
    jefes: [ { t: 240, id: 'high_orc_j' }, { t: 480, id: 'orc_lord' }, { t: 720, id: 'ork_hero' } ] },
  { id: 'moc_fild17', nombre: 'Desierto de Morroc', dif: 3, bgm: '37', mult: { vida: 2.3, dano: 1.8, exp: 2 },
    oleadas: [ { desde: 0, ids: ['desert_wolf_b', 'muka'] }, { desde: 60, ids: ['desert_wolf_b', 'muka', 'hode'] }, { desde: 180, ids: ['hode', 'scorpion', 'condor'] },
               { desde: 330, ids: ['scorpion', 'sand_man', 'rotar_zairo', 'cruiser'] }, { desde: 480, ids: ['sand_man', 'frilldora', 'pecopeco'] }, { desde: 640, ids: ['desert_wolf', 'frilldora', 'sand_man'] } ],
    jefes: [ { t: 240, id: 'frilldora_j' }, { t: 480, id: 'osiris' }, { t: 720, id: 'phreeoni' } ] },
  { id: 'glast_01', nombre: 'Glast Heim', dif: 4, bgm: '42', mult: { vida: 2.7, dano: 2.1, exp: 2.6 },
    oleadas: [ { desde: 0, ids: ['ghoul', 'mummy'] }, { desde: 60, ids: ['ghoul', 'mummy', 'wraith'] }, { desde: 180, ids: ['wraith', 'evil_druid', 'mummy'] },
               { desde: 330, ids: ['evil_druid', 'raydric', 'raydric_archer', 'gargoyle'] }, { desde: 480, ids: ['raydric', 'khalitzburg', 'evil_druid', 'dark_priest'] }, { desde: 640, ids: ['khalitzburg', 'raydric', 'wraith', 'ragged_zombie'] } ],
    jefes: [ { t: 240, id: 'bloody_knight' }, { t: 480, id: 'raydric_j' }, { t: 600, id: 'violy' }, { t: 720, id: 'dark_lord' } ] },
  // 0.23: mundos nuevos (las mazmorras cambian de mapa con el tiempo: 'pisos')
  { id: 'moc_pryd01', nombre: 'Pirámides de Morroc', dif: 4, bgm: '22', mult: { vida: 2.7, dano: 2.1, exp: 2.6 },
    oleadas: [ { desde: 0, ids: ['drainliar', 'matyr'] },
               { desde: 60, ids: ['drainliar', 'matyr', 'requiem'] },
               { desde: 180, ids: ['matyr', 'requiem', 'mummy'] },
               { desde: 330, ids: ['requiem', 'isis', 'mummy'] },
               { desde: 480, ids: ['isis', 'mummy', 'anubis', 'antique_firelock'] },
               { desde: 640, ids: ['anubis', 'isis', 'kavac', 'requiem'] } ],
    jefes: [ { t: 240, id: 'isis_j' }, { t: 480, id: 'osiris' }, { t: 720, id: 'pharaoh' } ],
    pisos: [ { mapa: 'moc_pryd01', desde: 0, nombre: 'Pirámide, piso 1' }, { mapa: 'moc_pryd02', desde: 180, nombre: 'Pirámide, piso 2' }, { mapa: 'moc_pryd04', desde: 360, nombre: 'Pirámide, piso 4' }, { mapa: 'moc_pryd06', desde: 540, nombre: 'Cámara del faraón' } ] },
  { id: 'pay_dun00', nombre: 'Cueva de Payon', dif: 3, bgm: '20', mult: { vida: 2.3, dano: 1.8, exp: 2.0 },
    oleadas: [ { desde: 0, ids: ['skeleton', 'zombie'] },
               { desde: 60, ids: ['skeleton', 'zombie', 'munak'] },
               { desde: 180, ids: ['munak', 'zombie', 'skeleton'] },
               { desde: 330, ids: ['zombie_prisoner', 'skel_prisoner', 'munak', 'stone_shooter'] },
               { desde: 480, ids: ['nine_tail', 'zombie_prisoner', 'skel_prisoner'] },
               { desde: 640, ids: ['nine_tail', 'skel_prisoner', 'zombie_prisoner', 'nepenthes'] } ],
    jefes: [ { t: 240, id: 'munak_j' }, { t: 360, id: 'mavka' }, { t: 480, id: 'nine_tail_j' }, { t: 720, id: 'moonlight' } ],
    pisos: [ { mapa: 'pay_dun00', desde: 0, nombre: 'Cueva de Payon, piso 1' }, { mapa: 'pay_dun01', desde: 180, nombre: 'Cueva de Payon, piso 2' }, { mapa: 'pay_dun02', desde: 360, nombre: 'Cueva de Payon, piso 3' }, { mapa: 'pay_dun04', desde: 540, nombre: 'Cueva de Payon, piso 5' } ] },
  { id: 'gef_dun00', nombre: 'Dungeon de Geffen', dif: 4, bgm: '21', mult: { vida: 2.7, dano: 2.1, exp: 2.6 },
    oleadas: [ { desde: 0, ids: ['golem', 'giearth'] },
               { desde: 60, ids: ['golem', 'giearth', 'whisper'] },
               { desde: 180, ids: ['whisper', 'marc', 'stem_worm'] },
               { desde: 330, ids: ['marc', 'stem_worm', 'geographer', 'wootan_shooter'] },
               { desde: 480, ids: ['geographer', 'stem_worm', 'ghoul', 'evil_cloud_hermit'] },
               { desde: 640, ids: ['geographer', 'megalith', 'beholder', 'seeker'] } ],
    jefes: [ { t: 240, id: 'golem_j' }, { t: 480, id: 'doppelganger' }, { t: 600, id: 'dimik' }, { t: 720, id: 'dracula' } ],
    pisos: [ { mapa: 'gef_dun00', desde: 0, nombre: 'Dungeon de Geffen, piso 1' }, { mapa: 'gef_dun01', desde: 180, nombre: 'Dungeon de Geffen, piso 2' }, { mapa: 'gef_dun02', desde: 360, nombre: 'Dungeon de Geffen, piso 3' }, { mapa: 'gef_dun03', desde: 540, nombre: 'Dungeon de Geffen, piso 4' } ] },
  { id: 'cmd_fild01', nombre: 'Playa de Comodo', dif: 3, bgm: '63', mult: { vida: 2.3, dano: 1.8, exp: 2.0 },
    oleadas: [ { desde: 0, ids: ['kukre', 'cornutus'] },
               { desde: 60, ids: ['kukre', 'cornutus', 'marc'] },
               { desde: 180, ids: ['marc', 'strouf', 'cornutus'] },
               { desde: 330, ids: ['strouf', 'merman', 'marc'] },
               { desde: 480, ids: ['merman', 'pasana', 'strouf', 'penomena'] },
               { desde: 640, ids: ['pasana', 'merman', 'strouf', 'gazeti'] } ],
    jefes: [ { t: 240, id: 'strouf_j' }, { t: 480, id: 'merman_j' }, { t: 720, id: 'drake' } ] },
];
// Ciudades (0.10.2): zona segura. 'puertas': punto del mapa (datos.puntos) → mundo y punto de llegada allá.
const CIUDADES = {
  prontera: { nombre: 'Prontera', bgm: '08', llegada: 'plaza',
    // 0.16: una puerta a cada mundo, en orden de dificultad (las que no tienen punto en el mapa se colocan en una celda libre cercana a 'cerca')
    puertas: [
      { punto: 'puerta_sur', nombre: 'Puerta sur: Campo de Prontera', mundo: 'prt_fild08', llegada: 'llegada_prontera' },
      { punto: 'puerta_alcantarilla', nombre: 'Alcantarillas de Prontera', mundo: 'prt_sewb4', llegada: null, cerca: [3005, 3900] },
      { punto: 'puerta_oeste', nombre: 'Puerta oeste: Campo de Payon', mundo: 'pay_fild08', llegada: null },
      { punto: 'puerta_noroeste', nombre: 'Puerta noroeste: Campo de Geffen', mundo: 'gef_fild10', llegada: null, cerca: [1000, 1300] },
      { punto: 'puerta_este', nombre: 'Puerta este: Desierto de Morroc', mundo: 'moc_fild17', llegada: null },
      { punto: 'castillo', nombre: 'Castillo de Prontera: Glast Heim', mundo: 'glast_01', llegada: null },
    ],
    cerradas: [], costo: 600, abre: null },
  // 0.22: más ciudades (mapas, minimapas y música originales). Se viaja entre ellas con la Kafra (de pago)
  geffen: { nombre: 'Geffen', bgm: '13', llegada: 'plaza', costo: 800, abre: 'gef_fild10',
    puertas: [{ punto: 'puerta_norte', nombre: 'Puerta norte: Aldea Orca de Geffen', mundo: 'gef_fild10', llegada: null }, { punto: 'puerta_sur', nombre: 'Puerta sur: Dungeon de Geffen', mundo: 'gef_dun00', llegada: null }],
    cerradas: [] },
  payon: { nombre: 'Payon', bgm: '14', llegada: 'plaza', costo: 800, abre: 'pay_fild08',
    puertas: [{ punto: 'puerta_oeste', nombre: 'Puerta oeste: Bosque de Payon', mundo: 'pay_fild08', llegada: null }, { punto: 'puerta_norte', nombre: 'Puerta norte: Cueva de Payon', mundo: 'pay_dun00', llegada: null }],
    cerradas: [] },
  morocc: { nombre: 'Morroc', bgm: '119', llegada: 'plaza', costo: 1000, abre: 'moc_fild17',
    puertas: [{ punto: 'puerta_sur', nombre: 'Puerta sur: Desierto de Morroc', mundo: 'moc_fild17', llegada: null }, { punto: 'puerta_norte', nombre: 'Puerta norte: Pirámides de Morroc', mundo: 'moc_pryd01', llegada: null }],
    cerradas: [] },
  alberta: { nombre: 'Alberta', bgm: '15', llegada: 'plaza', costo: 1000, abre: 'pay_fild08',
    puertas: [{ punto: 'puerta_este', nombre: 'Puerta este: Playa de Comodo', mundo: 'cmd_fild01', llegada: null }], cerradas: [] },
};
// En cada mundo, el portal que regresa a la ciudad (y por dónde vuelves a entrar a ella)
const REGRESOS = { prt_fild08: { punto: 'portal_prontera', ciudad: 'prontera', llegada: 'llegada_sur', nombre: 'Norte: Prontera' } };
const DURACION = 1800;   // 0.37: cada salida dura 30 minutos (antes 15); sobrevivir un ciclo = victoria
const ESC_TIEMPO = DURACION / 900;   // las oleadas, jefes y el crecimiento de la dificultad se estiran a este ritmo
for (const m of MUNDOS) { for (const o of m.oleadas) o.desde = Math.round(o.desde * ESC_TIEMPO); for (const j of m.jefes) j.t = Math.round(j.t * ESC_TIEMPO); for (const p of m.pisos || []) p.desde = Math.round(p.desde * ESC_TIEMPO); }
