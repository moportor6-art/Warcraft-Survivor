'use strict';
// Cinemáticas de destino de StarCraft: sprites y voces originales en español, con los retratos animados
// de la consola del juego (los .smk de StarCraft hablan mientras suena su voz).
Object.assign(CINE_DUR, {sc_camp_p7m00pad: 16.5, sc_camp_p7m01uta: 11.8, sc_camp_t1b02tad: 12.7, sc_camp_tbm42ume: 4.2, sc_camp_tbm44ume: 4.5, sc_camp_tbm45uke: 3.9, sc_protoss_archon_parpss00: 5.4, sc_protoss_fenixd_ufdpss02: 2.3, sc_protoss_fenixd_ufdpss03: 2.8, sc_protoss_fenixz_ufepss00: 2.7, sc_protoss_fenixz_ufepss01: 2.4, sc_protoss_tassadar_utapss02: 2.8, sc_protoss_zeratul_uzepss02: 2.3, sc_protoss_zeratul_uzepss03: 3.1, sc_terran_duran_tdnpss01: 4.3, sc_terran_duran_tdnpss02: 2.4, sc_terran_duran_tdnpss08: 2.0, sc_terran_kerrigan_ukepss01: 3.8, sc_terran_kerrigan_ukewht00: 2.2, sc_terran_kerrigan_ukewht02: 2.3, sc_terran_raynorm_urayes00: 1.4, sc_terran_raynorv_urvpss03: 3.7, sc_terran_raynorv_urvwht00: 1.5, sc_zerg_zergduran_zdnpss08: 2.5, sc_zerg_zergkerri_ukipss03: 2.8, sc_zerg_zergkerri_ukiwht03: 1.6});

