# Warcraft Survivor

Survivor tipo Vampire Survivors con los héroes de Warcraft III y de StarCraft: Brood War (uso personal). Android (APK) y navegador.

## Franquicias
- **Warcraft** (oro) y **StarCraft** (minerales), cada una con su interfaz, mapas y desbloqueos; **Diablo II** (0.13): las 7 clases ya se juegan en cualquier mapa; sus mapas llegan en la 0.14.
- **Diablo II (0.13)**: Amazona, Hechicera, Nigromante, Paladín, Bárbaro, Druida y Asesina con sprites, proyectiles, auras y efectos originales; árbol de habilidades (1 punto por nivel, requisitos, sinergias, nivel 10), 6+6 ranuras, atributos auto/manual, maná, cinturón de pociones y el panel original (globos de vida y maná)
- **Roster completo** en Preparar, con filtros por franquicia, tipo y raza: cualquier personaje en cualquier mapa.
- **StarCraft**: 18 unidades y 14 héroes (7 se desbloquean venciéndolos) con sprites (9 direcciones), voces en español, íconos y retratos animados
  originales; destinos con cinemática (Raynor, Kerrigan, Fénix, Tassadar, Stukov, Duran); 9 mapas de misión de la campaña con objetivos
  (destruir, proteger, escapar, recolectar, escoltar, matar a la Supermente) y 27 jefes.

