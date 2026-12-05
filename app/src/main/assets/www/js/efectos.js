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
