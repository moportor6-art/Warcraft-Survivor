'use strict';
// Terceras clases (0.36): 12 clases que salen de cada clase trascendente al llegar a Job 40 (ver NIVEL_TERCERA_CLASE).
// Cada una trae 3 habilidades activas y 1 pasiva nuevas; conserva todas las de su clase anterior. Se cargan después de clases2.js.
(() => {
  const H = {
    // ---- Rune Knight (Lord Knight) ----
    rk_hundredspear: { nombre: 'Hundred Spear', tipo: 'arco', fis: true, dano: 70, cd: 1.5, alcance: 135, angulo: 0.6, max: 5, efecto: 'spearstab', esc: 0.8, sonido: 'knight_brandish_spear.wav', desc: 'Lluvia de lanzazos al frente: muy poco abanico, mucho daño.' },
    rk_ignitionbreak: { nombre: 'Ignition Break', tipo: 'aura', fis: true, dano: 85, cd: 5, radio: 135, color: '#ff6a2a', max: 5, efecto: 'firepillarbomb', esc: 1.0, sonido: 'ef_firewall.wav', desc: 'Tajo de fuego que explota a tu alrededor.' },
    rk_dragonbreath: { nombre: 'Dragon Breath', tipo: 'arco', dano: 55, cd: 3, alcance: 170, angulo: 1.1, max: 5, efecto: 'lava_slide', esc: 0.9, sonido: '_enemy_hit_fire2.wav', desc: 'Aliento de dragón: quema un abanico largo.' },
    rk_dragontraining: { nombre: 'Dragon Training', tipo: 'pasiva', mods: { danoFis: 0.06, vidaMax: 25 }, max: 5, desc: '+6% de daño físico y +25 de vida por nivel.' },
    // ---- Royal Guard (Paladin) ----
    lg_cannonspear: { nombre: 'Cannon Spear', tipo: 'proyectil', fis: true, dano: 60, cd: 1.7, n: 1, perfora: 3, vel: 540, color: '#e8eefc', max: 5, impacto: 'pierce', escImp: 0.6, sonido: 'attack_spear.wav', desc: 'Lanza disparada que atraviesa a varios enemigos.' },
    lg_overbrand: { nombre: 'Overbrand', tipo: 'arco', fis: true, dano: 80, cd: 2.4, alcance: 150, angulo: 0.9, empuje: 60, max: 5, efecto: 'spearboomerang', esc: 0.9, sonido: 'cru_shield boomerang.wav', desc: 'Giro de lanza en cruz que empuja y daña al frente.' },
    lg_moonslasher: { nombre: 'Moon Slasher', tipo: 'aura', fis: true, dano: 48, cd: 2.8, radio: 115, color: '#fff2a0', max: 5, efecto: 'holy_cross', esc: 0.9, sonido: 'cru_holy cross.wav', desc: 'Tajo lunar giratorio a tu alrededor.' },
    lg_prestige: { nombre: 'Prestige', tipo: 'pasiva', mods: { reduc: 0.03, vidaPct: 0.03 }, max: 5, desc: '−3% de daño recibido y +3% de vida por nivel.' },
    // ---- Ranger (Sniper) ----
    ra_aimedbolt: { nombre: 'Aimed Bolt', tipo: 'proyectil', fis: true, dano: 62, cd: 1.5, n: 1, perfora: 2, vel: 720, color: '#ffe9a0', max: 5, vuelo: 'aimed', escVuelo: 0.4, impacto: 'hit', escImp: 0.5, sonido: 'arrow.wav', desc: 'Flecha certera que atraviesa a dos enemigos.' },
    ra_arrowstorm: { nombre: 'Arrow Storm', tipo: 'lluvia', fis: true, dano: 30, cd: 3, radio: 105, n: 3, max: 5, efecto: 'arrowstorm', esc: 0.9, sonido: 'arrowstorm.wav', desc: 'Tormenta de flechas sobre un grupo.' },
    ra_clusterbomb: { nombre: 'Cluster Bomb', tipo: 'trampa', fis: true, dano: 70, cd: 3.2, radio: 85, max: 5, efecto: 'claymore', esc: 0.9, sonExp: 'hunter_claymoretrap.wav', desc: 'Trampa de racimo con explosión grande.' },
    ra_wugmastery: { nombre: 'Warg Mastery', tipo: 'pasiva', mods: { danoFis: 0.04, velProy: 0.04, dex: 1 }, max: 5, desc: '+4% de daño físico, +4% de vel. de proyectil y +1 Destreza por nivel.' },
    // ---- Warlock (High Wizard) ----
    wl_chainlightning: { nombre: 'Chain Lightning', tipo: 'proyectil', dano: 42, cd: 1.3, n: 1, perfora: 4, vel: 480, color: '#9ad0ff', max: 5, vuelo: 'chainlight', escVuelo: 0.4, impacto: 'lightning', escImp: 0.5, sonido: 'ef_thunderstorm.wav', desc: 'Rayo que salta atravesando a hasta cuatro enemigos.' },
    wl_comet: { nombre: 'Comet', tipo: 'lluvia', dano: 120, cd: 7, radio: 125, n: 1, max: 5, efecto: 'meteor1', esc: 1.3, sonido: 'ef_magnumbreak.wav', desc: 'Un cometa devastador sobre un grupo.' },
    wl_crimsonrock: { nombre: 'Crimson Rock', tipo: 'lluvia', dano: 65, cd: 3.6, radio: 100, n: 2, max: 5, efecto: 'firepillarbomb', esc: 1.0, sonido: 'ef_firewall.wav', desc: 'Rocas carmesí que caen y estallan.' },
    wl_soulexpansion: { nombre: 'Soul Expansion', tipo: 'pasiva', mods: { dano: 0.05, spPct: 0.08 }, max: 5, desc: '+5% de daño y +8% de SP por nivel.' },
    // ---- Sorcerer (Professor) ----
    so_varetyr_spear: { nombre: 'Varetyr Spear', tipo: 'proyectil', dano: 52, cd: 1.5, n: 1, perfora: 3, vel: 500, color: '#b8d8ff', max: 5, vuelo: 'chainlight', escVuelo: 0.35, impacto: 'lightning', escImp: 0.5, sonido: 'ef_thunderstorm.wav', desc: 'Lanza de viento y rayo que atraviesa enemigos.' },
    so_diamonddust: { nombre: 'Diamond Dust', tipo: 'zona', dano: 13, lento: 0.5, cd: 8, radio: 115, dura: 6, color: '#bfeaff', max: 5, efecto: 'freezing', esc: 1.0, sonido: 'ef_icearrow.wav', desc: 'Polvo de diamante: congela y daña un área grande.' },
    so_earthgrave: { nombre: 'Earth Grave', tipo: 'lluvia', dano: 40, cd: 3.2, radio: 95, n: 3, max: 5, efecto: 'earthhit', esc: 0.9, sonido: '_stone.wav', desc: 'Púas de tierra que brotan bajo los enemigos.' },
    so_el_control: { nombre: 'Elemental Control', tipo: 'pasiva', mods: { spPct: 0.08, spRegen: 0.3, int: 1 }, max: 5, desc: '+8% de SP, +0.3 SP/s y +1 Inteligencia por nivel.' },
    // ---- Arch Bishop (High Priest) ----
    ab_adoramus: { nombre: 'Adoramus', tipo: 'lluvia', dano: 44, cd: 3, radio: 95, n: 3, max: 5, efecto: 'holyhit', esc: 0.9, sonido: 'priest_magnus.wav', desc: 'Columnas de luz que castigan a los no-muertos y demonios.' },
    ab_judex: { nombre: 'Judex', tipo: 'aura', dano: 58, cd: 4.5, radio: 125, color: '#e8e2ff', max: 5, efecto: 'magnus', esc: 1.0, sonido: 'priest_magnus.wav', desc: 'Juicio divino alrededor de ti.' },
    ab_renovatio: { nombre: 'Renovatio', tipo: 'curar', cura: 22, cd: 5, max: 5, efecto: 'recovery', esc: 0.7, sonido: '_heal_effect.wav', desc: 'Recuperas mucha vida al instante.' },
    ab_oratio: { nombre: 'Oratio', tipo: 'pasiva', mods: { vidaPct: 0.05, spRegen: 0.3, dano: 0.03 }, max: 5, desc: '+5% de vida, +0.3 SP/s y +3% de daño por nivel.' },
    // ---- Mechanic (Whitesmith) ----
    nc_pilebunker: { nombre: 'Pile Bunker', tipo: 'cerca', fis: true, dano: 125, cd: 2, alcance: 90, empuje: 80, max: 5, impacto: 'crashearth', escImp: 0.8, sonido: 'black_hammerfall.wav', desc: 'Estaca de impacto: daño enorme y empuja.' },
    nc_armscannon: { nombre: 'Arm Cannon', tipo: 'proyectil', fis: true, dano: 72, cd: 1.8, n: 1, vel: 460, color: '#ffd28a', max: 5, impacto: 'suicide', escImp: 0.45, sonido: 'gunfire.wav', desc: 'Disparo de cañón que explota al impactar.' },
    nc_flamelauncher: { nombre: 'Flame Launcher', tipo: 'arco', dano: 42, cd: 1.6, alcance: 140, angulo: 0.9, max: 5, efecto: 'fire', esc: 0.7, sonido: '_enemy_hit_fire2.wav', desc: 'Lanzallamas en un abanico al frente.' },
    nc_trainingaxe: { nombre: 'Axe Training', tipo: 'pasiva', mods: { danoFis: 0.07, vidaMax: 20 }, max: 5, desc: '+7% de daño físico y +20 de vida por nivel.' },
    // ---- Guillotine Cross (Assassin Cross) ----
    gc_crossripperslasher: { nombre: 'Cross Ripper Slasher', tipo: 'aura', fis: true, dano: 52, cd: 2.6, radio: 115, color: '#c9b0ff', max: 5, efecto: 'crossimpact', esc: 0.9, sonido: '_attack_dagger.wav', desc: 'Remolino de cortes a tu alrededor.' },
    gc_counterslash: { nombre: 'Counter Slash', tipo: 'cerca', fis: true, dano: 115, cd: 1.6, alcance: 90, max: 5, impacto: 'sonic_claw', escImp: 0.7, sonido: 'assasin_sonicblow.wav', desc: 'Contraataque veloz de gran daño.' },
    gc_venompressure: { nombre: 'Venom Pressure', tipo: 'proyectil', fis: true, dano: 36, cd: 1.2, n: 2, vel: 440, color: '#7cff5a', veneno: 8, max: 5, impacto: 'poison', escImp: 0.5, sonido: 'assasin_venomdust.wav', desc: 'Cuchillas envenenadas que dañan con el tiempo.' },
    gc_poisoningweapon: { nombre: 'Poisoning Weapon', tipo: 'pasiva', mods: { danoFis: 0.05, crit: 0.02 }, max: 5, desc: '+5% de daño físico y +2% de crítico por nivel.' },
    // ---- Shadow Chaser (Stalker) ----
    sc_triangleshot: { nombre: 'Triangle Shot', tipo: 'proyectil', fis: true, dano: 28, cd: 1.0, n: 3, vel: 560, color: '#d0a0ff', max: 5, impacto: 'hit', escImp: 0.4, sonido: 'arrow.wav', desc: 'Tres disparos en triángulo.' },
    sc_feintbomb: { nombre: 'Feint Bomb', tipo: 'aura', fis: true, dano: 64, cd: 4.5, radio: 115, color: '#ffb04a', empuje: 70, max: 5, efecto: 'sui_explosion', esc: 1.0, sonido: 'ef_magnumbreak.wav', desc: 'Bomba señuelo que estalla a tu alrededor.' },
    sc_maelstrom: { nombre: 'Maelstrom', tipo: 'zona', dano: 12, lento: 0.35, cd: 7, radio: 105, dura: 6, color: '#9a6aff', max: 5, efecto: 'poison_mist', esc: 1.0, sonido: 'ef_icearrow.wav', desc: 'Remolino sombrío que daña y frena.' },
    sc_autoshadowspell: { nombre: 'Auto Shadow Spell', tipo: 'pasiva', mods: { dano: 0.05, esquiva: 0.02 }, max: 5, desc: '+5% de daño y +2% de esquiva por nivel.' },
    // ---- Minstrel / Wanderer (Clown / Gypsy) ----
    wm_severe_rainstorm: { nombre: 'Severe Rainstorm', tipo: 'lluvia', fis: true, dano: 32, cd: 3, radio: 110, n: 3, max: 5, efecto: 'arrowstorm', esc: 1.0, sonido: 'rainstorm.wav', desc: 'Lluvia de flechas sónicas sobre un grupo.' },
    wm_metalicsound: { nombre: 'Metallic Sound', tipo: 'aura', dano: 36, cd: 2.8, radio: 115, color: '#ffe9a0', max: 5, efecto: 'shockwave', esc: 1.0, sonido: 'ef_hit2.wav', desc: 'Onda metálica que daña a todos los cercanos.' },
    wm_frigg_song: { nombre: "Frigg's Song", tipo: 'zona', cura: 8, dano: 0, cd: 11, radio: 95, dura: 7, enJugador: true, color: '#ffd0f0', max: 5, efecto: 'angelus', esc: 1.0, sonido: '_heal_effect.wav', desc: 'Canción que te cura mientras estés en la zona.' },
    wm_lesson: { nombre: 'Voice Lesson', tipo: 'pasiva', mods: { dano: 0.04, velProy: 0.04 }, max: 5, desc: '+4% de daño y +4% de vel. de proyectil por nivel.' },
    // ---- Sura (Champion) ----
    sr_skynetblow: { nombre: 'Sky Net Blow', tipo: 'aura', fis: true, dano: 46, cd: 2.6, radio: 105, empuje: 50, color: '#ffd24a', max: 5, efecto: 'windhit2', esc: 1.0, sonido: 'ef_hit2.wav', desc: 'Red de golpes que sacude a los cercanos.' },
    sr_tigercannon: { nombre: 'Tiger Cannon', tipo: 'cerca', fis: true, dano: 135, cd: 2.2, alcance: 95, max: 5, impacto: 'sr_flashcombo', escImp: 0.8, sonido: 'ef_bash.wav', desc: 'Cañón del tigre: un golpe devastador.' },
    sr_earthshaker: { nombre: 'Earth Shaker', tipo: 'aura', fis: true, dano: 66, cd: 5, radio: 130, aturdir: 1.3, color: '#c9b79a', max: 5, efecto: 'crashearth', esc: 1.1, sonido: 'ef_magnumbreak.wav', desc: 'Sacudida de tierra que aturde a los cercanos.' },
    sr_powervelocity: { nombre: 'Power Velocity', tipo: 'pasiva', mods: { danoFis: 0.07, aspd: 0.03 }, max: 5, desc: '+7% de daño físico y +3% de vel. de ataque por nivel.' },
    // ---- Genetic (Creator) ----
    gn_cart_tornado: { nombre: 'Cart Tornado', tipo: 'aura', fis: true, dano: 54, cd: 3, radio: 115, empuje: 60, color: '#e0c080', max: 5, efecto: 'cartrevolution', esc: 1.0, sonido: 'black_hammerfall.wav', desc: 'Torbellino con el carro: golpea y empuja.' },
    gn_cartcannon: { nombre: 'Cart Cannon', tipo: 'proyectil', fis: true, dano: 70, cd: 1.7, n: 1, vel: 440, color: '#ffd28a', max: 5, impacto: 'suicide', escImp: 0.45, sonido: 'gunfire.wav', desc: 'Cañonazo del carro con explosión.' },
    gn_demonic_fire: { nombre: 'Demonic Fire', tipo: 'zona', dano: 14, cd: 6.5, radio: 95, dura: 6, color: '#ff7a2a', max: 5, efecto: 'firepillar', esc: 0.9, sonido: 'ef_firewall.wav', desc: 'Llamas demoníacas que arden en el área.' },
    gn_s_pharmacy: { nombre: 'Pharmacy', tipo: 'pasiva', mods: { botin: 0.06, vidaPct: 0.04, dano: 0.03 }, max: 5, desc: '+6% de botín, +4% de vida y +3% de daño por nivel.' },
  };
  Object.assign(HABILIDADES, H);

  // [id, trans de origen, nombre, color, [4 habilidades], descripción, mods]
  const T = [
    ['runeknight',  'lordknight',    'Rune Knight',         '#ff9a4a', ['rk_hundredspear', 'rk_ignitionbreak', 'rk_dragonbreath', 'rk_dragontraining'], 'Runas y dragón: lanza, fuego y aguante.', { vidaMax: 320, dano: 0.18 }],
    ['royalguard',  'paladin',       'Royal Guard',         '#e8eefc', ['lg_cannonspear', 'lg_overbrand', 'lg_moonslasher', 'lg_prestige'], 'Guardia real: lanzas, escudo y luz.', { vidaMax: 340, dano: 0.16, reduc: 0.04 }],
    ['ranger',      'sniper',        'Ranger',              '#8fd06a', ['ra_aimedbolt', 'ra_arrowstorm', 'ra_clusterbomb', 'ra_wugmastery'], 'Flechas, trampas y lobo.', { vidaMax: 260, dano: 0.18, velProy: 0.06 }],
    ['warlock',     'highwizard',    'Warlock',             '#b46bff', ['wl_chainlightning', 'wl_comet', 'wl_crimsonrock', 'wl_soulexpansion'], 'Magia prohibida de enorme poder.', { vidaMax: 150, dano: 0.25, spPct: 0.2 }],
    ['sorcerer',    'professor',     'Sorcerer',            '#6fc6e0', ['so_varetyr_spear', 'so_diamonddust', 'so_earthgrave', 'so_el_control'], 'Elementos desatados en zona y proyectil.', { vidaMax: 160, dano: 0.22, spPct: 0.2 }],
    ['archbishop',  'highpriest',    'Arch Bishop',         '#fff2a0', ['ab_adoramus', 'ab_judex', 'ab_renovatio', 'ab_oratio'], 'Luz divina que castiga y sana.', { vidaMax: 220, dano: 0.15, vidaPct: 0.1 }],
    ['mechanic',    'whitesmith',    'Mechanic',            '#c0c8d8', ['nc_pilebunker', 'nc_armscannon', 'nc_flamelauncher', 'nc_trainingaxe'], 'Máquinas: estaca, cañón y fuego.', { vidaMax: 300, dano: 0.17, botin: 0.05 }],
    ['guillotine',  'assassincross', 'Guillotine Cross',    '#a070d0', ['gc_crossripperslasher', 'gc_counterslash', 'gc_venompressure', 'gc_poisoningweapon'], 'Cortes veloces y venenos.', { vidaMax: 250, dano: 0.18, vel: 0.1 }],
    ['shadowchaser', 'stalker',      'Shadow Chaser',       '#8070a0', ['sc_triangleshot', 'sc_feintbomb', 'sc_maelstrom', 'sc_autoshadowspell'], 'Sombras, bombas y disparos precisos.', { vidaMax: 240, dano: 0.18, vel: 0.08 }],
    ['minstrel',    'clown',         'Minstrel / Wanderer', '#f0a0d0', ['wm_severe_rainstorm', 'wm_metalicsound', 'wm_frigg_song', 'wm_lesson'], 'Voz y baile: daño a distancia y apoyo.', { vidaMax: 230, dano: 0.16, vel: 0.06 }],
    ['sura',        'champion',      'Sura',                '#f0c060', ['sr_skynetblow', 'sr_tigercannon', 'sr_earthshaker', 'sr_powervelocity'], 'Puños del tigre y la tierra.', { vidaMax: 300, dano: 0.2 }],
    ['genetic',     'creator',       'Genetic',             '#9ae060', ['gn_cart_tornado', 'gn_cartcannon', 'gn_demonic_fire', 'gn_s_pharmacy'], 'Carro, plantas y fuego demoníaco.', { vidaMax: 260, dano: 0.17, botin: 0.08 }],
  ];
  for (const [id, de, nombre, color, habs, desc, mods] of T) {
    const origen = CLASES[de];
    CLASES[id] = { nombre, base: origen.base, color, habs: [...habs, ...origen.habs.filter(h => !habs.includes(h))], desc, mods, tercera3: true };
    origen.tercera = id;
  }
  const TERCERA = Object.fromEntries(T.map(t => [t[1], t[0]]));
  for (const [id, de, , , habs] of T) {
    const pas = habs[3];
    for (const h of habs.slice(0, 3)) EVOLUCIONES.push({ hab: h, pasiva: pas, nombre: HABILIDADES[h].nombre + ' ' + ['Supremo', 'Final', 'Máximo'][habs.indexOf(h)] });
  }
  window.TERCERA = TERCERA;   // trans -> tercera clase
})();
