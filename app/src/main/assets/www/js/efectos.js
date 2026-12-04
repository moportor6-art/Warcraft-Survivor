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
