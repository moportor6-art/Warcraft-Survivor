'use strict';
// Efectos originales de Warcraft III (sprites fx_*, m_*, o_*): qué proyectil lanza cada habilidad,
// qué efecto deja cada explosión o nova, y qué criatura gira en cada órbita. Si falta, se dibuja como antes.
const FX_MISIL = {
  flecha: 'm_flecha', flecha_forestal: 'm_flecha', arco_shandris: 'm_flecha', flecha_buscadora: 'm_flecha_fuego', flecha_penetrante: 'm_flecha_fuego',
  lanza_troll: 'm_lanza', rayo_oscuro: 'm_oscuro', lanza_veneno: 'm_veneno', martillo_justicia: 'm_martillo_tormenta', martillo_tormenta: 'm_martillo_tormenta',
  martillo_grifo: 'm_martillo', arcano: 'm_arcano', misil_hechicera: 'm_arcano', ojo_arcano: 'm_arcano', bola_fuego: 'm_fuego', bola_lava: 'm_lava',
  rayo: 'm_rayo', rayo_chaman: 'm_rayo', lanza_vudu: 'm_vudu', rayo_escarcha: 'm_escarcha', flecha_lunar: 'm_lunar', rayo_talon: 'm_talon',
  ataque_natural: 'm_natural', bola_caos: 'm_caos', golpe_sombra: 'm_hacha', flecha_naga: 'm_naga', flecha_bifurcada: 'm_flecha_fria', llave: 'm_hacha',
  espiral_muerte: 'm_espiral', bomba_acido: 'm_acido', rayo_banshee: 'm_banshee', telarana_disparo: 'm_cripta', lanza_wyvern: 'm_wyvern',
  guja_lunar: 'm_guja', rayo_sagrado: 'm_sagrado', fuego_vil_kj: 'm_vil',
};
// efecto al caer un área: [sprite, radio del efecto en el juego]
const FX_AREA = {
  ataque_llamas: ['fx_llamas', 80], llamas_viles: ['fx_llamas', 80], lluvia_fuego: ['fx_llamas', 80], tormenta_fuego: ['fx_llamas', 80], volcan: ['fx_llamas', 80],
  raices: ['fx_raices', 30], red: ['fx_raices', 30], telarana: ['fx_raices', 30], ventisca: ['fx_nova_hielo', 60], nova_escarcha: ['fx_nova_hielo', 60],
  ciclon: ['fx_nova_hielo', 60],
};
const FX_NOVA = {
  atronar: ['fx_atronar', 75], golpe_escudo: ['fx_atronar', 75], mofa: ['fx_atronar', 75], grito_garithos: ['fx_atronar', 75], explosion_arcana: ['fx_atronar', 75],
  pisoton: ['fx_pisoton', 75], balido: ['fx_pisoton', 75], grito_libertad: ['fx_pisoton', 75], explosion_vil: ['fx_pisoton', 75], nova_sombria: ['fx_pisoton', 75],
  resurreccion: ['fx_resurreccion', 40], luz_sagrada: ['fx_curar', 30], nova_sagrada: ['fx_curar', 30],
};
const FX_ORBITA = { buho: 'o_buho', halcon: 'o_halcon', langostas: 'o_langosta' };
// Pone un efecto animado (se reproduce entero en 'dur' segundos)
function fxSpr(look, x, y, esc, dur) {
  if (!ARTE.tieneSprite(look) || G.fx.length > 180) return;
  dur = dur || Math.min(1.6, Math.max(0.6, ARTE.duracion(look, 'stand') || 1));
  G.fx.push({ tipo: 'spr', look, x, y, esc: esc || 1, t: dur, dur, vel: (ARTE.duracion(look, 'stand') || dur) / dur });
}

