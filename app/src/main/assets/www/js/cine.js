'use strict';
// Cinemáticas de destino: escenas con los modelos originales y los diálogos en español de Warcraft III.
// Se juegan sobre el mapa de la partida, con las barras negras de las cinemáticas del juego.
// Tocar la pantalla pasa a la siguiente frase; «Saltar» termina la escena.
//
// Cada escena: actores (posición respecto al héroe; 'yo' es el héroe) y pasos en orden.
//   { d: actor, voz: archivo, t: texto | [[segundo, texto | {n, t}], …], en: [[segundo, acción…]], hacer: [acción…] }
//   { esperar: segundos, hacer: [acción…], en: […] }
// Acciones: ['mover', a, x, y, vel?] · ['mirar', a, otro | ángulo] · ['anim', a, tipo] · ['muerto', a] · ['vivo', a]
//           ['look', a, look, color] · ['mostrar', a] · ['ocultar', a] · ['fx', 'destello' | 'sacudir' | 'oscuro' | 'anillo', color?, a?]
const DER = 0, IZQ = Math.PI, ABAJO = Math.PI / 2, ARRIBA = -Math.PI / 2;
// duración de cada audio (segundos): sirve si el sonido está apagado
const CINE_DUR = { A05Illidan49: 7.7, A05Illidan51: 11.7, A05Illidan53: 6.7, A05Kael50: 3.4, A05Kael52: 7.0, ArthasPissed2: 2.5, EvilArthasPissed1: 2.7, EvilArthasYes2: 2.2,
  H09Arthas14: 5.1, H09Muradin15: 24.1, H09Muradin17: 6.6, L01Sylvanas48: 8.1, L01Sylvanas56: 9.4, N06Furion23: 3.2, N06Furion27: 11.9, N06Illidan15: 13.5, N06Illidan16: 3.5,
  N06Illidan17: 5.7, N06Illidan24: 4.2, N06Illidan28: 3.5, N06Tyrande25: 4.0, O05Grom23: 8.1, O05Grom25: 11.0, O05Grom26: 12.9, O05Grom40: 3.0, O05Grom42: 4.4,
  O05Mannoroth39: 6.2, O05Mannoroth41: 15.2, O05Mannoroth43: 23.9, O05WarsongOrc24: 7.0, O05WitchDoctor22: 6.8, OrcEd_a: 20.3, OrcEd_b: 33.2, OrcEd_c: 12.5,
  OutroX_a: 9.4, OutroX_b: 5.6, U04AArthas19: 4.0, U04AArthas22: 5.7, U04ASylvanas20: 3.9, U04ASylvanas21: 5.0, U04ASylvanas23: 2.9, U05AArthas30: 4.5, U05AKelThuzad31: 6.5,
  N06Medivh38: 3.8, N06Medivh39: 5.6, N06Medivh40: 4.4, N06Medivh42: 16.1, T01Medivh63_a: 9.8 };

