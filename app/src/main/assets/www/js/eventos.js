'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  EVENTOS DEL MAPA (0.8): lo que los mapas originales de Warcraft III traen colocado.
//  · Campamentos de criaturas: duermen en su sitio hasta que te acercas o les pegas, y vuelven a casa si huyes.
//  · Edificios enemigos: se pueden destruir; las torres disparan, los cuarteles y las guaridas sacan tropas.
//  · Lugares neutrales: Mercado Goblin, Laboratorio Goblin, Campamento de mercenarios (tiendas con los
//    objetos reales de Warcraft III, por oro), fuentes de vida y de maná, minas de oro, círculos de poder,
//    tiendas de campaña, jaulas de prisioneros y reliquias.
//  · Misiones secundarias con avisos («Mata 30 centauros»): recompensas y objetos especiales desbloqueados.
//  Datos: js/eventos-datos.js (tools/eventos_mapa.py).
// ═══════════════════════════════════════════════════════════════════════════

// ─── Objetos de las tiendas (los de Warcraft III) ───
// t: 'uso' = se usa al comprarlo · 'equipo' = se queda toda la partida · 'merc' = mercenario · 'goblin' = invento goblin
// req: misiones secundarias completadas (en total) para que aparezca a la venta
const ITEMS = {
  pocion_vida:   { n: 'Poción de Curación', btn: 'BTNPotionGreenSmall', t: 'uso', p: 30, d: 'Recupera el 45 % de la vida.' },
  pocion_mana:   { n: 'Poción de Maná', btn: 'BTNPotionBlueSmall', t: 'uso', p: 35, d: 'Carga la mitad de la definitiva.' },
  pocion_rest:   { n: 'Poción de Restauración', btn: 'BTNPotionOfRestoration', t: 'uso', p: 80, d: 'Vida al máximo y definitiva lista.' },
  perg_veloc:    { n: 'Pergamino de Velocidad', btn: 'BTNScrollOfHaste', t: 'uso', p: 40, d: '+40 % de velocidad durante 20 s.', buff: { st: { vel: 0.4 }, dur: 20 } },
  perg_prot:     { n: 'Pergamino de Protección', btn: 'BTNScrollOfProtection', t: 'uso', p: 40, d: '+6 de armadura durante 40 s.', buff: { st: { arm: 6 }, dur: 40 } },
  perg_regen:    { n: 'Pergamino de Regeneración', btn: 'BTNScrollOfRegenerationGreen', t: 'uso', p: 35, d: '+6 de vida por segundo durante 30 s.', buff: { st: { regen: 6 }, dur: 30 } },
  pocion_invul:  { n: 'Poción de Invulnerabilidad', btn: 'BTNLesserInvulneralbility', t: 'uso', p: 75, d: 'Invulnerable durante 7 s.' },
  piedra_vida:   { n: 'Piedra de Salud', btn: 'BTNHealthStone', t: 'equipo', p: 90, d: '+1.5 de vida por segundo.', st: { regen: 1.5 } },
  garras:        { n: 'Garras de Ataque +9', btn: 'BTNClawsOfAttack', t: 'equipo', p: 120, d: '+12 % de daño.', st: { dano: 0.12 } },
  anillo_prot:   { n: 'Anillo de Protección +3', btn: 'BTNRingGreen', t: 'equipo', p: 100, d: '+3 de armadura.', st: { arm: 3 } },
  botas:         { n: 'Botas de Velocidad', btn: 'BTNBootsOfSpeed', t: 'equipo', p: 100, d: '+10 % de velocidad.', st: { vel: 0.1 } },
  periapto:      { n: 'Periapto de Salud', btn: 'BTNPeriapt', t: 'equipo', p: 110, d: '+80 de vida máxima.', st: { vida: 80 } },
  sobi:          { n: 'Máscara de Sobi', btn: 'BTNSobiMask', t: 'equipo', p: 120, d: '-8 % de recarga de habilidades.', st: { cd: 0.08 } },
  talisman:      { n: 'Talismán de Evasión', btn: 'BTNTalisman', t: 'equipo', p: 130, d: '+6 % de evasión.', st: { eva: 0.06 } },
  guanteletes:   { n: 'Guanteletes de Fuerza de Ogro +3', btn: 'BTNGauntletsOfOgrePower', t: 'equipo', p: 140, d: '+60 de vida y +6 % de daño.', st: { vida: 60, dano: 0.06 } },
  gema:          { n: 'Gema de Visión Verdadera', btn: 'BTNGem', t: 'equipo', p: 80, d: '+50 % de radio para recoger.', st: { iman: 0.5 } },
  mascara_muerte:{ n: 'Máscara de la Muerte', btn: 'BTNMaskOfDeath', t: 'equipo', p: 200, d: 'Robas el 5 % del daño como vida.', st: { robo: 0.05 } },
  orbe_fuego:    { n: 'Orbe de Fuego', btn: 'BTNOrbOfFire', t: 'equipo', p: 180, d: 'Tus proyectiles queman.', st: { quemaP: 0.25 } },
  orbe_escarcha: { n: 'Orbe de Escarcha', btn: 'BTNOrbOfFrost', t: 'equipo', p: 180, d: 'Tus proyectiles ralentizan.', st: { lentoP: 0.3 } },
  orbe_rayo:     { n: 'Orbe del Relámpago', btn: 'BTNOrbOfLightning', t: 'equipo', p: 180, d: '+6 % de aturdir al golpear cuerpo a cuerpo.', st: { atur: 0.06 } },
  tomo:          { n: 'Tomo de Experiencia', btn: 'BTNTome', t: 'uso', p: 60, d: 'Ganas media barra de experiencia.' },
  // especiales: se desbloquean con misiones secundarias
  yelmo_valor:   { n: 'Yelmo de Valor', btn: 'BTNHelmOfValor', t: 'equipo', p: 220, req: 1, d: '+60 de vida y +2 de armadura.', st: { vida: 60, arm: 2 } },
  corona_reyes:  { n: 'Corona de los Reyes +5', btn: 'BTNHelmutPurple', t: 'equipo', p: 300, req: 2, d: '+80 de vida, +10 % de daño, velocidad y recarga.', st: { vida: 80, dano: 0.1, vel: 0.06, cd: 0.06 } },
  capa_llamas:   { n: 'Capa de Llamas', btn: 'BTNCloakOfFlames', t: 'equipo', p: 320, req: 3, d: 'Quemas a los enemigos que te rodean.', llamas: 1 },
  piedra_lunar:  { n: 'Piedra Lunar', btn: 'BTNMoonStone', t: 'equipo', p: 260, req: 4, d: '+15 % de área y -6 % de recarga.', st: { area: 0.15, cd: 0.06 } },
  ankh:          { n: 'Ankh de Reencarnación', btn: 'BTNAnkh', t: 'equipo', p: 400, req: 5, d: 'Revives una vez con el 60 % de vida.', st: { revivir: 1 } },
  searinox:      { n: 'Corazón de Searinox', btn: 'BTNHeartOfSearinox', t: 'equipo', p: 480, req: 7, d: '+25 % de daño y tus proyectiles queman.', st: { dano: 0.25, quemaP: 0.2 } },
  // inventos goblin
  zapador:       { n: 'Zapador Goblin', btn: 'BTNGoblinSapper', t: 'goblin', p: 60, d: 'Corre al enemigo más cercano y explota (gran daño en área).' },
  minas:         { n: 'Minas Terrestres Goblin', btn: 'BTNGoblinLandMine', t: 'goblin', p: 50, d: 'Siembra 4 minas que explotan al pisarlas.' },
  // mercenarios (2 minutos)
  merc_ogro:     { n: 'Guerrero Ogro', btn: 'BTNOgre', t: 'merc', p: 90, d: 'Te acompaña 2 minutos. Duro y fuerte.' },
  merc_troll:    { n: 'Troll del Bosque', btn: 'BTNForestTroll', t: 'merc', p: 80, d: 'Te acompaña 2 minutos. Lanza hachas.' },
  merc_troll_h:  { n: 'Troll de Hielo', btn: 'BTNIceTroll', t: 'merc', p: 85, d: 'Te acompaña 2 minutos. Lanza hielo que ralentiza.' },
  merc_furbolg:  { n: 'Furbolg', btn: 'BTNFurbolg', t: 'merc', p: 85, d: 'Te acompaña 2 minutos. Aguanta mucho.' },
};
// qué vende cada sitio
const TIENDAS = {
  mercado:     { n: 'Mercado Goblin', btn: 'BTNMarketPlace', vende: ['pocion_vida', 'pocion_mana', 'perg_veloc', 'perg_prot', 'perg_regen', 'pocion_invul', 'tomo', 'garras', 'anillo_prot', 'botas', 'periapto', 'sobi', 'talisman', 'guanteletes', 'gema', 'piedra_vida', 'yelmo_valor', 'corona_reyes', 'capa_llamas', 'piedra_lunar', 'ankh', 'searinox'] },
  ambulante:   { n: 'Mercader goblin ambulante', btn: 'BTNChestOfGold', vende: ['pocion_vida', 'pocion_mana', 'perg_veloc', 'perg_prot', 'garras', 'anillo_prot', 'botas', 'periapto', 'sobi', 'zapador', 'yelmo_valor', 'corona_reyes', 'capa_llamas', 'piedra_lunar', 'ankh', 'searinox'] },
  laboratorio: { n: 'Laboratorio Goblin', btn: 'BTNHeroTinker', vende: ['zapador', 'minas', 'pocion_vida', 'perg_veloc', 'orbe_rayo', 'orbe_fuego'] },
  boveda:      { n: 'Cámara Arcana', btn: 'BTNArcaneVault', vende: ['pocion_mana', 'pocion_rest', 'tomo', 'orbe_fuego', 'orbe_escarcha', 'orbe_rayo', 'mascara_muerte', 'sobi', 'piedra_lunar', 'ankh'] },
  mercenarios: { n: 'Campamento de mercenarios', btn: 'BTNMercenaryCamp', vende: ['merc_ogro', 'merc_troll', 'merc_troll_h', 'merc_furbolg', 'pocion_vida'] },
  taberna:     { n: 'Taberna', btn: 'BTNTavern', vende: ['merc_ogro', 'merc_troll', 'pocion_vida', 'pocion_mana'] },
};
// ─── StarCraft: la tienda es la Liga Kel-Moriana (mismos efectos, objetos y mercenarios del sector Koprulu) ───
const _icoSC = k => (typeof ICONOS !== 'undefined' && ICONOS.hab && ICONOS.hab[k]) || 'sc/mineral';
Object.assign(ITEMS, {
  sc_botiquin:   { n: 'Botiquín de Campo', btn: _icoSC('curar_medico'), t: 'uso', p: 30, d: 'Recupera el 45 % de la vida.', efecto: 'pocion_vida' },
  sc_celula:     { n: 'Célula de Energía', btn: _icoSC('restablecer'), t: 'uso', p: 35, d: 'Carga la mitad de la definitiva.', efecto: 'pocion_mana' },
  sc_estim:      { n: 'Paquete de Estimulantes', btn: _icoSC('estimulantes'), t: 'uso', p: 40, d: '+40 % de velocidad durante 20 s.', buff: { st: { vel: 0.4 }, dur: 20 } },
  sc_matriz:     { n: 'Matriz Defensiva', btn: _icoSC('matriz'), t: 'uso', p: 75, d: 'Invulnerable durante 7 s.', efecto: 'pocion_invul' },
  sc_placas:     { n: 'Placas de Neoacero', btn: _icoSC('escudo_combate'), t: 'equipo', p: 100, d: '+3 de armadura.', st: { arm: 3 } },
  sc_u238:       { n: 'Obuses U-238', btn: _icoSC('obuses_u238'), t: 'equipo', p: 120, d: '+12 % de daño.', st: { dano: 0.12 } },
  sc_propulsores:{ n: 'Propulsores Iónicos', btn: _icoSC('propulsores'), t: 'equipo', p: 100, d: '+10 % de velocidad.', st: { vel: 0.1 } },
  sc_quitina:    { n: 'Caparazón Quitinoso', btn: _icoSC('blindaje_quitinoso'), t: 'equipo', p: 110, d: '+80 de vida máxima.', st: { vida: 80 } },
  sc_khaydarin:  { n: 'Amuleto Khaydarin', btn: _icoSC('amuleto_khaydarin'), t: 'equipo', p: 120, d: '-8 % de recarga de habilidades.', st: { cd: 0.08 } },
  sc_napalm:     { n: 'Carga de Napalm', btn: _icoSC('napalm'), t: 'equipo', p: 180, d: 'Tus proyectiles queman.', st: { quemaP: 0.25 } },
  sc_regen:      { n: 'Glándula de Regeneración', btn: _icoSC('regen_zerg'), t: 'equipo', p: 90, d: '+1.5 de vida por segundo.', st: { regen: 1.5 } },
  sc_ensnare:    { n: 'Glándula de Atrapamiento', btn: _icoSC('ensnare'), t: 'equipo', p: 180, d: 'Tus proyectiles ralentizan.', st: { lentoP: 0.3 } },
  // especiales (misiones secundarias)
  sc_escudos:    { n: 'Escudos de Plasma Avanzados', btn: _icoSC('escudos_plasma'), t: 'equipo', p: 220, req: 1, d: '+60 de vida y +2 de armadura.', st: { vida: 60, arm: 2 } },
  sc_psi:        { n: 'Matriz Psiónica de Khalai', btn: _icoSC('furia_khala'), t: 'equipo', p: 300, req: 2, d: '+80 de vida, +10 % de daño, velocidad y recarga.', st: { vida: 80, dano: 0.1, vel: 0.06, cd: 0.06 } },
  sc_irradiar:   { n: 'Emisor de Irradiación', btn: _icoSC('hellfire'), t: 'equipo', p: 320, req: 3, d: 'Quemas a los enemigos que te rodean.', llamas: 1 },
  sc_uraj:       { n: 'Cristal Uraj', btn: _icoSC('energia_tetrica'), t: 'equipo', p: 260, req: 4, d: '+15 % de área y -6 % de recarga.', st: { area: 0.15, cd: 0.06 } },
  sc_khalis:     { n: 'Cristal Khalis', btn: _icoSC('sacrificio'), t: 'equipo', p: 400, req: 5, d: 'Revives una vez con el 60 % de vida.', st: { revivir: 1 } },
  sc_xelnaga:    { n: 'Artefacto Xel\'Naga', btn: _icoSC('vortice'), t: 'equipo', p: 480, req: 7, d: '+25 % de daño y tus proyectiles queman.', st: { dano: 0.25, quemaP: 0.2 } },
  // inventos y mercenarios
  sc_nuke:       { n: 'Baliza Nuclear', btn: _icoSC('nuclear'), t: 'goblin', p: 80, d: 'Un misil nuclear cae sobre el enemigo más cercano.', efecto: 'zapador' },
  sc_minas:      { n: 'Minas Araña', btn: _icoSC('minas_arana'), t: 'goblin', p: 50, d: 'Siembra 4 minas que explotan al pisarlas.', efecto: 'minas' },
  merc_marines:  { n: 'Escuadra de Soldados', btn: _icoSC('gauss'), t: 'merc', p: 90, d: 'Tres soldados te acompañan 2 minutos.' },
  merc_fanatico: { n: 'Fanático Mercenario', btn: _icoSC('cuchillas_psi'), t: 'merc', p: 90, d: 'Te acompaña 2 minutos. Duro y rápido.' },
});
TIENDAS.sc_liga = { n: 'Liga Kel-Moriana', btn: 'sc/mineral', vende: ['sc_botiquin', 'sc_celula', 'sc_estim', 'sc_matriz', 'sc_placas', 'sc_u238', 'sc_propulsores', 'sc_quitina', 'sc_khaydarin', 'sc_regen', 'sc_napalm', 'sc_ensnare', 'sc_nuke', 'sc_minas', 'merc_marines', 'merc_fanatico', 'sc_escudos', 'sc_psi', 'sc_irradiar', 'sc_uraj', 'sc_khalis', 'sc_xelnaga'] };
const LUGAR_ICO = { sc_liga: '💠', mercado: '🛒', ambulante: '🛒', laboratorio: '⚙', boveda: '🔮', mercenarios: '⚔', taberna: '🍺', fuente_vida: '⛲', fuente_mana: '💧', fuente_poder: '💧', mina: '⛏', circulo: '✦', tienda_campana: '⛺', prisioneros: '⛓', jaula: '⛓', reliquia: '★', obelisco: '◈' };
if (typeof ICONOS !== 'undefined') { ICONOS.item = ICONOS.item || {}; for (const [k, v] of Object.entries(ITEMS)) ICONOS.item[k] = v.btn; for (const [k, v] of Object.entries(TIENDAS)) ICONOS.item['t_' + k] = v.btn; }
if (typeof INVOC !== 'undefined') Object.assign(INVOC, {
  merc_ogro:    { n: 'Guerrero Ogro', vida: 360, dano: 28, vel: 160, cd: 1.1, r: 14, look: 'ogro' },
  merc_troll:   { n: 'Troll del Bosque', vida: 150, dano: 17, vel: 170, cd: 1, r: 10, distancia: 260, proyC: '#d8c088', look: 'troll_bosque' },
  merc_troll_h: { n: 'Troll de Hielo', vida: 160, dano: 15, vel: 170, cd: 1, r: 10, distancia: 260, proyC: '#a8e0ff', look: 'troll_hielo' },
  merc_furbolg: { n: 'Furbolg', vida: 330, dano: 22, vel: 165, cd: 1, r: 13, look: 'furbolg' },
  merc_marines: { n: 'Soldado', vida: 140, dano: 12, vel: 160, cd: 0.6, r: 9, distancia: 240, proyC: '#ffe080', look: 'sc_marine' },
  merc_fanatico:{ n: 'Fanático', vida: 300, dano: 24, vel: 175, cd: 0.9, r: 11, look: 'sc_fanatico' },
});

