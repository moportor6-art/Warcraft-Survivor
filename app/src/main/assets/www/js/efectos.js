'use strict';
// Efectos originales de StarCraft (sprites scm_* y fx_*) y de Diablo II (m2_*, los añade diablo-clases.js):
// qué proyectil lanza cada habilidad, qué efecto deja cada explosión o nova, y qué criatura gira en cada órbita.
// Si falta, se dibuja como antes. (0.23) Los efectos de Warcraft III se retiraron.
const FX_MISIL = {};
// efecto al caer un área: [sprite, radio del efecto en el juego]
const FX_AREA = {};
const FX_NOVA = {};
const FX_ORBITA = {};
// (0.24) golpe cuerpo a cuerpo con su efecto original (Ragnarok): [sprite, escala]
const FX_GOLPE = {};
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
// Explorador (pspark), Corsario (PcsSplsh), Crucero y Espectro (sus láseres).
const IMPACTO_YA = {
  gauss: ['fx_tspark', 0.9], gauss_raynor: ['fx_tspark', 1], c10: ['fx_ecahit', 1], espinas_aguja: ['fx_zspark', 1], onda_arconte: ['fx_emshit', 1.2, true],
  fotones: ['fx_pspark', 1], rayo_psionico: ['fx_psaexplo', 0.8], canon_neutrones: ['scm_neutron', 1], laser_rafaga: ['scm_laser_w', 0.7], laseres_ats: ['scm_laser', 0.8],
};
for (const k of Object.keys(IMPACTO_YA)) delete FX_MISIL[k];
// proyectiles que faltaban (y su impacto al chocar)
Object.assign(FX_MISIL, { misiles_gemini: 'scm_gemini', cohetes_halo: 'scm_halo', espora_acida: 'scm_acido', esporas_dev: 'scm_puke', rayo_arbitro: 'scm_dragon', escarabajo: 'sc_scarab' });
const IMPACTO_PROY = { escarabajo: 'fx_explo_s', cohetes_halo: 'fx_explo_s', esporas_dev: 'fx_zdvhit', espora_acida: 'fx_sporehit', canon_arclite: 'fx_explo_s', granada_frag: 'fx_explo_s',
  misiles_gemini: 'fx_explo_s', hellfire: 'fx_explo_s', antimateria: 'fx_hkexplo', disruptor: 'fx_esfhit', rayo_arbitro: 'fx_esfhit', glave: 'fx_sporehit', yamato: 'fx_yamato' };
Object.assign(FX_AREA, { irradiar: ['fx_irradiar', 40], maelstrom: ['fx_maelhit', 50], parasito: ['fx_sporehit', 30], plaga: ['fx_zdvhit', 40] });
// cadenas: null = sin rayo dibujado (solo el efecto sobre cada blanco); si no está, rayo de color
const RAYO_TEX = { energia_tetrica: null, consumir: null, retroalimentacion: null };
const FX_CADENA = { consumir: 'fx_consume', retroalimentacion: 'fx_retro', energia_tetrica: 'fx_emp' };
// ondas que avanzan (Lanzallamas y Púas de StarCraft)
const FX_ONDA = { lanzallamas: ['fx_llama', 1, true], puas_subterraneas: ['scm_espina', 1, true] };
// auras permanentes y definitivas a los pies del héroe
const FX_AURA = {};
