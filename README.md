# Warcraft Survivor

Survivor tipo Vampire Survivors con los héroes de **StarCraft: Brood War**, las clases de **Diablo II** y las de **Ragnarok Online** (uso personal). Android (APK) y navegador.
El nombre del repositorio y de la app se conserva por el actualizador; desde la **0.23** el juego ya no incluye Warcraft III
(sus sprites no se veían bien en movimiento): se retiraron sus personajes, mapas, enemigos, jefes, cinemáticas, tiendas, consola, música, voces,
el modo Sheep Tag y la Oveja Rancia. El oro de Warcraft de un perfil antiguo pasa a minerales.

## Franquicias
- **Ragnarok** (0.24, zeny): 12 clases de Ragnarok Online con cambio de clase como en RO (2ª clase al nivel 10, trascendente al 20, 3ª al 30),
  10 mundos con sus mapas, monstruos y MVP originales. Todo cruza: clases de RO en Koprulu y Santuario, y héroes de StarCraft y Diablo II en Rune-Midgard.
  Los datos salen de `www/ro` con `tools/ragnarok/convertir.cjs` (→ `js/ragnarok-datos.js`); imágenes y sonidos se leen de `www/ro/assets`, sin copiarlos.
- **Ragnarok Survivor completo** (su repo: moportor6-art/Rawnarok-Survivor) va dentro, en `www/ro`, y se abre desde el menú de Ragnarok (botón «Prontera»).
  Para traer una versión nueva: `git clone --depth 1 https://github.com/moportor6-art/Rawnarok-Survivor /tmp/ro && sh tools/ragnarok/traer.sh /tmp/ro`
  (copia el juego, le pone `survivor-puente.js` para volver al menú, copia su prueba en `tests/smoke-ro.cjs` y regenera `js/ragnarok-datos.js`).
- **StarCraft** (minerales) y **Diablo II** (oro de Tristán), cada una con su interfaz, mapas y desbloqueos.
- **Roster completo** en Preparar, con filtros por franquicia, tipo y raza: cualquier personaje en cualquier mapa.
- **StarCraft**: 18 unidades y 14 héroes (7 se desbloquean venciéndolos) con sprites (9 direcciones), voces en español, íconos y retratos animados
  originales; destinos con cinemática (Raynor, Kerrigan, Fénix, Tassadar, Stukov, Duran); 11 mapas de misión de la campaña con objetivos
  (destruir, proteger, escapar, recolectar, escoltar, matar a la Supermente) y sus jefes; consola original de cada raza con 6 casillas de consumibles.
- **StarCraft Remastered (0.9–0.11)**: música original, voces en español latino, diálogos de campaña en las cinemáticas, sprites, mapas y retratos HD
  (`HD2` del Remastered), campamentos/bases/tienda de la Liga Kel-Moriana y misiones secundarias en sus mapas, 2 misiones nuevas y skins Cartooned (Carbot) por minerales.
- **Diablo II**: Amazona, Hechicera, Nigromante, Paladín, Bárbaro, Druida y Asesina con sprites, proyectiles, auras y efectos originales; árbol de habilidades
  (1 punto por nivel, requisitos, sinergias), 6+6 ranuras, atributos, maná, cinturón de pociones y el panel original; 11 mapas de Santuario (actos I–V)
  con sus monstruos, jefes, diálogos, mercaderes, objetos (rarezas, conjuntos, únicos, runas y palabras rúnicas), Cubo Horádrico y templos.
- Dificultad Normal/Heroico/Mítico, élites con cofre, objetos de partida, mejoras permanentes (Bahía de Ingeniería / Herrería de Griswold), modos Normal (15 min) e Infinito.
- **Guardar y salir** (0.22) y continuar partida.
- **Balance**: multiplicador de daño por personaje medido con `tools/balance.cjs` (`js/balance-datos.js`).
- Actualizador dentro de la app: cada push a `main` compila la APK, pasa la prueba automática y publica la versión.
  El contenido cambiado se baja en paquetes zip de ~40 MB y en paralelo (6 descargas a la vez).

## Herramientas (`tools/`)
- `starcraft/` con el Remastered: `SC_HD=<datos>` hace que `gen_looks.py`/`mapas_sc.py` usen los `.anim`/`.dds.vr4` HD (y `SC_SKIN=Carbot`, `gen_carbot.py`, las skins);
- `diablo/`: Diablo II + Lord of Destruction (MPQ volcados con `volcar.mjs`). `d2sprite.go` compone COF+DCC en hojas de 8 direcciones (`hacer_d2.py` → `js/diablo-datos.js`), `d2fx.go` pasa proyectiles y overlays (`hacer_d2fx.py` → `js/diablo-fx-datos.js`, mezcla aditiva de `missiles.txt`/`overlay.txt`), `ui_d2.py` saca los íconos de habilidades y el panel; `d2dc6.go` exporta DC6. Las herramientas Go se compilan con los formatos de OpenDiablo2.
  `audio_scr.py` (música y voces es-MX), `retratos_scr.py` (retratos webm HD), `eventos_sc.py` (campamentos y bases), `transcribir_campana.py` (diálogos de campaña).
- `starcraft/`: StarCraft 1.16 (`StarDat.mpq`, `BrooDat.mpq`, `Patch_Rt.mpq`). `volcar.mjs` vuelca los MPQ (lista de nombres de
  jcfieldsdev/mpq-list-files); `gen_looks.py` (sprites GRP+iscript), `mapas_sc.py` (CHK → losetas, objetos y rejilla de minilosetas),
  `audio_sc.py`, `iconos_sc.py`, `retratos_sc.py` (SMK) y `gen_js.py` (escribe `js/starcraft-datos.js`).
- `consolas.py` (consolas de StarCraft Remastered) y `minimapas.py` (minimapa de cada mapa para la consola).
- `balance.cjs` + `balance_aplicar.py`: simulador de daño por personaje y factores de balance.

StarCraft, Diablo II y sus personajes son de Blizzard Entertainment; Ragnarok Online, de Gravity. Proyecto de fans sin fines de lucro.