// ── StarCraft: proyectiles y efectos originales (sprites scm_* y fx_*) ──
Object.assign(FX_MISIL, {
  granada_frag: 'scm_granada', hellfire: 'scm_misil', antimateria: 'scm_hks', disruptor: 'scm_dragon', glave: 'scm_glave', yamato: 'scm_yamato',
  fotones: 'scm_fotones', canon_neutrones: 'scm_neutron', onda_arconte: 'fx_psaexplo', espinas_aguja: 'scm_espora', rayo_psionico: 'scm_fotones',
  canon_arclite: 'scm_granada', laseres_ats: 'scm_misil', canones_gemelos: 'scm_gemini',
});
Object.assign(FX_AREA, {
  tormenta_psi: ['fx_tormenta', 125], juicio: ['fx_tormenta', 125], nuclear: ['fx_nuke', 190], bombardeo: ['fx_explo_l', 120], bloqueo: ['fx_emshit', 38],
  bengala: ['fx_flash', 42], ensnare: ['fx_ensnare', 94], red_disruptora: ['fx_red', 95], campo_estasis: ['fx_emshit', 38], vortice: ['fx_mael', 80],
});
Object.assign(FX_NOVA, {
  onda_psi: ['fx_emshit', 38], golpe_psi: ['fx_psaexplo', 50], explosion_infestada: ['fx_explo_x', 160], sacrificio: ['fx_explo_x', 160],
  curar_medico: ['fx_curar_sc', 48],
});
// Proyectiles de los enemigos de StarCraft
const FX_ENEMIGO = { z_hidra: 'scm_espora', z_muta: 'scm_glave', z_guardian: 'scm_acido', z_devorador: 'scm_puke', z_corruptor: 'scm_parasito', z_reina: 'scm_parasito',
  z_merodeador: 'scm_espora', t_buitre: 'scm_granada', t_goliat: 'scm_gemini', t_tanque: 'scm_granada', t_espectro: 'scm_misil', t_valkiria: 'scm_halo', t_crucero: 'scm_misil',
  p_dragon: 'scm_dragon', p_explorador: 'scm_fotones', p_reaver: 'scm_granada', p_corsario: 'scm_neutron', p_arbitro: 'scm_fotones', p_templario: 'scm_fotones', p_arconte: 'fx_psaexplo' };

// ═══ (0.13.1) Auditoría de ataques: cada uno con su gráfico original ═══
// StarCraft: las armas que en el original no lanzan proyectil (aparecen sobre el blanco, weapons.dat «aparece en el objetivo»)
// se resuelven al instante con su impacto real: Marine (tspark), Fantasma (ecaHit), Hidralisco (zspark), Arconte (emsHit + su rayo),
// Explorador (pspark), Corsario (PcsSplsh), Crucero y Espectro (sus láseres). En Warcraft, el Fusilero (RifleImpact).
const IMPACTO_YA = {
  gauss: ['fx_tspark', 0.9], gauss_raynor: ['fx_tspark', 1], c10: ['fx_ecahit', 1], espinas_aguja: ['fx_zspark', 1], onda_arconte: ['fx_emshit', 1.2, 'Lightning'],
  fotones: ['fx_pspark', 1], rayo_psionico: ['fx_psaexplo', 0.8], canon_neutrones: ['scm_neutron', 1], laser_rafaga: ['scm_laser_w', 0.7], laseres_ats: ['scm_laser', 0.8],
  fusil: ['fx_rifle', 1],
};
for (const k of Object.keys(IMPACTO_YA)) delete FX_MISIL[k];
// proyectiles que faltaban (y su impacto al chocar)
Object.assign(FX_MISIL, { misiles_gemini: 'scm_gemini', cohetes_halo: 'scm_halo', espora_acida: 'scm_acido', esporas_dev: 'scm_puke', rayo_arbitro: 'scm_dragon', escarabajo: 'sc_scarab' });
const IMPACTO_PROY = { escarabajo: 'fx_explo_s', cohetes_halo: 'fx_explo_s', esporas_dev: 'fx_zdvhit', espora_acida: 'fx_sporehit', canon_arclite: 'fx_explo_s', granada_frag: 'fx_explo_s',
  misiles_gemini: 'fx_explo_s', hellfire: 'fx_explo_s', antimateria: 'fx_hkexplo', disruptor: 'fx_esfhit', rayo_arbitro: 'fx_esfhit', glave: 'fx_sporehit', yamato: 'fx_yamato' };
