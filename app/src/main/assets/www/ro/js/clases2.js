'use strict';
// Clases nuevas (0.20 y 0.21): segundas clases alternativas (2-2) con su versión trascendente, y las clases extra.
// Se cargan encima de datos.js: agregan habilidades, clases, metas y evoluciones sin tocar lo que ya había.
(() => {
  const H = {
    // ---- Cruzado ----
    shieldcharge: { nombre: 'Shield Charge',     tipo: 'arco', fis: true, dano: 34, cd: 1.9, alcance: 100, angulo: 1.2, empuje: 90, max: 5, efecto: 'shield_charge', esc: 0.8, sonido: 'bowling_bash.wav', desc: 'Embestida con el escudo que empuja a los enemigos al frente.' },
    holycross:    { nombre: 'Holy Cross',        tipo: 'arco', fis: true, dano: 38, cd: 1.5, alcance: 105, angulo: 1.5, max: 5, efecto: 'holy_cross', esc: 0.7, sonido: 'cru_holy cross.wav', desc: 'Tajo en cruz de luz sagrada en un abanico al frente.' },
    grandcross:   { nombre: 'Grand Cross',       tipo: 'aura', dano: 55, cd: 6, radio: 135, color: '#fff2a0', max: 5, efecto: 'cross', esc: 1.3, sonido: 'cru_grand cross.wav', desc: 'Gran cruz de luz que arrasa todo a tu alrededor.' },
    trust:        { nombre: 'Faith',             tipo: 'pasiva', mods: { vidaPct: 0.04, mdef: 2 }, max: 5, desc: '+4% de vida y +2 DEF mágica por nivel.' },
    // ---- Sabio ----
    magicrod:     { nombre: 'Magic Rod',         tipo: 'escudo', absorbe: 25, cd: 11, max: 5, efecto: 'magician_safe', esc: 0.6, sonido: 'sage_magic rod.wav', desc: 'Absorbe 25 de daño por nivel con tu vara.' },
    volcano:      { nombre: 'Volcano',           tipo: 'zona', dano: 12, cd: 8, radio: 95, dura: 6, color: '#ff7a2a', max: 5, efecto: 'nc_magma_eruption', esc: 0.9, sonido: 'ef_magnumbreak.wav', desc: 'Suelo volcánico que quema el área por 6 s.' },
    deluge:       { nombre: 'Deluge',            tipo: 'zona', dano: 5, lento: 0.5, cd: 8, radio: 100, dura: 6, color: '#7fd4ff', max: 5, efecto: 'freezing', esc: 0.9, sonido: 'ef_icearrow.wav', desc: 'Aguacero helado que daña y ralentiza el área.' },
    violentgale:  { nombre: 'Violent Gale',      tipo: 'lluvia', dano: 24, cd: 3.2, radio: 95, lento: 0.4, max: 5, efecto: 'windhit3', esc: 1.0, sonido: 'wizard_stormgust.wav', desc: 'Vendaval que golpea y frena un área.' },
    dragonology:  { nombre: 'Dragonology',       tipo: 'pasiva', mods: { dano: 0.04, area: 0.03 }, max: 5, desc: '+4% de daño y +3% de área por nivel.' },
    // ---- Bardo / Bailarina ----
    musicalstrike: { nombre: 'Musical Strike / Slinging Arrow', tipo: 'proyectil', fis: true, dano: 15, cd: 0.85, n: 2, vel: 420, color: '#ffe9a0', max: 5, vuelo: 'note_1', escVuelo: 0.35, impacto: 'hit', escImp: 0.5, sonido: 'arrow.wav', desc: 'Notas (o flechas de la Bailarina) que vuelan al enemigo más cercano.' },
    appleidun:    { nombre: 'Apple of Idun',     tipo: 'zona', cura: 6, dano: 0, cd: 11, radio: 85, dura: 6, enJugador: true, color: '#ffd0f0', max: 5, efecto: 'angelus', esc: 0.9, sonido: '_heal_effect.wav', desc: 'Canción que te cura mientras estés en la zona.' },
    sunset:       { nombre: 'Assassin Cross of Sunset', tipo: 'buff', mods: { aspd: 0.06 }, dura: 12, cd: 20, max: 5, efecto: 'magnificat', esc: 0.7, sonido: 'black_adrenalinerush.wav', desc: 'Por 12 s: +6% de velocidad de ataque por nivel.' },
    musicallesson: { nombre: 'Music Lesson / Dance Lesson', tipo: 'pasiva', mods: { dano: 0.03, velProy: 0.03 }, max: 5, desc: '+3% de daño y +3% de velocidad de proyectil por nivel.' },
    // ---- Monje ----
    fingeroffensive: { nombre: 'Finger Offensive', tipo: 'proyectil', fis: true, dano: 16, cd: 1.0, n: 3, vel: 380, color: '#ffd24a', max: 5, impacto: 'shockwave', escImp: 0.5, sonido: 'ef_hit2.wav', desc: 'Lanza esferas espirituales que golpean al más cercano.' },
    investigate:  { nombre: 'Investigate',       tipo: 'cerca', fis: true, dano: 75, cd: 1.4, alcance: 85, max: 5, impacto: 'sr_flashcombo', escImp: 0.6, sonido: 'ef_hit2.wav', desc: 'Golpe de palma de gran daño.' },
    extremityfist: { nombre: 'Asura Strike',    tipo: 'aura', fis: true, dano: 90, cd: 7, radio: 130, empuje: 70, color: '#ff4a2a', max: 5, efecto: 'crashearth', esc: 1.2, sonido: 'ef_magnumbreak.wav', desc: 'Puño del asura: devastador en un área grande.' },
    ironhand:     { nombre: 'Iron Fists',        tipo: 'pasiva', mods: { danoFis: 0.06, crit: 0.01 }, max: 5, desc: '+6% de daño físico y +1% de crítico por nivel.' },
    // ---- Pícaro ----
    backstab:     { nombre: 'Back Stab',         tipo: 'cerca', fis: true, dano: 100, cd: 1.6, alcance: 85, max: 5, impacto: 'sonic_claw', escImp: 0.6, sonido: '_attack_dagger.wav', desc: 'Puñalada devastadora al enemigo más cercano.' },
    raid:         { nombre: 'Raid',              tipo: 'aura', fis: true, dano: 28, cd: 3.2, radio: 105, aturdir: 1.2, color: '#c9b79a', max: 5, efecto: 'dust', esc: 1.0, sonido: 'black_hammerfall.wav', desc: 'Salto con ataque en área que aturde a los cercanos.' },
    intimidate:   { nombre: 'Intimidate',        tipo: 'cerca', fis: true, dano: 45, cd: 1.2, alcance: 80, empuje: 120, max: 5, impacto: 'windhit1', escImp: 0.7, sonido: 'ef_bash.wav', desc: 'Golpe que lanza lejos al enemigo.' },
    snatcher:     { nombre: 'Snatcher',          tipo: 'pasiva', mods: { botin: 0.06, doble: 0.03 }, max: 5, desc: '+6% de botín y +3% de golpe doble por nivel.' },
    // ---- Alquimista ----
    acidterror:   { nombre: 'Acid Terror',       tipo: 'proyectil', fis: true, dano: 48, cd: 1.5, n: 1, vel: 340, color: '#7cff5a', veneno: 6, max: 5, impacto: 'poison', escImp: 0.5, sonido: 'thief_invenom.wav', desc: 'Frasco de ácido que daña y envenena.' },
    demonstration: { nombre: 'Demonstration',    tipo: 'zona', fis: true, dano: 11, cd: 6, radio: 80, dura: 5, color: '#ff9a3a', max: 5, efecto: 'firepillar', esc: 0.7, sonido: 'ef_firewall.wav', desc: 'Bombas incendiarias que arden en el área.' },
    potionpitcher: { nombre: 'Potion Pitcher',   tipo: 'curar', cura: 16, cd: 5.5, max: 5, efecto: 'cure', esc: 0.6, sonido: '_heal_effect.wav', desc: 'Lanzas una poción que te cura.' },
    axemastery:   { nombre: 'Axe Mastery',       tipo: 'pasiva', mods: { danoFis: 0.07, vidaMax: 15 }, max: 5, desc: '+7% de daño físico y +15 de vida por nivel.' },
    // ---- Taekwon ----
    turnkick:     { nombre: 'Tornado Kick',      tipo: 'cerca', fis: true, dano: 60, cd: 1.2, alcance: 85, max: 5, impacto: 'hit', escImp: 0.7, sonido: 'ef_bash.wav', desc: 'Patada giratoria de gran daño.' },
    stormkick:    { nombre: 'Storm Kick',        tipo: 'aura', fis: true, dano: 26, cd: 2.6, radio: 100, empuje: 40, color: '#9ad0ff', max: 5, efecto: 'windhit2', esc: 1.1, sonido: 'ef_magnumbreak.wav', desc: 'Torbellino de patadas a tu alrededor.' },
    downkick:     { nombre: 'Heel Drop',         tipo: 'cerca', fis: true, dano: 110, cd: 2.8, alcance: 80, max: 5, impacto: 'crashearth', escImp: 0.6, sonido: 'ef_bash.wav', desc: 'Talonazo demoledor.' },
    tkdodge:      { nombre: 'Flying Dodge',      tipo: 'pasiva', mods: { esquiva: 0.03, vel: 0.02 }, max: 5, desc: '+3% de esquiva y +2% de movimiento por nivel.' },
    // ---- Soul Linker ----
    estin:        { nombre: 'Estin',             tipo: 'proyectil', dano: 11, cd: 0.7, n: 2, vel: 360, color: '#b46bff', max: 5, impacto: 'magical', escImp: 0.4, sonido: 'ef_icearrow.wav', desc: 'Esferas de espíritu que explotan al tocar.' },
    eswoo:        { nombre: 'Eswoo',             tipo: 'proyectil', dano: 20, cd: 1.6, n: 1, vel: 300, color: '#6bd0ff', lento: 0.6, max: 5, impacto: 'setsudan', escImp: 0.5, sonido: 'ef_icearrow.wav', desc: 'Espíritu que ralentiza al enemigo.' },
    esma:         { nombre: 'Esma',              tipo: 'lluvia', dano: 30, cd: 3.8, radio: 90, n: 2, max: 5, efecto: 'lightning', esc: 0.5, sonido: 'ef_thunderstorm.wav', desc: 'Explosión espiritual sobre un grupo.' },
    kaina:        { nombre: 'Kaina',             tipo: 'pasiva', mods: { spPct: 0.08, spRegen: 0.3 }, max: 5, desc: '+8% de SP y +0.3 SP por segundo por nivel.' },
    // ---- Ninja ----
    syuriken:     { nombre: 'Throw Shuriken',    tipo: 'proyectil', fis: true, dano: 13, cd: 0.7, n: 3, perfora: 1, vel: 460, color: '#cfd8e8', max: 5, impacto: 'hit', escImp: 0.4, sonido: 'arrow.wav', desc: 'Tres shuriken rápidos.' },
    kouenka:      { nombre: 'Flaming Petals',    tipo: 'proyectil', dano: 14, cd: 1.3, n: 3, vel: 330, color: '#ff6a2a', max: 5, vuelo: 'fire', escVuelo: 0.28, impacto: 'firehit2', escImp: 0.4, sonido: 'ef_firearrow.wav', desc: 'Pétalos de fuego (Kouenka).' },
    hyousensou:   { nombre: 'Freezing Spear',    tipo: 'lluvia', dano: 22, cd: 2.8, radio: 85, n: 2, lento: 0.4, max: 5, efecto: 'icy', esc: 0.8, sonido: 'ef_icearrow.wav', desc: 'Lanzas de hielo que caen sobre un grupo.' },
    ninpou:       { nombre: 'Ninjutsu',          tipo: 'pasiva', mods: { dano: 0.03, int: 1 }, max: 5, desc: '+3% de daño y +1 Inteligencia por nivel.' },
    // ---- Pistolero ----
    tripleaction: { nombre: 'Triple Action',     tipo: 'proyectil', fis: true, dano: 13, cd: 0.6, n: 3, perfora: 1, vel: 620, color: '#ffe28a', max: 5, impacto: 'hit', escImp: 0.35, sonido: 'gunfire.wav', desc: 'Tres disparos seguidos que atraviesan.' },
    rapidshower:  { nombre: 'Rapid Shower',      tipo: 'proyectil', fis: true, dano: 9, cd: 1.8, n: 7, vel: 640, color: '#ffd28a', max: 5, impacto: 'hit', escImp: 0.3, sonido: 'gunfire.wav', desc: 'Ráfaga de siete balas.' },
    desperado:    { nombre: 'Desperado',         tipo: 'aura', fis: true, dano: 45, cd: 5, radio: 120, color: '#ff9a4a', max: 5, efecto: 'shockwave', esc: 1.1, sonido: 'gunfire.wav', desc: 'Dispara en todas direcciones.' },
    snakeeye:     { nombre: 'Snake Eye',         tipo: 'pasiva', mods: { velProy: 0.05, dex: 1 }, max: 5, desc: '+5% de velocidad de proyectil y +1 Destreza por nivel.' },
  };
  Object.assign(HABILIDADES, H);

  const nueva = (base, nombre, color, habs, desc, mods, trans) => ({ nombre, base, color, habs, desc, mods, trans });
  const C = {
    crusader:  nueva('swordman', 'Cruzado',     '#c9d4e8', ['shieldcharge', 'holycross', 'grandcross', 'trust'], 'Escudo y luz sagrada: aguanta y castiga.', { vidaMax: 130 }, 'paladin'),
    sage:      nueva('mage', 'Sabio',           '#6fc6a0', ['magicrod', 'volcano', 'deluge', 'violentgale', 'dragonology'], 'Elementos y zonas: controla el campo.', { vidaMax: 40, spPct: 0.1 }, 'professor'),
    bard:      nueva('archer', 'Bardo / Bailarina', '#e08ac0', ['musicalstrike', 'appleidun', 'sunset', 'musicallesson'], 'Música y baile: daño a distancia y apoyo.', { vidaMax: 90, vel: 0.05 }, 'clown'),
    monk:      nueva('acolyte', 'Monje',        '#e0a040', ['fingeroffensive', 'investigate', 'extremityfist', 'ironhand'], 'Puños y esferas espirituales.', { vidaMax: 110 }, 'champion'),
    rogue:     nueva('thief', 'Pícaro',         '#8a6a4a', ['backstab', 'raid', 'intimidate', 'snatcher'], 'Puñaladas por la espalda y botín.', { vidaMax: 150, vel: 0.08 }, 'stalker'),
    alchemist: nueva('merchant', 'Alquimista',  '#7ac04a', ['acidterror', 'demonstration', 'potionpitcher', 'axemastery'], 'Ácidos, bombas y pociones.', { vidaMax: 100, botin: 0.05 }, 'creator'),
    // Trascendentes (Renacer): mismas habilidades, más poder
    paladin:   nueva('swordman', 'Paladín',     '#e8eefc', ['shieldcharge', 'holycross', 'grandcross', 'trust'], 'Cruzado trascendente.', { vidaMax: 220, dano: 0.1 }),
    professor: nueva('mage', 'Profesor',        '#8fe0be', ['magicrod', 'volcano', 'deluge', 'violentgale', 'dragonology'], 'Sabio trascendente.', { vidaMax: 80, dano: 0.15, spPct: 0.15 }),
    clown:     nueva('archer', 'Clown / Gypsy', '#f0a0d0', ['musicalstrike', 'appleidun', 'sunset', 'musicallesson'], 'Bardo/Bailarina trascendente.', { vidaMax: 150, vel: 0.05, dano: 0.12 }),
    champion:  nueva('acolyte', 'Campeón',      '#f0c060', ['fingeroffensive', 'investigate', 'extremityfist', 'ironhand'], 'Monje trascendente.', { vidaMax: 180, dano: 0.12 }),
    stalker:   nueva('thief', 'Stalker',        '#a08060', ['backstab', 'raid', 'intimidate', 'snatcher'], 'Pícaro trascendente.', { vidaMax: 210, vel: 0.08, dano: 0.12 }),
    creator:   nueva('merchant', 'Creador',     '#9ae060', ['acidterror', 'demonstration', 'potionpitcher', 'axemastery'], 'Alquimista trascendente.', { vidaMax: 160, botin: 0.05, dano: 0.1 }),
  };
  // Clases extra (0.21): salen del Novato como las primeras clases, pero se abren con logros (ver DESB.CLASES_EXTRA)
  const X = {
    supernovice: { nombre: 'Super Novice', color: '#f0e0a0', habs: ['bash', 'firebolt', 'heal', 'envenenar'], desc: 'Un poco de todo y mucha suerte.', mods: { vidaMax: 60, luk: 3 }, extra: true },
    taekwon:     { nombre: 'Taekwon',      color: '#e0e0e0', habs: ['turnkick', 'stormkick', 'downkick', 'tkdodge'], desc: 'Patadas veloces, sin armas.', mods: { vidaMax: 60, vel: 0.08 }, extra: true },
    soullinker:  { nombre: 'Soul Linker',  color: '#b090e0', habs: ['estin', 'eswoo', 'esma', 'kaina'], desc: 'Espíritus que explotan y frenan.', mods: { vidaMax: 30, spPct: 0.1 }, extra: true },
    ninja:       { nombre: 'Ninja',        color: '#4a4a6a', habs: ['syuriken', 'kouenka', 'hyousensou', 'ninpou'], desc: 'Shuriken, fuego y hielo.', mods: { vidaMax: 80, vel: 0.06 }, extra: true },
    gunslinger:  { nombre: 'Pistolero',    color: '#c0a060', habs: ['tripleaction', 'rapidshower', 'desperado', 'snakeeye'], desc: 'Balas a distancia, rápidas y precisas.', mods: { vidaMax: 70 }, extra: true },
  };
  Object.assign(CLASES, C, X);
  // Cada primera clase ahora tiene dos caminos de segunda clase
  const SEG = { swordman: ['knight', 'crusader'], mage: ['wizard', 'sage'], archer: ['hunter', 'bard'], acolyte: ['priest', 'monk'], thief: ['assassin', 'rogue'], merchant: ['blacksmith', 'alchemist'] };
  for (const k in SEG) CLASES[k].segundas = SEG[k];

  Object.assign(METAS, {
    crusader:  { base: 'swordman', build: 'VIT-FUE', pesos: { vit: 4, str: 4, dex: 1, agi: 1 }, desc: 'Escudo y luz: aguanta y castiga' },
    sage:      { base: 'mage',     build: 'INT-DES', pesos: { int: 5, dex: 3, vit: 1 },         desc: 'Zonas y elementos' },
    bard:      { base: 'archer',   build: 'DES-INT', pesos: { dex: 5, int: 2, agi: 2, vit: 1 }, desc: 'Música y baile a distancia' },
    monk:      { base: 'acolyte',  build: 'FUE-AGI', pesos: { str: 4, agi: 4, vit: 2, dex: 1 }, desc: 'Puños veloces y esferas' },
    rogue:     { base: 'thief',    build: 'AGI-DES', pesos: { agi: 5, dex: 3, str: 2, luk: 1 }, desc: 'Puñaladas y botín' },
    alchemist: { base: 'merchant', build: 'FUE-VIT', pesos: { str: 4, vit: 3, dex: 2, int: 1 }, desc: 'Ácidos, bombas y pociones' },
  });
  EVOLUCIONES.push(
    { hab: 'shieldcharge', pasiva: 'trust', nombre: 'Shield Charge Ariete' }, { hab: 'holycross', pasiva: 'trust', nombre: 'Holy Cross Sagrada' }, { hab: 'grandcross', pasiva: 'trust', nombre: 'Grand Cross Final' },
    { hab: 'volcano', pasiva: 'dragonology', nombre: 'Volcano Cataclismo' }, { hab: 'violentgale', pasiva: 'dragonology', nombre: 'Violent Gale Huracán' }, { hab: 'deluge', pasiva: 'dragonology', nombre: 'Deluge Diluvio' },
    { hab: 'musicalstrike', pasiva: 'musicallesson', nombre: 'Concierto Mortal' }, { hab: 'sunset', pasiva: 'musicallesson', nombre: 'Atardecer Eterno' },
    { hab: 'fingeroffensive', pasiva: 'ironhand', nombre: 'Finger Offensive Dragón' }, { hab: 'investigate', pasiva: 'ironhand', nombre: 'Investigate Supremo' }, { hab: 'extremityfist', pasiva: 'ironhand', nombre: 'Asura Strike Furioso' },
    { hab: 'backstab', pasiva: 'snatcher', nombre: 'Back Stab Letal' }, { hab: 'raid', pasiva: 'snatcher', nombre: 'Raid Imparable' },
    { hab: 'acidterror', pasiva: 'axemastery', nombre: 'Acid Terror Corrosivo' }, { hab: 'demonstration', pasiva: 'axemastery', nombre: 'Demonstration Infernal' },
    { hab: 'turnkick', pasiva: 'tkdodge', nombre: 'Tornado Kick Huracán' }, { hab: 'downkick', pasiva: 'tkdodge', nombre: 'Heel Drop Aplastante' },
    { hab: 'estin', pasiva: 'kaina', nombre: 'Estin Nova' }, { hab: 'esma', pasiva: 'kaina', nombre: 'Esma Cataclismo' },
    { hab: 'syuriken', pasiva: 'ninpou', nombre: 'Huuma Shuriken' }, { hab: 'kouenka', pasiva: 'ninpou', nombre: 'Kouenka Dragón' },
    { hab: 'tripleaction', pasiva: 'snakeeye', nombre: 'Triple Action Perfecto' }, { hab: 'rapidshower', pasiva: 'snakeeye', nombre: 'Rapid Shower Tormenta' },
  );
})();
