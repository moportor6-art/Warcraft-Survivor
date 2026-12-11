'use strict';
// TUTO (0.26): tutorial inicial. Aparece solo la primera vez (una parte al pisar la ciudad y otra en tu primera salida) con la ventana de RO;
// se puede saltar y volver a ver desde Opciones → Controles. Los textos se adaptan al celular (toque) o a la PC (teclado y ratón).
const TUTO = (() => {
  const CLAVE = 'ro-tutorial';
  const tactil = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  const vistos = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } };
  const marcar = (k, v = 1) => { const o = vistos(); o[k] = v; try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch (e) { /* nada */ } };
  const PASOS = () => {
    const t = tactil();
    return {
      ciudad: [
        ['¡Bienvenido a Rune-Midgard!', t ? 'Toca y arrastra en cualquier parte de la pantalla: el joystick aparece donde pones el dedo. Para acercar o alejar la cámara, pellizca con dos dedos.'
          : 'Muévete con WASD o las flechas (también puedes arrastrar con el ratón). La rueda del ratón o las teclas + y − acercan y alejan la cámara.'],
        ['Los habitantes de la ciudad', (t ? 'Acércate a un NPC y toca el botón «Hablar». ' : 'Acércate a un NPC y pulsa E. ') + 'La Kafra guarda tu zeny, mejora tu cuenta y te lleva a otras ciudades y mundos; los maestros cambian tu clase y la Estilista, tu aspecto y tu peinado.'],
        ['Salir a pelear', 'Cruza una puerta de la ciudad o elige un mundo con la Kafra. ' + (t ? 'El botón «Nav»' : 'La tecla N') + ' abre la Navegación: te marca el camino a cada destino con una flecha. El Mapa Mundial se abre con ' + (t ? 'su botón.' : 'la tecla M.')],
      ],
      salida: [
        ['Tu primera salida', 'Tu personaje ataca solo al monstruo más cercano. Tú solo te mueves: esquiva, rodea a los grupos y recoge la experiencia que dejan al caer.'],
        ['Subir de nivel', 'Cada nivel te deja elegir una mejora: una habilidad nueva, subir una que ya tienes o una carta. ' + (t ? 'Toca la que quieras.' : 'Pulsa 1, 2 o 3.') + ' Si activas «Auto» en Opciones, el juego elige por ti sin pausar.'],
        ['Zeny, jefes y volver', 'Los jefes y los MVP aparecen con aviso y dejan cofres. Para volver a la ciudad con todo tu zeny, usa el portal de regreso del mapa o un Ala de Mariposa. Si mueres, pierdes el 20% del zeny que llevabas.'],
        ['Tu personaje', t ? 'Los botones Stat, Skill, Equip e Inv abren tus puntos, habilidades, equipo y mochila. Pausa (arriba a la derecha) tiene el resto.' : 'T = Status, K = Skill, I = Inventario, B = enciclopedia, L = logros, Esc o P = pausa. F1-F6 usan tus consumibles.'],
      ],
    };
  };
  let activo = null, avanza = false;
  function mostrar(grupo, n = 0) {
    const lista = PASOS()[grupo]; if (!lista || !G) return;
    if (n >= lista.length) { marcar(grupo); return; }
    activo = grupo;
    const [titulo, texto] = lista[n], ultimo = n === lista.length - 1;
    PANEL.abrir({ titulo: `Tutorial (${n + 1}/${lista.length}) · ${titulo}`, sprite: 'npc_4_f_kafra1', texto, opciones: [
      { txt: ultimo ? '¡Entendido!' : 'Siguiente', fn: () => { avanza = !ultimo; PANEL.cerrar(); mostrar(grupo, n + 1); } },
      { txt: 'Saltar tutorial', fn: () => { marcar('ciudad'); marcar('salida'); PANEL.cerrar(); } },
    ], alCerrar: () => { activo = null; if (!avanza) marcar(grupo); avanza = false; } });
  }
  function reiniciar() {   // desde Opciones: vuelve a salir en la próxima visita a la ciudad y a una salida
    try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
    if (typeof G !== 'undefined' && G) G.aviso = { txt: 'El tutorial volverá a salir en tu próxima visita a la ciudad y a una salida', t: 3, chico: true };
  }
  // Vigila la partida: la parte de la ciudad al pisar Prontera y la de la salida en la primera salida
  setInterval(() => {
    if (typeof G === 'undefined' || !G || G.modal || G.fin || activo || !MAPA.listo || G.t < 1.2) return;
    const v = vistos();
    if (G.ciudad && !v.ciudad) mostrar('ciudad');
    else if (!G.ciudad && !v.salida && G.t > 2.5) mostrar('salida');
  }, 600);
  return { mostrar, reiniciar, vistos, marcar, PASOS };
})();
