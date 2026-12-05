'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  DIABLO II: las 7 clases, sus árboles de habilidades (lista elegida con el jugador),
//  invocaciones y efectos originales. La lógica (puntos, ranuras, maná, cinturón, HUD) está en diablo.js.
//  Cada habilidad: d2 = clase, ar = árbol (0-2), fila (1-5, se abre en D2_FILA_NV), req = requisitos,
//  sin = sinergias {otra: +% de daño por punto en la otra}, mana = coste, pas = va en una ranura pasiva,
//  elem = fuego · rayo · frio · veneno · magia · fisico (lo potencian las maestrías).
//  d2n = nombre interno en skills.txt (para su ícono original).
// ═══════════════════════════════════════════════════════════════════════════

RAZAS.santuario = { n: 'Héroes de Santuario', c: '#d04030', fq: 'diablo' };
FRANQ.diablo.roster = true;   // (0.13) sus 7 clases ya se juegan en cualquier mapa; los mapas de Diablo llegan en la 0.14

const D2_FILA_NV = [1, 4, 8, 13, 18];   // nivel del personaje con el que se abre cada fila del árbol
const D2_MAX = 10;                       // nivel máximo de cada habilidad
const D2_RANURAS = { act: 6, pas: 6 };   // +1 de cada con los tomos de la tienda (para siempre, por personaje)

const D2_CLASES = {
  d2_amazona:    { n: 'Amazona', tok: 'ama', arboles: ['Arco y Ballesta', 'Jabalina y Lanza', 'Pasivas y Magia'], atr: [20, 25, 20, 15], reparto: [1, 3, 1, 0], mana: 40, inicio: 'flecha_magica' },
  d2_hechicera:  { n: 'Hechicera', tok: 'sor', arboles: ['Fuego', 'Rayo', 'Frío'], atr: [10, 25, 10, 35], reparto: [0, 0, 2, 3], mana: 60, inicio: 'bola_fuego_d2' },
  d2_nigromante: { n: 'Nigromante', tok: 'nec', arboles: ['Invocación', 'Huesos y Veneno', 'Maldiciones'], atr: [15, 25, 15, 25], reparto: [0, 1, 2, 2], mana: 50, inicio: 'dientes' },
  d2_paladin:    { n: 'Paladín', tok: 'pal', arboles: ['Combate', 'Auras Ofensivas', 'Auras Defensivas'], atr: [25, 20, 25, 15], reparto: [2, 1, 2, 0], mana: 40, inicio: 'celo' },
  d2_barbaro:    { n: 'Bárbaro', tok: 'bar', arboles: ['Combate', 'Maestrías', 'Gritos'], atr: [30, 20, 25, 10], reparto: [3, 0, 2, 0], mana: 25, inicio: 'golpe_doble' },
  d2_druida:     { n: 'Druida', tok: 'dru', arboles: ['Elemental', 'Cambio de Forma', 'Invocación'], atr: [15, 20, 25, 20], reparto: [1, 0, 2, 2], mana: 50, inicio: 'fisura' },
  d2_asesina:    { n: 'Asesina', tok: 'ass', arboles: ['Artes Marciales', 'Disciplinas de Sombra', 'Trampas'], atr: [20, 20, 20, 25], reparto: [2, 1, 2, 0], mana: 45, inicio: 'puno_fuego' },
};
const D2_ATR = [['fue', 'Fuerza', 'Más daño cuerpo a cuerpo'], ['des', 'Destreza', 'Más daño a distancia y esquiva'], ['vit', 'Vitalidad', 'Más vida'], ['ene', 'Energía', 'Más maná y regeneración de maná']];