// áreas, novas y curas de Warcraft III que se veían como círculos de color
Object.assign(FX_AREA, {
  granada: ['fx_mortero', 60], maldicion: ['fx_maldicion', 30], maldicion_banshee: ['fx_maldicion', 30], destierro: ['fx_destierro', 25], maleficio: ['fx_polimorfia', 30],
  sueno: ['fx_sueno', 15], silencio: ['fx_silencio', 60], lluvia_estrellas: ['fx_estrellas', 50], nube_ebria: ['fx_ebrio', 12], estampida: ['fx_estampida', 40],
  cohetes: ['fx_cohete', 50], ralentizar: ['fx_ralentizar', 30], polimorfia_h: ['fx_polimorfia', 30], fuego_feerico: ['fx_feerico', 25],
  // StarCraft
  irradiar: ['fx_irradiar', 40], maelstrom: ['fx_maelhit', 50], parasito: ['fx_sporehit', 30], plaga: ['fx_zdvhit', 40],
});
Object.assign(FX_NOVA, {
  abolir_magia: ['fx_disipar', 45], tele_masivo: ['fx_teleporte', 60], lamento: ['fx_aullido', 110], aullido_terror: ['fx_aullido', 110],
  abanico: ['fx_abanico', 200], abanico_sombras: ['fx_abanico', 200],
  // curas
  ola_curativa: ['fx_ola_curativa', 30], rejuvenecer: ['fx_rejuvenecer', 30], tranquilidad: ['fx_tranquilidad', 30], ritual_oscuro: ['fx_ritual', 40],
  sanar: ['fx_curar', 30], niebla_curativa: ['fx_niebla', 40],
});
// cadenas: textura del rayo original (LightningData.slk) y efecto sobre cada blanco
const RAYO_TEX = { cadena_relampagos: 'Lightning', dedo_muerte: 'LightningRed', quemadura_mana: 'ManaBurnBeam', quemar_alma: 'DrainLightning', sifon: 'DrainManaLightning',
  golpe_cargado: 'Lightning', rayo_cadena: 'Lightning', garras_trueno: 'Lightning', energia_tetrica: null, consumir: null, retroalimentacion: null };
const FX_CADENA = { cadena_relampagos: 'fx_rayo_golpe', dedo_muerte: 'fx_rayo_golpe', quemadura_mana: 'fx_quemadura', quemar_alma: 'fx_quemar_alma', sifon: 'fx_quemadura',
  consumir: 'fx_consume', retroalimentacion: 'fx_retro', energia_tetrica: 'fx_emp' };
// ondas que avanzan (Onda de Choque, Enjambre Carroñero, Aliento de Fuego, Empalar, Golpe del Destructor; Lanzallamas y Púas de StarCraft)
const FX_ONDA = { onda_choque: ['m_onda', 0.8], enjambre_carronero: ['m_enjambre', 0.6], aliento_fuego: ['m_aliento', 0.7], golpe_destructor: ['m_onda', 1],
  empalar: ['fx_empalar', 0.5, true], lanzallamas: ['fx_llama', 1, true], puas_subterraneas: ['scm_espina', 1, true] };
// auras permanentes y definitivas a los pies del héroe
const FX_AURA = { escudo_relampago: 'fx_escudo_rayo', terremoto: 'fx_terremoto', muerte_descomposicion: 'fx_muerte_desc', nube_enfermedad: 'fx_nube_enf', aura_profanacion: 'fx_aura_profana' };
// proyectiles de los enemigos de Warcraft III (Missileart de cada unidad en UnitFunc.txt)
Object.assign(FX_ENEMIGO, {
  gnoll_arq: 'm_flecha', necromante_en: 'm_oscuro', arana: 'm_cripta', satiro_br: 'm_negro', centauro: 'm_flecha', wyrm: 'm_wyrm', apocaliptico: 'm_caos',
  arpia_bruja: 'm_rayo', troll_bosque: 'm_hacha', troll_sacerdote: 'm_fuego', naga_sirena: 'm_oscuro', draco_presa: 'm_snap', mago_kirin: 'm_sagrado',
  elemental_mar: 'm_mar', dragonet_verde: 'm_dragon_verde', dragonet_rojo: 'm_fuego', dracoide_azul: 'm_escarcha', dragon_verde: 'm_dragon_verde',
});