const EVENTOS = (() => {
  const ACTIVA = 1050, DORMIR = 1500;   // distancia a la que se despiertan los campamentos / se guardan los lejanos
  let E = null;   // estado de la partida (también en G.ev para depurar)

  // tropas que sacan los edificios enemigos, por raza (prefijo del id de Warcraft III)
  const TROPA_SC = { t: [['t_marine', 't_marine'], ['t_murcielago', 't_murcielago'], ['t_goliat', 't_goliat']], z: [['z_zergling', 'z_zergling'], ['z_hidra', 'z_hidra']], p: [['p_fanatico', 'p_fanatico'], ['p_dragon', 'p_dragon']] };
  const razaSC = id => { const n = +id; return n < 131 ? 't' : n < 154 ? 'z' : 'p'; };
  const TROPA = { h: [['bandido', 'soldado'], ['gnoll_arq', 'fusilero']], u: [['necro_en', 'necrofago'], ['esqueleto', 'esqueleto']], e: [['gnoll_arq', 'arquera'], ['cazador_vil', 'cazadora']], n: [['murgul', 'murgul'], ['naga_mirmidon', 'naga_mirmidon']] };
  const GRANDE = /^(hcas|hkee|htow|unp2|unpl|etoe|eate|nnad|106|130|131|132|133|154)$/;   // ayuntamientos, colmenas, nexos…

  function iniciar() {
    E = null; if (G) G.ev = null;
    const D = typeof EVENTOS_MAPA !== 'undefined' && EVENTOS_MAPA[G.mapa.id];
    if (!D || !MAPA.activo || G.modo === 'sheeptag') {   // (0.18) sin datos del mapa (Santuario): estado mínimo para comprar en otras tiendas
      if (G.modo !== 'sheeptag') E = G.ev = { camps: [], edif: [], lug: [], mis: [], comprados: {}, llamas: 0, sigRev: 0, cerca: null, oroMinas: 0, avisoT: 0 };
      return;
    }
    PERFIL.misSec = PERFIL.misSec || {};
    const K = MAPA.G;
    E = G.ev = { camps: [], edif: [], lug: [], mis: [], comprados: {}, llamas: 0, sigRev: 0, cerca: null, oroMinas: 0, avisoT: 0 };
    for (const c of D.camp) {
      const cp = { x: c.x * K, y: c.y * K, u: c.u.map(u => ({ en: u[0], look: u[1], grupo: u[2], jefe: u[3], x: (c.x + u[4]) * K, y: (c.y + u[5]) * K, vivo: true, e: null })), activo: false, despierto: false, limpio: false };
      cp.u = cp.u.filter(u => u.en === 'heroe' || EN[u.en]);
      if (cp.u.length && Math.hypot(cp.x - G.p.x, cp.y - G.p.y) > 450) E.camps.push(cp);   // nada de criaturas encima del inicio
    }
    for (const b of D.edif) {
      const [id, n, clase, x, y, grupo] = b;
      const o = MAPA.objetoCerca(x * K, y * K, 70);
      const cercaInicio = Math.hypot(x * K - G.p.x, y * K - G.p.y) < 400;   // junto al inicio: tardan en despertar
      E.edif.push({ id, n, clase, x: x * K, y: y * K, grupo, obj: o, vida: null, e: null, caido: false, sig: (cercaInicio ? 40 : 4) + Math.random() * 6, hijos: 0 });
    }
    for (const l of D.lug) {
      const [tipo, n, x, y] = l;
      E.lug.push({ tipo, n: TIENDAS[tipo] ? TIENDAS[tipo].n : n, x: x * K, y: y * K, usado: 0, cd: 0, oro: 0 });
    }
    // sin tienda en el mapa: un mercader goblin ambulante cerca del inicio
    if (!E.lug.some(l => TIENDAS[l.tipo])) {
      const q = MAPA.puntoAparicion(G.p.x, G.p.y, 230) || [G.p.x + 120, G.p.y];
      const sc = G.mapa.fq === 'starcraft', tipo = sc ? 'sc_liga' : 'ambulante', npc = sc ? 't_vce' : 'tinker';
      E.lug.push({ tipo, n: TIENDAS[tipo].n, x: q[0], y: q[1], usado: 0, cd: 0, oro: 0, npc });
      ARTE.precargar([npc]);
    }
    ARTE.precargar([...new Set(E.camps.flatMap(c => c.u.map(u => u.look)))]);
    crearMisiones(D);
    const g = G;
    setTimeout(() => { if (G !== g || !E.mis.length) return; UI.anunciar('Misiones secundarias', E.mis.map(m => m.texto).join(' · ')); AUDIO.sfx('destino'); }, G.obj ? 6500 : 3500);
  }

  // ─── Misiones secundarias ───
  function crearMisiones(D) {
    const ops = [];
    const orden = G.mapa.orden || 0;
    const [grupo, cant] = D.grupos[0] || [];
    if (grupo && cant >= 8) {
      const n = Math.max(10, Math.min(30, Math.round(cant * 0.75 / 5) * 5));
      const tipos = new Set(E.camps.flatMap(c => c.u.filter(u => u.grupo === grupo).map(u => u.en)));
      ops.push({ id: 'matar', texto: `Mata ${n} ${grupo}`, n, grupo, tipos });
    }
    const heroes = E.camps.flatMap(c => c.u).filter(u => u.en === 'heroe'), heroe = heroes.find(u => !/^un /.test(u.grupo)) || heroes[0];
    if (heroe) ops.push({ id: 'heroe', texto: 'Derrota ' + (/^el /i.test(heroe.grupo) ? 'al ' + heroe.grupo.slice(3) : 'a ' + heroe.grupo), n: 1, heroe: heroe.grupo });
    const edif = E.edif.filter(b => b.clase !== 2).length, guar = E.edif.filter(b => b.clase === 2);
    if (edif >= 3) { const n = Math.min(8, edif); ops.push({ id: 'edificios', texto: `Destruye ${n} edificios enemigos`, n }); }
    else if (guar.length >= 2) { const n = Math.min(4, guar.length); ops.push({ id: 'guaridas', texto: `Destruye ${n} guaridas`, n }); }
    if (E.camps.length >= 3) { const n = Math.min(5, E.camps.length); ops.push({ id: 'campamentos', texto: `Limpia ${n} campamentos de criaturas`, n }); }
    const rel = E.lug.find(l => l.tipo === 'reliquia');
    if (rel) ops.push({ id: 'reliquia', texto: `Encuentra: ${rel.n}`, n: 1 });
    const pres = E.lug.filter(l => l.tipo === 'prisioneros' || l.tipo === 'jaula').length;
    if (pres) { const n = Math.min(3, pres); ops.push({ id: 'prisioneros', texto: `Libera ${n} ${n > 1 ? 'prisioneros' : 'prisionero'}`, n }); }
    if (E.lug.some(l => l.tipo === 'mina')) ops.push({ id: 'mina', texto: G.mapa.fq === 'starcraft' ? 'Extrae 150 minerales de los campos' : 'Extrae 150 de oro de las minas', n: 150 });
    const tiendas = E.lug.filter(l => l.tipo === 'tienda_campana').length;
    if (tiendas >= 3) ops.push({ id: 'saqueo', texto: `Saquea ${Math.min(5, tiendas)} tiendas de campaña`, n: Math.min(5, tiendas) });
    ops.push({ id: 'compra', texto: 'Compra un objeto en una tienda', n: 1 });
    E.mis = ops.slice(0, 3).map(m => Object.assign(m, { v: 0, hecho: false, premio: 70 + orden * 35 }));
  }
  function progreso(id, cant, extra) {
    if (!E) return;
    for (const m of E.mis) {
      if (m.hecho || m.id !== id) continue;
      if (id === 'matar' && !(extra && (extra.grupo === m.grupo || m.tipos.has(extra.tipo)))) continue;
      if (id === 'heroe' && !(extra && extra.nombre === m.heroe)) continue;
      m.v = Math.min(m.n, m.v + (cant || 1));
      if (m.v >= m.n) completar(m);
      else if (m.n >= 5) { const f = m.v / m.n, a = (m.v - (cant || 1)) / m.n; if (Math.floor(f * 4) > Math.floor(a * 4)) aviso(`${m.texto}: ${Math.round(m.v)}/${m.n}`); }
    }
  }
  function completar(m) {
    m.hecho = true;
    const p = G.p, clave = G.mapa.id + ':' + m.id, nueva = !PERFIL.misSec[clave];
    PERFIL.misSec[clave] = true; guardarPerfil();
    G.oroPartida += m.premio;
    soltar(p.x + 30, p.y, 'cofre', 1);
    UI.anunciar('¡Misión secundaria completada!', m.texto + ` · +${m.premio} de ${FRANQ[G.mapa.fq].nMoneda} y un cofre`);
    AUDIO.sfx('mision');
    const total = Object.keys(PERFIL.misSec).length;
    const nuevo = nueva && Object.entries(ITEMS).find(([, it]) => it.req === total);
    if (nuevo) setTimeout(() => { if (!G) return; UI.anunciar('¡Objeto especial desbloqueado!', nuevo[1].n + ' ya se vende en las tiendas'); AUDIO.sfx('secreto'); }, 2800);
  }
  function aviso(t) { if (!E) return; E.aviso = t; E.avisoT = 3; }
  const misionesHechas = () => Object.keys(PERFIL.misSec || {}).length;

  // ─── Campamentos ───
  function activarCamp(c) {
    c.activo = true;
    const vivos0 = c.u.filter(u => u.vivo).length;
    for (const u of c.u) {
      if (!u.vivo || u.e) continue;
      let e;
      if (u.en === 'heroe') {
        const aereo = /^(mengsk|dugalle|kukulza|artanis|raszagal|gantrithor|norad|hyperion)/.test(u.look);   // héroes que vuelan
        e = generarEnemigo(aereo ? 'gargola' : 'ogro', u.x, u.y, { look: u.look, nombre: u.grupo, heroeMapa: true, elite: true, esc: 1.15, escS: 1.1, pesado: true, r: 15, vuela: aereo });
        if (e) { const b0 = EN[e.tipo]; e.vida = e.vidaMax = EN.ogro.vida * G.mapa.mult * (G.difM || 1) * (1 + G.t / 600) * 7; e.dano = EN.ogro.dano * (0.8 + 0.2 * G.mapa.mult) * 1.8; e.xp *= 10; e.dispara = { dist: 260, cd: 1.6, dano: e.dano * 0.6 / (e.dano / b0.dano), vel: 300, c: G.mapa.fq === 'starcraft' ? '#80d0ff' : '#c080ff' }; e.cdDisp = 1; }
      } else {
        e = generarEnemigo(u.en, u.x, u.y, { look: u.look, grupo: u.grupo });
        if (e && u.jefe) { e.elite = true; e.vida = e.vidaMax = e.vidaMax * 5; e.esc = 1.3; e.escS = (e.escS || 0.85) * 1.25; e.r *= 1.25; e.dano *= 1.4; e.xp *= 6; }
      }
      if (!e) { u.vivo = false; continue; }   // no hay sitio en el suelo: esa criatura no está
      e.campo = c; e.dormido = !c.despierto; e.casa = { x: e.x, y: e.y }; e.xp *= 2; e.ang = Math.random() * 6.283;
      if (u.vidaGuardada) e.vida = Math.min(e.vidaMax, u.vidaGuardada);
      u.e = e; e.unidadMapa = u;
    }
    if (vivos0 && c.u.every(u => !u.vivo)) c.limpio = true;
  }
  function guardarCamp(c) {   // lejos y dormido: sale de la lista de enemigos (y no cuenta para el límite)
    c.activo = false;
    for (const u of c.u) if (u.e) { u.vidaGuardada = u.e.vida; u.e.vida = 0; u.e.guardado = true; u.e = null; }
  }
  function despertar(e) {
    const c = e.campo; if (!c || c.despierto && !c.volviendo) return;
    c.despierto = true; c.volviendo = false;
    for (const u of c.u) if (u.e) { u.e.dormido = false; u.e.vuelve = false; }
    if (!c.avisado) { c.avisado = true; AUDIO.sfx('aviso'); }
  }
  function muere(e) {   // desde matar(): criaturas de campamento, héroes y edificios
    if (!E) return;
    if (e.edifMapa) return caeEdificio(e);
    if (e.guardado) return;
    const tipo = e.tipo, grupo = e.grupo;
    progreso('matar', 1, { tipo, grupo });
    if (e.heroeMapa) { progreso('heroe', 1, { nombre: e.nombre }); UI.anunciar(e.nombre.charAt(0).toUpperCase() + e.nombre.slice(1) + ' ha caído', '¡Héroe enemigo derrotado!'); }
    const u = e.unidadMapa; if (!u) return;
    u.vivo = false; u.e = null;
    const c = e.campo;
    if (c && !c.limpio && c.u.every(x => !x.vivo)) {
      c.limpio = true;
      const oro = 12 + c.u.length * 6 + (G.mapa.orden || 0) * 6;
      soltar(c.x, c.y, 'oro', oro);
      if (c.u.length >= 3 || c.u.some(x => x.jefe || x.en === 'heroe')) soltar(c.x + 16, c.y, 'cofre', 1);
      G.fx.push({ tipo: 'texto', x: c.x, y: c.y - 30, s: 'Campamento limpio', c: '#ffd040', t: 1.6, dur: 1.6 });
      progreso('campamentos', 1);
    }
  }

  // ─── Edificios enemigos ───
  function activarEdif(b) {
    if (b.caido || b.e) return;
    const torre = b.clase === 1, guarida = b.clase === 2, grande = GRANDE.test(b.id);
    const base = (torre ? 420 : guarida ? 380 : grande ? 1400 : 650) * G.mapa.mult * (G.difM || 1) * (1 + G.t / 600);
    const r = b.obj ? clamp(b.obj.w * 0.28, 16, 64) : 26;
    const e = { tipo: 'kobold', x: b.x, y: b.y, look: null, edifMapa: b, nombre: b.n, fijo: true, pesado: true, r, xp: torre ? 25 : grande ? 60 : 30, dano: 0, vel: 0, fr: 0, izq: false, golpeT: 0, esc: 1, cdDisp: 0 };
    G.en.push(e);
    e.vida = e.vidaMax = base; if (b.vida != null) e.vida = Math.min(base, b.vida);
    e.danoTorre = (14 + (G.mapa.orden || 0) * 4) * (G.difM || 1) * (1 + G.t / 900);
    b.e = e;
  }
  function guardarEdif(b) { if (b.e) { b.vida = b.e.vida; b.e.vida = 0; b.e.guardado = true; b.e = null; } }
  function caeEdificio(e) {
    const b = e.edifMapa; if (!b || e.guardado) return;
    b.caido = true; b.e = null;
    if (b.obj) MAPA.quitarObjeto(b.obj);
    const R = b.obj ? b.obj.w * 0.4 : 40;
    for (let i = 0; i < 4; i++) G.fx.push({ tipo: 'boom', x: b.x + rnd(-R, R) * 0.6, y: b.y + rnd(-R, R) * 0.3, r: R * 0.6, c: i % 2 ? '#ff9040' : '#a08060', t: 0.3 + i * 0.12, dur: 0.3 + i * 0.12 });
    G.sacudir = Math.max(G.sacudir, 0.25);
    soltar(b.x, b.y, 'oro', b.clase === 1 ? 15 : GRANDE.test(b.id) ? 60 : 25);
    if (GRANDE.test(b.id)) soltar(b.x + 18, b.y, 'cofre', 1);
    G.fx.push({ tipo: 'texto', x: b.x, y: b.y - 40, s: b.n + ' destruido', c: '#ffb060', t: 1.4, dur: 1.4 });
    AUDIO.sfx('golpe');
    progreso(b.clase === 2 ? 'guaridas' : 'edificios', 1);
  }
  function actEdif(b, dt) {
    const e = b.e, p = G.p; if (!e || e.vida <= 0) return;
    const d2 = (p.x - b.x) ** 2 + (p.y - b.y) ** 2;
    b.sig -= dt;
    if (b.clase === 1) {   // torre: dispara al jugador
      if (b.sig <= 0 && d2 < 380 * 380) {
        b.sig = 1.5;
        const l = Math.sqrt(d2) || 1, s = 330, oy = (b.obj ? b.obj.h * 0.45 : 40);
        G.pe.push({ x: b.x, y: b.y - oy, vx: (p.x - b.x) / l * s, vy: (p.y - 12 - b.y + oy) / l * s, dano: e.danoTorre, r: 6, c: b.id[0] === 'u' ? '#80ff80' : b.id[0] === 'e' ? '#c0a0ff' : '#ffe080', vida: 2.2, fx: b.id[0] === 'h' || b.id === 'ndgt' ? 'm_flecha' : b.id[0] === 'u' ? 'm_oscuro' : 'm_lunar' });
      }
      return;
    }
    // cuarteles y guaridas: sacan tropas si estás cerca (máximo 3 vivas por edificio)
    if (b.sig <= 0 && d2 < 650 * 650) {
      b.sig = b.clase === 2 ? 7 : 10;
      let tipo = null, look = null, grupo = null;
      if (b.clase === 2) {
        const u = E.camps.flatMap(c => c.u).find(u => u.grupo === b.grupo && u.en !== 'heroe' && !u.jefe);
        if (u) { tipo = u.en; look = u.look; grupo = u.grupo; }
      } else { const t = /^\d+$/.test(b.id) ? TROPA_SC[razaSC(b.id)] : TROPA[b.id[0]]; if (t) [tipo, look] = elegir(t); if (tipo && EN[tipo]) look = EN[tipo].look; }
      if (tipo && EN[tipo] && G.en.filter(x => x.de === b && x.vida > 0).length < 3) {
        const a = Math.random() * 6.283, R = (b.obj ? b.obj.w * 0.35 : 30) + 20;
        const q = MAPA.puntoAparicion(b.x + Math.cos(a) * R, b.y + Math.sin(a) * R * 0.6, 10);
        const h = q && generarEnemigo(tipo, q[0], q[1], { look, grupo, de: b });
        if (h) G.fx.push({ tipo: 'brillo', x: h.x, y: h.y - 10, c: '#ffffff', t: 0.3, dur: 0.3 });
      }
    }
  }

  // ─── Lugares neutrales ───
  function usarLugar(l, d2, dt) {
    const p = G.p;
    l.cd = Math.max(0, l.cd - dt);
    switch (l.tipo) {
      case 'fuente_vida':
        if (d2 < 140 * 140 && p.vida < p.vidaMax) { curar(p.vidaMax * 0.05 * dt); if (Math.random() < dt * 6) G.fx.push({ tipo: 'brillo', x: p.x + rnd(-10, 10), y: p.y - 20, c: '#80ff90', t: 0.4, dur: 0.4 }); }
        break;
      case 'fuente_mana': case 'fuente_poder':
        if (d2 < 140 * 140) {
          if (p.ult) p.ult.carga = Math.min(1, p.ult.carga + dt * 0.06);
          for (const h of p.habs) if (h.t > 0) h.t -= dt * 0.5;
          if (Math.random() < dt * 5) G.fx.push({ tipo: 'brillo', x: p.x + rnd(-10, 10), y: p.y - 20, c: '#80b0ff', t: 0.4, dur: 0.4 });
        }
        break;
      case 'mina':
        if (d2 < 130 * 130 && l.oro < 250) {
          l.acc = (l.acc || 0) + dt * 6;
          if (l.acc >= 5) { l.acc -= 5; l.oro += 5; G.oroPartida += 5; progreso('mina', 5); AUDIO.sfx('oro'); G.fx.push({ tipo: 'texto', x: l.x, y: l.y - 40, s: '+5', c: G.mapa.fq === 'starcraft' ? '#80e0ff' : '#ffd040', t: 0.8, dur: 0.8 }); }
          if (l.oro >= 250) G.fx.push({ tipo: 'texto', x: l.x, y: l.y - 54, s: G.mapa.fq === 'starcraft' ? 'Minerales agotados' : 'Mina agotada', c: '#c0a060', t: 1.5, dur: 1.5 });
        }
        break;
      case 'circulo':
        if (d2 < 80 * 80 && l.cd <= 0) {
          l.cd = 90;
          const b = elegir([{ n: 'Poder', st: { dano: 0.3 } }, { n: 'Celeridad', st: { vel: 0.3, cd: 0.15 } }, { n: 'Piel de piedra', st: { arm: 8, regen: 3 } }]);
          p.buffs.push({ id: 'circulo', st: b.st, t: 30 }); recalcular();
          UI.anunciar('Círculo de Poder', b.n + ' durante 30 s'); AUDIO.sfx('nivel');
          G.fx.push({ tipo: 'boom', x: l.x, y: l.y, r: 70, c: '#80e0ff', t: 0.5, dur: 0.5 });
        }
        break;
      case 'tienda_campana':
        if (d2 < 100 * 100 && !l.usado) {
          l.usado = 1;
          soltar(l.x, l.y + 10, 'oro', 15 + (Math.random() * 25 | 0));
          if (Math.random() < 0.35) soltar(l.x + 14, l.y + 10, 'comida', 1);
          if (Math.random() < 0.15) soltar(l.x - 14, l.y + 10, 'cofre', 1);
          G.fx.push({ tipo: 'texto', x: l.x, y: l.y - 40, s: '¡Saqueada!', c: '#ffd040', t: 1.2, dur: 1.2 });
          progreso('saqueo', 1);
        }
        break;
      case 'prisioneros': case 'jaula':
        if (d2 < 110 * 110 && !l.usado) {
          l.usado = 1;
          const raza = PJ[p.pj] && PJ[p.pj].raza;
          const tipo = raza === 'orco' ? 'grunt_aliado' : raza === 'nomuerto' ? 'muerto' : raza === 'elfo' ? 'vengadora' : 'caballero';
          for (let i = 0; i < 2; i++) crearAliado(INVOC[tipo] ? tipo : 'caballero', l.x, l.y, 90, 'prisionero');
          UI.anunciar('¡Prisioneros liberados!', 'Luchan a tu lado 90 s'); AUDIO.sfx('secreto');
          progreso('prisioneros', 1);
        }
        break;
      case 'reliquia':
        if (d2 < 110 * 110 && !l.usado) {
          l.usado = 1;
          soltar(l.x, l.y + 12, 'cofre', 1); soltar(l.x + 16, l.y + 12, 'cofre', 1);
          for (let i = 0; i < 8; i++) soltar(l.x + rnd(-30, 30), l.y + rnd(0, 30), 'xp', 8);
          UI.anunciar('¡Reliquia encontrada!', l.n); AUDIO.sfx('secreto');
          progreso('reliquia', 1);
        }
        break;
      case 'obelisco':
        if (d2 < 100 * 100 && !l.usado) { l.usado = 1; for (let i = 0; i < 12; i++) soltar(l.x + rnd(-40, 40), l.y + rnd(0, 40), 'xp', 6); UI.anunciar(l.n, 'Su energía te llena de experiencia'); AUDIO.sfx('nivel'); }
        break;
    }
  }

  // ─── Cada frame ───
  function actualizar(dt) {
    if (!E) return;
    const p = G.p;
    E.revT = (E.revT || 0) - dt;
    if (E.revT <= 0) {   // cada medio segundo: qué campamentos y edificios están cerca
      E.revT = 0.5;
      for (const c of E.camps) {
        if (c.limpio) continue;
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (!c.activo && d < ACTIVA) activarCamp(c);
        else if (c.activo && d > DORMIR && (!c.despierto || c.volviendo)) { c.despierto = false; c.volviendo = false; guardarCamp(c); }
        else if (c.activo && c.despierto && d > 900) {   // te escapaste: vuelven a casa (como los creeps de Warcraft III)
          c.volviendo = true;
          for (const u of c.u) if (u.e) u.e.vuelve = true;
        }
      }
      for (const b of E.edif) {
        if (b.caido) continue;
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (!b.e && d < ACTIVA) activarEdif(b); else if (b.e && d > DORMIR) guardarEdif(b);
      }
      // ¿hay una tienda al lado?
      let cerca = null;
      for (const l of E.lug) if (TIENDAS[l.tipo] && (l.x - p.x) ** 2 + (l.y - p.y) ** 2 < 130 * 130) cerca = l;
      if (cerca !== E.cerca) { E.cerca = cerca; UI.botonTienda(cerca ? TIENDAS[cerca.tipo] : null); if (cerca && !cerca.visto) { cerca.visto = true; AUDIO.sfx('clic'); } }
    }
    // criaturas que vuelven a casa: al llegar se duermen y se curan
    for (const c of E.camps) if (c.volviendo && c.activo) {
      let todos = true;
      for (const u of c.u) if (u.e) { if ((u.e.x - u.e.casa.x) ** 2 + (u.e.y - u.e.casa.y) ** 2 > 24 * 24) todos = false; else { u.e.vuelve = false; u.e.dormido = true; } }
      if (todos) { c.volviendo = false; c.despierto = false; for (const u of c.u) if (u.e) { u.e.vida = u.e.vidaMax; u.e.dormido = true; } }
    }
    for (const b of E.edif) if (b.e) actEdif(b, dt);
    for (const l of E.lug) usarLugar(l, (l.x - p.x) ** 2 + (l.y - p.y) ** 2, dt);
    // Capa de Llamas
    if (E.llamas) { E.llT = (E.llT || 0) - dt; if (E.llT <= 0) { E.llT = 0.5; cerca(p.x, p.y, 95 * p.mArea, e => golpear(e, (8 + p.nivel * 0.8) * E.llamas * p.mDano * 0.5, { crit: false })); } }
    // minas goblin y zapadores
    if (E.minas) for (const m of E.minas) {
      if (m.t > 0) { m.t -= dt; continue; }
      if (masCercano(m.x, m.y, 34)) { m.fin = true; explotar(m.x, m.y, 110, m.dano); }
    }
    if (E.minas) E.minas = E.minas.filter(m => !m.fin);
    if (E.zapadores) for (const z of E.zapadores) {
      z.t -= dt;
      const obj = z.obj && z.obj.vida > 0 ? z.obj : (z.obj = masCercano(z.x, z.y, 500));
      if (obj) { const dx = obj.x - z.x, dy = obj.y - z.y, l = Math.hypot(dx, dy) || 1; z.ang = Math.atan2(dy, dx); MAPA.mover(z, dx / l * 260 * dt, dy / l * 260 * dt, 6); if (l < 26) z.t = 0; }
      if (z.t <= 0) { z.fin = true; explotar(z.x, z.y, 170, z.dano); }
    }
    if (E.zapadores) E.zapadores = E.zapadores.filter(z => !z.fin);
    E.avisoT = Math.max(0, E.avisoT - dt);
  }
  function explotar(x, y, r, dano) {
    G.fx.push({ tipo: 'boom', x, y, r, c: '#ffb040', t: 0.4, dur: 0.4 }); G.sacudir = Math.max(G.sacudir, 0.2);
    cerca(x, y, r, e => golpear(e, dano, { crit: false, explosion: true }));
    AUDIO.sfx('golpe');
  }

  // ─── Tienda ───
  function articulos(tipo) {
    const t = TIENDAS[tipo]; if (!t) return [];
    const hechas = misionesHechas();
    return t.vende.map(id => ({ id, it: ITEMS[id], bloq: ITEMS[id].req && hechas < ITEMS[id].req })).filter(a => a.it);
  }
  function precio(id) { const it = ITEMS[id], n = E && E.comprados[id] || 0; return Math.round(it.p * (1 + (G.mapa.orden || 0) * 0.08) * (it.t === 'equipo' ? 1 + n * 0.5 : 1)); }
  function comprar(id) {
    const it = ITEMS[id], p = G.p; if (!it || !E) return false;
    const ef = it.efecto || id;   // objetos de StarCraft con el efecto de uno de Warcraft
    if (it.req && misionesHechas() < it.req) return false;
    const pr = precio(id);
    if (G.oroPartida < pr) return false;
    // (0.20) las pociones de Warcraft / StarCraft van a sus casillas (si caben)
    const aCasilla = /^pocion_(vida|mana|rest)$/.test(ef) && !p.d2 && G.modo !== 'sheeptag' && (ef !== 'pocion_mana' || p.rec);
    if (aCasilla && !RECURSOS.comprarPocion(ef)) { UI.anunciar('Casillas llenas', 'Bebe alguna poción antes'); return false; }
    G.oroPartida -= pr;
    E.comprados[id] = (E.comprados[id] || 0) + 1;
    if (aCasilla) { AUDIO.sfx('objeto'); progreso('compra', 1); return true; }
    if (it.t === 'equipo') { if (it.st) p.extraSt.push(Object.assign({}, it.st)); if (it.llamas) E.llamas += it.llamas; recalcular(); }
    else if (it.t === 'merc') for (let i = 0; i < (id === 'merc_marines' ? 3 : 1); i++) crearAliado(id, p.x, p.y, 120, 'mercenario', 1 + Math.floor(G.t / 300));
    else if (ef === 'zapador') { (E.zapadores = E.zapadores || []).push({ x: p.x, y: p.y, t: 6, dano: (120 + p.nivel * 12) * p.mDano, obj: null }); }
    else if (ef === 'minas') { E.minas = E.minas || []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; E.minas.push({ x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 28, t: 1, dano: (90 + p.nivel * 10) * p.mDano }); } }
    else if (ef === 'pocion_vida') curar(p.vidaMax * 0.45);
    else if (ef === 'pocion_mana') { if (p.ult) p.ult.carga = Math.min(1, p.ult.carga + 0.5); }
    else if (ef === 'pocion_rest') { curar(p.vidaMax); if (p.ult) p.ult.carga = 1; }
    else if (ef === 'pocion_invul') p.inmune = Math.max(p.inmune, 7);
    else if (ef === 'tomo') { p.xp += p.xpSig * 0.5; }
    else if (it.buff) { p.buffs.push({ id: 'item_' + id, st: it.buff.st, t: it.buff.dur }); recalcular(); }
    AUDIO.sfx(it.t === 'merc' ? 'destino' : 'objeto');
    progreso('compra', 1);
    return true;
  }

  // ─── Dibujo ───
  function dibujarSuelo(x) {
    if (!E) return;
    const p = G.p, pulso = 0.5 + 0.5 * Math.sin(G.t * 3);
    for (const l of E.lug) {
      if ((l.x - p.x) ** 2 + (l.y - p.y) ** 2 > 700 * 700) continue;
      const usable = TIENDAS[l.tipo] || !l.usado && /tienda_campana|prisioneros|jaula|reliquia|obelisco/.test(l.tipo) || l.tipo === 'mina' && l.oro < 250 || /fuente|circulo/.test(l.tipo) && l.cd <= 0;
      if (!usable) continue;
      const c = TIENDAS[l.tipo] ? '#ffd040' : /fuente_vida/.test(l.tipo) ? '#70ff90' : /fuente/.test(l.tipo) ? '#80b0ff' : l.tipo === 'circulo' ? '#80e0ff' : '#ffe0a0';
      x.globalAlpha = 0.25 + 0.25 * pulso; x.strokeStyle = c; x.lineWidth = 2;
      const r = TIENDAS[l.tipo] ? 60 : l.tipo === 'circulo' ? 60 : 44;
      x.beginPath(); x.ellipse(l.x, l.y + 6, r, r * 0.45, 0, 0, 6.283); x.stroke(); x.globalAlpha = 1;
    }
    for (const m of E.minas || []) { x.fillStyle = m.t > 0 ? '#806040' : '#c03020'; x.beginPath(); x.ellipse(m.x, m.y, 6, 3, 0, 0, 6.283); x.fill(); }
  }
  function dibujarEncima(x) {
    if (!E) return;
    const p = G.p;
    for (const l of E.lug) {
      if ((l.x - p.x) ** 2 + (l.y - p.y) ** 2 > 600 * 600) continue;
      if (l.npc) ARTE.sprite(x, l.npc, 'stand', G.t, Math.PI / 2, l.x, l.y, 1, {});
      const ico = LUGAR_ICO[l.tipo]; if (!ico || l.usado && !TIENDAS[l.tipo]) continue;
      const by = l.y - (l.npc ? 46 : 70) + Math.sin(G.t * 2.5) * 3;
      x.font = '16px sans-serif'; x.textAlign = 'center'; x.globalAlpha = 0.9; x.fillText(ico, l.x, by); x.globalAlpha = 1;
    }
    for (const b of E.edif) if (b.e && b.e.vida < b.e.vidaMax) { const h = b.obj ? b.obj.h * 0.75 : 50; barra(x, b.x, b.y - h, 44, b.e.vida / b.e.vidaMax, b.clase === 1 ? '#ff7050' : '#e05050'); }
    for (const z of E.zapadores || []) ARTE.sprite(x, 'goblin_mec', 'walk', G.t, z.ang || 0, z.x, z.y, 0.7, {}) || (x.fillStyle = '#60c040', x.fillRect(z.x - 4, z.y - 10, 8, 10));
    for (const c of E.camps) if (c.activo && !c.despierto && !c.limpio && (c.x - p.x) ** 2 + (c.y - p.y) ** 2 < 450 * 450) {   // zzz sobre los campamentos dormidos
      x.font = 'bold 11px FrizQT, sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(220,230,255,.7)'; x.fillText('z z', c.x, c.y - 46 + Math.sin(G.t * 2) * 3);
    }
  }
  // HUD: misiones secundarias arriba a la izquierda
  function dibujarHud(x, sl) {
    if (!E || !E.mis.length) return;
    x.textAlign = 'left'; x.font = 'bold 11px FrizQT, sans-serif'; x.lineWidth = 3; x.strokeStyle = '#000';
    let y = 58;
    for (const m of E.mis) {
      const t = (m.hecho ? '✔ ' : '• ') + m.texto + (m.hecho ? '' : m.n > 1 ? `  ${Math.floor(m.v)}/${m.n}` : '');
      x.fillStyle = m.hecho ? '#80ff80' : '#ffe6a0';
      x.strokeText(t, sl, y); x.fillText(t, sl, y); y += 14;
    }
    if (E.avisoT > 0 && E.aviso) { x.globalAlpha = Math.min(1, E.avisoT); x.fillStyle = '#fff'; x.strokeText(E.aviso, sl, y + 4); x.fillText(E.aviso, sl, y + 4); x.globalAlpha = 1; }
  }
  // íconos de lo comprado (junto a los objetos del HUD)
  const comprados = () => E ? Object.entries(E.comprados).filter(([id]) => ITEMS[id].t === 'equipo') : [];

  return { ponerEstado: e => { E = e; }, iniciar, actualizar, despertar, muere, progreso, comprar, precio, articulos, dibujarSuelo, dibujarEncima, dibujarHud, comprados, misionesHechas,
    get activo() { return !!E; }, get estado() { return E; } };
})();