Object.assign(ESCENAS, {
  // ─── Raynor · Mar Sara: el Hyperion espera ───
  sc_raynor: { lugar: 'Mar Sara · Colonia de Backwater',
    actores: { yo: { x: -80, y: 20, ang: DER }, moto: { look: 'raynor_buitre', x: 70, y: 10, ang: IZQ, fijo: true },
      consejero: { look: 'consejero_t', n: 'Consejero del Hyperion', x: 0, y: -400, oculto: true } },
    pasos: [
      { esperar: 1.4, hacer: [['mover', 'yo', -30, 20]] },
      { d: 'yo', voz: 'sc_terran_raynorv_urvwht00', t: '¡Aquí Raynor!' },
      { d: 'consejero', voz: 'sc_camp_t1b02tad', t: 'Transmisión finalizada. He contactado al alguacil local, James Raynor. Raynor aceptó reunirse con su gente en el camino y escoltarlos a la nueva ubicación en los páramos.' },
      { d: 'yo', voz: 'sc_terran_raynorv_urvpss03', t: 'No debí haber salido de la cama esta mañana.', hacer: [['mirar', 'yo', 'moto']] },
    ] },
  sc_raynor_buitre: { de: 'sc_raynor',
    pasos: [
      { esperar: 1.3, hacer: [['mover', 'yo', 62, 12, 110]] },
      { esperar: 0.6, hacer: [['ocultar', 'moto'], ['look', 'yo', 'raynor_buitre', '#80c0ff'], ['mirar', 'yo', DER]] },
      { d: 'yo', voz: 'sc_terran_raynorm_urayes00', t: 'Suena divertido.' },
      { esperar: 1.4, hacer: [['mover', 'yo', 240, 12, 230]] },
    ] },

  // ─── Kerrigan · Tarsonis: abandonada por Mengsk ───
  sc_kerrigan: { lugar: 'Tarsonis · Nueva Gettysburg', oscuro: 0.2,
    actores: { yo: { x: 0, y: 20, ang: ABAJO }, mengsk: { look: 'mengsk', n: 'Arcturus Mengsk', x: 0, y: -500, oculto: true },
      z1: { look: 'z_zergling', x: -160, y: 60, ang: DER }, z2: { look: 'z_zergling', x: 170, y: 40, ang: IZQ }, z3: { look: 'z_hidra', x: 30, y: 170, ang: ARRIBA },
      z4: { look: 'z_zergling', x: -120, y: -90, ang: DER } },
    pasos: [
      { d: 'yo', voz: 'sc_terran_kerrigan_ukewht00', t: 'Teniente Kerrigan, a la orden.' },
      { d: 'mengsk', voz: 'sc_camp_tbm42ume', t: 'Ignoren esa orden. Nos vamos de aquí.' },
      { d: 'mengsk', voz: 'sc_camp_tbm44ume', t: 'Que todas las naves se preparen para salir de Tarsonis. Es una orden.' },
      { esperar: 1.4, hacer: [['mover', 'z1', -80, 50, 60], ['mover', 'z2', 90, 36, 60], ['mover', 'z3', 20, 100, 50], ['mover', 'z4', -70, -40, 60], ['mirar', 'yo', 'z1']] },
      { d: 'yo', voz: 'sc_camp_tbm45uke', t: 'Eh… chicos… ¿y la evacuación?', hacer: [['mirar', 'yo', ARRIBA]] },
      { d: 'yo', voz: 'sc_terran_kerrigan_ukewht02', t: 'Estoy esperando.' },
    ] },
  sc_kerrigan_fantasma: { de: 'sc_kerrigan',
    pasos: [
      { esperar: 0.5, hacer: [['mirar', 'yo', 'z1'], ['anim', 'yo', 'attack']], en: [[0.4, ['muerto', 'z1']]] },
      { esperar: 0.6, hacer: [['mirar', 'yo', 'z2'], ['anim', 'yo', 'attack']], en: [[0.4, ['muerto', 'z2']]] },
      { esperar: 0.6, hacer: [['mirar', 'yo', 'z3'], ['anim', 'yo', 'attack']], en: [[0.4, ['muerto', 'z3']]] },
      { esperar: 0.6, hacer: [['mirar', 'yo', 'z4'], ['anim', 'yo', 'attack']], en: [[0.4, ['muerto', 'z4']]] },
      { d: 'yo', voz: 'sc_terran_kerrigan_ukepss01', t: 'No hace falta ser telépata para saber en qué estás pensando.', hacer: [['mirar', 'yo', ABAJO]] },
    ] },
  sc_kerrigan_reina: { de: 'sc_kerrigan',
    pasos: [
      { esperar: 1.2, hacer: [['mover', 'z1', -30, 34, 50], ['mover', 'z2', 34, 30, 50], ['mover', 'z3', 4, 56, 40], ['mover', 'z4', -20, 0, 50]] },
      { esperar: 1.4, hacer: [['ocultar', 'yo'], ['fx', 'oscuro'], ['fx', 'anillo', '#c060ff']] },
      { esperar: 1.6, hacer: [['fx', 'destello', '#e0a0ff'], ['fx', 'sacudir'], ['look', 'yo', 'reina_espadas', '#c060ff'], ['mostrar', 'yo'], ['mover', 'z1', -110, 60, 80], ['mover', 'z2', 120, 50, 80], ['mover', 'z4', -90, -30, 80]] },
      { d: 'yo', voz: 'sc_zerg_zergkerri_ukiwht03', n: 'Kerrigan, la Reina de Espadas', t: 'Te escucho.' },
      { d: 'yo', voz: 'sc_zerg_zergkerri_ukipss03', n: 'Kerrigan, la Reina de Espadas', t: '¡Yo misma te mataré!', hacer: [['anim', 'yo', 'attack']] },
    ] },

  // ─── Fénix · Aiur, la defensa de Antioch ───
  sc_fenix: { lugar: 'Aiur · La defensa de Antioch',
    actores: { yo: { x: -40, y: 20, ang: DER }, z1: { look: 'z_zergling', x: 140, y: 0, ang: IZQ }, z2: { look: 'z_zergling', x: 170, y: 50, ang: IZQ }, z3: { look: 'z_hidra', x: 220, y: 20, ang: IZQ },
      p1: { look: 'sc_fanatico', x: -120, y: 60, ang: DER } },
    pasos: [
      { d: 'yo', voz: 'sc_protoss_fenixz_ufepss00', t: 'No temo a ningún enemigo…' },
      { d: 'yo', voz: 'sc_protoss_fenixz_ufepss01', t: '…porque el Khala es mi fuerza.', hacer: [['mover', 'yo', 90, 20, 140], ['mover', 'p1', 40, 60, 120]] },
      { esperar: 0.7, hacer: [['anim', 'yo', 'attack']], en: [[0.4, ['muerto', 'z1']]] },
      { esperar: 0.7, hacer: [['anim', 'yo', 'attack'], ['mover', 'z3', 140, 20, 70]], en: [[0.4, ['muerto', 'z2']]] },
      { esperar: 1.2, hacer: [['muerto', 'yo'], ['fx', 'sacudir'], ['fx', 'destello', '#ffe080']] },
    ] },
  sc_fenix_dragon: { de: 'sc_fenix',
    pasos: [
      { esperar: 1.6, hacer: [['fx', 'oscuro']] },
      { esperar: 1.2, hacer: [['vivo', 'yo'], ['look', 'yo', 'fenix_dragon', '#80d0ff'], ['fx', 'destello', '#c0e8ff'], ['mirar', 'yo', 'z3']] },
      { d: 'yo', voz: 'sc_protoss_fenixd_ufdpss02', n: 'Fénix, el Dragón', t: 'No le temo a la muerte…' },
      { d: 'yo', voz: 'sc_protoss_fenixd_ufdpss03', n: 'Fénix, el Dragón', t: '…porque nuestra fuerza es eterna.', hacer: [['anim', 'yo', 'attack']], en: [[0.8, ['muerto', 'z3']]] },
    ] },

  // ─── Tassadar · Aiur, el juicio del Cónclave ───
  sc_tassadar: { lugar: 'Aiur · El juicio de Tassadar', oscuro: 0.15,
    actores: { yo: { x: -40, y: 30, ang: DER }, zeratul: { look: 'zeratul', n: 'Zeratul', x: -120, y: 40, ang: DER }, aldaris: { look: 'aldaris', n: 'Aldaris', x: 140, y: 20, ang: IZQ } },
    pasos: [
      { d: 'aldaris', voz: 'sc_camp_p7m00pad', t: 'Ejecutor, tú y el traidor Tassadar tendrán que abandonar toda resistencia y someterse al juicio del Cónclave. Nos llevaremos al forajido a nuestra custodia y lidiaremos con él como ordena la ley del Khala.' },
      { d: 'yo', voz: 'sc_protoss_tassadar_utapss02', t: 'Yo fui Ejecutor mucho antes que tú.' },
      { d: 'zeratul', voz: 'sc_protoss_zeratul_uzepss02', t: '¡Haremos lo que se debe hacer!', hacer: [['mover', 'zeratul', -70, 34]] },
    ] },
  sc_tassadar_arconte: { de: 'sc_tassadar',
    pasos: [
      { esperar: 1.3, hacer: [['mover', 'yo', -40, 34, 60], ['mover', 'zeratul', -48, 34, 60]] },
      { esperar: 1.2, hacer: [['ocultar', 'zeratul'], ['fx', 'destello', '#ffffff'], ['fx', 'anillo', '#a0d0ff'], ['look', 'yo', 'tassadar_arconte', '#a0d0ff']] },
      { d: 'yo', voz: 'sc_protoss_archon_parpss00', n: 'El Arconte', t: 'Todo es tan diferente visto desde este lado.' },
    ] },
  sc_tassadar_tetrico: { de: 'sc_tassadar',
    pasos: [
      { esperar: 1.1, hacer: [['anim', 'yo', 'spell'], ['fx', 'anillo', '#c080ff'], ['fx', 'destello', '#c080ff']] },
      { d: 'zeratul', voz: 'sc_protoss_zeratul_uzepss03', t: 'Pero lo haremos por Aiur, no por ti.' },
      { d: 'yo', voz: 'sc_camp_p7m01uta', t: 'Regresa con tus amos, Aldaris, y escóndete con ellos en la oscuridad. Tus acciones nos dejarán en manos de los zerg.', hacer: [['mirar', 'yo', 'aldaris']] },
    ] },

  // ─── Stukov · Braxis: la traición de Duran ───
  sc_stukov: { lugar: 'Braxis · El emisor psiónico', oscuro: 0.2,
    actores: { yo: { x: 30, y: 20, ang: IZQ }, duran: { look: 'duran', n: 'Samir Duran', x: -90, y: 30, ang: DER } },
    pasos: [
      { d: 'duran', voz: 'sc_terran_duran_tdnpss01', t: 'Me gusta tu estilo, compañero…' },
      { d: 'duran', voz: 'sc_terran_duran_tdnpss02', t: '…pero no te pases de listo conmigo.' },
      { esperar: 0.9, hacer: [['anim', 'duran', 'attack']], en: [[0.5, ['muerto', 'yo'], ['fx', 'sacudir']]] },
      { esperar: 1.2, hacer: [['mover', 'duran', -220, 30, 90]] },
    ] },
  sc_stukov_inf: { de: 'sc_stukov',
    pasos: [
      { esperar: 1.5, hacer: [['fx', 'oscuro'], ['fx', 'anillo', '#80ff60', 'yo']] },
      { esperar: 1.2, hacer: [['vivo', 'yo'], ['look', 'yo', 'stukov_inf', '#80ff60'], ['fx', 'destello', '#a0ff80']] },
      { d: 'yo', n: 'Stukov Infestado', t: 'Duran… algo vive dentro de mí. Y quiere que te encuentre.' },
    ] },

  // ─── Duran · la máscara cae ───
  sc_duran: { lugar: 'Char · Las ruinas', oscuro: 0.25,
    actores: { yo: { x: 0, y: 20, ang: ABAJO } },
    pasos: [
      { d: 'yo', voz: 'sc_terran_duran_tdnpss08', t: '¿Hay algo que deba saber?' },
      { esperar: 1.0, hacer: [['anim', 'yo', 'spell'], ['fx', 'anillo', '#c080ff']] },
    ] },
  sc_duran_plagado: { de: 'sc_duran',
    pasos: [
      { esperar: 1.1, hacer: [['fx', 'destello', '#c080ff'], ['fx', 'sacudir'], ['look', 'yo', 'duran_plagado', '#c080ff']] },
      { d: 'yo', voz: 'sc_zerg_zergduran_zdnpss08', n: 'Duran Plagado', t: 'Hay algo que deberías saber: sirvo a un poder mucho más antiguo que Kerrigan.' },
    ] },
});