const ESCENAS = {
  // ─── Arthas · Rasganorte, ante Frostmourne (Human09) ───
  arthas: { lugar: 'Rasganorte · La cámara de Frostmourne',
    actores: { yo: { x: -150, y: 18, ang: DER }, muradin: { look: 'muradin', n: 'Muradin', x: -200, y: 40, ang: DER },
      espada: { look: 'frostmourne', x: 85, y: -6, ang: ABAJO, esc: 1.3, fijo: true } },
    pasos: [
      { esperar: 1.8, hacer: [['mover', 'yo', -30, 18], ['mover', 'muradin', -92, 40]] },
      { d: 'yo', voz: 'H09Arthas14', t: 'He aquí nuestra salvación, Muradin: Frostmourne.' },
      { d: 'muradin', voz: 'H09Muradin15', hacer: [['mirar', 'yo', 'muradin']], t: [[0, 'Espera, muchacho. En el altar hay una inscripción; es una advertencia. Dice:'],
        [6.3, '«Quienquiera que tome esta hoja empuñará un poder eterno.'], [11, 'Tal y como la hoja desgarra la carne, así el poder marcará el espíritu».'],
        [18.9, 'Tendría que haberlo sabido... ¡La espada está maldita! ¡Vayámonos de aquí!']] },
    ] },
  arthas_luz: { de: 'arthas',
    pasos: [
      { d: 'muradin', voz: 'H09Muradin17', t: 'Déjalo estar, Arthas. Olvida este asunto y lleva a tus hombres a casa.' },
      { esperar: 1.2, hacer: [['mirar', 'yo', IZQ], ['anim', 'yo', 'spell']] },
      { d: 'yo', voz: 'ArthasPissed2', t: 'Honraré a mi padre y a mi reino.', hacer: [['look', 'yo', 'arthas_supremo', '#ffe27a']] },
      { esperar: 1.4, hacer: [['mover', 'yo', -170, 30], ['mover', 'muradin', -230, 46]] },
    ] },
  arthas_muerte: { de: 'arthas',
    pasos: [
      { esperar: 1.4, hacer: [['mirar', 'yo', 'espada'], ['mover', 'yo', 48, 8]] },
      { esperar: 1.1, hacer: [['anim', 'yo', 'spell']] },
      { esperar: 2.6, hacer: [['anim', 'espada', 'death'], ['fx', 'destello', '#cdf3ff'], ['fx', 'sacudir'], ['muerto', 'muradin'], ['look', 'yo', 'arthas_dk', '#8fdcff']] },
      { d: 'yo', voz: 'EvilArthasPissed1', t: 'Fui un estúpido confiando en la Luz.', hacer: [['mirar', 'yo', 'muradin']] },
      { d: 'yo', voz: 'EvilArthasYes2', t: 'Frostmourne está hambrienta.', hacer: [['mirar', 'yo', ABAJO], ['anim', 'yo', 'attack']] },
    ] },
  // El Rey Exánime: Arthas llega al Trono Helado (final de The Frozen Throne)
  arthas_rey: { lugar: 'Corona de Hielo · El Trono Helado', oscuro: 0.35,
    actores: { yo: { x: 0, y: 70, ang: ARRIBA }, rey: { look: 'rey_exanime', n: 'El Rey Exánime', x: 0, y: -40, ang: ABAJO, oculto: true, alfa: 0.55 } },
    pasos: [
      { esperar: 1.6, hacer: [['mover', 'yo', 0, 20]] },
      { d: 'rey', voz: 'OutroX_a', hacer: [['mostrar', 'rey'], ['fx', 'anillo', '#8fdcff', 'rey']], t: [[0.3, '¡Devolved la espada!'], [4.4, '¡Completad el círculo!']] },
      { esperar: 1.4, hacer: [['anim', 'yo', 'spell'], ['fx', 'sacudir']] },
      { esperar: 1.8, hacer: [['mover', 'yo', 0, -34, 60]] },
      { esperar: 0.8, hacer: [['ocultar', 'yo'], ['fx', 'destello', '#bfeaff'], ['fx', 'anillo', '#8fdcff', 'rey'], ['look', 'rey', 'rey_exanime', '#8fdcff']] },
      { d: 'rey', voz: 'OutroX_b', n: 'Arthas, el Rey Exánime', t: [[0.4, '¡Ahora somos uno solo!']] },
      { esperar: 2, hacer: [['look', 'yo', 'arthas_rey', '#8fdcff'], ['mostrar', 'yo'], ['mover', 'yo', 0, 34, 55]] },
    ] },

  // ─── Grom · Vallefresno, el foso de la sangre de Mannoroth (Orc05) ───
  grom: { lugar: 'Vallefresno · La fuente de las aguas oscuras',
    actores: { yo: { x: -160, y: 14, ang: DER }, brujo: { look: 'medico_brujo', n: 'Médico Brujo', x: -200, y: 62, ang: DER }, orco: { look: 'grunt', n: 'Orco Grito de Guerra', x: -240, y: -14, ang: DER },
      fuente: { look: 'fuente_sangre', x: 95, y: -12, ang: ABAJO, fijo: true, esc: 0.8 },
      mannoroth: { look: 'mannoroth', n: 'Mannoroth', x: 175, y: -40, ang: IZQ, oculto: true, esc: 1.25 } },
    pasos: [
      { esperar: 1.9, hacer: [['mover', 'yo', -30, 14], ['mover', 'brujo', -70, 60], ['mover', 'orco', -110, -12]] },
      { d: 'brujo', voz: 'O05WitchDoctor22', t: 'De la fuente emana un gran poder, pero huelo el hedor de una maldición demoníaca en ella.' },
      { d: 'yo', voz: 'O05Grom23', t: 'Yo... ya estoy maldito. Si tengo que beber de esta agua para derrotar a Cenarius... lo haré.' },
      { d: 'orco', voz: 'O05WarsongOrc24', hacer: [['mirar', 'yo', 'orco']], t: '¡No! Eso se opone a todo lo que nos ha enseñado el jefe. ¡No podemos permitir que la furia nos venza de nuevo!' },
    ] },
  grom_beber: { de: 'grom',
    pasos: [
      { d: 'yo', voz: 'O05Grom25', t: [[0, '¡No, guerrero! Tenemos que acogerla como jamás lo hemos hecho.'], [5.4, 'Tenemos que convertirnos en los objetos de destrucción que estábamos destinados a ser.']] },
      { esperar: 1.3, hacer: [['mover', 'yo', 42, 6]] },
      { d: 'yo', voz: 'O05Grom26', hacer: [['mirar', 'yo', 'fuente'], ['anim', 'yo', 'spell']], en: [[2.2, ['look', 'yo', 'grom_sangre', '#ff3a1a'], ['mirar', 'yo', 'orco']]],
        t: [[0, '¡Sí! ¡Siento de nuevo el poder!'], [4.2, '¡Adelante, mis guerreros! ¡Bebed de las aguas oscuras'], [8.9, 'y os sentiréis renacer!']] },
      { esperar: 1.3, hacer: [['mostrar', 'mannoroth'], ['fx', 'destello', '#ff4a20'], ['fx', 'sacudir'], ['fx', 'anillo', '#ff4a20', 'mannoroth']] },
      { d: 'mannoroth', voz: 'O05Mannoroth39', t: 'Hola de nuevo, Grommash.', hacer: [['mirar', 'yo', 'mannoroth']] },
      { d: 'yo', voz: 'O05Grom40', t: '¡Mannoroth! ¡No... es posible!' },
      { d: 'mannoroth', voz: 'O05Mannoroth41', t: [[0, 'He venido a llevaros a ti y a tus hermanos de vuelta al redil.'], [6.4, 'Aunque vosotros, los orcos, le fallasteis antes a la Legión de Fuego,'], [12, 'nos serviréis una vez más.']] },
      { d: 'yo', voz: 'O05Grom42', t: '¡No! ¡Somos... libres!' },
      { d: 'mannoroth', voz: 'O05Mannoroth43', t: [[2.3, 'Estúpida y patética criatura. Yo soy la ira de tu corazón. Yo soy la furia de tus pensamientos.'],
        [13.9, 'Solo yo os di el poder de traer el caos a este mundo. ¡Y eso es lo que haréis, por el vacío infinito!']] },
    ] },
  // Redención: Grom mata a Mannoroth (final de la campaña orca)
  grom_redencion: { lugar: 'El cañón de Vallefresno',
    actores: { yo: { x: -70, y: 16, ang: DER }, thrall: { look: 'thrall', n: 'Thrall', x: -150, y: 46, ang: DER },
      mannoroth: { look: 'mannoroth', n: 'Mannoroth', x: 95, y: -24, ang: IZQ, esc: 1.25 } },
    pasos: [
      { d: 'mannoroth', voz: 'OrcEd_c', t: [[0.2, 'Su sangre es mía, como todo lo vuestro, raza de malnacidos.']] },
      { d: 'mannoroth', voz: 'OrcEd_a', t: [[0, 'El chico creía que podrías ser salvado, pero no sabía lo que hay en el fondo de tu alma.'], [10.6, 'En tu corazón, ya lo sabes... somos iguales.'], [16.9, { n: 'Grom', a: 'yo', t: '¡Noooo!' }]],
        en: [[16.9, ['mover', 'yo', 52, -10, 330]], [17.7, ['anim', 'yo', 'attack']], [18.3, ['muerto', 'mannoroth'], ['fx', 'destello', '#ff7a30'], ['fx', 'sacudir'], ['fx', 'anillo', '#ff7a30', 'mannoroth']]] },
      { esperar: 1.2, hacer: [['mover', 'thrall', -20, 30]] },
      { d: 'yo', voz: 'OrcEd_b', hacer: [['mirar', 'yo', 'thrall'], ['mirar', 'thrall', 'yo']],
        t: [[1.9, 'Thrall... La bruma de la sangre se ha levantado.'], [7.2, 'El cuerpo se enfría; el fuego del demonio se ha quemado en mis venas.'], [17.4, 'Me he... liberado.'], [26.5, { n: 'Thrall', a: 'thrall', t: 'No, viejo amigo. Nos has liberado a todos.' }]],
        en: [[17.4, ['look', 'yo', 'grom', '#ffffff']]] },
    ] },

  // ─── Illidan · Frondavil, el Cráneo de Gul'dan (NightElf06) ───
  illidan: { lugar: 'Frondavil · El Cráneo de Gul\'dan',
    actores: { yo: { x: -150, y: 14, ang: DER }, craneo: { img: 'assets/cine/craneo.webp', x: 62, y: -4, brillo: '#7dff4a' },
      furion: { look: 'malfurion', n: 'Furion', x: -250, y: 34, ang: DER, oculto: true }, tyrande: { look: 'tyrande', n: 'Tyrande', x: -270, y: -10, ang: DER, oculto: true } },
    pasos: [
      { esperar: 1.7, hacer: [['mover', 'yo', -25, 10]] },
      { d: 'yo', voz: 'N06Illidan15', t: [[0, 'Ahora, por lo menos, los demonios no seguirán corrompiendo los bosques.'], [5.4, 'Pero si destruyo la calavera y reclamo sus poderes como míos...'], [10, '...seré más fuerte que cualquiera de los tenientes de Archimonde.']] },
    ] },
  illidan_craneo: { de: 'illidan',
    pasos: [
      { d: 'yo', voz: 'N06Illidan16', t: 'Sí... el poder debería ser mío.', hacer: [['mover', 'yo', 30, 6]] },
      { esperar: 1.8, hacer: [['anim', 'yo', 'spell'], ['ocultar', 'craneo'], ['fx', 'destello', '#7dff4a'], ['fx', 'sacudir'], ['look', 'yo', 'illidan_demonio', '#7dff4a']] },
      { d: 'yo', voz: 'N06Illidan17', t: '¡Ja, ja, ja! ¡Ahora estoy completo!', hacer: [['mirar', 'yo', ABAJO]] },
      { esperar: 1.4, hacer: [['mostrar', 'furion'], ['mostrar', 'tyrande'], ['mover', 'furion', -80, 30], ['mover', 'tyrande', -110, -8]] },
      { d: 'furion', voz: 'N06Furion23', t: '¡Demonio insensato! ¿Qué has hecho con mi hermano?', hacer: [['mirar', 'yo', 'furion']] },
      { d: 'yo', voz: 'N06Illidan24', t: 'Soy yo, Furion. Me he convertido en esto.' },
      { d: 'tyrande', voz: 'N06Tyrande25', t: '¡No! Illidan, ¿cómo has podido?' },
      { d: 'furion', voz: 'N06Furion27', t: [[0, '¿A costa de tu alma? ¡Tú no eres mi hermano!'], [6.3, '¡Fuera de este lugar, y no vuelvas a poner los pies en nuestras tierras jamás!']] },
      { d: 'yo', voz: 'N06Illidan28', t: 'Así será... hermano.', en: [[2.4, ['mover', 'yo', 170, -20]]] },
    ] },

  // ─── Kael'thas · Terrallende, el pacto con Illidan (interludio de Human05x) ───
  kael: { lugar: 'Terrallende · Ante Illidan',
    actores: { yo: { x: -170, y: 18, ang: DER }, illidan: { look: 'illidan_demonio', n: 'Illidan', x: 70, y: -4, ang: IZQ }, vashj: { look: 'vashj', n: 'Lady Vashj', x: 120, y: 42, ang: IZQ } },
    pasos: [
      { esperar: 1.9, hacer: [['mover', 'yo', -40, 14]] },
      { d: 'illidan', voz: 'A05Illidan49', t: 'Has hecho bien en venir a mí, Kael. Comparto el dolor de tu adicción, tu sed de magia.' },
      { d: 'yo', voz: 'A05Kael50', t: '¿Podéis ayudarnos, lord Illidan? ¿Podéis curarnos?' },
      { d: 'illidan', voz: 'A05Illidan51', t: [[0, 'No hay cura alguna, joven, pero hay formas de saciar esa sed.'], [6.7, 'Sígueme y concederé a tu gente más magia de la que puedan imaginar.']] },
    ] },
  kael_vil: { de: 'kael',
    pasos: [
      { d: 'yo', voz: 'A05Kael52', t: 'Así sea. Lord Illidan, mis compañeros y yo nos ponemos humildemente a vuestro servicio.' },
      { d: 'illidan', voz: 'A05Illidan53', t: 'Levántate, joven Kael. Serás mi mano derecha y el precursor de mi cólera.', hacer: [['anim', 'illidan', 'spell']],
        en: [[1.2, ['look', 'yo', 'kael_vil', '#7dff4a']]] },
    ] },

  // ─── Kel'Thuzad · Quel'Thalas, el Pozo del Sol (Undead05) ───
  kelthuzad: { lugar: 'Quel\'Thalas · El Pozo del Sol',
    actores: { yo: { x: 0, y: 26, ang: ARRIBA, muerto: true }, pozo: { look: 'pozo_sol', x: 0, y: -40, ang: ABAJO, fijo: true }, arthas: { look: 'arthas_dk', n: 'Arthas', x: -160, y: 40, ang: DER } },
    pasos: [
      { esperar: 1.6, hacer: [['mover', 'arthas', -70, 34]] },
      { d: 'arthas', voz: 'U05AArthas30', t: '¡Levántate, Kel\'Thuzad, y sirve al Rey Lich una vez más!', hacer: [['anim', 'arthas', 'spell']] },
      { esperar: 1.5, hacer: [['fx', 'destello', '#8fdcff'], ['fx', 'anillo', '#8fdcff', 'yo'], ['look', 'yo', 'kelthuzad', '#8fdcff'], ['vivo', 'yo'], ['mirar', 'yo', 'arthas']] },
      { d: 'yo', voz: 'U05AKelThuzad31', t: '¡He renacido, tal y como me fue prometido! El Rey Lich me ha concedido la vida eterna.', hacer: [['anim', 'yo', 'spell']] },
    ] },

  // ─── Sylvanas · la caída de Quel'Thalas (Undead05) ───
  sylvanas: { lugar: 'Quel\'Thalas · El camino a Lunargenta',
    actores: { yo: { x: 70, y: 10, ang: IZQ }, arthas: { look: 'arthas_dk', n: 'Arthas', x: -190, y: 24, ang: DER } },
    pasos: [
      { esperar: 1.8, hacer: [['mover', 'arthas', -50, 20]] },
      { d: 'arthas', voz: 'U04AArthas19', t: 'Admiro tu valor, elfa, pero se acabó la caza.' },
      { d: 'yo', voz: 'U04ASylvanas20', t: 'En ese caso resistiré aquí, carnicero. Anar\'alah belore.', hacer: [['anim', 'yo', 'attack']] },
      { esperar: 1.4, hacer: [['mover', 'arthas', 25, 14, 230]], en: [[0.7, ['anim', 'arthas', 'attack']], [1.1, ['muerto', 'yo'], ['fx', 'sacudir']]] },
      { d: 'yo', voz: 'U04ASylvanas21', t: 'Acaba ya. Merezco... una muerte limpia.' },
      { d: 'arthas', voz: 'U04AArthas22', t: 'Con todo lo que me has hecho pasar, mujer, la última cosa que te daré será la paz de la muerte.' },
      { d: 'yo', voz: 'U04ASylvanas23', t: '¡No! ¡No os atreveréis!' },
      { esperar: 2.2, hacer: [['anim', 'arthas', 'spell'], ['fx', 'destello', '#b8c8ff'], ['fx', 'anillo', '#b8c8ff', 'yo'], ['look', 'yo', 'sylvanas_banshee', '#b8c8ff'], ['vivo', 'yo']] },
    ] },
  // Reina Alma en Pena: recupera su voluntad (interludio de Undead01x)
  sylvanas_reina: { lugar: 'Lordaeron · Las ruinas de la capital',
    actores: { yo: { x: 0, y: 14, ang: ABAJO } },
    pasos: [
      { esperar: 1.0 },
      { d: 'yo', voz: 'L01Sylvanas48', t: [[0, 'Por algún motivo he dejado de oír la voz del Rey Lich en mi cabeza.'], [5.9, 'He recuperado mi propia voluntad.']], en: [[5.9, ['look', 'yo', 'sylvanas_oscura', '#c070ff'], ['fx', 'anillo', '#c070ff', 'yo']]] },
      { d: 'yo', voz: 'L01Sylvanas56', t: [[0, 'Lo odio. Tengo mis propios motivos para buscar venganza.'], [4.7, 'Arthas asesinó a mi gente y a mí me convirtió en esta... monstruosidad.']] },
    ] },

  // ─── Medivh · el Último Guardián (interludio de NightElf06) ───
  medivh: { lugar: 'Kalimdor · Las faldas del Monte Hyjal',
    actores: { yo: { x: 40, y: -10, ang: ABAJO, oculto: true }, thrall: { look: 'thrall', n: 'Thrall', x: -120, y: 50, ang: DER },
      jaina: { look: 'jaina', n: 'Jaina', x: -40, y: 52, ang: ARRIBA }, tyrande: { look: 'tyrande', n: 'Tyrande', x: 130, y: 60, ang: IZQ } },
    pasos: [
      { esperar: 1.4, hacer: [['mostrar', 'yo'], ['fx', 'anillo', '#c0a0ff', 'yo'], ['mirar', 'thrall', 'yo'], ['mirar', 'jaina', 'yo'], ['mirar', 'tyrande', 'yo']] },
      { d: 'yo', voz: 'N06Medivh38', t: '¡Yo soy la razón del regreso de la Legión!', hacer: [['anim', 'yo', 'spell']] },
      { d: 'yo', voz: 'N06Medivh39', t: 'Hace años traje a los orcos a este mundo. Y, al hacerlo, también abrí el camino para los demonios.', hacer: [['mirar', 'yo', 'thrall']] },
      { d: 'yo', voz: 'N06Medivh40', t: 'Por mis pecados, fui asesinado por mano de aquellos a quienes yo más quería.', hacer: [['mirar', 'yo', ABAJO]] },
    ] },
  medivh_profeta: { de: 'medivh',
    pasos: [
      { d: 'yo', voz: 'N06Medivh42', t: [[0, 'Ahora, por fin, he regresado para enderezar las cosas.'], [4.6, 'Yo soy Medivh, el Último Guardián, y os digo que la única posibilidad que le queda a este mundo'],
        [10.5, 'es que todos vosotros unáis vuestras armas contra los enemigos de todo lo vivo.']], en: [[4.6, ['fx', 'anillo', '#ffe27a', 'yo'], ['anim', 'yo', 'spell']]] },
    ] },
  medivh_sargeras: { de: 'medivh',
    pasos: [
      { esperar: 2.2, hacer: [['anim', 'yo', 'spell'], ['fx', 'destello', '#70ff40'], ['fx', 'sacudir'], ['fx', 'anillo', '#70ff40', 'yo'], ['look', 'yo', 'medivh_vil', '#70ff40'],
        ['mover', 'thrall', -190, 70], ['mover', 'jaina', -110, 70], ['mover', 'tyrande', 210, 80]] },
      { d: 'yo', voz: 'T01Medivh63_a', t: [[0, '¿Humano?'], [2.8, 'Dejé atrás mi humanidad hace mucho tiempo.'], [6.4, 'Ahora soy algo... diferente.']] },
    ] },
};