- **24 unidades básicas (6 por raza), 28 héroes y 3 señores de la Legión** (Mannoroth, Archimonde y Kil'jaeden, que se desbloquean al vencerlos) con sus habilidades de Warcraft III adaptadas a disparo automático, definitivas desde nivel 6,
  rasgos prestados para los que flojean y **rutas de destino** (Arthas: Luz o Frostmourne → Rey Exánime; Grom: sangre de
  Mannoroth → Redención; Illidan: Cráneo de Gul'dan; Kael'thas: magia vil; Medivh: el Profeta o Sargeras) y evoluciones (Kel'Thuzad, Sylvanas).
- **Cinemáticas de destino** con los modelos y los diálogos originales en español (de la campaña y de las películas): Frostmourne,
  la sangre de Mannoroth y la redención de Grom, el Cráneo de Gul'dan, el pacto de Kael'thas, el Pozo del Sol, la caída de Sylvanas y el Trono Helado.
- **Modelos y animaciones originales** de Warcraft III 1.31 renderizados a sprites en 5 direcciones (el oeste se espeja):
  caminar, todas las variantes de ataque y de hechizo, canalizar, muerte, victoria y formas alternativas (Metamorfosis, Avatar…).
- **Mapas originales de la campaña** horneados con su terreno, acantilados, agua, árboles y edificios, y su rejilla de paso
  (los obstáculos bloquean y los enemigos los rodean con un campo de flujo):
  Costas de Lordaeron (Human01) · Los Baldíos (Orc02) · Stratholme (Human06) · El Templo Perdido · Vallefresno (Orc07) · Las Islas Abruptas (NightElfX01) ·
  Rasganorte (Human09) · Dalaran (Undead07) · Monte Hyjal (NightElf07) · La Montaña del Dragón · Terrallende (HumanX04).
- 11 mapas (5 de campaña originales + Los Baldíos, Las Islas Abruptas, Dalaran y Terrallende, y los de enfrentamiento El Templo Perdido y La Montaña del Dragón)
  con 34 jefes, dificultad Normal/Heroico/Mítico, élites con cofre, 14 objetos, Altar de mejoras permanentes, modos Normal (15 min), Infinito y **Sheep Tag**.
- Polimorfia y Maleficio que convierten en oveja o rana, y ovejas sueltas que explotan si las tocas muchas veces.
- **La Oveja Rancia**: si sigues luchando tras ganar, llega al minuto 30. Vencerla desbloquea a La Oveja (personaje secreto).
- **StarCraft Remastered (0.9–0.11)**: música original, voces en español latino, diálogos de campaña en las cinemáticas, sprites, mapas y retratos HD
  (`HD2` del Remastered), campamentos/bases/tienda de la Liga Kel-Moriana y misiones secundarias en sus mapas, 2 misiones nuevas y skins Cartooned (Carbot) por minerales.
- **Mundo vivo (0.8)**: los campamentos de criaturas de los mapas originales duermen hasta que te acercas y vuelven a casa si huyes;
  los edificios enemigos se destruyen (las torres disparan, los cuarteles y guaridas sacan tropas); tiendas con los objetos reales de
  Warcraft III (Mercado Goblin, Laboratorio Goblin, Cámara Arcana, mercenarios), fuentes, minas de oro, Círculos de Poder, prisioneros
  y reliquias; misiones secundarias por mapa que desbloquean objetos especiales.
- **Balance** (Fase 4): multiplicador de daño por personaje medido con `tools/balance.cjs` (`js/balance-datos.js`).
- Actualizador dentro de la app (como Brechas): cada push a `main` compila la APK, pasa la prueba automática y publica la versión.
  El contenido cambiado se baja en paquetes zip de ~40 MB y en paralelo (6 descargas a la vez).

- **Física de los mapas**: la rejilla de paso se proyecta con la altura del terreno (igual que las losetas) y solo cuenta el decorado sólido;
  árboles, rocas y edificios se recortan como sprites y se dibujan ordenados con los personajes.
- Íconos BTN, proyectiles, efectos, órbitas, marcos de la interfaz y fuente Friz Quadrata originales.

## Herramientas (`tools/`)
- `starcraft/` con el Remastered: `SC_HD=<datos>` hace que `gen_looks.py`/`mapas_sc.py` usen los `.anim`/`.dds.vr4` HD (y `SC_SKIN=Carbot`, `gen_carbot.py`, las skins);
- `diablo/`: Diablo II + Lord of Destruction (MPQ volcados con `volcar.mjs`). `d2sprite.go` compone COF+DCC en hojas de 8 direcciones (`hacer_d2.py` → `js/diablo-datos.js`), `d2fx.go` pasa proyectiles y overlays (`hacer_d2fx.py` → `js/diablo-fx-datos.js`, mezcla aditiva de `missiles.txt`/`overlay.txt`), `ui_d2.py` saca los íconos de habilidades y el panel; `d2dc6.go` exporta DC6. Las herramientas Go se compilan con los formatos de OpenDiablo2.
  `audio_scr.py` (música y voces es-MX), `retratos_scr.py` (retratos webm HD), `eventos_sc.py` (campamentos y bases), `transcribir_campana.py` (diálogos de campaña).
- `starcraft/`: StarCraft 1.16 (`StarDat.mpq`, `BrooDat.mpq`, `Patch_Rt.mpq`). `volcar.mjs` vuelca los MPQ (lista de nombres de
  jcfieldsdev/mpq-list-files); `gen_looks.py` (sprites GRP+iscript), `mapas_sc.py` (CHK → losetas, objetos y rejilla de minilosetas),
  `audio_sc.py`, `iconos_sc.py`, `retratos_sc.py` (SMK) y `gen_js.py` (escribe `js/starcraft-datos.js`).
- `casc.py`: lee el almacenamiento CASC de Warcraft III 1.31 (`casc.py <juego> sacar <salida> <regex>`).
- `render/hacer_sprites.cjs`: renderiza los `.mdx` a hojas webp (`assets/sprites/<id>/aN.webp` + `js/sprites-datos.js`).
- `iconos.py` / `interfaz.py` (+ `blp.cjs`): íconos originales y marcos/fuente de la interfaz.
- `render/hacer_mapas.cjs <www> [mapas] [--rejilla]`: hornea losetas, objetos y rejilla (con `--rejilla`, solo la rejilla).
- `eventos_mapa.py <War3.w3mod> <www>`: campamentos, edificios y lugares de cada mapa (`js/eventos-datos.js`) a partir de las unidades que exporta `hacer_mapas.cjs`.
- `balance.cjs` + `balance_aplicar.py`: simulador de daño por personaje y factores de balance.
- `cinematicas.py`: saca los diálogos en español y los trozos de las películas para las cinemáticas (`assets/audio/cine/`).
- `render/hacer_mapas.cjs`: hornea los mapas (`assets/mapas/<id>/i_j.webp` + `js/mapas-datos.js`).

Warcraft III y sus personajes son de Blizzard Entertainment. Proyecto de fans sin fines de lucro.