(() => {
  const S = (clase, ar, fila, id, n, d2n, def) => { H[id] = Object.assign({ n, d2: clase, ar, fila, d2n, ico: '✦' }, def); };
  // ═══ AMAZONA ═══
  const A = 'd2_amazona';
  S(A, 0, 1, 'flecha_magica', 'Flecha Mágica', 'Magic Arrow', { t: 'disparo', c: '#c8d8ff', dano: 14, cd: 0.7, vel: 640, cant: 1, tam: 4, mana: 0, elem: 'magia', sin: { flecha_guiada: 0.04 }, d: 'Flechas de energía mágica: no gastan maná.' });
  S(A, 0, 2, 'flecha_multiple', 'Flecha Múltiple', 'Multiple Shot', { t: 'disparo', c: '#e8f0ff', dano: 11, cd: 1.3, vel: 600, cant: 3, abanico: 0.9, tam: 4, mas: { cant: 0.6 }, mana: 3, req: ['flecha_magica'], elem: 'fisico', sin: { flecha_magica: 0.05 }, d: 'Un abanico de flechas: una más cada dos puntos.' });
  S(A, 0, 3, 'flecha_guiada', 'Flecha Guiada', 'Guided Arrow', { t: 'disparo', c: '#ffffff', dano: 30, cd: 1.6, vel: 520, cant: 1, tam: 6, busca: true, perf: 1, mas: { cant: 0.2 }, mana: 5, req: ['flecha_multiple'], elem: 'fisico', sin: { flecha_magica: 0.06 }, d: 'Persigue a su objetivo y nunca falla.' });
  S(A, 0, 4, 'flecha_congelante', 'Flecha Congelante', 'Freezing Arrow', { t: 'disparo', c: '#a0e0ff', dano: 28, cd: 2.4, vel: 560, cant: 1, tam: 6, expl: 70, lento: 0.8, dur: 2, mas: { expl: 5 }, mana: 8, req: ['flecha_guiada'], elem: 'frio', sin: { flecha_magica: 0.05 }, d: 'Estalla en hielo y congela todo a su alrededor.' });
  S(A, 0, 4, 'flecha_inmolante', 'Flecha Inmolante', 'Immolation Arrow', { t: 'disparo', c: '#ff9030', dano: 32, cd: 2.6, vel: 560, cant: 1, tam: 6, expl: 75, quema: 0.6, mas: { expl: 5 }, mana: 9, req: ['flecha_guiada'], elem: 'fuego', sin: { flecha_multiple: 0.05 }, d: 'Explota y deja el suelo ardiendo.' });
  S(A, 0, 5, 'rafaga', 'Ráfaga', 'Strafe', { t: 'disparo', c: '#fff6d0', dano: 16, cd: 3.2, vel: 680, cant: 6, tam: 4, mas: { cant: 0.7 }, mana: 10, req: ['flecha_guiada'], elem: 'fisico', sin: { flecha_guiada: 0.05, flecha_multiple: 0.04 }, ult: true, d: '★ Una lluvia de flechas, cada una a un enemigo distinto.' });
  S(A, 1, 1, 'golpe_cargado', 'Golpe Cargado', 'Charged Strike', { t: 'cadena', c: '#a0c8ff', dano: 22, cd: 1.6, r: 110, saltos: 2, mas: { saltos: 0.4 }, mana: 4, elem: 'rayo', sin: { furia_rayos: 0.06 }, d: 'Lanzazo que suelta rayos en cadena.' });
  S(A, 1, 2, 'jabalina_plaga', 'Jabalina de Plaga', 'Plague Javelin', { t: 'disparo', c: '#90ff60', dano: 20, cd: 2, vel: 520, cant: 1, tam: 6, expl: 80, veneno: 1.2, mas: { expl: 6 }, mana: 6, req: ['golpe_cargado'], elem: 'veneno', sin: { golpe_cargado: 0.04 }, d: 'Revienta en una nube de veneno.' });
  S(A, 1, 3, 'furia', 'Furia', 'Fend', { t: 'tajo', c: '#ffe0a0', dano: 18, cd: 0.55, r: 88, mana: 2, req: ['golpe_cargado'], elem: 'fisico', fxGolpe: 'fx2_chispa', d: 'Lanzazos rapidísimos a todo lo que tienes delante.' });
  S(A, 1, 5, 'furia_rayos', 'Furia de Rayos', 'Lightning Fury', { t: 'disparo', c: '#a0d0ff', dano: 34, cd: 2.4, vel: 620, cant: 1, tam: 8, perf: 99, mas: { cant: 0.25 }, mana: 10, req: ['jabalina_plaga', 'furia'], elem: 'rayo', sin: { golpe_cargado: 0.07, jabalina_plaga: 0.03 }, ult: true, fxGolpe: 'fx2_golpe_rayo', d: '★ La jabalina se vuelve rayo y atraviesa a todos.' });
  S(A, 2, 1, 'golpe_critico_d2', 'Golpe Crítico', 'Critical Strike', { t: 'pasiva', pas: true, st: { crit: 0.025, critM: 0.05 }, d: 'Más críticos y más fuertes.' });
  S(A, 2, 1, 'esquivar', 'Esquivar', 'Dodge', { t: 'pasiva', pas: true, st: { eva: 0.02 }, d: 'Esquivas golpes cuerpo a cuerpo.' });
  S(A, 2, 2, 'senuelo', 'Señuelo', 'Dopplezon', { t: 'invocar', cd: 14, cant: 1, inv: 'senuelo', dur: 14, mas: { cant: 0.15 }, mana: 8, req: ['golpe_critico_d2'], d: 'Una copia tuya que distrae a los enemigos.' });
  S(A, 2, 3, 'evasion_d2', 'Evasión', 'Evade', { t: 'pasiva', pas: true, st: { eva: 0.015, vel: 0.02 }, req: ['esquivar'], d: 'Esquivas y te mueves más rápido.' });
  S(A, 2, 3, 'perforar', 'Perforar', 'Pierce', { t: 'pasiva', pas: true, st: { perf: 0.12, dproy: 0.03 }, req: ['golpe_critico_d2'], d: 'Tus proyectiles atraviesan enemigos.' });
  S(A, 2, 5, 'valquiria', 'Valquiria', 'Valkyrie', { t: 'invocar', cd: 18, cant: 1, inv: 'valquiria', dur: 60, mana: 14, req: ['senuelo', 'evasion_d2'], ult: true, d: '★ Invoca una Valquiria que lucha a tu lado.' });

  // ═══ HECHICERA ═══
  const So = 'd2_hechicera';
  S(So, 0, 1, 'bola_fuego_d2', 'Bola de Fuego', 'Fire Ball', { t: 'disparo', c: '#ff8030', dano: 18, cd: 1.0, vel: 480, cant: 1, tam: 7, expl: 45, mas: { expl: 3 }, mana: 2, elem: 'fuego', sin: { meteoro: 0.05, muro_fuego: 0.03 }, d: 'Bolas de fuego que estallan al chocar.' });
  S(So, 0, 1, 'calidez', 'Calidez', 'Warmth', { t: 'pasiva', pas: true, st: {}, manaRegen: 0.12, d: 'Recuperas maná mucho más rápido.' });
  S(So, 0, 2, 'encantar', 'Encantar', 'Enchant', { t: 'pasiva', pas: true, st: { quemaP: 0.06, dano: 0.02 }, req: ['bola_fuego_d2'], d: 'Tus ataques arden: queman a lo que tocan.' });
  S(So, 0, 3, 'muro_fuego', 'Muro de Fuego', 'Fire Wall', { t: 'area', c: '#ff6020', dano: 20, cd: 4.5, r: 70, cant: 2, retraso: 0.2, quema: 1.2, mas: { cant: 0.3 }, mana: 9, req: ['encantar'], elem: 'fuego', sin: { meteoro: 0.04, calidez: 0.02 }, d: 'Muros de fuego que arden sobre los enemigos.' });
  // (0.13.2) Hidra en lugar de Teletransporte: cabezas de fuego que disparan solas (ideal para un survivor)
  S(So, 0, 4, 'hidra', 'Hidra', 'Hydra', { t: 'invocar', cd: 6, cant: 1, inv: 'hidra', dur: 10, mas: { cant: 0.25 }, mana: 9, req: ['muro_fuego'], elem: 'fuego', d: 'Invoca cabezas de hidra que escupen fuego solas a los enemigos cercanos (hasta 3).' });
  S(So, 0, 5, 'meteoro', 'Meteoro', 'Meteor', { t: 'area', c: '#ff7020', dano: 70, cd: 4.5, r: 95, cant: 1, retraso: 0.9, quema: 0.8, mas: { cant: 0.25 }, mana: 14, req: ['muro_fuego'], elem: 'fuego', sin: { bola_fuego_d2: 0.05, muro_fuego: 0.04 }, ult: true, d: '★ Un meteoro cae del cielo y deja el suelo en llamas.' });
  S(So, 0, 5, 'dominio_fuego', 'Dominio del Fuego', 'Fire Mastery', { t: 'pasiva', pas: true, st: {}, domina: { fuego: 0.08 }, req: ['muro_fuego'], d: 'Todo tu fuego hace mucho más daño.' });
  S(So, 1, 1, 'telequinesis', 'Telequinesis', 'Telekinesis', { t: 'pasiva', pas: true, st: { iman: 0.15, vel: 0.015 }, d: 'Atraes lo que cae de más lejos y te mueves más ligero.' });
  S(So, 1, 2, 'campo_estatico', 'Campo Estático', 'Static Field', { t: 'estatico', c: '#9fd8ff', dano: 14, cd: 4, r: 140, pctVida: 0.18, mas: { r: 8 }, mana: 6, req: ['telequinesis'], elem: 'rayo', d: 'Quita un buen trozo de la vida actual de todo lo cercano.' });
  S(So, 1, 2, 'nova', 'Nova', 'Nova', { t: 'nova', c: '#c0a0ff', dano: 26, cd: 3.2, r: 135, mas: { r: 6 }, mana: 8, req: ['telequinesis'], elem: 'rayo', sin: { rayo_cadena: 0.03 }, d: 'Un anillo de rayos a tu alrededor.' });
  S(So, 1, 3, 'rayo_cadena', 'Rayo en Cadena', 'Chain Lightning', { t: 'cadena', c: '#a8d8ff', dano: 30, cd: 1.8, r: 330, saltos: 3, mas: { saltos: 0.5 }, mana: 7, req: ['nova'], elem: 'rayo', sin: { nova: 0.03, tormenta: 0.04 }, fxGolpe: 'fx2_golpe_rayo', d: 'Un rayo que salta de enemigo en enemigo.' });
  S(So, 1, 4, 'escudo_energia', 'Escudo de Energía', 'Energy Shield', { t: 'pasiva', pas: true, st: {}, escudoMana: 0.06, req: ['campo_estatico'], ov: 'es_escudo_energia', d: 'Parte del daño que recibes lo paga tu maná.' });
  S(So, 1, 4, 'tormenta', 'Tormenta', 'Thunder Storm', { t: 'area', c: '#c0e0ff', dano: 40, cd: 6, r: 50, cant: 1, olas: 5, retraso: 0.1, mas: { olas: 0.5 }, mana: 12, req: ['rayo_cadena'], elem: 'rayo', sin: { rayo_cadena: 0.04, nova: 0.03 }, d: 'Una tormenta te sigue y fulmina a quien se acerca.' });
  S(So, 1, 5, 'dominio_rayo', 'Dominio del Rayo', 'Lightning Mastery', { t: 'pasiva', pas: true, st: {}, domina: { rayo: 0.08 }, req: ['rayo_cadena'], d: 'Todos tus rayos hacen mucho más daño.' });
  S(So, 2, 1, 'saeta_hielo', 'Saeta de Hielo', 'Ice Bolt', { t: 'disparo', c: '#a0e0ff', dano: 14, cd: 0.8, vel: 560, cant: 1, tam: 5, lento: 0.35, dur: 1.5, mana: 1, elem: 'frio', sin: { orbe_helado: 0.04, ventisca_d2: 0.03 }, d: 'Saetas de hielo que frenan.' });
  S(So, 2, 1, 'armadura_gelida', 'Armadura Gélida', 'Frozen Armor', { t: 'pasiva', pas: true, st: { arm: 0.8 }, congelaAlGolpe: 1.2, ov: 'es_armadura_gel', d: 'Más armadura; quien te pega se congela.' });
  S(So, 2, 2, 'nova_helada', 'Nova Helada', 'Frost Nova', { t: 'nova', c: '#bfefff', dano: 18, cd: 3.5, r: 140, lento: 0.6, dur: 2.5, mas: { r: 6 }, mana: 7, req: ['saeta_hielo'], elem: 'frio', sin: { ventisca_d2: 0.03 }, d: 'Una onda de escarcha que frena a todos.' });
  S(So, 2, 4, 'ventisca_d2', 'Ventisca', 'Blizzard', { t: 'area', c: '#cfefff', dano: 22, cd: 5, r: 80, cant: 1, olas: 4, retraso: 0.3, lento: 0.4, dur: 1.5, mas: { olas: 0.4, cant: 0.15 }, mana: 12, req: ['nova_helada'], elem: 'frio', sin: { saeta_hielo: 0.05, orbe_helado: 0.03 }, d: 'Una tormenta de hielo cae sobre los enemigos.' });
  S(So, 2, 5, 'orbe_helado', 'Orbe Helado', 'Frozen Orb', { t: 'disparo', c: '#bfe8ff', dano: 40, cd: 2.8, vel: 260, cant: 1, tam: 12, perf: 99, lento: 0.5, dur: 2, esquirlas: 8, mas: { esquirlas: 1 }, mana: 12, req: ['ventisca_d2'], elem: 'frio', sin: { saeta_hielo: 0.05 }, ult: true, d: '★ Un orbe que avanza soltando esquirlas de hielo en todas direcciones.' });
  S(So, 2, 5, 'dominio_frio', 'Dominio del Frío', 'Cold Mastery', { t: 'pasiva', pas: true, st: {}, domina: { frio: 0.08 }, req: ['ventisca_d2'], d: 'Todo tu hielo hace mucho más daño.' });

  // ═══ NIGROMANTE ═══
  const N = 'd2_nigromante';
  S(N, 0, 1, 'esqueleto', 'Levantar Esqueleto', 'Raise Skeleton', { t: 'invocar', cd: 7, cant: 2, inv: 'esqueleto_d2', dur: 999, mas: { cant: 0.5 }, mana: 6, sin: {}, d: 'Esqueletos guerreros que luchan por ti (más con cada punto).' });
  S(N, 0, 1, 'maestria_esq', 'Maestría Esquelética', 'Skeleton Mastery', { t: 'pasiva', pas: true, st: {}, invoca: 0.1, d: 'Tus esqueletos y muertos tienen más vida y daño.' });
  S(N, 0, 2, 'golem', 'Gólem', 'Clay Golem', { t: 'invocar', cd: 12, cant: 1, inv: 'golem_barro', dur: 999, mana: 10, req: ['esqueleto'], formas: ['golem_barro', 'golem_sangre', 'golem_hierro', 'golem_fuego'], d: 'Un gólem: barro, luego sangre, hierro y fuego según su nivel.' });
  S(N, 0, 3, 'mago_esq', 'Mago Esquelético', 'Raise Skeletal Mage', { t: 'invocar', cd: 8, cant: 1, inv: 'mago_esq', dur: 999, mas: { cant: 0.4 }, mana: 8, req: ['esqueleto'], d: 'Magos esqueléticos que disparan desde lejos.' });
  S(N, 0, 3, 'maestria_golem', 'Maestría de Gólem', 'Golem Mastery', { t: 'pasiva', pas: true, st: {}, invocaGolem: 0.2, req: ['golem'], d: 'Tu gólem es mucho más fuerte y rápido.' });
  S(N, 0, 5, 'revivir', 'Revivir', 'Revive', { t: 'revivir', cd: 10, cant: 1, mas: { cant: 0.35 }, dur: 60, mana: 14, req: ['mago_esq', 'maestria_golem'], ult: true, d: '★ Revive a los enemigos caídos para que luchen por ti.' });
  S(N, 1, 1, 'dientes', 'Dientes', 'Teeth', { t: 'disparo', c: '#e0e0c0', dano: 11, cd: 0.8, vel: 520, cant: 2, abanico: 0.5, tam: 4, mas: { cant: 0.4 }, mana: 1, elem: 'magia', sin: { lanza_hueso: 0.04 }, d: 'Un abanico de dientes mágicos.' });
  S(N, 1, 1, 'armadura_hueso', 'Armadura de Hueso', 'Bone Armor', { t: 'pasiva', pas: true, st: { arm: 0.6, bloq: 0.015 }, ov: 'es_hueso', d: 'Una coraza de huesos absorbe los golpes.' });
  S(N, 1, 2, 'explosion_cadaver', 'Explosión de Cadáver', 'Corpse Explosion', { t: 'cadaver', c: '#c04030', dano: 30, cd: 2.2, r: 85, cant: 2, mas: { cant: 0.3, r: 3 }, mana: 7, req: ['dientes'], elem: 'fuego', d: 'Hace estallar los cadáveres: daño según su vida.' });
  S(N, 1, 3, 'lanza_hueso', 'Lanza de Hueso', 'Bone Spear', { t: 'disparo', c: '#f0f0d0', dano: 30, cd: 1.5, vel: 600, cant: 1, tam: 7, perf: 99, mas: { cant: 0.2 }, mana: 6, req: ['dientes'], elem: 'magia', sin: { dientes: 0.05, espiritu_hueso: 0.04, armadura_hueso: 0.03 }, d: 'Una lanza de hueso que atraviesa todo.' });
  S(N, 1, 3, 'veneno_nec', 'Toque Venenoso', 'Poison Dagger', { t: 'pasiva', pas: true, st: { quemaP: 0.03 }, envenena: 0.25, req: ['explosion_cadaver'], d: 'Tus ataques envenenan.' });
  S(N, 1, 4, 'nova_veneno', 'Nova Venenosa', 'Poison Nova', { t: 'nova', c: '#80ff60', dano: 16, cd: 4, r: 160, veneno: 2.2, mas: { r: 6 }, mana: 12, req: ['veneno_nec'], elem: 'veneno', sin: { veneno_nec: 0.06 }, d: 'Un anillo de veneno que pudre a todos.' });
  S(N, 1, 4, 'maestria_huesos', 'Maestría de Huesos', 'Bone Wall', { t: 'pasiva', pas: true, st: { arm: 0.5, vida: 8 }, d: 'Muros y prisiones de hueso te protegen: más vida y armadura.' });
  S(N, 1, 5, 'espiritu_hueso', 'Espíritu de Hueso', 'Bone Spirit', { t: 'disparo', c: '#e0ffe0', dano: 60, cd: 2.4, vel: 360, cant: 1, tam: 9, busca: true, mas: { cant: 0.2 }, mana: 12, req: ['lanza_hueso'], elem: 'magia', sin: { dientes: 0.05, lanza_hueso: 0.05 }, ult: true, fxGolpe: 'fx2_chispa', d: '★ Un espíritu que persigue a su presa.' });
  S(N, 2, 1, 'amplificar', 'Amplificar Daño', 'Amplify Damage', { t: 'area', c: '#d04040', dano: 0, cd: 5, r: 95, cant: 1, retraso: 0.1, vulnera: 0.5, dur: 4, mas: { r: 6 }, mana: 5, mal: 'mal_amplificar', d: 'Maldice: los enemigos reciben el doble... casi.' });
  S(N, 2, 2, 'debilitar', 'Debilitar', 'Weaken', { t: 'area', c: '#9060a0', dano: 0, cd: 5, r: 110, cant: 1, retraso: 0.1, debil: 0.35, dur: 5, mas: { r: 6 }, mana: 5, req: ['amplificar'], mal: 'mal_debilitar', d: 'Maldice: pegan mucho más flojo.' });
  S(N, 2, 3, 'doncella', 'Doncella de Hierro', 'Iron Maiden', { t: 'area', c: '#a03030', dano: 0, cd: 6, r: 100, cant: 1, retraso: 0.1, refleja: 1.5, dur: 5, mas: { r: 6 }, mana: 6, req: ['amplificar'], mal: 'mal_doncella', d: 'Maldice: cuando te pegan, se hacen daño ellos.' });
  S(N, 2, 5, 'decrepitud', 'Decrepitud', 'Decrepify', { t: 'area', c: '#a08060', dano: 0, cd: 7, r: 120, cant: 1, retraso: 0.1, vulnera: 0.5, lento: 0.5, debil: 0.5, dur: 5, mas: { r: 6 }, mana: 9, req: ['debilitar', 'doncella'], ult: true, mal: 'mal_decrepitud', d: '★ La peor maldición: lentos, débiles y frágiles.' });

  // ═══ PALADÍN ═══
  const P = 'd2_paladin';
  S(P, 0, 1, 'celo', 'Celo', 'Zeal', { t: 'tajo', c: '#ffe9a0', dano: 15, cd: 0.6, r: 80, mana: 0, elem: 'fisico', d: 'Golpes rapidísimos a todo lo que te rodea.' });
  S(P, 0, 2, 'venganza_d2', 'Venganza', 'Vengeance', { t: 'tajo', c: '#ffd0ff', dano: 26, cd: 1.3, r: 84, quema: 0.4, lento: 0.3, dur: 1.2, mana: 3, req: ['celo'], elem: 'magia', sin: { resistencias: 0.04 }, fxGolpe: 'fx2_sagrado_golpe', d: 'Golpe de fuego, rayo y hielo a la vez.' });
  S(P, 0, 3, 'carga', 'Carga', 'Charge', { t: 'embestida', c: '#ffe0a0', dano: 34, cd: 4, r: 260, aturde: 0.8, mana: 5, req: ['celo'], elem: 'fisico', ov: 'es_carga', d: 'Te lanzas contra el enemigo y lo derribas.' });
  S(P, 0, 3, 'martillo_bendito', 'Martillo Bendito', 'Blessed Hammer', { t: 'orbita', c: '#a0c0ff', dano: 18, cd: 0, r: 70, cant: 1, mas: { cant: 0.35, r: 4 }, mana: 0, req: ['venganza_d2'], elem: 'magia', sin: { vigor: 0.05, concentracion: 0.05 }, d: 'Martillos sagrados giran a tu alrededor.' });
  S(P, 0, 4, 'escudo_bendito', 'Escudo Bendito', 'Holy Shield', { t: 'buff', c: '#ffe066', cd: 18, dur: 10, st: { arm: 4, bloq: 0.2 }, mas: { dur: 1 }, mana: 8, req: ['carga'], ov: 'es_escudo_bendito', d: 'Tu escudo brilla: bloqueas mucho más.' });
  S(P, 0, 5, 'puno_cielos', 'Puño de los Cielos', 'Fist of the Heavens', { t: 'area', c: '#fff0a0', dano: 80, cd: 4.5, r: 70, cant: 1, retraso: 0.15, aturde: 0.4, mas: { cant: 0.3 }, mana: 14, req: ['martillo_bendito', 'escudo_bendito'], elem: 'rayo', sin: { santo_choque: 0.05 }, ult: true, d: '★ Un rayo sagrado cae del cielo y suelta saetas.' });
  S(P, 1, 1, 'poder', 'Poder', 'Might', { t: 'pasiva', pas: true, st: { dano: 0.05 }, ov: 'au_poder', aura: true, d: 'Aura: todo tu daño sube.' });
  S(P, 1, 2, 'santo_choque', 'Santo Choque', 'Holy Shock', { t: 'pasiva', pas: true, st: {}, pulso: { r: 120, dano: 6, elem: 'rayo' }, ov: 'au_santo_choque', aura: true, req: ['poder'], d: 'Aura: rayos sagrados dañan a quien se acerca.' });
  S(P, 1, 3, 'concentracion', 'Concentración', 'Concentration', { t: 'pasiva', pas: true, st: { dano: 0.04, atur: 0.01 }, ov: 'au_concentracion', aura: true, req: ['poder'], d: 'Aura: más daño y no te interrumpen.' });
  S(P, 1, 4, 'conviccion', 'Convicción', 'Conviction', { t: 'aura2', c: '#d0a0ff', r: 160, vulnera: 0.3, mas: { r: 6 }, mana: 0, req: ['santo_choque'], ov: 'au_conviccion', aura: true, d: 'Aura activa: los enemigos cercanos pierden defensas y reciben más daño.' });
  S(P, 1, 5, 'fanatismo', 'Fanatismo', 'Fanaticism', { t: 'aura2', c: '#ffb040', st: { cd: 0.025, vel: 0.01, dano: 0.03 }, mana: 0, req: ['concentracion'], ult: true, ov: 'au_fanatismo', aura: true, d: '★ Aura activa: atacas y te mueves mucho más rápido.' });
  S(P, 2, 1, 'resistencias', 'Resistir Todo', 'Resist Fire', { t: 'pasiva', pas: true, st: { arm: 0.6, vida: 4 }, ov: 'au_salvacion', aura: true, d: 'Aura: resistencias al fuego, rayo y frío.' });
  S(P, 2, 2, 'vigor', 'Vigor', 'Vigor', { t: 'pasiva', pas: true, st: { vel: 0.03 }, ov: 'au_vigor', aura: true, d: 'Aura: te mueves mucho más rápido.' });
  S(P, 2, 3, 'meditacion', 'Meditación', 'Meditation', { t: 'pasiva', pas: true, st: {}, manaRegen: 0.15, ov: 'au_meditacion', aura: true, req: ['vigor'], d: 'Aura: recuperas maná sin parar.' });
  S(P, 2, 3, 'oracion', 'Oración', 'Prayer', { t: 'pasiva', pas: true, st: { regen: 0.6 }, ov: 'au_oracion', aura: true, d: 'Aura: te curas poco a poco.' });
  S(P, 2, 5, 'salvacion', 'Salvación', 'Salvation', { t: 'pasiva', pas: true, st: { arm: 1, vida: 8, regen: 0.3 }, ov: 'au_salvacion', aura: true, req: ['resistencias', 'meditacion'], d: 'Aura: la protección total.' });

  // ═══ BÁRBARO ═══
  const B = 'd2_barbaro';
  S(B, 0, 1, 'golpe_doble', 'Golpe Doble', 'Double Swing', { t: 'tajo', c: '#e8d8c0', dano: 15, cd: 0.7, r: 78, golpes: 2, mana: 0, elem: 'fisico', sin: { frenesi: 0.03 }, d: 'Golpeas con las dos armas a la vez.' });
  S(B, 0, 2, 'salto_ataque', 'Salto de Ataque', 'Leap Attack', { t: 'embestida', c: '#ffe0a0', dano: 34, cd: 4, r: 240, aturde: 0.5, area: 60, mana: 4, req: ['golpe_doble'], elem: 'fisico', fxAl: 'fx2_grito', d: 'Saltas sobre los enemigos y aplastas al caer.' });
  S(B, 0, 3, 'frenesi', 'Frenesí', 'Frenzy', { t: 'tajo', c: '#ff8060', dano: 20, cd: 0.6, r: 80, golpes: 2, aceleraAlGolpear: 0.04, mana: 2, req: ['golpe_doble'], elem: 'fisico', ov: 'es_frenesi', d: 'Cada golpe te hace más rápido.' });
  S(B, 0, 4, 'berserk', 'Berserk', 'Berserk', { t: 'tajo', c: '#ff4040', dano: 48, cd: 1.8, r: 85, mana: 4, req: ['salto_ataque'], elem: 'magia', fxGolpe: 'es_berserk', d: 'Un golpe enloquecido que hace daño mágico.' });
  S(B, 0, 5, 'torbellino_d2', 'Torbellino', 'Whirlwind', { t: 'torbellino_d2', c: '#e8e8e8', dano: 30, cd: 5, r: 95, dur: 2.5, mas: { dur: 0.25 }, mana: 10, req: ['frenesi', 'berserk'], elem: 'fisico', ult: true, d: '★ Giras como un huracán de acero.' });
  S(B, 1, 1, 'maestria_arma', 'Maestría de Arma', 'Axe Mastery', { t: 'pasiva', pas: true, st: { dano: 0.04, crit: 0.01 }, d: 'Dominas tu arma: más daño y críticos.' });
  S(B, 1, 2, 'piel_hierro', 'Piel de Hierro', 'Iron Skin', { t: 'pasiva', pas: true, st: { arm: 1.2 }, d: 'Tu piel es dura como el hierro.' });
  S(B, 1, 3, 'velocidad_aum', 'Velocidad Aumentada', 'Increased Speed', { t: 'pasiva', pas: true, st: { vel: 0.035 }, req: ['piel_hierro'], d: 'Corres más rápido.' });
  S(B, 1, 3, 'concentrar', 'Maestría de Combate', 'Concentrate', { t: 'pasiva', pas: true, st: { dano: 0.035, hend: 0.03 }, req: ['maestria_arma'], d: 'Concentración: más daño y tus golpes alcanzan a los de al lado.' });
  S(B, 1, 5, 'resistencia_nat', 'Resistencia Natural', 'Natural Resistance', { t: 'pasiva', pas: true, st: { vida: 10, regen: 0.25 }, req: ['velocidad_aum'], d: 'Resistes todo: más vida y regeneración.' });
  S(B, 2, 1, 'aullido', 'Aullido', 'Howl', { t: 'nova', c: '#e0e0e0', dano: 6, cd: 7, r: 170, empujeN: 60, miedo: 1.5, mas: { r: 8 }, mana: 4, fx: 'fx2_grito', d: 'Un aullido aterrador que los hace huir.' });
  S(B, 2, 2, 'encontrar_objeto', 'Encontrar Objeto', 'Find Item', { t: 'pasiva', pas: true, st: { oro: 0.06, suerte: 0.02 }, d: 'Encuentras más oro y mejores premios.' });
  S(B, 2, 3, 'grito_guerra', 'Grito de Guerra', 'War Cry', { t: 'nova', c: '#ffe080', dano: 22, cd: 5, r: 150, aturde: 1.2, mas: { r: 6 }, mana: 7, req: ['aullido'], elem: 'fisico', sin: { aullido: 0.05, ordenes_batalla: 0.05 }, d: 'Un grito que daña y aturde a todos.' });
  S(B, 2, 4, 'ordenes_batalla', 'Órdenes de Batalla', 'Battle Orders', { t: 'buff', c: '#ffd060', cd: 30, dur: 20, st: { vida: 60, dano: 0.1 }, mas: { dur: 2 }, mana: 10, req: ['grito_guerra'], ult: true, ov: 'es_ordenes', d: '★ Grito de guerra: mucha más vida y daño.' });

  // ═══ DRUIDA ═══
  const Dr = 'd2_druida';
  S(Dr, 0, 1, 'fisura', 'Fisura', 'Eruption', { t: 'area', c: '#ff7030', dano: 16, cd: 1.6, r: 55, cant: 1, retraso: 0.25, quema: 0.6, mas: { cant: 0.2 }, mana: 2, elem: 'fuego', sin: { volcan_d2: 0.04, armagedon: 0.04 }, d: 'La tierra se abre y escupe fuego.' });
  S(Dr, 0, 1, 'armadura_ciclonica', 'Armadura Ciclónica', 'Cyclone Armor', { t: 'pasiva', pas: true, st: { arm: 0.7, vida: 4 }, ov: 'es_ciclon', d: 'Un ciclón te rodea y absorbe daño.' });
  S(Dr, 0, 3, 'tornado_d2', 'Tornado', 'Tornado', { t: 'tornado_d2', c: '#d0d0c0', dano: 26, cd: 3.5, r: 55, dur: 3, mas: { dur: 0.2 }, mana: 8, req: ['armadura_ciclonica'], elem: 'fisico', sin: { huracan: 0.05, armadura_ciclonica: 0.03 }, d: 'Tornados que arrasan todo a su paso.' });
  S(Dr, 0, 3, 'volcan_d2', 'Volcán', 'Volcano', { t: 'area', c: '#ff5010', dano: 36, cd: 4.5, r: 90, cant: 1, olas: 3, retraso: 0.4, quema: 1, mas: { olas: 0.3 }, mana: 11, req: ['fisura'], elem: 'fuego', sin: { fisura: 0.05 }, d: 'Un volcán brota y escupe rocas ardientes.' });
  S(Dr, 0, 5, 'huracan', 'Huracán', 'Hurricane', { t: 'aura2', c: '#d8e8ff', r: 150, pulsoAct: { dano: 14, lento: 0.4, elem: 'frio' }, mas: { r: 6 }, mana: 0, req: ['tornado_d2'], ov: 'es_ciclon', d: 'Una tormenta permanente gira a tu alrededor.' });
  S(Dr, 0, 5, 'armagedon', 'Armagedón', 'Armageddon', { t: 'area', c: '#ff8040', dano: 50, cd: 5, r: 70, cant: 2, olas: 4, retraso: 0.5, quema: 0.8, mas: { cant: 0.3 }, mana: 16, req: ['volcan_d2'], elem: 'fuego', sin: { fisura: 0.04, volcan_d2: 0.05 }, ult: true, d: '★ Una lluvia de meteoros a tu alrededor.' });
  S(Dr, 1, 1, 'licantropo', 'Licántropo', 'Shape Shifting', { t: 'pasiva', pas: true, st: { vida: 8, dano: 0.02 }, d: 'Tus formas animales son más fuertes y duraderas.' });
  S(Dr, 1, 2, 'forma_lobo', 'Forma de Lobo', 'Feral Rage', { t: 'pasiva', pas: true, st: { vel: 0.04, cd: 0.02 }, forma: 'd2_hombrelobo', req: ['licantropo'], d: 'Te conviertes en hombre lobo: rápido y feroz.' });
  S(Dr, 1, 2, 'forma_oso_d2', 'Forma de Oso', 'Maul', { t: 'pasiva', pas: true, st: { vida: 16, arm: 0.8, dano: 0.02 }, forma: 'd2_hombreoso', req: ['licantropo'], d: 'Te conviertes en hombre oso: enorme y durísimo.' });
  S(Dr, 1, 3, 'furia_dru', 'Furia', 'Fury', { t: 'tajo', c: '#ffd080', dano: 22, cd: 0.6, r: 82, golpes: 3, mana: 3, req: ['forma_lobo'], elem: 'fisico', sin: { forma_lobo: 0.04 }, ov: 'es_furia', d: 'Una serie de zarpazos furiosos.' });
  S(Dr, 1, 4, 'corazon_lobo', 'Corazón de Lobo', 'Heart of Wolverine', { t: 'invocar', cd: 20, cant: 1, inv: 'corazon', dur: 999, mana: 10, espiritu: true, req: ['licantropo'], d: 'Un espíritu que te da más daño y precisión a ti y a tus aliados.' });
  S(Dr, 2, 1, 'cuervos', 'Cuervos', 'Raven', { t: 'invocar', cd: 6, cant: 2, inv: 'cuervo_d2', dur: 30, mas: { cant: 0.5 }, mana: 4, d: 'Cuervos que picotean y ciegan.' });
  S(Dr, 2, 2, 'roble_sabio', 'Roble Sabio', 'Oak Sage', { t: 'pasiva', pas: true, st: { vida: 10, regen: 0.4 }, ov: 'es_roble', d: 'El espíritu del roble: mucha más vida.' });
  S(Dr, 2, 2, 'espiritu_lobo_d2', 'Espíritu de Lobo', 'Summon Spirit Wolf', { t: 'invocar', cd: 9, cant: 1, inv: 'lobo_d2', dur: 999, mas: { cant: 0.3 }, mana: 7, req: ['cuervos'], d: 'Lobos espirituales que corren contigo.' });
  S(Dr, 2, 3, 'lobos_terribles', 'Lobos Terribles', 'Summon Fenris', { t: 'invocar', cd: 11, cant: 1, inv: 'lobo_terrible', dur: 999, mas: { cant: 0.3 }, mana: 10, req: ['espiritu_lobo_d2'], d: 'Lobos enormes que se hacen más fuertes al comer cadáveres.' });
  S(Dr, 2, 4, 'maestria_invoc', 'Maestría de Invocación', 'Spirit of Barbs', { t: 'pasiva', pas: true, st: { espinas: 0.6 }, invoca: 0.1, d: 'Tus invocaciones son más fuertes y te protegen espinas.' });
  S(Dr, 2, 5, 'oso_pardo', 'Oso Pardo', 'Summon Grizzly', { t: 'invocar', cd: 20, cant: 1, inv: 'grizzly', dur: 999, mana: 15, req: ['lobos_terribles'], ult: true, d: '★ Un oso pardo descomunal.' });

  // ═══ ASESINA ═══
  const As = 'd2_asesina';
  S(As, 0, 1, 'puno_fuego', 'Puño de Fuego', 'Fists of Fire', { t: 'tajo', c: '#ff8040', dano: 16, cd: 0.65, r: 74, quema: 0.4, mana: 0, elem: 'fuego', fxGolpe: 'fx2_puno_fuego', sin: { golpe_fenix: 0.03 }, d: 'Puños envueltos en llamas.' });
  S(As, 0, 2, 'garras_trueno', 'Garras de Trueno', 'Claws of Thunder', { t: 'cadena', c: '#a0d0ff', dano: 24, cd: 1.2, r: 95, saltos: 2, mas: { saltos: 0.3 }, mana: 3, req: ['puno_fuego'], elem: 'rayo', fxGolpe: 'fx2_golpe_rayo', d: 'Golpes que sueltan rayos.' });
  S(As, 0, 3, 'patada_dragon', 'Patada del Dragón', 'Dragon Talon', { t: 'tajo', c: '#e0d0a0', dano: 28, cd: 0.9, r: 80, golpes: 2, empujeN: 30, mas: { golpes: 0.3 }, mana: 2, req: ['puno_fuego'], elem: 'fisico', d: 'Patadas que lanzan a los enemigos por el aire.' });
  S(As, 0, 5, 'golpe_fenix', 'Golpe del Fénix', 'Royal Strike', { t: 'nova', c: '#ffb040', dano: 50, cd: 3, r: 130, quema: 0.6, lento: 0.3, dur: 1.5, mas: { r: 6 }, mana: 10, req: ['garras_trueno', 'patada_dragon'], elem: 'fuego', sin: { puno_fuego: 0.05, garras_trueno: 0.04 }, ult: true, fx: 'fx2_fenix', d: '★ Fuego, rayo y hielo estallan a tu alrededor.' });
  S(As, 1, 1, 'maestria_garras', 'Maestría con Garras', 'Claw Mastery', { t: 'pasiva', pas: true, st: { dano: 0.035, crit: 0.012 }, d: 'Dominas las garras: más daño y críticos.' });
  S(As, 1, 2, 'rafaga_vel', 'Ráfaga de Velocidad', 'Quickness', { t: 'pasiva', pas: true, st: { vel: 0.035, cd: 0.015 }, ov: 'es_rafaga', d: 'Te mueves y atacas más rápido.' });
  S(As, 1, 3, 'bloqueo_armas', 'Bloqueo de Armas', 'Weapon Block', { t: 'pasiva', pas: true, st: { bloq: 0.03, eva: 0.01 }, req: ['maestria_garras'], d: 'Paras los golpes con tus garras.' });
  S(As, 1, 3, 'desvanecer', 'Desvanecer', 'Fade', { t: 'buff', c: '#a080c0', cd: 20, dur: 10, st: { arm: 3, eva: 0.15 }, mas: { dur: 1 }, mana: 8, req: ['rafaga_vel'], ov: 'es_desvanecer', d: 'Te desvaneces: resistes y esquivas mucho más.' });
  S(As, 1, 4, 'veneno_asn', 'Veneno', 'Venom', { t: 'pasiva', pas: true, st: { quemaP: 0.04 }, envenena: 0.35, req: ['bloqueo_armas'], d: 'Tus garras gotean veneno.' });
  S(As, 1, 5, 'maestro_sombras', 'Maestro de las Sombras', 'Shadow Master', { t: 'invocar', cd: 20, cant: 1, inv: 'maestro_sombras', dur: 999, mana: 14, req: ['desvanecer'], ult: true, d: '★ Tu sombra lucha a tu lado con tus mismas armas.' });
  S(As, 2, 1, 'estela_fuego', 'Estela de Fuego', 'Wake of Fire Sentry', { t: 'invocar', cd: 6, cant: 1, inv: 'estela_fuego', dur: 14, mas: { cant: 0.3 }, mana: 6, sin: { maestria_trampas: 0.06 }, d: 'Una trampa que lanza olas de fuego.' });
  S(As, 2, 3, 'maestria_trampas', 'Maestría de Trampas', 'Charged Bolt Sentry', { t: 'pasiva', pas: true, st: { cd: 0.01 }, trampas: 0.08, req: ['estela_fuego'], d: 'Tus trampas duran más y pegan mucho más fuerte.' });
  S(As, 2, 4, 'centinela_rayo', 'Centinela Relámpago', 'Lightning Sentry', { t: 'invocar', cd: 6, cant: 1, inv: 'centinela_rayo', dur: 14, mas: { cant: 0.35 }, mana: 9, req: ['estela_fuego'], sin: { maestria_trampas: 0.06 }, d: 'La trampa estrella: dispara rayos sin parar.' });
  S(As, 2, 5, 'centinela_muerte', 'Centinela de la Muerte', 'Death Sentry', { t: 'invocar', cd: 8, cant: 1, inv: 'centinela_muerte', dur: 12, mas: { cant: 0.3 }, mana: 12, req: ['centinela_rayo'], ult: true, sin: { maestria_trampas: 0.06 }, d: '★ Dispara rayos y hace estallar los cadáveres cercanos.' });
})();