const CINE = (() => {
  const $ = id => document.getElementById(id);
  let E = null, ultima = null;   // escena en curso y la anterior (para encadenar el desenlace)
  const ret = $('cine-retrato'), rx = ret.getContext('2d');
  const imgs = new Map();
  function img(src) { let im = imgs.get(src); if (!im) { im = new Image(); im.src = src; imgs.set(src, im); } return im.complete && im.naturalWidth ? im : null; }
  function voces(id) { const l = []; for (const p of ESCENAS[id].pasos) if (p.voz) l.push(p.voz); return l; }
  function looks(id) { const s = ESCENAS[id], l = []; for (const a of Object.values(s.actores || {})) if (a.look) l.push(a.look); for (const p of s.pasos) for (const ac of [...(p.hacer || []), ...(p.en || []).flatMap(e => e.slice(1))]) if (ac[0] === 'look') l.push(ac[2]); return l; }
  function puede(id) { return !!ESCENAS[id] && AJ.cine !== false && !!G; }
  // Precarga lo de una escena (y de sus desenlaces) para que no haya esperas al llegar el momento
  function precargar(ids, conVoces) {
    for (const id of ids) { if (!ESCENAS[id]) continue; ARTE.precargar(looks(id)); if (conVoces) AUDIO.precargarDialogos(voces(id)); }
  }

  function reproducir(id, alTerminar) {
    const s = ESCENAS[id];
    if (!s || !G) { alTerminar && alTerminar(); return; }
    const p = G.p;
    // una escena «de» otra sigue con sus actores donde se quedaron
    let actores;
    if (s.de && E && E.id === s.de) actores = E.actores;
    else if (s.de && ultima && ultima.id === s.de) actores = ultima.actores;
    else {
      const base = s.de ? ESCENAS[s.de] : s;
      actores = {};
      for (const [k, a] of Object.entries(base.actores || {})) {
        actores[k] = { k, x: p.x + a.x, y: p.y + a.y, ang: a.ang ?? ABAJO, look: k === 'yo' ? (p.lookAct || p.look) : a.look, n: k === 'yo' ? PJ[p.pj].n : a.n, esc: a.esc || 1,
          img: a.img, brillo: a.brillo, fijo: a.fijo, oculto: !!a.oculto, alfa: a.alfa ?? 1, aparece: a.oculto ? 0 : 1, muerto: !!a.muerto, tipo: a.muerto ? 'death' : 'stand', t0: a.muerto ? -100 : 0, dest: null, vel: 85, flash: 0 };
      }
      const yo = actores.yo; if (yo) { yo.esc = p.crece || 1; }
    }
    const lugar = s.lugar || (s.de && ESCENAS[s.de].lugar) || '';
    E = { id, s, actores, i: -1, paso: null, tPaso: 0, t: 0, fin: alTerminar, listo: false, sub: null, enHechos: 0, cerrando: 0,
      zoom: s.de && ultima ? ultima.zoom : 1, cam: s.de && ultima ? ultima.cam : { x: p.x, y: p.y }, destello: 0, destC: '#fff', sacudir: 0, oscuro: s.oscuro || (s.de && ESCENAS[s.de].oscuro) || 0, anillos: [], lugar };
    G.pausa = true; G.modal = 'cine';
    ENTRADA.soltar();
    $('cine').classList.add('ver'); document.body.classList.add('en-cine'); $('cine-lugar').textContent = lugar; $('cine-lugar').classList.toggle('ver', !!lugar && !s.de);
    $('cine-caja').classList.remove('ver');
    AUDIO.musicaBaja(true);
    precargar([id], true);
    // los desenlaces de esta escena también (para que no haya espera tras elegir)
    precargar(Object.keys(ESCENAS).filter(k => ESCENAS[k].de === id), true);
    siguiente();
  }
  function terminar() {
    if (!E) return;
    AUDIO.dialogoPara(); AUDIO.musicaBaja(false);
    if (!Object.keys(ESCENAS).some(k => ESCENAS[k].de === E.id)) AUDIO.soltarDialogos();
    const f = E.fin; ultima = E; E = null;
    $('cine').classList.remove('ver'); document.body.classList.remove('en-cine'); $('cine-caja').classList.remove('ver'); $('cine-lugar').classList.remove('ver');
    if (G) { G.pausa = false; G.modal = null; }
    if (f) f();
  }
  function saltar() {
    if (!E) return;
    // aplica los cambios de aspecto pendientes (para que el desenlace quede bien si se encadena otra escena)
    AUDIO.dialogoPara();
    terminar();
  }

  // ─── Acciones ───
  const A = n => E.actores[n];
  function angA(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
  function accion(ac) {
    const [tipo, n] = ac, a = A(n);
    switch (tipo) {
      case 'mover': if (a) { a.dest = [G.p.x + ac[2], G.p.y + ac[3]]; a.vel = ac[4] || 85; a.tipo = 'walk'; a.t0 = E.t; a.ang = angA(a, { x: a.dest[0], y: a.dest[1] }); } break;
      case 'mirar': if (a) a.ang = typeof ac[2] === 'number' ? ac[2] : (A(ac[2]) ? angA(a, A(ac[2])) : a.ang); break;
      case 'anim': if (a) { if (ac[2] === 'death') { a.muerto = true; a.tipo = 'death'; a.t0 = E.t; break; } a.tipo = ac[2]; a.t0 = E.t; a.unaVez = true; a.durAnim = ARTE.duracion(a.look, ac[2]) || 1; } break;
      case 'muerto': if (a) { a.muerto = true; a.tipo = 'death'; a.t0 = E.t; a.dest = null; } break;
      case 'vivo': if (a) { a.muerto = false; a.tipo = 'stand'; a.t0 = E.t; } break;
      case 'look': if (a) { a.look = ac[2]; a.flash = 0.6; a.alfa = 1; ARTE.precargar([ac[2]]); if (ac[3]) E.anillos.push({ x: a.x, y: a.y, t: 0, c: ac[3] }); AUDIO.sfx('destino'); } break;
      case 'mostrar': if (a) { a.oculto = false; a.aparece = 0; } break;
      case 'ocultar': if (a) a.oculto = true; break;
      case 'fx':
        if (n === 'destello') { E.destello = 1; E.destC = ac[2] || '#fff'; }
        else if (n === 'sacudir') E.sacudir = 0.6;
        else if (n === 'oscuro') E.oscuro = 0.35;
        else if (n === 'anillo') { const b = A(ac[3]) || A('yo'); if (b) E.anillos.push({ x: b.x, y: b.y, t: 0, c: ac[2] || '#fff' }); }
        break;
    }
  }
  function siguiente() {
    if (!E) return;
    // lo que quedara pendiente del paso anterior se hace ya
    if (E.paso && E.paso.en) for (let k = E.enHechos; k < E.paso.en.length; k++) for (const ac of E.paso.en[k].slice(1)) accion(ac);
    AUDIO.dialogoPara();
    E.i++;
    const p = E.s.pasos[E.i];
    if (!p) { E.cerrando = 0.45; E.paso = null; $('cine-caja').classList.remove('ver'); return; }
    E.paso = p; E.tPaso = 0; E.listo = false; E.enHechos = 0; E.sub = null;
    for (const ac of p.hacer || []) accion(ac);
    if (p.d) {
      const quien = A(p.d) || {};
      E.habla = p.d; E.nombre = p.n || quien.n || ''; E.lookHabla = quien.look;
      E.dur = p.voz ? (CINE_DUR[p.voz] || 4) : Math.max(2.5, textoLargo(p.t) * 0.065);
      const suena = !!p.voz && AUDIO.dialogo(p.voz, () => { if (E && E.paso === p) E.listo = true; });
      E.sinVoz = !suena;
      ponerSub(p, 0);
      $('cine-caja').classList.add('ver');
    } else {
      E.dur = p.esperar || 0.5; E.sinVoz = true;
    }
  }
  function textoLargo(t) { return typeof t === 'string' ? t.length : t.map(x => typeof x[1] === 'string' ? x[1] : x[1].t).join(' ').length; }
  function ponerSub(p, tt) {
    let txt = p.t, quien = null;
    if (Array.isArray(p.t)) { txt = ''; for (const [t0, v] of p.t) if (tt >= t0 - 0.05 || !txt) { if (typeof v === 'string') { txt = v; quien = null; } else { txt = v.t; quien = v; } } }
    const k = txt + '|' + (quien ? quien.n : '');
    if (E.sub === k) return;
    E.sub = k;
    const n = quien ? quien.n : E.nombre, look = quien && A(quien.a) ? A(quien.a).look : E.lookHabla;
    if (quien && A(quien.a)) E.habla = quien.a; else if (p.d) E.habla = p.d;
    $('cine-n').textContent = n; $('cine-t').textContent = txt; E.lookRet = look;
    const caja = $('cine-t'); caja.classList.remove('nuevo'); void caja.offsetWidth; caja.classList.add('nuevo');
  }

  // ─── Bucle ───
  function actualizar(dt) {
    if (!E) return;
    E.t += dt;
    E.zoom += (1.45 - E.zoom) * Math.min(1, dt * 1.6);
    E.destello = Math.max(0, E.destello - dt * 1.6);
    E.sacudir = Math.max(0, E.sacudir - dt);
    for (const r of E.anillos) r.t += dt;
    E.anillos = E.anillos.filter(r => r.t < 1.2);
    // cámara: entre el héroe y quien habla
    const yo = A('yo'), h = A(E.habla);
    let cxm = 0, cym = 0, nn = 0;
    for (const a of Object.values(E.actores)) if (!a.oculto && !a.img) { cxm += a.x; cym += a.y; nn++; }
    if (nn) { cxm /= nn; cym /= nn; }
    if (h && !h.oculto) { cxm = cxm * 0.6 + h.x * 0.4; cym = cym * 0.6 + h.y * 0.4; }
    if (!nn && yo) { cxm = yo.x; cym = yo.y; }
    E.cam.x += (cxm - E.cam.x) * Math.min(1, dt * 1.2); E.cam.y += (cym - 15 - E.cam.y) * Math.min(1, dt * 1.2);
    for (const a of Object.values(E.actores)) {
      a.flash = Math.max(0, a.flash - dt);
      if (!a.oculto) a.aparece = Math.min(1, a.aparece + dt * 1.8);
      if (a.dest) {
        const dx = a.dest[0] - a.x, dy = a.dest[1] - a.y, d = Math.hypot(dx, dy), v = a.vel * dt;
        if (d <= v) { a.x = a.dest[0]; a.y = a.dest[1]; a.dest = null; if (a.tipo === 'walk') { a.tipo = 'stand'; a.t0 = E.t; } }
        else { a.x += dx / d * v; a.y += dy / d * v; a.ang = Math.atan2(dy, dx); }
      } else if (a.unaVez && a.tipo !== 'stand' && !a.muerto && E.t - a.t0 > a.durAnim) { a.tipo = 'stand'; a.unaVez = false; a.t0 = E.t; }
    }
    if (E.cerrando) { E.cerrando -= dt; if (E.cerrando <= 0) terminar(); return; }
    const p = E.paso; if (!p) return;
    E.tPaso += dt;
    if (p.en) while (E.enHechos < p.en.length && E.tPaso >= p.en[E.enHechos][0]) { for (const ac of p.en[E.enHechos].slice(1)) accion(ac); E.enHechos++; }
    if (p.d) ponerSub(p, E.tPaso);
    const acabado = E.sinVoz ? E.tPaso >= E.dur : (E.listo || E.tPaso > (CINE_DUR[p.voz] || 30) + 4);
    if (acabado) {
      if (!E.espera) E.espera = p.d ? 0.45 : 0.01;
      E.espera -= dt;
      if (E.espera <= 0) { E.espera = 0; siguiente(); }
    }
  }
  function dibujar() {
    if (!E || !G) return;
    const x = cx;
    x.setTransform(1, 0, 0, 1, 0, 0);
    const z = ZOOM * E.zoom, k = DPR * z, ancho = VW / z, alto = VH / z;
    const sx = E.sacudir > 0 ? (Math.random() - 0.5) * 10 * E.sacudir : 0, sy = E.sacudir > 0 ? (Math.random() - 0.5) * 10 * E.sacudir : 0;
    const x0 = E.cam.x - ancho / 2 + sx, y0 = E.cam.y - alto / 2 + sy;
    x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    if (!MAPA.dibujarSuelo(x, x0, y0, ancho, alto, G.mapa.id)) { x.fillStyle = x.createPattern(ARTE.suelo(G.mapa), 'repeat'); x.fillRect(x0 - 2, y0 - 2, ancho + 4, alto + 4); }
    // anillos en el suelo
    for (const r of E.anillos) { const f = r.t / 1.2; x.strokeStyle = r.c; x.globalAlpha = (1 - f) * 0.9; x.lineWidth = 5 * (1 - f) + 1; x.beginPath(); x.ellipse(r.x, r.y, 20 + f * 150, (20 + f * 150) * 0.55, 0, 0, Math.PI * 2); x.stroke(); }
    x.globalAlpha = 1;
    const lista = MAPA.objetos(x0, y0, ancho, alto, Object.values(E.actores).filter(a => !a.oculto || a.aparece > 0)).sort((a, b) => a.y - b.y);
    for (const a of lista) {
      if (a.obj) { MAPA.dibujarObjeto(x, a, 1); continue; }
      if (a.oculto) continue;
      const al = a.aparece * a.alfa;
      if (a.img) {   // objeto: un ícono que flota y brilla
        const im = img(a.img); if (!im) continue;
        const fl = Math.sin(E.t * 2.2) * 4;
        x.globalAlpha = 0.45 * al; x.fillStyle = a.brillo || '#fff'; x.beginPath(); x.arc(a.x, a.y - 34 + fl, 22 + Math.sin(E.t * 4) * 2, 0, Math.PI * 2); x.fill();
        x.globalAlpha = 0.3 * al; x.fillStyle = '#000'; x.beginPath(); x.ellipse(a.x, a.y, 14, 5, 0, 0, Math.PI * 2); x.fill();
        x.globalAlpha = al; x.drawImage(im, a.x - 15, a.y - 49 + fl, 30, 30); x.globalAlpha = 1;
        continue;
      }
      if (AJ.sombras && !a.fijo) { x.globalAlpha = 0.28 * al; x.fillStyle = '#000'; x.beginPath(); x.ellipse(a.x, a.y, 15 * a.esc, 6 * a.esc, 0, 0, Math.PI * 2); x.fill(); }
      x.globalAlpha = al;
      const tipo = a.muerto ? 'death' : a.tipo;
      const op = { unaVez: a.muerto || !!a.unaVez, blanco: a.flash > 0.25 };
      ARTE.sprite(x, a.look, tipo, E.t - a.t0, a.ang, a.x, a.y, a.esc * (ESC_LOOK[a.look] || 1), op);
      x.globalAlpha = 1;
    }
    // pantalla: oscuro, destello y viñeta
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (E.oscuro) { x.fillStyle = 'rgba(0,10,30,' + E.oscuro + ')'; x.fillRect(0, 0, VW, VH); }
    if (E.destello > 0) { x.globalAlpha = Math.min(1, E.destello) * 0.75; x.fillStyle = E.destC; x.fillRect(0, 0, VW, VH); x.globalAlpha = 1; }
    const g = x.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    // entra desde negro (mientras cargan el mapa y los modelos) y sale fundiendo
    const negro = Math.max(E.s.de ? 0 : 1 - E.t / 0.9, E.cerrando > 0 ? 1 - E.cerrando / 0.45 : 0);
    if (negro > 0) { x.fillStyle = 'rgba(0,0,0,' + Math.min(1, negro) + ')'; x.fillRect(0, 0, VW, VH); }
    retrato();
  }
  // dónde queda la cabeza (fracción desde arriba hasta los pies) en los modelos que no siguen la regla general
  const RET_FOCO = { mannoroth: 0.25, rey_exanime: 0.3, illidan_demonio: 0.38, kelthuzad: 0.35, medico_brujo: 0.4 };
  // Retrato animado de quien habla (como el de la interfaz de Warcraft III)
  function retrato() {
    const W = ret.width, H = ret.height;
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, W, H);
    const look = E.lookRet;
    const R = typeof RETRATOS_SC !== 'undefined' && RETRATOS_SC[look];
    if (R) {   // StarCraft: el retrato animado original; habla mientras suena su voz
      const im = img('assets/cine/sc/' + look + '.webp'); if (!im) return;
      const habla = E.paso && E.paso.d && (E.sinVoz ? E.tPaso < E.dur : !E.listo);
      const k = Math.floor(E.t * 10), f = habla && R.t ? R.f + (k % R.t) : k % R.f;
      const s = Math.min(W / R.w, H / R.h);
      rx.imageSmoothingEnabled = !!R.hd;
      rx.drawImage(im, (f % (R.c || 1e9)) * R.w, Math.floor(f / (R.c || 1e9)) * R.h, R.w, R.h, (W - R.w * s) / 2, (H - R.h * s) / 2, R.w * s, R.h * s);
      rx.imageSmoothingEnabled = true;
      rx.strokeStyle = '#2a8ad0'; rx.lineWidth = 3; rx.strokeRect(1.5, 1.5, W - 3, H - 3);
      return;
    }
    if (!look || typeof SPRITES_META === 'undefined' || !SPRITES_META[look]) return;
    const m = SPRITES_META[look].anims, st = m[Object.keys(m).find(n => /^stand/i.test(n)) || Object.keys(m)[0]];
    // la cabeza suele quedar a ~45 % entre el borde de arriba y los pies: se centra ahí, de cerca
    const foco = RET_FOCO[look] ?? 0.45, s = 1.7 * H / st.oy, esc = s / ARTE.ESC_SPR;
    rx.imageSmoothingQuality = 'high';
    ARTE.sprite(rx, look, 'stand', E.t, ABAJO - 0.5, W / 2 - (st.w / 2 - st.ox) * s, H * 0.4 + st.oy * (1 - foco) * s, esc, { sinCruce: true });
  }
  function activa() { return !!E; }
  // tocar la pantalla: pasa a la siguiente frase
  $('cine').addEventListener('pointerdown', ev => { if (!E || ev.target.id === 'cine-saltar') return; ev.preventDefault(); if (E.paso && E.paso.d && E.tPaso > 0.35) siguiente(); });
  $('cine-saltar').addEventListener('click', ev => { ev.stopPropagation(); AUDIO.sfx('clic'); saltar(); });
  return { reproducir, saltar, siguiente, actualizar, dibujar, activa, puede, precargar, get escena() { return E && E.id; } };
})();
