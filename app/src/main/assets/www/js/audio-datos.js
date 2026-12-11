// Sonido de la interfaz (assets/audio). (0.23) La música, los efectos y las voces de Warcraft III se retiraron:
// los de StarCraft los añade starcraft-datos.js y los de Diablo II, diablo-audio-datos.js.
// La interfaz usa sonidos de los dos juegos que quedan (botón de StarCraft y santuarios de Diablo II).
const AUDIO_META = {
  musica: {},
  sfx: {
    clic: ['sc/misc_button.ogg'], pausa: ['sc/misc_button.ogg'],
    nivel: ['sfx/d2/templo_experience.ogg'], oro: ['sfx/d2/templo_exchange.ogg'], cofre: ['sfx/d2/templo_gemupgrade.ogg'], objeto: ['sfx/d2/templo_refill.ogg'],
    destino: ['sfx/d2/templo_holyshrine.ogg'], secreto: ['sfx/d2/templo_shrineofenirhs.ogg'], mision: ['sfx/d2/templo_skill.ogg'], aviso: ['sfx/d2/templo_warping.ogg'],
    golpe: ['sc/bullet_zbghit00.ogg'],
    // la fauna de los planetas de StarCraft (Rhynadon, Bengalas, Ragnasaurio, Kakaru, Ursadon, Scantid) cuando la tocas
    fauna: ['sc/misc_critters_bcrwht00.ogg', 'sc/misc_critters_jcrwht00.ogg', 'sc/misc_critters_lcrwht00.ogg', 'sc/misc_critters_pbwht01.ogg', 'sc/misc_critters_scwht01.ogg', 'sc/misc_critters_terwht01.ogg'],
  },
  hab: {}, voces: {}, muertes: {},
};