// Invocaciones (sprites originales de Diablo II)
Object.assign(INVOC, {
  senuelo:          { n: 'Señuelo', vida: 120, dano: 8, vel: 0, cd: 1, r: 10, copia: true, fijo: true, provoca: true, filtro: 'saturate(.5) brightness(1.3)', alfa: 0.75 },
  valquiria:        { n: 'Valquiria', vida: 420, dano: 30, vel: 190, cd: 0.8, r: 13, look: 'd2_valquiria', habil: { cada: 5, r: 70, mult: 1.3, fx: 'fx2_chispa', enBlanco: true, anim: 'attack' } },
  esqueleto_d2:     { n: 'Esqueleto', vida: 70, dano: 11, vel: 170, cd: 0.9, r: 9, look: 'd2_esqueleto' },
  mago_esq:         { n: 'Mago Esquelético', vida: 50, dano: 12, vel: 150, cd: 1.1, r: 9, distancia: 260, proyC: '#c0e0ff', fx: 'm2_hielo', look: 'd2_mago_esq' },
  golem_barro:      { n: 'Gólem de Barro', vida: 380, dano: 18, vel: 130, cd: 1.1, r: 15, look: 'd2_golem_barro', provoca: true, lentoAlGolpe: 0.4 },
  golem_sangre:     { n: 'Gólem de Sangre', vida: 460, dano: 24, vel: 150, cd: 1, r: 15, look: 'd2_golem_sangre', provoca: true, roboVida: true },
  golem_hierro:     { n: 'Gólem de Hierro', vida: 620, dano: 30, vel: 140, cd: 1, r: 15, look: 'd2_golem_hierro', provoca: true, espinas: true },
  golem_fuego:      { n: 'Gólem de Fuego', vida: 700, dano: 40, vel: 150, cd: 1, r: 16, look: 'd2_golem_fuego', provoca: true, quemaAura: 16 },
  revivido:         { n: 'Revivido', vida: 1, dano: 1, vel: 170, cd: 0.9, r: 10, filtro: 'sepia(.6) hue-rotate(80deg) brightness(1.1)' },
  corazon:          { n: 'Corazón de Lobo', vida: 300, dano: 0, vel: 160, cd: 9, r: 10, look: 'd2_corazon', espiritu: true, auraDano: 0.15 },
  cuervo_d2:        { n: 'Cuervo', vida: 25, dano: 9, vel: 260, cd: 0.6, r: 7, look: 'd2_cuervo', vuela: true, ciega: 0.5 },
  lobo_d2:          { n: 'Lobo Espiritual', vida: 130, dano: 15, vel: 230, cd: 0.8, r: 11, look: 'd2_lobo', filtro: 'hue-rotate(170deg) saturate(1.4) brightness(1.2)' },
  lobo_terrible:    { n: 'Lobo Terrible', vida: 260, dano: 22, vel: 210, cd: 0.9, r: 13, look: 'd2_lobo', esc: 1.25, filtro: 'brightness(.75) saturate(1.2)', creceAlMatar: 0.04 },
  grizzly:          { n: 'Oso Pardo', vida: 900, dano: 50, vel: 160, cd: 1.1, r: 18, look: 'd2_grizzly', provoca: true },
  maestro_sombras:  { n: 'Maestro de las Sombras', vida: 380, dano: 30, vel: 210, cd: 0.6, r: 11, look: 'd2_asesina', filtro: 'brightness(.35) contrast(1.4)', alfa: 0.85, habil: { cada: 3.2, r: 90, mult: 1.6, fx: 'fx2_fenix', quema: 0.4, anim: 'attack' } },
  estela_fuego:     { n: 'Estela de Fuego', vida: 999, dano: 16, vel: 0, cd: 1.6, r: 9, distancia: 230, proyC: '#ff7020', fx: 'm2_bola_fuego', quema: 0.6, look: 'd2_estela', fijo: true, trampa: true, invulnerable: true, tam: 9, expl: 40 },
  hidra:            { n: 'Hidra', vida: 999, dano: 14, vel: 0, cd: 0.9, r: 10, distancia: 270, proyC: '#ff8030', fx: 'm2_bola_fuego', quema: 0.4, look: 'd2_hidra', fijo: true, invulnerable: true, tam: 6, expl: 26 },
  centinela_rayo:   { n: 'Centinela Relámpago', vida: 999, dano: 22, vel: 0, cd: 0.5, r: 9, distancia: 280, proyC: '#a0d0ff', fx: 'm2_rayo', look: 'd2_centinela', fijo: true, trampa: true, invulnerable: true },
  centinela_muerte: { n: 'Centinela de la Muerte', vida: 999, dano: 26, vel: 0, cd: 0.6, r: 9, distancia: 280, proyC: '#c0a0ff', fx: 'm2_centinela', look: 'd2_centinela', fijo: true, trampa: true, invulnerable: true, cadaveres: true, filtro: 'hue-rotate(220deg)' },
});

// Efectos originales: proyectil de cada habilidad, explosión de las áreas y novas, órbitas
Object.assign(FX_MISIL, {
  flecha_magica: 'm2_flecha', flecha_multiple: 'm2_flecha', flecha_guiada: 'm2_flecha', flecha_congelante: 'm2_flecha_hielo', flecha_inmolante: 'm2_flecha_fuego',
  rafaga: 'm2_flecha', jabalina_plaga: 'm2_jabalina', furia_rayos: 'm2_jabalina_rayo', bola_fuego_d2: 'm2_bola_fuego', saeta_hielo: 'm2_hielo', orbe_helado: 'm2_orbe',
  dientes: 'm2_daga', lanza_hueso: 'm2_lanza_hueso', espiritu_hueso: 'm2_espiritu_hueso',
});
Object.assign(FX_AREA, {
  muro_fuego: ['fx2_fuego_grande', 60], meteoro: ['fx2_meteoro', 60], tormenta: ['fx2_rayo_cielo', 40], ventisca_d2: ['fx2_ventisca_imp', 50],
  amplificar: ['fx2_zona_maldita', 70], debilitar: ['fx2_zona_maldita', 70], doncella: ['fx2_zona_maldita', 70], decrepitud: ['fx2_zona_maldita', 70],
  puno_cielos: ['fx2_rayo_cielo', 40], fisura: ['fx2_fisura', 45], volcan_d2: ['fx2_volcan', 50], armagedon: ['fx2_meteoro', 60],
});
Object.assign(FX_NOVA, {
  campo_estatico: ['fx2_estatico', 90], nova: ['fx2_nova', 90], nova_helada: ['fx2_nova_hielo', 90], nova_veneno: ['fx2_nova_veneno', 90],
  aullido: ['fx2_grito', 70], grito_guerra: ['fx2_grito', 70], golpe_fenix: ['fx2_fenix', 50],
});
Object.assign(FX_ORBITA, { martillo_bendito: 'm2_martillo' });
// Explosión al impactar el proyectil
const FX_EXPL_D2 = { bola_fuego_d2: 'fx2_fuego_expl', flecha_inmolante: 'fx2_flecha_expl', flecha_congelante: 'fx2_congelar', jabalina_plaga: 'm2_nube_veneno', orbe_helado: 'fx2_hielo_expl', espiritu_hueso: 'fx2_chispa' };

// ─── Las 7 clases en el roster (gratis, como héroes de Santuario) ───
const D2_PJ_DESC = {
  d2_amazona: ['Arquera de las Islas Skovos', 'Flechas, jabalinas de rayo y valquirias.', 120, 165, 2],
  d2_hechicera: ['Zann Esu', 'Fuego, rayo y hielo: la reina de la magia.', 95, 155, 1],
  d2_nigromante: ['Sacerdote de Rathma', 'Ejércitos de no muertos, huesos y maldiciones.', 105, 150, 1],
  d2_paladin: ['Caballero de Zakarum', 'Auras sagradas, martillos y el Puño de los Cielos.', 150, 150, 3],
  d2_barbaro: ['Guardián del Monte Arreat', 'Torbellino, gritos de guerra y piel de hierro.', 170, 155, 3],
  d2_druida: ['Druida de Scosglen', 'Volcanes, tornados, lobos y osos.', 135, 150, 2],
  d2_asesina: ['Viz-Jaq\'taar', 'Artes marciales, sombras y trampas.', 125, 165, 2],
};
for (const [id, c] of Object.entries(D2_CLASES)) {
  const [sub, d, vida, vel, arm] = D2_PJ_DESC[id];
  PJ[id] = { n: c.n, sub, raza: 'santuario', tipo: 'heroe', vida, vel, arm, kit: [c.inicio], look: id, d, d2: true };
}

// los modelos de Diablo II son más pequeños que los de Warcraft III: un poco más grandes en el juego
for (const k of Object.keys(SPRITES_META)) if (/^d2_/.test(k)) SPRITES_META[k].esc = /^d2_(cuervo)$/.test(k) ? 1.1 : 1.3;
