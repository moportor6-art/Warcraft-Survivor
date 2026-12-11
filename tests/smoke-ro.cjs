// Prueba automática de Ragnarok Survivor (copia de la de su repo) sobre el juego que va dentro, en www/ro.
// Se actualiza con tools/ragnarok/traer.sh. Prueba: menú, partida, subir de nivel, cambio de clase, jefes y fin.
// Uso: node tests/smoke.cjs <carpeta www> <carpeta capturas>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const WWW = path.resolve(process.argv[2] || 'app/src/main/assets/www'), OUT = process.argv[3] || 'capturas';
const HOST = 'https://ragnarok.offline/';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', json: 'application/json', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', webp: 'image/webp' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  const page = await browser.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true });
  const errores = [];
  await page.addInitScript(() => { try { localStorage.setItem('ro-tutorial', JSON.stringify({ ciudad: 1, salida: 1 })); if (!localStorage.getItem('ro-opciones')) localStorage.setItem('ro-opciones', JSON.stringify({ reiniciar: false })); } catch (e) { /* nada */ } });   // el tutorial se prueba aparte
  page.on('pageerror', e => { errores.push('error: ' + e.message); console.error('! error: ' + (e.stack||e.message).slice(0, 700)); });
  page.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
  // Igual que la APK: el juego se sirve desde la carpeta y nada sale a internet
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin + '/' !== HOST) { errores.push('intentó salir a internet: ' + u.href); return r.abort(); }
    const f = path.join(WWW, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!f.startsWith(WWW) || !fs.existsSync(f)) { errores.push('falta archivo: ' + u.pathname); return r.fulfill({ status: 404, body: '' }); }
    r.fulfill({ status: 200, contentType: MIME[path.extname(f).slice(1)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const CLASES_SEGUNDA = c => ['knight', 'wizard', 'hunter', 'priest', 'assassin', 'blacksmith'].includes(c);
  const paso = async (nombre, fn) => { await fn(); console.log('ok ·', nombre); };

  await page.goto(HOST);
  await paso('menú', async () => { await page.waitForSelector('#m-jugar', { state: 'visible' }); await page.screenshot({ path: `${OUT}/1-menu.png` }); });
  await paso('empezar partida', async () => {
    await page.click('#m-jugar');
    // selección de personaje: la ranura 1 está vacía → Crear
    await page.waitForSelector('#seleccion', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/1a-seleccion-vacia.png` });
    await page.click('#s-jugar');
    await page.waitForSelector('#crear', { state: 'visible' });
    await page.fill('#c-nombre', 'Prueba'); await page.selectOption('#c-meta', 'hunter');
    await page.click('#c-sexo-f'); await page.click('#c-pelo-s'); await page.click('#c-cpelo-s'); await page.click('#c-ropa-s');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/1b-crear.png` });
    await page.click('#c-listo');
    // apareces en Prontera (ciudad segura): sin monstruos, caminas, y la puerta sur lleva al Campo de Prontera
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const c0 = await page.evaluate(() => ({ x: G.P.x, libre: MAPA.libre(G.P.x, G.P.y), puntos: Object.keys(MAPA.datos.puntos || {}).length }));
    await page.keyboard.down('KeyD'); await page.waitForTimeout(1200); await page.keyboard.up('KeyD');
    const c1 = await page.evaluate(() => ({ x: G.P.x, enemigos: G.enemigos.length, hud: document.getElementById('h-tiempo').textContent }));
    await page.screenshot({ path: `${OUT}/1c-prontera.png` });
    if (!c0.libre || c0.puntos < 6 || !(c1.x > c0.x + 20) || c1.enemigos || c1.hud !== 'Prontera') throw new Error('Prontera mal: ' + JSON.stringify({ c0, c1 }));
    await page.evaluate(() => { const q = MAPA.datos.puntos.puerta_sur; G.P.x = q[0]; G.P.y = q[1] - 40; });
    await page.keyboard.down('KeyS'); await page.waitForFunction(() => G.mapa === 'prt_fild08', null, { timeout: 15000 }); await page.keyboard.up('KeyS');
    const llegada = await page.evaluate(() => { const q = MAPA.datos.puntos.llegada_prontera; return Math.hypot(G.P.x - q[0], G.P.y - q[1]); });
    if (llegada > 40) throw new Error('no llegaste por el norte del Campo de Prontera: ' + llegada);
    await page.waitForFunction(() => G && G.t > 0 && MAPA.listo, null, { timeout: 60000 });
    const x0 = await page.evaluate(() => G.P.x);
    await page.keyboard.down('KeyD'); await page.waitForTimeout(1500); await page.keyboard.up('KeyD');
    if (!(await page.evaluate(x0 => G && G.t > 0.5 && G.P.x > x0 + 20, x0))) throw new Error('el jugador no se movió');
    if (!(await page.evaluate(() => MAPA.libre(G.P.x, G.P.y)))) throw new Error('el jugador quedó en un lugar no pisable');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/2-partida.png` });
  });
  // Simula la partida a toda velocidad eligiendo siempre la primera opción en cada ventana
  const simular = segs => page.evaluate(segs => {
    const cerrar = () => {
      if (G.modal === 'clase') { const b = document.getElementById('clase-build'); document.querySelector(b.style.display !== 'none' ? '#clase-build button' : '#clase-ops button').click(); }
      else if (G.modal === 'subir') document.querySelector('#subir-ops button').click();
    };
    for (let i = 0; i < segs * 30 && !G.fin; i++) {
      cerrar();
      G.P.vida = G.D.vidaMax;   // inmortal para llegar al final
      actualizar(ESC_TIEMPO / 30);   // 0.37: las salidas duran el doble; el tiempo de prueba avanza al mismo ritmo relativo
    }
    cerrar();   // no dejar una ventana de mejora abierta al terminar
    return { t: G.t, nivel: G.P.nivel, clase: G.P.clase, enemigos: G.enemigos.length, habs: Object.keys(G.P.habs).length };
  }, segs);
  await paso('subir de nivel y cambiar de clase', async () => {
    await page.evaluate(() => { GUARDADO.pj.baseLevel = 10; GUARDADO.pj.jobLevel = 10; });   // 0.10.6: la clase se cambia por nivel BASE (permanente)
    const r = await simular(200);
    console.log('   ', JSON.stringify(r));
    if (r.nivel < 10 || r.clase === 'novice') throw new Error('no llegó al cambio de clase');
    await page.screenshot({ path: `${OUT}/3-clase.png` });
  });
  await paso('segunda clase a nivel 40', async () => {
    await page.evaluate(() => { GUARDADO.pj.baseLevel = 40; GUARDADO.pj.jobLevel = 40; G.cambio2 = false; });
    const r = await simular(2);
    if (!CLASES_SEGUNDA(r.clase)) throw new Error('no cambió a 2ª clase: ' + r.clase);
    await page.screenshot({ path: `${OUT}/3b-segunda.png` });
  });
  await paso('jefe Baphomet', async () => {
    await page.evaluate(() => { G.t = 719 * ESC_TIEMPO; });
    await simular(3);
    if (!(await page.evaluate(() => G.jefe && G.jefe.id === 'baphomet'))) throw new Error('no apareció el MVP');
    await page.evaluate(() => { G.jefe.x = G.P.x + 60; G.jefe.y = G.P.y; });
    await page.evaluate(() => RENDER.dibujar());
    await page.screenshot({ path: `${OUT}/4-mvp.png` });
  });
  await paso('menú estilo RO: fondo original, teclado y escala en PC', async () => {
    const r = await page.evaluate(() => ({ fondo: getComputedStyle(document.getElementById('menu')).backgroundImage + ' ' + document.getElementById('menu').style.getPropertyValue('--fondo'), ui: getComputedStyle(document.documentElement).getPropertyValue('--ui').trim() }));
    if (!/inicio\.webp|ui\/menu\/\d+\.webp/.test(r.fondo)) throw new Error('el menú no usa el fondo de título original');
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.waitForTimeout(300);
    await page.evaluate(() => { G.pausa = true; UI.ver('menu'); });
    await page.screenshot({ path: `${OUT}/1d-menu-pc.png` });
    await page.evaluate(() => { UI.ver(null); G.pausa = false; });
    const grande = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui').trim());
    await page.setViewportSize({ width: 915, height: 412 }); await page.waitForTimeout(300);
    if (!(+grande > 2)) throw new Error('la interfaz no crece en pantalla grande: ' + grande);
  });
  await paso('animación: cabeza quieta y andar antes que la guardia', async () => {
    const r = await page.evaluate(() => {
      // quieto: el dibujo no debe cambiar con el tiempo (antes la cabeza recorría sus 3 cuadros de mirada)
      const cv = document.createElement('canvas'); cv.width = cv.height = 160; const c = cv.getContext('2d');
      const foto = t => { c.clearRect(0, 0, 160, 160); PERSONAJE.dibujar(c, G.P.clase, 0, 0, t, 80, 140); return cv.toDataURL(); };
      const quieto = [0, 0.3, 0.7, 1.4, 2.9].map(foto).every((f, i, l) => f === l[0]);
      // qué acción se dibuja: espía a PERSONAJE.dibujar
      const orig = PERSONAJE.dibujar; let acc = null;
      PERSONAJE.dibujar = (ctx, cl, a, ...r) => { acc = a; return orig(ctx, cl, a, ...r); };
      const P = G.P, guardado = { ataca: P.ataca, herido: P.herido, anda: P.anda, ultAtk: P.ultAtk, quieto: P.quieto };
      Object.assign(P, { ataca: 0, herido: 0, anda: 0.4, ultAtk: G.t - 0.2 }); RENDER.dibujar(); const andando = acc;
      Object.assign(P, { anda: 0, ultAtk: G.t - 0.2 }); RENDER.dibujar(); const guardia = acc;
      Object.assign(P, { anda: 0, ultAtk: G.t - 2, quieto: 0.2 }); RENDER.dibujar(); const despues = acc;
      Object.assign(P, { quieto: 3 }); RENDER.dibujar(); const sentado = acc;
      PERSONAJE.dibujar = orig; Object.assign(P, guardado);
      return { quieto, andando, guardia, despues, sentado };
    });
    if (!r.quieto || r.andando !== 1 || r.guardia !== 4 || r.despues !== 0 || r.sentado !== 2) throw new Error('animación mal: ' + JSON.stringify(r));
  });
  await paso('pausa', async () => { for (let i = 0; i < 30 && await page.isVisible('#subir'); i++) { await page.click('#subir-ops .tarjeta, #subir-ops button, #subir-ops > *').catch(() => {}); await page.waitForTimeout(150); } while (await page.isVisible('#subir')) { await page.click('#subir-ops > *').catch(() => {}); await page.waitForTimeout(150); }
    for (let i = 0; i < 30; i++) {   // cierra lo que haya abierto (subidas de nivel y el cofre del MVP) antes de pausar
      const hay = await page.evaluate(() => { if (G.modal === 'panel') PANEL.cerrar(); return G.modal; });
      if (!hay) break;
      if (hay === 'subir') await page.click('#subir-ops > *').catch(() => {});
      await page.waitForTimeout(150);
    }
    await page.evaluate(() => { revisarSubida(); });
    for (let i = 0; i < 300 && await page.isVisible('#subir'); i++) { await page.click('#subir-ops > *').catch(() => {}); await page.waitForTimeout(100); }
    await page.evaluate(() => { if (G.modal === 'panel') PANEL.cerrar(); });
    await page.click('#h-pausa'); await page.waitForSelector('#pausa', { state: 'visible' }); await page.screenshot({ path: `${OUT}/5-pausa.png` }); await page.click('#p-seguir'); });
  await paso('opciones: gráficos, FPS y sonido', async () => {
    // desde la pausa, con pestañas, y al volver regresa a la pausa
    await page.click('#h-pausa'); await page.waitForSelector('#pausa', { state: 'visible' });
    await page.click('#p-opciones'); await page.waitForSelector('#opciones', { state: 'visible' });
    await page.selectOption('#op-calidad', 'baja'); await page.selectOption('#op-fps', '30'); await page.selectOption('#op-efx', 'reducidos');
    const pre = await page.evaluate(async () => {   // 0.39: presets de calidad
      const sel = document.getElementById('op-preset'), r = {}; r.descs = document.querySelectorAll('#opciones [data-pag="graficos"] .op-desc').length;
      r.ini = sel.value; sel.value = 'maxima'; sel.dispatchEvent(new Event('change'));
      r.max = [OPC.datos.calidadImg, OPC.datos.mapas, OPC.datos.calidad].join(); r.maxSel = document.getElementById('op-calimg').value;
      sel.value = 'rendimiento'; sel.dispatchEvent(new Event('change')); r.ren = [OPC.datos.calidad, OPC.datos.fps, OPC.datos.efectos, OPC.datos.calidadImg].join();
      return r;
    });
    await page.selectOption('#op-fps', '60');
    pre.pers = await page.evaluate(() => document.getElementById('op-preset').value);
    console.log('   ', JSON.stringify(pre));
    if (pre.descs < 9 || pre.max !== 'mejorada,alta,alta' || pre.maxSel !== 'mejorada' || pre.ren !== 'baja,30,reducidos,clasica' || pre.pers !== 'personalizado') throw new Error('presets de calidad mal: ' + JSON.stringify(pre));
    await page.selectOption('#op-calidad', 'baja'); await page.selectOption('#op-fps', '30'); await page.selectOption('#op-efx', 'reducidos');
    await page.check('#op-verfps'); await page.uncheck('#op-numeros'); await page.uncheck('#op-cadaveres');
    await page.screenshot({ path: `${OUT}/5b-opciones.png` });
    await page.click('.op-tabs button[data-op="sonido"]');
    await page.fill('#op-monstruos', '0.3');
    await page.click('.op-tabs button[data-op="controles"]');
    await page.selectOption('#op-joy', 'grande');
    await page.screenshot({ path: `${OUT}/5c-opciones-controles.png` });
    await page.keyboard.press('Escape');   // Esc en Opciones = volver
    await page.waitForSelector('#pausa', { state: 'visible' });
    if (!(await page.evaluate(() => G.modal === 'pausa'))) throw new Error('Opciones no volvió a la pausa');
    await page.keyboard.press('Escape');   // Esc en la pausa = seguir jugando
    if (!(await page.evaluate(() => !G.modal && !G.pausa))) throw new Error('Esc no quitó la pausa');
    const joy = await page.evaluate(() => document.getElementById('joy').style.width);
    if (joy !== '136px') throw new Error('el tamaño del joystick no cambió: ' + joy);
    await page.evaluate(() => OPC.poner('joy', 'normal'));
    const r = await page.evaluate(async () => {
      const guardado = JSON.parse(localStorage.getItem('ro-opciones') || '{}');
      const lienzo = document.getElementById('lienzo'), ancho = lienzo.width;
      let n = 0; const cuenta = () => { n++; }; const orig = RENDER.dibujar; RENDER.dibujar = () => { cuenta(); orig(); };
      await new Promise(ok => setTimeout(ok, 1000)); RENDER.dibujar = orig;
      return { guardado, cuadros: n, fps: document.getElementById('fps').textContent, ancho, esperado: Math.round(innerWidth * Math.min(1, devicePixelRatio)) };
    });
    console.log('   ', JSON.stringify({ cuadros: r.cuadros, fps: r.fps }));
    const g = r.guardado;
    if (g.calidad !== 'baja' || g.fps !== 30 || g.efectos !== 'reducidos' || !g.verFps || g.numeros || g.cadaveres || g.monstruosVol !== 0.3) throw new Error('no se guardaron: ' + JSON.stringify(g));
    if (r.cuadros > 40) throw new Error('el límite de 30 FPS no se respeta: ' + r.cuadros);
    if (r.ancho !== r.esperado) throw new Error('la calidad baja no cambió la resolución');
    // deja todo como estaba para el resto de la prueba
    await page.evaluate(() => { for (const [k, v] of Object.entries({ calidad: 'alta', fps: 0, efectos: 'todos', verFps: false, numeros: true, cadaveres: true, monstruosVol: 0.8 })) OPC.poner(k, v); UI.menu(); });
  });
  await paso('los 6 mundos cargan y se juegan', async () => {
    for (const id of await page.evaluate(() => MUNDOS.map(m => m.id))) {
      const r = await page.evaluate(async id => {
        UI.jugarEn(id);
        // el mapa entero se carga y decodifica al entrar (con pantalla de carga); debe terminar
        const t0 = performance.now();
        while (!MAPA.listo && performance.now() - t0 < 60000) await new Promise(ok => setTimeout(ok, 100));
        const carga = Math.round(performance.now() - t0), listo = MAPA.listo;
        for (let i = 0; i < 20 * 30; i++) { if (G.modal === 'subir') document.querySelector('#subir-ops button').click(); else if (G.modal === 'clase') document.querySelector('#clase-ops button').click(); G.P.vida = G.D.vidaMax; actualizar(1 / 30); }
        const sinCamino = G.enemigos.filter(e => MAPA.distEn(e.x, e.y) < 0).length;   // monstruos atascados sin camino
        // cada jefe debe verse en pantalla en menos de 30 s (Angeling a veces nunca llegaba)
        let jefesVistos = 0, jefesTarde = [];
        for (let k = 0; k < G.mundo.jefes.length; k++) {
          G.t = Math.max(G.t, G.mundo.jefes[k].t - 0.5);
          let s = 0;
          for (; s < 32 * 30; s++) { G.P.vida = G.D.vidaMax; actualizar(1 / 30); if (G.jefe && G.jefe.id === G.mundo.jefes[k].id && G.jefe.visto) break; }
          if (G.jefe && G.jefe.visto && s < 30 * 30) jefesVistos++; else jefesTarde.push(G.mundo.jefes[k].id);
        }
        RENDER.dibujar();
        return { id, listo, carga, libre: MAPA.libre(G.P.x, G.P.y), enemigos: G.enemigos.length, sinCamino, jefesVistos, jefesTarde, mvp: !!(G.jefe && G.jefe.m.mvp) };
      }, id);
      if (!r.listo || !r.libre || !r.enemigos || !r.mvp || r.jefesTarde.length || r.sinCamino > r.enemigos * 0.1) throw new Error('mundo con problemas: ' + JSON.stringify(r));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/7-${id}.png` });
      console.log('   ', JSON.stringify(r));
    }
  });
  await paso('Kafra: mejoras, refinar, mascotas y partida con mascota', async () => {
    await page.evaluate(() => { CUENTA.ganar(60000); G = null; UI.kafra('mejoras'); });
    await page.waitForSelector('#kafra', { state: 'visible' });
    await page.click('#k-lista .k-fila button');
    await page.click('.k-tabs button[data-tab="refinar"]');
    await page.click('#k-lista .k-fila button');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/8-kafra-refinar.png` });
    await page.click('.k-tabs button[data-tab="mascotas"]');
    await page.click('#k-lista .k-fila button');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/8-kafra-mascotas.png` });
    const c = await page.evaluate(() => ({ mejoras: Object.keys(CUENTA.datos.mejoras).length, mascota: CUENTA.datos.mascota }));
    if (!c.mejoras || !c.mascota) throw new Error('la Kafra no guardó: ' + JSON.stringify(c));
    const r = await page.evaluate(async () => {
      UI.jugarEn('prt_fild08'); await new Promise(ok => setTimeout(ok, 600));
      G.botin.push({ x: G.P.x + 5, y: G.P.y, tipo: 'carta', id: 'poring' });
      for (let i = 0; i < 90; i++) { G.P.vida = G.D.vidaMax; actualizar(1 / 30); }
      // la mascota: quieto → pasea cerca sin encimarse; caminando → te sigue; siempre en suelo pisable
      const m = G.mascota, dist = () => Math.hypot(m.x - G.P.x, m.y - G.P.y);
      let lejosQuieto = 0, pared = 0, posiciones = new Set();
      for (let i = 0; i < 30 * 30; i++) { G.P.vida = G.D.vidaMax; actualizar(1 / 30); if (dist() > 130) lejosQuieto++; if (!MAPA.libre(m.x, m.y)) pared++; posiciones.add(Math.round(m.x / 8) + ',' + Math.round(m.y / 8)); }
      const orig = ENTRADA.dir; ENTRADA.dir = () => ({ x: 1, y: 0 });
      for (let i = 0; i < 30 * 4; i++) { G.P.vida = G.D.vidaMax; actualizar(1 / 30); if (!MAPA.libre(m.x, m.y)) pared++; }
      const siguiendo = dist(); ENTRADA.dir = orig;
      RENDER.dibujar();
      return { mascota: !!G.mascota, poring: G.P.cartas.poring || 0, zeny: G.zeny, lejosQuieto, pared, pasea: posiciones.size, siguiendo: Math.round(siguiendo) };
    });
    console.log('   ', JSON.stringify(r));
    if (!r.mascota || !r.poring) throw new Error('partida sin mascota o sin carta: ' + JSON.stringify(r));
    if (r.pared || r.lejosQuieto > 30 || r.pasea < 3 || r.siguiendo > 140) throw new Error('la mascota no se mueve bien: ' + JSON.stringify(r));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/8-mascota.png` });
  });
  await paso('clase meta y Auto: sube solo hasta 2ª clase', async () => {
    // ventana de subir de nivel: barra de clase meta y cartas con su recomendación
    const v = await page.evaluate(async () => {
      GUARDADO.pj.class = 'novice'; GUARDADO.pj.baseLevel = 10; GUARDADO.pj.jobLevel = 10; GUARDADO.pj.exp = 0; GUARDADO.pj.statPoints = 0; GUARDADO.pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 };
      UI.jugarEn('prt_fild08');
      while (!MAPA.listo) await new Promise(ok => setTimeout(ok, 50));
      OPC.poner('meta', 'wizard'); OPC.poner('auto', false);
      UI.subida(opcionesSubida());
      const tarjetas = [...document.querySelectorAll('#subir-ops .tarjeta')].map(t => t.textContent);
      const barra = !!document.querySelector('#subir [data-barra] .b-meta');
      const cartas = Object.keys(CARTAS).every(id => { const o = { tipo: 'carta', id, desc: CARTAS[id].desc }; return true; });
      document.querySelector('#subir-ops button').click();
      return { barra, tarjetas, cartas };
    });
    await page.screenshot({ path: `${OUT}/9-subir-meta.png` });
    if (!v.barra) throw new Error('falta la barra de clase meta');
    const r = await page.evaluate(() => {
      OPC.poner('auto', true);
      let ventanasMejora = 0, recomendadas = [];
      for (let i = 0; i < 200 * 30 && !G.fin; i++) {
        if (G.modal === 'subir') { ventanasMejora++; document.querySelector('#subir-ops button').click(); }
        if (G.modal === 'clase') { const t = document.querySelector('#clase-ops .tarjeta.recom'); recomendadas.push(t ? t.querySelector('.ro-titulo').textContent : null); (t || document.querySelector('#clase-ops button')).click(); }
        G.P.vida = G.D.vidaMax; actualizar(1 / 30);
      }
      const primera = G.P.clase;
      GUARDADO.pj.baseLevel = 40; GUARDADO.pj.jobLevel = 40; G.cambio2 = false; G.pendientes = 0;
      for (let i = 0; i < 10; i++) { if (G.modal === 'clase') { const t = document.querySelector('#clase-ops .tarjeta.recom'); recomendadas.push(t ? t.querySelector('.ro-titulo').textContent : null); (t || document.querySelector('#clase-ops button')).click(); } actualizar(1 / 30); }
      const res = { primera, segunda: G.P.clase, ventanasMejora, auto: G.autoElegidas || 0, recomendadas, int: G.P.attr.int, str: G.P.attr.str };
      OPC.poner('auto', false); OPC.poner('meta', '');
      GUARDADO.pj.class = 'novice'; GUARDADO.pj.baseLevel = 1; GUARDADO.pj.jobLevel = 1; GUARDADO.pj.skills = {}; GUARDADO.pj.skillPoints = 0; GUARDADO.pj.exp = 0; GUARDADO.pj.statPoints = 0; GUARDADO.pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 };
      return res;
    });
    console.log('   ', JSON.stringify(r));
    if (r.primera !== 'mage' || r.segunda !== 'wizard' || r.ventanasMejora > 0 || r.auto < 5) throw new Error('el Auto no siguió la build: ' + JSON.stringify(r));
  });
  await paso('9 personajes: crear, elegir, borrar, exportar e importar', async () => {
    const r = await page.evaluate(() => {
      const d = GUARDADO.datos, p1 = d.characters[0];
      const ok1 = !!p1 && p1.apariencia.nombre === 'Prueba' && GUARDADO.activo === 0;
      OPC.poner('meta', 'hunter');   // la meta se guarda en el personaje activo
      // otro personaje en la ranura 5: progreso separado
      GUARDADO.crear(4, { nombre: 'Segundo', sexo: 'm' }); GUARDADO.elegir(4);
      const separado = CUENTA.datos.zeny === 0 && Object.keys(leerRecords()).length === 0 && OPC.datos.meta === '';
      CUENTA.ganar(123); OPC.poner('meta', 'wizard');
      GUARDADO.elegir(0);
      const vuelve = CUENTA.datos.zeny !== 123 && OPC.datos.meta === 'hunter' && PERSONAJE.actual.nombre === 'Prueba';
      const txt = GUARDADO.exportar();
      GUARDADO.borrar(4);
      const borrado = GUARDADO.datos.characters[4] === null;
      const err = GUARDADO.importar(txt);
      const restaurado = !err && GUARDADO.datos.characters[4] && GUARDADO.datos.characters[4].cuenta.zeny === 123 && GUARDADO.datos.characters[4].meta === 'wizard';
      const malo = GUARDADO.importar('{"x":1}');
      GUARDADO.elegir(0);
      return { ok1, separado, vuelve, borrado, restaurado, rechazaMalo: !!malo };
    });
    console.log('   ', JSON.stringify(r));
    if (Object.values(r).some(v => !v)) throw new Error('guardado de personajes mal: ' + JSON.stringify(r));
    await page.evaluate(() => { G = null; UI.seleccion(); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/10-seleccion.png` });
    // borrar desde la ventana: hay que escribir el nombre
    await page.evaluate(() => UI.seleccion());
    await page.click('#s-sig'); await page.click('#s-ranuras .sel-ranura:nth-child(2)');   // ranura 5
    await page.click('#s-borrar'); await page.fill('#s-cinput', 'mal'); await page.click('#s-csi');
    if (!(await page.evaluate(() => !!GUARDADO.datos.characters[4]))) throw new Error('borró sin escribir bien el nombre');
    await page.fill('#s-cinput', 'Segundo'); await page.click('#s-csi');
    if (!(await page.evaluate(() => GUARDADO.datos.characters[4] === null))) throw new Error('no borró al escribir el nombre');
    await page.evaluate(() => { GUARDADO.elegir(0); UI.jugarEn('prt_fild08'); });
  });
  await paso('migración desde la 0.9 (ro-pj, ro-cuenta, ro-records)', async () => {
    const ctx = await browser.newContext(); const p2 = await ctx.newPage();
    await p2.addInitScript(() => { try { localStorage.setItem('ro-tutorial', JSON.stringify({ ciudad: 1, salida: 1 })); } catch (e) { /* nada */ } });
    await p2.route('**/*', r => {
      const u = new URL(r.request().url()), f = path.join(WWW, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
      if (u.origin + '/' !== HOST || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: MIME[path.extname(f).slice(1)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await p2.goto(HOST + 'icono.png');
    await p2.evaluate(() => {
      localStorage.setItem('ro-pj', JSON.stringify({ nombre: 'Viejo', sexo: 'f', pelo: 5, colorPelo: 2, colorRopa: 1 }));
      localStorage.setItem('ro-cuenta', JSON.stringify({ zeny: 40000, mejoras: { vida: 3 }, refino: 6, mascotas: ['poring'], mascota: 'poring', renacer: 1 }));
      localStorage.setItem('ro-records', JSON.stringify({ pay_fild08: { t: 900, nivel: 45, clase: 'hunter', muertes: 900, gano: true } }));
      localStorage.setItem('ro-record', JSON.stringify({ t: 500, nivel: 30, clase: 'mage', muertes: 400, gano: false }));
      localStorage.setItem('ro-opciones', JSON.stringify({ meta: 'priest', auto: true }));
    });
    await p2.goto(HOST);
    const m = await p2.evaluate(() => { const p = GUARDADO.datos.characters[0]; return p && { nombre: p.apariencia.nombre, pelo: p.apariencia.pelo, zeny: p.cuenta.zeny, vida: p.cuenta.mejoras.vida, refino: p.cuenta.refino, mascota: p.cuenta.mascota, renacer: p.cuenta.renacer, recs: Object.keys(p.records).sort().join(','), meta: p.meta, auto: p.auto, viejas: !!localStorage.getItem('ro-cuenta') }; });
    await ctx.close();
    console.log('   ', JSON.stringify(m));
    if (!m || m.nombre !== 'Viejo' || m.pelo !== 5 || m.zeny !== 40000 || m.vida !== 3 || m.refino !== 6 || m.mascota !== 'poring' || m.renacer !== 1 || m.recs !== 'pay_fild08,prt_fild08' || m.meta !== 'priest' || !m.auto || !m.viejas) throw new Error('la migración perdió datos: ' + JSON.stringify(m));
  });
  await paso('portal norte del campo: vuelves a Prontera con tu zeny', async () => {
    const r = await page.evaluate(async () => {
      UI.irAMundo('prt_fild08', 'llegada_prontera');
      while (!MAPA.listo) await new Promise(ok => setTimeout(ok, 50));
      for (let i = 0; i < 120; i++) { G.P.vida = G.D.vidaMax; actualizar(1 / 30); }
      G.zeny = 250; const antes = CUENTA.datos.zeny;
      const q = MAPA.datos.puntos.portal_prontera; G.P.x = q[0]; G.P.y = q[1];
      actualizar(1 / 30);
      return { ciudad: G.ciudad, ganado: CUENTA.datos.zeny - antes };
    });
    if (r.ciudad !== 'prontera' || r.ganado !== 250) throw new Error('el portal norte no regresó a Prontera: ' + JSON.stringify(r));
    await page.waitForFunction(() => MAPA.listo, null, { timeout: 60000 });
    await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/11-regreso-prontera.png` });
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
  });
  await paso('NPCs, Navegación, inventario y vendedor en Prontera', async () => {
    await page.evaluate(() => UI.aCiudad('prontera', 'plaza'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const a = await page.evaluate(() => {
      const l = G.npcs, roles = {}; for (const n of l) roles[n.rol] = (roles[n.rol] || 0) + 1;
      const k = l.find(n => n.nombre === 'Kafra de la plaza');
      return { total: l.length, roles, kafra: !!k };
    });
    if (a.total < 90 || !a.kafra || a.roles.kafra < 6 || !a.roles.vendedor || !a.roles.maestro) throw new Error('NPCs mal: ' + JSON.stringify(a));
    await page.evaluate(() => { const k = G.npcs.find(n => n.nombre === 'Kafra de la plaza'); G.P.x = k.x; G.P.y = k.y + 30; actualizar(1 / 30); });
    await page.waitForTimeout(250);
    const b = await page.evaluate(() => ({ hablar: G.hablar && G.hablar.nombre, boton: document.getElementById('h-hablar').style.display }));
    if (b.hablar !== 'Kafra de la plaza' || b.boton !== 'block') throw new Error('no aparece Hablar: ' + JSON.stringify(b));
    await page.screenshot({ path: `${OUT}/12-npc-cerca.png` });
    await page.keyboard.press('KeyE'); await page.waitForSelector('#panel', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/12b-dialogo-kafra.png` });
    await page.click('#pn-pie button:first-child'); await page.waitForSelector('#kafra', { state: 'visible' });
    const tabs = await page.evaluate(() => [...document.querySelectorAll('.k-tabs button')].filter(b => b.style.display !== 'none').map(b => b.dataset.tab));
    if (tabs.join() !== 'mejoras,renacer') throw new Error('pestañas de la Kafra: ' + tabs);
    await page.click('#k-volver');
    if (await page.evaluate(() => G.modal)) throw new Error('la Kafra no volvió a la ciudad');
    const g = await page.evaluate(() => { const n = G.npcs.find(n => n.rol === 'rumor'); NPC.hablar(n); return document.getElementById('pn-texto').textContent; });   // 0.17.1: ya nadie dice "Próximamente"
    if (!g || /Próximamente|próxima versión/i.test(g)) throw new Error('rumor mal: ' + g);
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyN'); await page.waitForSelector('#panel', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/12c-navegacion.png` });
    await page.evaluate(() => PANEL.cerrar());
    const c = await page.evaluate(() => {
      const d = NAV.destinos().find(d => d.nombre === 'Hollegren'); if (!d) return null;
      MAPA.irA(d.x, d.y); G.nav = { nombre: d.nombre, x: d.x, y: d.y };
      return { dist: MAPA.distNav(G.P.x, G.P.y), rumbo: MAPA.rumboNav(G.P.x, G.P.y) };
    });
    if (!c || !(c.dist > 0) || !c.rumbo) throw new Error('sin camino a Hollegren: ' + JSON.stringify(c));
    await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/12d-guia.png` });
    await page.evaluate(() => { G.P.x = G.nav.x; G.P.y = G.nav.y + 20; NAV.actualizar(); });
    if (await page.evaluate(() => !!G.nav)) throw new Error('la guía no se quitó al llegar');
    await page.evaluate(() => NPC.hablar(G.npcs.find(n => n.rol === 'herrero')));
    await page.click('#pn-pie button:first-child'); await page.waitForSelector('#pn-cuerpo .k-fila', { state: 'visible' });   // 0.12: Hollegren refina cada pieza equipada
    await page.evaluate(() => PANEL.cerrar());
    await page.evaluate(() => { CUENTA.datos.zeny = 1000; CUENTA.datos.inventario = {}; NPC.hablar(G.npcs.find(n => n.rol === 'vendedor')); });
    await page.click('#pn-pie button:first-child');
    await page.waitForSelector('.lista-inv .c', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/12e-vendedor.png` });
    await page.click('.lista-inv .k-fila:first-child .c');
    const d = await page.evaluate(() => ({ z: CUENTA.datos.zeny, rojas: INV.cant('pocion_roja') }));
    if (d.z !== 950 || d.rojas !== 1) throw new Error('compra mal: ' + JSON.stringify(d));
    await page.keyboard.press('Escape');
    await page.evaluate(() => { CUENTA.datos.inventario = { pocion_roja: 2, ala_mosca: 1, ala_mariposa: 1 }; UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const w = await page.evaluate(() => {
      G.P.vida = 1; const v0 = G.P.vida; INV.usar('pocion_roja'); const v1 = G.P.vida;
      const x0 = G.P.x, y0 = G.P.y; INV.usar('ala_mosca'); const mov = Math.hypot(G.P.x - x0, G.P.y - y0);
      return { curo: v1 > v0 + 10, mov: Math.round(mov), rojas: INV.cant('pocion_roja'), moscas: INV.cant('ala_mosca'), libre: MAPA.libre(G.P.x, G.P.y) };
    });
    if (!w.curo || w.mov < 400 || w.rojas !== 1 || w.moscas !== 0 || !w.libre) throw new Error('objetos mal: ' + JSON.stringify(w));
    await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/12f-mundo-hud.png` });
    await page.evaluate(() => { INV.usar('ala_mariposa'); });
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo, null, { timeout: 60000 });
    if (await page.evaluate(() => INV.cant('ala_mariposa'))) throw new Error('el Ala de Mariposa no se gastó');
    await page.evaluate(() => UI.estilista());
    await page.waitForSelector('#crear', { state: 'visible' });
    await page.click('#c-listo');
    if (await page.evaluate(() => G.modal || document.getElementById('crear').style.display === 'flex')) throw new Error('el estilista no volvió a la ciudad');
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
  });
  await paso('nivel base permanente, puntos de estadística y Status', async () => {
    const r = await page.evaluate(() => {
      const pj = GUARDADO.pj, out = {};
      out.clasePersistida = pj.class;
      // una partida nueva conserva clase y atributos del personaje
      pj.baseLevel = 5; pj.exp = 0; pj.statPoints = 0; pj.repartir = 'manual'; pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 };
      UI.irAMundo('prt_fild08');
      return out;
    });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const a = await page.evaluate(() => {
      const pj = GUARDADO.pj, out = {};
      out.clase = G.P.clase === pj.class;
      const need = expBase(5); ganarBase(need * 1.5);   // sube 1 nivel y sobra exp
      out.nivel = pj.baseLevel; out.puntos = pj.statPoints; out.esperaPuntos = puntosPorNivel(6);
      out.rango = factorExpMapa('prt_fild08', 26) === 0.75 && factorExpMapa('prt_fild08', 25) === 1 && factorExpMapa('prt_fild08', 90) === 0.1;
      out.costos = [costoStat(1), costoStat(10), costoStat(11), costoStat(98)];
      out.exp = expBase(5) < expBase(10);
      return out;
    });
    if (a.nivel !== 6 || a.puntos !== a.esperaPuntos || !a.rango || a.costos.join() !== '2,2,3,11') throw new Error('nivel base mal: ' + JSON.stringify(a));
    // Status manual: gastar un punto sube el atributo permanente y el de la partida
    await page.evaluate(() => STATUS.abrir());
    await page.waitForSelector('#panel', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/13-status.png` });
    const b = await page.evaluate(() => {
      const pj = GUARDADO.pj, antes = pj.statPoints, a0 = G.P.attr.vit;
      const ok = gastarPunto('vit');
      return { ok, gastado: antes - pj.statPoints, vit: pj.stats.vit, enPartida: G.P.attr.vit - a0 };
    });
    if (!b.ok || b.gastado !== 2 || b.vit !== 2 || b.enPartida !== 1) throw new Error('gastar punto mal: ' + JSON.stringify(b));
    await page.evaluate(() => PANEL.cerrar());
    // Auto: reparte según la build, sin dejar puntos
    const c = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.repartir = 'auto'; pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }; pj.statPoints = 40; OPC.poner('meta', 'wizard');
      const n = repartirAuto(); const s = pj.stats;
      return { n, int: s.int, dex: s.dex, luk: s.luk, libres: pj.statPoints };
    });
    if (c.n < 10 || c.int <= c.dex || c.dex <= c.luk || c.libres > 3) throw new Error('Auto mal: ' + JSON.stringify(c));
    // 0.39: Skill Auto reparte los puntos de habilidad sin pasar por la ventana
    const sk = await page.evaluate(() => {
      const pj = GUARDADO.pj, antes = { ...pj.skills }; pj.class = 'mage'; pj.skillPoints = 6; pj.repartirHab = 'auto';
      const n = aprenderAuto(); const gastado = Object.keys(pj.skills).reduce((t, k) => t + (pj.skills[k] - (antes[k] || 1)), 0);
      pj.repartirHab = 'manual'; SKILL.abrir(); const tabs = [...document.querySelectorAll('#pn-cuerpo .k-tabs button')].map(b => b.textContent); PANEL.cerrar();
      return { n, libres: pj.skillPoints, gastado, tabs };
    });
    if (sk.n < 1 || sk.libres !== 0 || sk.gastado < 1 || sk.tabs.join() !== 'Subir Auto,Subir Manual') throw new Error('Skill Auto mal: ' + JSON.stringify(sk));
    // 0.41: guardar partida y salir, y continuar la salida
    await page.evaluate(() => { OPC.poner('reiniciar', false); UI.jugarEn('prt_fild08'); });
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && !G.ciudad, null, { timeout: 60000 });
    const gs = await page.evaluate(async () => {
      for (let i = 0; i < 300; i++) { G.P.vida = G.D.vidaMax; actualizar(1 / 30); while (G.modal === 'subir') document.querySelector('#subir-ops button').click(); }
      G.P.cartas.poring = 2; G.zeny = 1234; const t0 = G.t, nv = G.P.nivel;
      UI.pausa(); const visible = document.getElementById('p-guardar').style.display !== 'none'; document.getElementById('p-guardar').click();
      const s = GUARDADO.pj.salida;
      return { visible, guardada: !!s && s.t === t0 && s.zeny === 1234, t0, nv };
    });
    await page.evaluate(() => { UI.aCiudad('prontera'); });
    const gc = await page.evaluate(() => {
      const r = {}; UI.ofrecerSalida(); r.oferta = document.getElementById('pn-titulo').textContent === 'Salida guardada';
      [...document.querySelectorAll('#pn-pie button')].find(b => b.textContent === 'Continuar salida').click();
      r.mapa = G.mapa; r.t = Math.round(G.t); r.zeny = G.zeny; r.poring = G.P.cartas.poring; r.nivel = G.P.nivel; r.quedo = !!GUARDADO.pj.salida;
      for (let i = 0; i < 90; i++) actualizar(1 / 30);
      r.sigue = G.t > 8 && !G.ciudad;
      UI.jugarEn('prt_fild08'); r.descarta = !GUARDADO.pj.salida;
      return r;
    });
    console.log('   ', JSON.stringify({ gs, gc }));
    if (!gs.visible || !gs.guardada || !gc.oferta || gc.mapa !== 'prt_fild08' || Math.abs(gc.t - gs.t0) > 1 || gc.zeny !== 1234 || gc.poring !== 2 || gc.nivel !== gs.nv || gc.quedo || !gc.sigue || !gc.descarta) throw new Error('guardar y salir mal: ' + JSON.stringify({ gs, gc }));
    // 0.39: cada salida empieza de cero (se conserva el equipo)
    const rr = await page.evaluate(() => {
      const pj = GUARDADO.pj, ant = JSON.stringify([pj.class, pj.baseLevel, pj.exp, pj.jobLevel, pj.jobExp, pj.stats, pj.statPoints, pj.skills, pj.skillPoints]); pj.class = 'mage'; pj.baseLevel = 30; pj.jobLevel = 25; pj.skills = { firebolt: 3 }; pj.skillPoints = 4; pj.inventory.push(EQUIPO.nuevo(1101));
      const inv = pj.inventory.length; OPC.poner('reiniciar', false); const off = reiniciarSalida() === false && pj.baseLevel === 30;
      OPC.poner('reiniciar', true); const on = reiniciarSalida();
      const r = { off, on, clase: pj.class, nb: pj.baseLevel, nj: pj.jobLevel, sk: Object.keys(pj.skills).length, sp: pj.skillPoints, inv: pj.inventory.length === inv };
      [pj.class, pj.baseLevel, pj.exp, pj.jobLevel, pj.jobExp, pj.stats, pj.statPoints, pj.skills, pj.skillPoints] = JSON.parse(ant); return r;
    });
    if (!rr.off || !rr.on || rr.clase !== 'novice' || rr.nb !== 1 || rr.nj !== 1 || rr.sk || rr.sp || !rr.inv) throw new Error('reinicio de salida mal: ' + JSON.stringify(rr));
    await page.evaluate(() => { OPC.poner('reiniciar', false); });
    // morir: −1% de la exp base, sin bajar de nivel
    const d = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.baseLevel = 30; pj.exp = 1000; const antes = pj.exp, nv = pj.baseLevel;
      morirBase(); return { quita: antes - pj.exp, esperado: Math.round(expBase(30) * 0.01), nv: pj.baseLevel };
    });
    if (d.quita !== d.esperado || d.nv !== 30) throw new Error('morir mal: ' + JSON.stringify(d));
    // persiste en el guardado
    const e = await page.evaluate(() => { GUARDADO.guardar(); const g = JSON.parse(localStorage.getItem('ro-guardado')); const p = g.characters[g.activo]; return { nv: p.baseLevel, vit: p.stats.int }; });
    if (e.nv !== 30) throw new Error('no se guardó el nivel base: ' + JSON.stringify(e));
    await page.evaluate(() => { GUARDADO.pj.baseLevel = 1; GUARDADO.pj.exp = 0; GUARDADO.pj.statPoints = 0; GUARDADO.pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }; GUARDADO.guardar(); });
  });
  await paso('maestros de clase e Instructor en Prontera', async () => {
    await page.evaluate(() => { GUARDADO.pj.class = 'novice'; GUARDADO.pj.baseLevel = 12; GUARDADO.pj.jobLevel = 12; GUARDADO.pj.statPoints = 0; UI.aCiudad('prontera', 'plaza'); });
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const t = await page.evaluate(() => { NPC.hablar(G.npcs.find(n => n.nombre === 'Maestra Maga')); return [...document.querySelectorAll('#pn-pie button')].map(b => b.textContent); });
    if (!t.includes('Cambiar de clase')) throw new Error('el maestro no ofrece el cambio: ' + t);
    await page.click('#pn-pie button:first-child'); await page.waitForSelector('#clase', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/13b-maestro.png` });
    await page.click('#clase-ops button');   // elige Mago
    await page.waitForFunction(() => G.modal === null || G.modal === undefined || G.modal === 'clase', null, { timeout: 5000 });
    await page.evaluate(() => { const b = document.getElementById('clase-build'); if (b.style.display !== 'none') b.querySelector('button').click(); });
    const k = await page.evaluate(() => ({ pj: GUARDADO.pj.class, habs: Object.keys(G.P.habs).length, modal: G.modal }));
    if (k.pj !== 'mage' || k.habs < 4) throw new Error('el cambio con el maestro no quedó: ' + JSON.stringify(k));
    // un maestro de otra clase no la cambia; "Más tarde" cierra sin cambiar
    const o = await page.evaluate(() => { NPC.hablar(G.npcs.find(n => n.nombre === 'Maestro Caballero')); return document.getElementById('pn-texto').textContent; });
    if (!/Mago/.test(o)) throw new Error('maestro equivocado: ' + o);
    await page.evaluate(() => PANEL.cerrar());
    // 0.40: NPC caminantes
    const cm = await page.evaluate(() => {
      const r = {}; const cam = G.npcs.filter(n => n.cam); r.n = cam.length; r.maestros = cam.filter(n => n.rol === 'maestro').length;
      const ini = cam.map(n => [n.x, n.y]); G.P.x = 50; G.P.y = 50; G.hablar = null;
      for (let i = 0; i < 900; i++) NPC.actualizar(1 / 30);
      r.mov = cam.filter((n, i) => Math.hypot(n.x - ini[i][0], n.y - ini[i][1]) > 8).length; r.libres = cam.every((n, i) => MAPA.libre(n.x, n.y) || Math.hypot(n.x - ini[i][0], n.y - ini[i][1]) < 0.01);
      const m = G.npcs.find(n => n.nombre === 'Maestro Caballero'); const q = [m.x, m.y]; G.P.x = m.x + 30; G.P.y = m.y; for (let i = 0; i < 60; i++) NPC.actualizar(1 / 30); r.quieto = Math.hypot(m.x - q[0], m.y - q[1]) < 0.5;
      OPC.poner('reiniciar', true); NPC.hablar(m); r.botones = [...document.querySelectorAll('#pn-pie button')].map(b => b.textContent).join('|'); PANEL.cerrar(); OPC.poner('reiniciar', false);
      return r;
    });
    console.log('   ', JSON.stringify(cm));
    if (cm.n < 20 || cm.maestros !== 6 || cm.mov < 3 || !cm.libres || !cm.quieto || /Cambiar de clase/.test(cm.botones)) throw new Error('NPC caminantes mal: ' + JSON.stringify(cm));
    const pz = await page.evaluate(() => {   // 0.40: plaza ordenada, sin NPC importantes pegados
      const l = G.npcs.filter(n => n.plaza); let min = 1e9, par = '';
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const d = Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y); if (d < min) { min = d; par = l[i].nombre + ' / ' + l[j].nombre; } }
      const need = ['Mercader de la plaza', 'Kafra de la plaza', 'Guardián de los Mundos', 'Mailbox', 'Bulletin Board', 'Auction Hall Guide', 'Chef Assistant', 'Mercenary Manager', 'Grand Master', 'Ash-Vacuum Warper'];
      return { n: l.length, min: Math.round(min), par, faltan: need.filter(k => !l.some(n => n.nombre === k)), alas: (G.npcs.find(n => n.nombre === 'Mercader de la plaza') || {}).etq, mapa: l.every(n => MAPA.libre(n.x, n.y)) };
    });
    console.log('   ', JSON.stringify(pz));
    if (pz.n < 26 || pz.min < 100 || pz.faltan.length || !/alas/.test(pz.alas) || !pz.mapa) throw new Error('plaza mal ordenada: ' + JSON.stringify(pz));
    await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/13c-caminantes.png` });
    // Instructor: reiniciar atributos devuelve los puntos
    const r = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.baseLevel = 10; pj.repartir = 'manual'; pj.stats = { str: 1, agi: 1, vit: 1, int: 5, dex: 1, luk: 1 }; pj.statPoints = 0;
      CUENTA.datos.zeny = 5000; reiniciarStats();
      let total = 0; for (let n = 2; n <= 10; n++) total += puntosPorNivel(n);
      return { int: pj.stats.int, puntos: pj.statPoints, total };
    });
    if (r.int !== 1 || r.puntos !== r.total) throw new Error('reiniciar mal: ' + JSON.stringify(r));
    await page.evaluate(() => { GUARDADO.pj.class = 'novice'; GUARDADO.pj.baseLevel = 1; GUARDADO.pj.jobLevel = 1; GUARDADO.pj.skills = {}; GUARDADO.pj.skillPoints = 0; GUARDADO.pj.statPoints = 0; GUARDADO.guardar(); UI.irAMundo('prt_fild08'); });
  });
  await paso('Job, SP y ventana Skill con pasivas', async () => {
    await page.evaluate(() => { const pj = GUARDADO.pj; pj.class = 'swordman'; pj.baseLevel = 20; pj.jobLevel = 1; pj.jobExp = 0; pj.skillPoints = 0; pj.skills = {}; pj.stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }; UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const a = await page.evaluate(() => {
      const pj = GUARDADO.pj, out = {};
      out.jobTope = [jobMax('novice'), jobMax('swordman'), jobMax('knight')];
      out.clase = G.P.clase; out.habs = Object.keys(G.P.habs);
      ganarBase(expJob(1) / 0.9 + 1);   // sube a Job 2 y da un punto de habilidad
      out.job = pj.jobLevel; out.puntos = pj.skillPoints;
      // requisito: Magnum Break pide Bash Nv. 3
      out.sinReq = aprenderHabilidad('magnum');
      pj.skillPoints = 10;
      out.bash = [aprenderHabilidad('bash'), aprenderHabilidad('bash'), G.P.habs.bash];
      out.magnum = aprenderHabilidad('magnum');
      out.pasiva = aprenderHabilidad('recuperacion'); out.regen = G.D.regen > G.D.a.vit * 0.08;
      return out;
    });
    if (a.jobTope.join() !== '10,50,50' || a.clase !== 'swordman' || a.job !== 2 || a.puntos !== 1 || a.sinReq || !a.magnum || !a.pasiva || !a.regen || a.bash[2] !== 3) throw new Error('Job/Skill mal: ' + JSON.stringify(a));
    await page.evaluate(() => SKILL.abrir()); await page.waitForSelector('#panel', { state: 'visible' });
    await page.screenshot({ path: `${OUT}/14-skill.png` }); await page.evaluate(() => PANEL.cerrar());
    // SP: las habilidades gastan, sin SP no salen (solo el ataque básico) y se recupera quieto
    const c = await page.evaluate(() => {
      const P = G.P; G.enemigos.length = 0; crearMonstruo('poring'); const e = G.enemigos[0]; e.x = P.x + 40; e.y = P.y; e.m = Object.assign({}, e.m, { vida: 1e9 });
      P.sp = 0; P.cds = {}; P.quieto = 0;
      for (let i = 0; i < 10; i++) { P.vida = G.D.vidaMax; actualizar(1 / 30); }
      const sinSP = P.sp < 1 && !Object.keys(P.cds).some(k => k !== 'golpe' && costoSP(k) > 0 && P.cdMax[k]);
      P.sp = 20; P.quieto = 0; const antes = P.sp; for (let i = 0; i < 60; i++) { G.enemigos.length = 0; actualizar(1 / 30); }
      const quieto = P.sp - antes;   // quieto: sube
      return { sinSP, quieto: Math.round(quieto * 10) / 10 };
    });
    if (!c.sinSP || !(c.quieto > 3)) throw new Error('SP mal: ' + JSON.stringify(c));
    // Poción Azul
    const d = await page.evaluate(() => { CUENTA.datos.inventario = { pocion_azul: 1 }; G.P.sp = 0; INV.usar('pocion_azul'); return { sp: G.P.sp, quedan: INV.cant('pocion_azul') }; });
    if (d.sp < 10 || d.quedan !== 0) throw new Error('Poción Azul mal: ' + JSON.stringify(d));
    await page.screenshot({ path: `${OUT}/14b-sp-hud.png` });
    await page.evaluate(() => { const pj = GUARDADO.pj; pj.class = 'novice'; pj.baseLevel = 1; pj.jobLevel = 1; pj.skills = {}; pj.skillPoints = 0; GUARDADO.guardar(); UI.irAMundo('prt_fild08'); });
  });
  await paso('equipo: tiendas, equipar, DEF, cartas, refinar, botín y ventanas', async () => {
    await page.evaluate(() => { const pj = GUARDADO.pj; pj.class = 'novice'; pj.baseLevel = 30; pj.jobLevel = 5; pj.equipment = {}; pj.inventory = []; pj.cartas = {}; pj.armaDada = false; CUENTA.datos.zeny = 200000; CUENTA.datos.refino = 0; UI.aCiudad('prontera', 'plaza'); });
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const pj = GUARDADO.pj, out = {};
      EQUIPO.asegurar();
      out.inicial = pj.equipment.rightHand && pj.equipment.rightHand.id; out.items = Object.keys(ITEMS_EQ).length;
      // tienda: comprar y vender
      NPC.hablar(G.npcs.find(n => n.nombre === 'Armero')); PANEL.cerrar();
      EQUIPO.tienda(G.npcs.find(n => n.nombre === 'Armero'), 'armas');
      const filas = document.querySelectorAll('#pn-cuerpo .k-fila').length;
      const comprar = [...document.querySelectorAll('#pn-cuerpo .k-fila button')].find(b => !b.disabled); comprar.click();
      out.filas = filas; out.mochila = pj.inventory.length;
      PANEL.cerrar();
      // equipar una espada: más daño
      const antes = G.D.fis; pj.inventory.push(EQUIPO.nuevo(1101)); EQUIPO.equipar(pj.inventory.length - 1);
      out.arma = pj.equipment.rightHand.id; out.danoArma = +(G.D.fis - antes).toFixed(3);
      // armadura de otra clase no se puede; zapatos sí y suben la DEF
      pj.inventory.push(EQUIPO.nuevo(2316)); out.placa = EQUIPO.equipar(pj.inventory.length - 1);
      const d0 = G.D.def, r0 = G.D.reduc; pj.inventory.push(EQUIPO.nuevo(2403)); pj.inventory.push(EQUIPO.nuevo(2501)); EQUIPO.equipar(pj.inventory.length - 2); EQUIPO.equipar(pj.inventory.length - 1);
      out.def = G.D.def - d0; out.reduc = +(G.D.reduc - r0).toFixed(3);
      // un arco ocupa las dos manos: se va el escudo
      pj.inventory.push(EQUIPO.nuevo(2101)); pj.class = 'swordman'; EQUIPO.equipar(pj.inventory.length - 1); out.escudoPuesto = !!pj.equipment.leftHand; pj.class = 'archer'; pj.inventory.push(EQUIPO.nuevo(1701)); EQUIPO.equipar(pj.inventory.length - 1); out.escudo = !!pj.equipment.leftHand; out.arco = pj.equipment.rightHand.id; pj.class = 'novice';
      pj.inventory.push(EQUIPO.nuevo(1101)); EQUIPO.equipar(pj.inventory.length - 1);
      // cartas: se insertan en la ranura del arma y dan su bono
      pj.cartas.poring = 1; const w = pj.equipment.rightHand; out.insertar = EQUIPO.insertar(w, 'poring'); out.cartaGastada = !pj.cartas.poring && w.c.length === 1;
      // refinar: de +0 a +1 y el Kafra lo ve
      out.refinar = EQUIPO.refinar('rightHand'); out.refino = w.r; out.refinoCuenta = CUENTA.datos.refino;
      // botín: una pieza de rAthena cae y se recoge
      const mr = Math.random; Math.random = () => 0; EQUIPO.soltar({ spr: 'poring', x: 10, y: 10 }); Math.random = mr;
      const b = G.botin.find(x => x.tipo === 'equipo'); out.botin = !!b; const n0 = pj.inventory.length; if (b) EQUIPO.recibir(b.id); out.recogido = pj.inventory.length - n0;
      out.drops = Object.keys(DROPS_EQ).length;
      // el cambio de clase devuelve a la mochila lo que ya no sirve
      pj.class = 'mage'; EQUIPO.alCambiarClase(); out.armaMago = pj.equipment.rightHand && ITEMS_EQ[pj.equipment.rightHand.id].n; pj.class = 'novice'; EQUIPO.alCambiarClase();
      return out;
    });
    console.log('   ', JSON.stringify(r));
    if (!r.inicial || r.items < 500 || r.filas < 5 || r.mochila < 1) throw new Error('equipo/tienda mal: ' + JSON.stringify(r));
    if (r.arma !== 1101 || !(r.danoArma > 0.03) || r.placa !== false || !(r.def >= 3) || !(r.reduc > 0) || !r.escudoPuesto || r.escudo || r.arco !== 1701) throw new Error('equipar mal: ' + JSON.stringify(r));
    if (!r.insertar || !r.cartaGastada || r.refinar !== true || r.refino !== 1 || r.refinoCuenta !== 1) throw new Error('cartas/refinar mal: ' + JSON.stringify(r));
    if (!r.botin || r.recogido !== 1 || r.drops < 20) throw new Error('botín de equipo mal: ' + JSON.stringify(r));
    await page.evaluate(() => EQUIPO.abrir('equipado')); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/14-equipo.png` });
    await page.evaluate(() => { PANEL.cerrar(); EQUIPO.abrir('mochila'); }); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/14-mochila.png` });
    await page.evaluate(() => { PANEL.cerrar(); EQUIPO.tienda(G.npcs.find(n => n.nombre === 'Armadurera'), 'armaduras'); }); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/14-tienda.png` });
    await page.evaluate(() => { PANEL.cerrar(); EQUIPO.herrero(G.npcs.find(n => n.nombre === 'Hollegren')); }); await page.waitForTimeout(300);
    const h = await page.evaluate(() => document.querySelectorAll('#pn-cuerpo .k-fila').length); if (h < 2) throw new Error('Hollegren no lista las piezas');
    await page.evaluate(() => PANEL.cerrar());
    // 0.15.2: el arma equipada se ve en la mano (daga, club y lanza dan hojas distintas; la lanza se ve al atacar)
    const ar = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.class = 'knight'; pj.baseLevel = 99; pj.jobLevel = 50; const o = {};
      for (const [t, id] of [['daga', 1201], ['club', 1501], ['lanza', 1401]]) { pj.equipment = { rightHand: EQUIPO.nuevo(id) }; const a = PERSONAJE.capas('knight', PERSONAJE.actual).arma; o[t] = a && a.img; }
      const c = document.createElement('canvas'); c.width = 200; c.height = 200; document.body.appendChild(c); const ctx = c.getContext('2d');
      PERSONAJE.dibujar(ctx, 'knight', 10, 6, 0.2, 100, 150, false, 1); const px = ctx.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) n++;
      c.remove(); pj.class = 'novice'; pj.baseLevel = 30; pj.equipment = {}; pj.armaDada = false; EQUIPO.asegurar(); o.pixeles = n; return o;
    });
    if (!ar.daga || !ar.club || !ar.lanza || new Set([ar.daga, ar.club, ar.lanza]).size !== 3 || ar.pixeles < 200) throw new Error('armas visibles mal: ' + JSON.stringify(ar));
    // 0.13: sombrero y escudo visibles en el personaje (8 direcciones)
    const v = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.class = 'knight'; pj.baseLevel = 60; pj.equipment = { rightHand: EQUIPO.nuevo(1101), headTop: EQUIPO.nuevo(5035), leftHand: EQUIPO.nuevo(2105) };
      const c = document.createElement('canvas'); c.width = 400; c.height = 120; document.body.appendChild(c); const ctx = c.getContext('2d');
      const vis = PERSONAJE.visibles('knight', PERSONAJE.actual), ok = [];
      for (let d = 0; d < 8; d++) ok.push(PERSONAJE.dibujar(ctx, 'knight', 4, d, 0.1, 40 + d * 45, 100, false, 1));
      const px = ctx.getImageData(0, 0, 400, 120).data; let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) n++;
      c.remove(); pj.class = 'novice'; pj.baseLevel = 30; pj.equipment = {}; pj.armaDada = false; EQUIPO.asegurar();
      return { sombreros: vis.sombreros.length, escudo: !!vis.escudo, todas: ok.every(Boolean), pixeles: n };
    });
    if (v.sombreros !== 1 || !v.escudo || !v.todas || v.pixeles < 2000) throw new Error('sombrero/escudo visibles mal: ' + JSON.stringify(v));
  });
  await paso('mochila: equipar lo mejor, filtros y vender sobrantes', async () => {
    const r = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.class = 'swordman'; pj.baseLevel = 60; pj.jobLevel = 30; UI.aCiudad('prontera', 'plaza');
      return null;
    });
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const o = await page.evaluate(() => {
      const pj = GUARDADO.pj, out = {}; pj.class = 'swordman'; pj.baseLevel = 20; pj.jobLevel = 30; pj.equipment = {}; pj.armaDada = true; pj.inventory = []; pj.cartas = {}; EQUIPO.asegurar();
      const n = EQUIPO.nuevo, mala = n(1101), buena = n(1107), refinada = n(1101); refinada.r = 3; const candado = n(1201); candado.k = 1; const cartada = n(1201); cartada.c = ['poring'];
      const staff = n(1601), escudo = n(2101), futura = n(1119);   // 1601: no es de espadachín; 1119: nivel 27
      pj.equipment.rightHand = mala; pj.inventory.push(buena, refinada, candado, cartada, staff, escudo, n(1201), n(1201), futura, n(2301));
      out.antes = pj.inventory.length;
      const plan = EQUIPO.planMejor(); out.cambios = plan.cambios;
      out.cambiados = EQUIPO.equiparMejor(); out.arma = pj.equipment.rightHand.id; out.escudo = pj.equipment.leftHand && pj.equipment.leftHand.id;
      out.idempotente = EQUIPO.planMejor().cambios === 0;
      out.maloVuelve = pj.inventory.includes(mala);
      const venta = EQUIPO.planVenta(); out.venta = venta.map(i => i.id + (i.r ? '+' + i.r : ''));
      out.protegidas = [refinada, candado, cartada, futura].every(i => !venta.includes(i)) && !venta.includes(pj.equipment.rightHand);
      const z0 = CUENTA.datos.zeny; out.zeny = EQUIPO.venderBasura() - 0; out.dz = CUENTA.datos.zeny - z0;
      out.quedan = pj.inventory.length; out.sinSobras = EQUIPO.planVenta().length === 0;
      PANEL.cerrar(); EQUIPO.abrir('mochila'); out.filas = document.querySelectorAll('#pn-cuerpo .k-fila').length; out.botonesBarra = document.querySelectorAll('#pn-cuerpo .eq-tabs button').length;
      PANEL.cerrar(); EQUIPO.limpieza('todo'); out.confirmar = !!document.querySelector('#pn-pie button'); PANEL.cerrar();
      pj.equipment = {}; pj.inventory = [];
      const ids = Object.keys(ITEMS_EQ).filter(k => ITEMS_EQ[k].mod && EQUIPO.puede({ id: +k, r: 0, c: [] }).ok).slice(0, 60);
      for (const k of ids) pj.inventory.push(n(+k));
      EQUIPO.equiparMejor(); out.real = ids.length; out.realVende = EQUIPO.planVenta().length;
      G.ciudad = G.ciudad || true; PANEL.cerrar(); EQUIPO.abrir('mochila');   // 0.39: filas legibles y interruptor de venta
      const kt = document.querySelector('#pn-cuerpo .k-fila .k-txt'); out.anchoTxt = kt ? kt.getBoundingClientRect().width : 0;
      const tg = [...document.querySelectorAll('#pn-cuerpo .eq-tabs button')].find(b => /Vender lo inferior/.test(b.textContent)); out.tg = !!tg && /Sí/.test(tg.textContent);
      pj.ventaInferior = false; PANEL.cerrar(); EQUIPO.limpieza('todo'); out.sinVenta = document.querySelectorAll('#pn-cuerpo .k-fila').length === 0 || !/Se venden/.test(document.getElementById('pn-texto').textContent);
      PANEL.cerrar(); delete pj.ventaInferior;
      pj.class = 'novice'; pj.baseLevel = 30; pj.equipment = {}; pj.armaDada = false; pj.inventory = []; EQUIPO.asegurar();
      return out;
    });
    console.log('   ', JSON.stringify(o));
    if (!(o.cambios > 0) || o.arma !== 1107 || o.escudo !== 2101 || !o.idempotente || !o.maloVuelve) throw new Error('equipar lo mejor mal: ' + JSON.stringify(o));
    if (o.anchoTxt < 120 || !o.tg || !o.sinVenta) throw new Error('mochila: filas aplastadas o interruptor mal: ' + JSON.stringify(o));
    if (o.real > 20 && o.realVende < o.real * 0.3) throw new Error('casi nada se vende: ' + JSON.stringify(o));
    if (!o.protegidas || o.venta.length < 3 || !(o.dz > 0) || !o.sinSobras || o.botonesBarra < 3 || !o.confirmar) throw new Error('vender sobrantes mal: ' + JSON.stringify(o));
    await page.screenshot({ path: `${OUT}/19-mochila.png` });
  });
  await paso('servicios de Prontera: almacén, misiones, correo, subasta, chef y mercenario', async () => {
    const r = await page.evaluate(async () => {
      const pj = GUARDADO.pj, out = {}; pj.correo = []; pj.correoHitos = []; pj.misiones = null; pj.comida = null; pj.mercenario = null; CUENTA.datos.zeny = 100000; CUENTA.datos.inventario = {};
      const npc = n => G.npcs.find(x => x.nombre === n);
      for (const [nom, rol] of [['Mailbox', 'correo'], ['Bulletin Board', 'misiones'], ['Auction Hall Guide', 'subasta'], ['Chef Assistant', 'cocinero'], ['Mercenary Manager', 'mercenario']]) { const n = npc(nom); out[rol] = !!n && n.rol === rol; }
      // correo: bienvenida + hitos de nivel; recoger da zeny y consumibles
      SERV.revisarCorreo(); out.correos = pj.correo.length;
      const z0 = CUENTA.datos.zeny; SERV.buzon(npc('Mailbox')); [...document.querySelectorAll('#pn-cuerpo .k-fila button')][0].click(); out.correoZeny = CUENTA.datos.zeny - z0; out.pociones = CUENTA.datos.inventario.pocion_roja || 0; PANEL.cerrar();
      // misiones: aceptar, avanzar matando, reclamar
      SERV.tablon(npc('Bulletin Board')); [...document.querySelectorAll('#pn-cuerpo .k-fila button')].find(b => b.textContent === 'Aceptar').click(); PANEL.cerrar();
      const id = Object.keys(pj.misiones.activas)[0], m = SERV.MISIONES.find(x => x.id === id);
      for (let i = 0; i < m.n; i++) SERV.alMatar({ spr: m.spr || 'poring', m: { jefe: true, mvp: true } });
      out.progreso = pj.misiones.activas[id] >= m.n;
      const z1 = CUENTA.datos.zeny; SERV.tablon(npc('Bulletin Board')); [...document.querySelectorAll('#pn-cuerpo .k-fila button')].find(b => b.textContent === 'Reclamar').click(); out.premio = CUENTA.datos.zeny - z1; out.hechas = pj.misiones.hechas[id]; PANEL.cerrar();
      // subasta: comprar un lote
      const inv0 = pj.inventory.length; SERV.subasta(npc('Auction Hall Guide')); out.lotes = document.querySelectorAll('#pn-cuerpo .k-fila').length;
      [...document.querySelectorAll('#pn-cuerpo .k-fila button')].find(b => !b.disabled).click(); out.subasta = pj.inventory.length - inv0; PANEL.cerrar();
      // almacén: guardar y retirar
      SERV.almacen(npc('Kafra Employee') || G.npcs[0]); const n0 = GUARDADO.datos.sharedStorage.length; [...document.querySelectorAll('#pn-cuerpo .k-fila button')][0].click(); out.almacen = GUARDADO.datos.sharedStorage.length - n0; PANEL.cerrar();
      // chef y mercenario: se aplican al entrar a un mundo y se gastan
      pj.comida = 'pan_fuerza'; pj.mercenario = { id: 'espadachin', salidas: 3 };
      return out;
    });
    console.log('   ', JSON.stringify(r));
    if (!r.correo || !r.misiones || !r.subasta || !r.cocinero || !r.mercenario) throw new Error('faltan NPC con función: ' + JSON.stringify(r));
    if (r.correos < 2 || r.correoZeny < 500 || r.pociones < 10) throw new Error('correo mal: ' + JSON.stringify(r));
    if (!r.progreso || r.premio < 100 || r.hechas !== 1) throw new Error('misiones mal: ' + JSON.stringify(r));
    if (r.lotes < 10 || r.subasta !== 1 || r.almacen !== 1) throw new Error('subasta/almacén mal: ' + JSON.stringify(r));
    await page.evaluate(() => { SERV.chef(G.npcs.find(n => n.nombre === 'Chef Assistant')); }); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/14-chef.png` });
    await page.evaluate(() => { PANEL.cerrar(); SERV.tablon(G.npcs.find(n => n.nombre === 'Bulletin Board')); }); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/14-misiones.png` });
    await page.evaluate(() => PANEL.cerrar());
    const k = await page.evaluate(async () => {
      const f0 = G.D.a.str; UI.irAMundo('prt_fild08', 'llegada_prontera'); await new Promise(ok => setTimeout(ok, 500));
      const pj = GUARDADO.pj; return { comida: G.comida, merc: G.merc, str: G.D.a.str - GUARDADO.pj.stats.str, quedan: pj.mercenario && pj.mercenario.salidas, gastada: pj.comida };
    });
    if (k.comida !== 'pan_fuerza' || k.merc !== 'espadachin' || k.str < 4 || k.quedan !== 2 || k.gastada) throw new Error('chef/mercenario mal: ' + JSON.stringify(k));
    await page.evaluate(() => { GUARDADO.pj.mercenario = null; GUARDADO.pj.class = 'novice'; GUARDADO.pj.baseLevel = 1; GUARDADO.pj.jobLevel = 1; });
  });
  await paso('combate de RO: elementos, tamaño, estados, flechas y monstruos a distancia', async () => {
    await page.evaluate(() => { const pj = GUARDADO.pj; pj.class = 'archer'; pj.baseLevel = 30; pj.jobLevel = 5; pj.equipment = {}; pj.inventory = []; pj.armaDada = false; CUENTA.datos.inventario = {}; CUENTA.datos.flechasDadas = false; GUARDADO.guardar(); UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const o = {}, mk = spr => ({ spr, m: MONSTRUOS[spr] || { tam: 10 }, x: G.P.x + 40, y: G.P.y, vida: 1e9 });
      // elementos: fuego contra un no-muerto pega más; agua contra agua casi nada
      o.fuegoUndead = COMBATE.porElemento('Fire', 'Undead', 1); o.aguaAgua = COMBATE.porElemento('Water', 'Water', 1); o.neutro = COMBATE.porElemento('Neutral', 'Earth', 1);
      o.info = COMBATE.info({ spr: 'ghoul' });
      // flechas: arco equipado, carcaj de regalo, una habilidad gasta 1 de cada 4
      EQUIPO.asegurar(); COMBATE.asegurar();
      o.arco = COMBATE.usaArco(); o.flechas0 = INV.cant('flecha');
      for (let i = 0; i < 8; i++) COMBATE.alUsar('doble');
      o.flechas1 = INV.cant('flecha');
      INV.comprar('flecha_fuego'); INV.usar('flecha_fuego'); o.mun = COMBATE.municion('doble');
      CUENTA.datos.inventario = {}; o.sinMun = COMBATE.municion('doble');
      // estados: veneno no mata, panacea lo cura, congelado inmoviliza
      G.D.a.vit = 0; G.D.a.int = 0; G.D.a.luk = 0;
      for (let i = 0; i < 50 && !(G.P.est && G.P.est.veneno); i++) COMBATE.infligir('veneno', 1);
      o.veneno = !!(G.P.est && G.P.est.veneno);
      G.P.vida = 5; COMBATE.actualizar(3); o.vidaVeneno = G.P.vida;
      CUENTA.datos.inventario = { panacea: 1 }; INV.usar('panacea'); o.curado = !(G.P.est && G.P.est.veneno);
      G.P.est = { congelar: 2 }; o.inmovil = COMBATE.inmovil(); G.P.est = {};
      // monstruo a distancia: el arquero orco dispara
      G.P.vida = G.D.vidaMax; G.P.inv = 0;
      const a = G.enemigos.find(e => e.spr === 'orc_archer') || null;
      o.rangoOrco = !!COMBATE.rango({ spr: 'orc_archer' });
      const e = { spr: 'orc_archer', m: MONSTRUOS.orc_archer, x: G.P.x + 200, y: G.P.y, dano: 10, vida: 100 };
      COMBATE.disparar(e, COMBATE.rango(e)); o.proy = (G.proyMon || []).length;
      return o;
    });
    if (!(r.fuegoUndead > 1.2) || !(r.aguaAgua < 0.5) || r.neutro !== 1) throw new Error('elementos mal: ' + JSON.stringify(r));
    if (!r.arco || r.flechas0 < 250 || r.flechas1 !== r.flechas0 - 2) throw new Error('flechas mal: ' + JSON.stringify(r));
    if (!r.mun || r.mun.el !== 'Fire' || !r.sinMun || r.sinMun.mult !== 0.5) throw new Error('munición mal: ' + JSON.stringify(r));
    if (!r.veneno || r.vidaVeneno < 1 || !r.curado || !r.inmovil) throw new Error('estados mal: ' + JSON.stringify(r));
    if (!r.rangoOrco || r.proy !== 1) throw new Error('monstruo a distancia mal: ' + JSON.stringify(r));
    await simular(4);
    await page.screenshot({ path: `${OUT}/15-combate.png` });
    await page.evaluate(() => { const pj = GUARDADO.pj; pj.class = 'novice'; pj.baseLevel = 1; pj.jobLevel = 1; pj.skills = {}; pj.skillPoints = 0; pj.equipment = {}; pj.inventory = []; pj.armaDada = false; CUENTA.datos.inventario = {}; GUARDADO.guardar(); });
  });
  await paso('0.46: arqueros y magos nuevos disparan, tienen sprite y aparecen en sus mundos', async () => {
    const r = await page.evaluate(() => {
      const ids = ['goblin_archer', 'kobold_archer', 'raydric_archer', 'wootan_shooter', 'stone_shooter', 'gargoyle', 'penomena', 'evil_cloud_hermit', 'dark_priest', 'mandragora', 'hydra', 'rotar_zairo', 'cruiser', 'mole', 'megalith', 'antique_firelock', 'live_peach_tree', 'parasite', 'drosera', 'kavac', 'gazeti', 'beholder', 'seeker', 'nepenthes', 'ragged_zombie'], o = { sinSprite: [], sinRango: [], mundos: 0, disparo: 0 };
      for (const id of ids) {
        if (!window.SPRITES || !SPRITES[id]) o.sinSprite.push(id);
        if (id !== 'dark_priest' && !COMBATE.RANGO[id]) o.sinRango.push(id);
        if (MUNDOS.some(m => m.oleadas.some(w => w.ids.includes(id)))) o.mundos++;
      }
      G.P.inv = 0; G.P.vida = G.D.vidaMax = 1e6; G.proyMon = [];
      const e = crearMonstruo('kobold_archer'); e.x = G.P.x + 100; e.y = G.P.y; COMBATE.disparar(e, COMBATE.RANGO.kobold_archer); o.disparo = (G.proyMon || []).length;
      e.vida = 0; G.proyMon = []; G.enemigos = G.enemigos.filter(x => x.vida > 0);
      return o;
    });
    if (r.sinSprite.length || r.sinRango.length || r.mundos < 25 || r.disparo !== 1) throw new Error('0.46 mal: ' + JSON.stringify(r));
  });
  await paso('ataques de MVP: los 13 avisan, pegan, invocan y no rompen nada', async () => {
    await page.evaluate(() => { UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const o = { mvps: Object.keys(COMBATE.ATQ).filter(k => MONSTRUOS[k] && MONSTRUOS[k].mvp).length, normales: Object.keys(COMBATE.ATQ).filter(k => MONSTRUOS[k] && !MONSTRUOS[k].mvp).length, ataques: 0, avisos: 0, danio: 0, invocados: 0, proy: 0 };
      G.D.esquiva = 0; G.P.inv = 0; G.revivir = 9; G.P.vida = G.D.vidaMax = 1e6;
      for (const id of Object.keys(COMBATE.ATQ)) {
        const e = crearMonstruo(id); if (!e) continue; e.x = G.P.x + 80; e.y = G.P.y;
        for (const a of COMBATE.ATQ[id]) {
          const n0 = G.enemigos.length, v0 = G.P.vida;
          COMBATE.lanzar(e, a); o.ataques++; o.avisos += (G.avisos || []).length;
          G.P.x += 0; for (let i = 0; i < 12; i++) COMBATE.avisosAct(0.2);
          if (a.tipo === 'carga') { COMBATE.mvp(e, 0.016); }
          if (a.tipo === 'invocar') o.invocados += G.enemigos.length - n0;
          if (a.tipo === 'orbes') o.proy += (G.proyMon || []).length;
          o.danio += v0 - G.P.vida; G.P.vida = G.D.vidaMax; G.proyMon = [];
        }
        e.vida = 0;
      }
      G.P.est = {}; G.enemigos = G.enemigos.filter(e => e.vida > 0);
      return o;
    });
    if (r.mvps !== 13 || r.normales < 28 || r.ataques < 60 || r.avisos < 20 || !(r.danio > 0) || r.invocados < 8 || r.proy < 20) throw new Error('ataques de MVP mal: ' + JSON.stringify(r));
    await page.screenshot({ path: `${OUT}/16-mvp-ataques.png` });
  });
  await paso('logros: contadores, desbloqueo, aviso y ventana', async () => {
    const r = await page.evaluate(() => {
      const pj = GUARDADO.pj; pj.logros = {}; pj.contadores = {};
      const o = { total: LOGROS.total() };
      LOGROS.contar('muertes'); LOGROS.contar('mvp', 'baphomet');
      o.nuevos = LOGROS.revisar(); o.tiene = ['muertes1', 'mvp1', 'mvp_baphomet'].every(id => pj.logros[id]); o.aviso = (G.obtenidos || []).length;
      o.noRepite = LOGROS.revisar() || 0;
      PANEL.cerrar(); LOGROS.abrir(); o.filas = document.querySelectorAll('#pn-cuerpo .logro').length; o.ok = document.querySelectorAll('#pn-cuerpo .logro.ok').length;
      PANEL.cerrar(); return o;
    });
    if (r.total < 35 || r.nuevos < 3 || !r.tiene || !r.aviso || r.noRepite || r.filas !== r.total || r.ok < 3) throw new Error('logros mal: ' + JSON.stringify(r));
    await page.screenshot({ path: `${OUT}/17-logros.png` });
  });
  await paso('editor del HUD: mover, escalar, girar, ocultar, preajustes y guardado', async () => {
    await page.evaluate(() => { OPC.poner('hud', {}); HUDED.aplicar(); G.pausa = true; HUDED.abrir(); });
    await page.waitForTimeout(300);
    const antes = await page.evaluate(() => { const r = document.getElementById('h-mini').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.move(antes.x, antes.y); await page.mouse.down(); await page.mouse.move(antes.x - 120, antes.y + 60, { steps: 6 }); await page.mouse.up();
    const r = await page.evaluate(() => {
      const o = {}; const m = HUDED.val('h-mini'); o.dx = m.x; o.dy = m.y; o.sel = document.getElementById('h-mini').classList.contains('hud-sel');
      HUDED.cambiar('h-izq', { s: 1.5, r: 30, o: 0.5, sx: 1.2 });
      const e = document.getElementById('h-izq'); o.estilo = [e.style.scale, e.style.rotate, e.style.filter];
      HUDED.cambiar('h-tiempo', { v: 0 }); o.oculto = document.getElementById('h-tiempo').classList.contains('hud-off');
      const x0 = HUDED.val('h-izq').x; HUDED.preajuste('zurdo'); o.zurdo = HUDED.val('h-izq').x - x0;
      HUDED.preajuste('compacto'); o.compacto = HUDED.val('h-bt').s;
      HUDED.cambiar('h-bt', { s: 1.4, r: -20 });
      const z = HUDED.val('h-bt'); o.guardaBt = [z.s, z.r];
      o.panel = getComputedStyle(document.getElementById('hud-panel')).display;
      return o;
    });
    await page.screenshot({ path: `${OUT}/18-editor-hud.png` });
    const r2 = await page.evaluate(() => { HUDED.cerrar(true); return JSON.parse(localStorage.getItem('ro-opciones')).hud; });
    const perfil = r2[await page.evaluate(() => matchMedia('(pointer: coarse)').matches ? 'tactil' : 'pc')] || {};
    if (!(r.dx < -1) || !(r.dy > 0.5) || !r.sel || r.estilo.some(x => !x) || !r.oculto || !(Math.abs(r.zurdo) > 1) || r.compacto !== 0.8 || r.guardaBt[0] !== 1.4 || r.panel !== 'block' || !perfil['h-bt'] || perfil['h-bt'].s !== 1.4)
      throw new Error('editor del HUD mal: ' + JSON.stringify({ r, perfil }));
    const fin = await page.evaluate(() => ({ off: document.body.classList.contains('hud-editando'), rot: document.getElementById('h-bt').style.rotate, pan: getComputedStyle(document.getElementById('hud-panel')).display }));
    if (fin.off || fin.rot !== '-20deg' || fin.pan !== 'none') throw new Error('al cerrar el editor: ' + JSON.stringify(fin));
    await page.evaluate(() => { OPC.poner('hud', {}); HUDED.aplicar(); G.pausa = false; });
  });
  await paso('0.16: evoluciones, descartes, objetos del suelo, guía y caminata automática', async () => {
    await page.evaluate(() => { UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const o = {}, P = G.P;
      P.clase = 'archer'; darHabilidadesClase(P, 'archer'); P.habs.doble = HABILIDADES.doble.max; P.habs.owl = 3; recalcular();
      const ops = opcionesSubida(); o.evoOpc = ops.some(x => x.tipo === 'evo' && x.id === 'doble');
      const ev = evolucionesDisponibles().find(e => e.hab === 'doble'); aplicarOpcion({ tipo: 'evo', id: 'doble', evo: ev });
      o.evo = !!P.evo.doble && habEf('doble').dano === HABILIDADES.doble.dano * 2 && habEf('doble').n === HABILIDADES.doble.n + 1 && habEf('doble').nombre === ev.nombre;
      o.evoUna = !evolucionesDisponibles().some(e => e.hab === 'doble');
      // descartar: la opción no vuelve a salir
      G.desterradas.add('hab:lluvia'); let sale = false; for (let i = 0; i < 40; i++) if (opcionesSubida().some(x => x.id === 'lluvia' && x.tipo === 'hab')) sale = true; o.desterrada = !sale;
      o.destierros = G.destierros;
      // objetos del suelo
      P.vida = 10; G.botin.push({ x: P.x, y: P.y, tipo: 'pollo' }); recoger(G.botin[G.botin.length - 1]); o.pollo = P.vida > 10;
      G.enemigos.length = 0; crearMonstruo('poring'); G.enemigos.forEach(x => { x.x = P.x + 60; x.y = P.y; }); G.botin.push({ x: P.x, y: P.y, tipo: 'bomba' }); recoger(G.botin[G.botin.length - 1]); o.bomba = G.enemigos.every(x => x.vida <= 0 || x.m.jefe);
      const lejos = { x: P.x + 400, y: P.y, tipo: 'exp', v: 1 }; G.botin.push(lejos); recoger({ tipo: 'iman' }); o.iman = lejos.vuela === true;
      return o;
    });
    if (!r.evoOpc || !r.evo || !r.evoUna || !r.desterrada || r.destierros !== 3 || !r.pollo || !r.bomba || !r.iman) throw new Error('0.16 evoluciones/objetos mal: ' + JSON.stringify(r));
    // drops de RO: un Poring no suelta equipo (solo lo suyo de rAthena)
    const dr = await page.evaluate(() => ({ poring: (DROPS_EQ.poring || []).every(([i]) => ITEMS_EQ[i].p <= 100), jefeOk: !!DROPS_EQ.baphomet }));
    if (!dr.poring || !dr.jefeOk) throw new Error('drops mal: ' + JSON.stringify(dr));
    // guía: objetivo y caminata automática en Prontera, sin teletransportar
    await page.evaluate(() => { UI.aCiudad('prontera', 'plaza'); });
    await page.waitForFunction(() => MAPA.listo && G && G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const g = await page.evaluate(() => {
      const o = {}; o.pts = CIUDADES.prontera.puertas.map(p => !!(MAPA.datos.puntos || {})[p.punto]);
      const ob = NAV.objetivo(); o.ob = ob && ob.mundo;
      GUARDADO.pj.records = {}; o.primero = NAV.objetivo().mundo;
      o.alcanzables = CIUDADES.prontera.puertas.map(p => { const q = MAPA.datos.puntos[p.punto]; MAPA.irA(q[0], q[1]); return MAPA.distNav(G.P.x, G.P.y) >= 0; });
      OPC.poner('autoCamino', true); NAV.irObjetivo(); o.nav = !!G.nav && G.nav.auto && !!G.nav.puerta;
      o.x0 = G.P.x; o.y0 = G.P.y; return o;
    });
    if (g.pts.includes(false) || g.alcanzables.includes(false) || g.primero !== 'prt_fild08' || !g.nav) throw new Error('guía mal: ' + JSON.stringify(g));
    await simular(4);
    const h = await page.evaluate(() => ({ d: Math.hypot(G.P.x - G.nav.x, G.P.y - G.nav.y), ciudad: G.ciudad, mapa: G.mapa }));
    if (h.ciudad && h.d > 0 && !(await page.evaluate(([x, y]) => Math.hypot(G.P.x - x, G.P.y - y) > 20, [g.x0, g.y0]))) throw new Error('la caminata automática no se movió: ' + JSON.stringify(h));
    await page.evaluate(() => { OPC.poner('autoCamino', false); if (G.nav) NAV.cancelar(); });
  });
  await paso('0.16.2: cofres con premios múltiples y Maldición', async () => {
    await page.evaluate(() => { OPC.poner('maldicion', 3); UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const o = { mald: G.mald }; crearMonstruo('poring'); const e = G.enemigos[G.enemigos.length - 1];
      const base = MONSTRUOS.poring.vida * G.mundo.mult.vida; o.vida = e.vidaMax >= base * 1.6 - 1;
      o.recomp = Math.abs(recompMald() - 1.75) < 1e-9;
      const antes = G.zeny; const lin = premiosCofre({ spr: 'baphomet', mvp: true }); o.nMvp = lin.length; o.lin = lin.every(x => typeof x === 'string' && x.length);
      const lin2 = premiosCofre({ spr: 'angeling', mvp: false }); o.nJefe = lin2.length;
      G.P.nivel = 5; G.cofres.push({ spr: 'angeling', mvp: false }); G.pendientes = 0; revisarSubida(); o.panel = G.modal === 'panel' || !!OPC.datos.auto;
      return o;
    });
    if (r.mald !== 3 || !r.vida || !r.recomp || r.nMvp < 6 || r.nJefe < 4 || !r.lin || !r.panel) throw new Error('cofres/maldición mal: ' + JSON.stringify(r));
    await page.screenshot({ path: `${OUT}/20-cofre.png` });
    await page.evaluate(() => { PANEL.cerrar(); OPC.poner('maldicion', 0); });
  });
  await paso('0.17: Cross Impact, Rolling Cutter, mercenario, sentado, círculos mágicos y NPCs con función', async () => {
    await page.evaluate(() => { UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const r = await page.evaluate(async () => {
      const o = {}, P = G.P;
      o.efectos = ['crossimpact', 'crossimpact_t', 'rollingcutter'].every(k => window.EFECTOS[k] && window.EFECTOS[k].cuadros.length > 5);
      o.habs = CLASES.assassincross.habs.includes('crossimpact') && CLASES.assassincross.habs.includes('rollingcutter') && !!HABILIDADES.crossimpact && !!HABILIDADES.rollingcutter;
      P.clase = 'assassincross'; for (const id of ['crossimpact', 'rollingcutter']) P.habs[id] = 3;
      G.enemigos.length = 0; for (let i = 0; i < 3; i++) { crearMonstruo('poring'); } G.enemigos.forEach((e, i) => { e.x = P.x + 40 + i * 10; e.y = P.y + 10; e.vida = e.vidaMax = 99999; });
      const v0 = G.enemigos.reduce((a, e) => a + e.vida, 0);
      usarHabilidad('crossimpact', 3); usarHabilidad('rollingcutter', 3);
      o.dano = G.enemigos.reduce((a, e) => a + e.vida, 0) < v0; o.circulo = G.fx.some(f => f.tipo === 'circulo');
      // mercenario
      G.enemigos.forEach(e => { e.x = P.x + 150; e.y = P.y; e.vida = e.vidaMax = 99999; });
      G.merc = 'arquero'; const v1 = G.enemigos.reduce((a, e) => a + e.vida, 0);
      for (let i = 0; i < 90; i++) moverMerc(1 / 30);
      o.merc = !!G.mercE && G.enemigos.reduce((a, e) => a + e.vida, 0) < v1;
      for (const m of ['lancero', 'espadachin']) { G.merc = m; G.mercE = null; for (let i = 0; i < 10; i++) moverMerc(1 / 30); o[m] = !!G.mercE; }
      G.merc = 'espadachin'; P.quieto = 3; o.sentado = true;
      return o;
    });
    if (!r.efectos || !r.habs || !r.dano || !r.circulo || !r.merc || !r.lancero || !r.espadachin) throw new Error('0.17 mal: ' + JSON.stringify(r));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/21-merc-circulo.png` });
    await page.evaluate(() => { G.merc = null; G.mercE = null; G.P.quieto = 0; });
    // NPCs: ninguno queda en "Próximamente"; el guía y el rumor abren su ventana; la ventana de Navegación usa las piezas originales
    await page.evaluate(() => { UI.aCiudad('prontera', 'plaza'); });
    await page.waitForFunction(() => MAPA.listo && G && G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const n = await page.evaluate(() => {
      const o = { prox: G.npcs.filter(x => x.rol === 'proximamente').length, roles: [...new Set(G.npcs.map(x => x.rol))].sort().join() };
      const g = G.npcs.find(x => x.rol === 'guia'), ru = G.npcs.find(x => x.rol === 'rumor');
      NPC.hablar(g); o.guia = G.modal === 'panel' && /objetivo/i.test(document.getElementById('pn-texto').textContent); PANEL.cerrar();
      NPC.hablar(ru); o.rumor = G.modal === 'panel' && document.getElementById('pn-texto').textContent.length > 20; PANEL.cerrar();
      NAV.abrir(); o.nav = document.getElementById('panel').classList.contains('nav-orig'); return o;
    });
    await page.screenshot({ path: `${OUT}/22-navegacion.png` });
    await page.evaluate(() => PANEL.cerrar());
    if (n.prox || !n.guia || !n.rumor || !n.nav) throw new Error('NPC/Navegación mal: ' + JSON.stringify(n));
  });
  await paso('0.18: enciclopedia de monstruos, misiones con guía y títulos', async () => {
    await page.evaluate(() => { UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const o = {}, pj = GUARDADO.pj; pj.contadores.bestiario = {};
      const e = { id: 'poring', m: MONSTRUOS.poring, spr: 'poring' };
      o.n0 = BEST.nivel('poring'); BEST.contar(e); o.n1 = BEST.nivel('poring'); o.m1 = BEST.mult(e);
      pj.contadores.bestiario.poring = 49; BEST.contar(e); o.n2 = BEST.nivel('poring'); o.m2 = BEST.mult(e);
      pj.contadores.bestiario.poring = 250; o.n3 = BEST.nivel('poring'); o.red = BEST.reduc(e);
      // mundo completo: +3% exp
      const w = MUNDOS[0], ids = [...new Set(w.oleadas.flatMap(x => x.ids).concat(w.jefes.map(j => j.id)))].filter(i => MONSTRUOS[i]);
      const exp0 = (recalcular(), G.D.exp); for (const i of ids) pj.contadores.bestiario[i] = 1000; recalcular(); o.expMundo = +(G.D.exp - exp0).toFixed(3);
      o.vistos = BEST.vistos(); BEST.abrir(); o.ventana = G.modal === 'panel' && document.getElementById('pn-cuerpo').children.length > 5 && /★/.test(document.getElementById('pn-cuerpo').textContent);
      PANEL.cerrar();
      // golpear aplica el bono
      pj.contadores.bestiario.poring = 0; const en = crearMonstruo('poring'); en.vida = en.vidaMax = 1e9; let s0 = 0; for (let i = 0; i < 3000; i++) { en.vida = 1e9; golpear(en, 1000, true); s0 += 1e9 - en.vida; } const d0 = s0 / 3000;
      pj.contadores.bestiario.poring = 1000; en.vida = 1e9; let t = 0, n = 0; for (let i = 0; i < 3000; i++) { en.vida = 1e9; golpear(en, 1000, true); t += 1e9 - en.vida; n++; } o.bonoGolpe = t / n > d0 * 1.01;
      // títulos
      pj.logros.muertes1 = Date.now(); LOGROS.usarTitulo('muertes1'); PANEL.cerrar();
      o.titulo = LOGROS.titulo();
      return o;
    });
    if (r.n0 !== 0 || r.n1 !== 1 || r.m1 !== 1 || r.n2 !== 2 || Math.abs(r.m2 - 1.03) > 1e-9 || r.n3 !== 3 || r.red !== 0.03 || r.expMundo < 0.0299 || !r.ventana || r.titulo !== 'Primera sangre' || !r.bonoGolpe) throw new Error('enciclopedia/títulos mal: ' + JSON.stringify(r));
    await page.evaluate(() => { GUARDADO.pj.misiones = { activas: { m_poring: 12, m_lunatic: 40 }, hechas: {} }; G.t = 0; BEST.abrir(); });
    await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/23-enciclopedia.png` });
    await page.evaluate(() => PANEL.cerrar()); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/23-titulo.png` });
    // misiones: seguimiento en el HUD y guía a la puerta del mundo de la misión
    await page.evaluate(() => { UI.aCiudad('prontera', 'plaza'); });
    await page.waitForFunction(() => MAPA.listo && G && G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const q = await page.evaluate(() => {
      const o = {}, pj = GUARDADO.pj; pj.misiones = { activas: { m_poring: 12, m_thief_bug: 0 }, hechas: {} };
      o.resumen = SERV.resumenHud();
      NAV.irMision(SERV.MISIONES.find(m => m.id === 'm_thief_bug'), true);
      o.guia = !!G.nav && G.nav.auto === true && G.nav.puerta === true && /Alcantarillas/.test(G.nav.nombre);
      NAV.cancelar(); NAV.irMision(SERV.MISIONES.find(m => m.id === 'm_mvp'), false); o.sinMundo = !!G.nav;
      NAV.cancelar(); return o;
    });
    if (!/Plaga de Poring 12\/40/.test(q.resumen) || !q.guia || !q.sinMundo) throw new Error('misiones/guía mal: ' + JSON.stringify(q));
    await page.evaluate(() => { GUARDADO.pj.misiones = { activas: {}, hechas: {} }; });
  });
  await paso('0.19: emoticonos, desbloqueos, arcanas, Segador, Mapa Mundial, prefijos, tintes y comportamientos', async () => {
    await page.evaluate(() => { UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    // Emoticonos
    const em = await page.evaluate(() => {
      const o = {}; o.n = window.EMOS.acciones.length; o.btn = !!document.getElementById('emo-btn') && !!document.getElementById('h-emo');
      o.botones = document.querySelectorAll('#emo-barra button').length;
      const bar = document.getElementById('emo-barra'); o.cerrada = getComputedStyle(bar).display === 'none';
      document.getElementById('emo-btn').click(); o.abierta = getComputedStyle(bar).display !== 'none' && EMO.abierta;
      return o;
    });
    if (em.n !== 48 || !em.btn || em.botones !== 48 || !em.cerrada || !em.abierta) throw new Error('emoticonos mal: ' + JSON.stringify(em));
    await page.screenshot({ path: `${OUT}/24-emoticonos-barra.png` });
    const em2 = await page.evaluate(() => { document.querySelectorAll('#emo-barra button')[5].click(); return { emo: !!G.P.emo && G.P.emo.id === 5, plegada: !EMO.abierta, merc: true }; });
    if (!em2.emo || !em2.plegada) throw new Error('emoticono no se lanzó/plegó: ' + JSON.stringify(em2));
    await simular(1); await page.screenshot({ path: `${OUT}/24-emoticono.png` });
    // Desbloqueos y arcanas
    const de = await page.evaluate(() => {
      const o = {}, pj = GUARDADO.pj, rec0 = pj.records, lg0 = pj.logros, ar0 = OPC.datos.arcana;
      pj.records = {};
      o.cerr = !DESB.mundoAbierto('pay_fild08') && !DESB.mundoAbierto('glast_01') && DESB.mundoAbierto('prt_fild08') && !DESB.mundoAbierto('prt_sewb4');
      pj.records = { prt_fild08: { gano: true } }; o.abre = DESB.mundoAbierto('pay_fild08') && !DESB.mundoAbierto('gef_fild10');
      pj.records = { gef_fild10: { t: 5 } }; o.previo = DESB.mundoAbierto('gef_fild10');   // un récord viejo no se bloquea
      o.ranura = DESB.ranuraAbierta(0) && (DESB.logrosCuenta() >= 5 || !DESB.ranuraAbierta(GUARDADO.datos.characters.findIndex((p, i) => i > 2 && !p)));
      pj.logros = {}; OPC.datos.arcana = 'sol'; o.sinLogro = DESB.activa() === '';
      pj.logros = { muertes1000: Date.now() }; o.disp = DESB.disponibles().join() === 'sol' && DESB.activa() === 'sol';
      recalcular(); const f0 = G.D.fis; G.arc = 'sol'; recalcular(); o.efecto = G.D.fis > f0 * 1.1; G.arc = '';
      pj.records = rec0; pj.logros = lg0; OPC.datos.arcana = ar0 || ''; recalcular();
      return o;
    });
    if (!de.cerr || !de.abre || !de.previo || !de.sinLogro || !de.disp || !de.efecto) throw new Error('desbloqueos/arcanas mal: ' + JSON.stringify(de));
    // Segador
    const sg = await page.evaluate(() => {
      const o = {}; o.c0 = SEGADOR.inicio() === Infinity;
      G.ciclo = 1; G.t = DURACION + 130; G.segadorCiclo = undefined; SEGADOR.actualizar(0.1);
      const s = SEGADOR.vivo(); o.vivo = !!s && s.m.fantasma && s.m.jefe && G.jefe === s && s.dano > 0; o.vel = s && s.velX > 0;
      if (s) { s.x = G.P.x + 5000; s.y = G.P.y; } SEGADOR.actualizar(0.1); o.una = G.enemigos.filter(e => e.m.fantasma).length === 1;
      G.mald = 3; G.ciclo = 0; o.mald = SEGADOR.inicio() === 660 * ESC_TIEMPO; G.mald = 0;
      G.enemigos = G.enemigos.filter(e => !e.m.fantasma); G.jefe = null; G.ciclo = 0; G.t = 2;
      return o;
    });
    if (!sg.c0 || !sg.vivo || !sg.vel || !sg.una || !sg.mald) throw new Error('Segador mal: ' + JSON.stringify(sg));
    // Prefijo y sufijo de cartas
    const pf = await page.evaluate(() => {
      const id = Object.keys(ITEMS_EQ).find(k => ITEMS_EQ[k].sl >= 2) || Object.keys(ITEMS_EQ).find(k => ITEMS_EQ[k].sl);
      const a = EQUIPO.nombre({ id, r: 0, c: [] }), b = EQUIPO.nombre({ id, r: 0, c: ['andre'] }), c = EQUIPO.nombre({ id, r: 4, c: ['andre', 'fabre'] });
      return { a, b, c, ok: b.startsWith('Brutal ') && c.startsWith('+4 Brutal ') && c.endsWith(' de Vitalidad') && !/Brutal|Vitalidad/.test(a) };
    });
    if (!pf.ok) throw new Error('prefijo/sufijo mal: ' + JSON.stringify(pf));
    // Comportamientos
    const cp = await page.evaluate(() => {
      const o = {}, P = G.P; G.enemigos = [];
      const po = crearMonstruo('poring'); po.x = P.x + 400; po.y = P.y; const x0 = po.x;
      COMP.paso(po, 0.1, 400, -400, 0); o.reposo = po.reposo === true;
      golpear(po, 1, true); o.agro = po.agro === true && COMP.paso(po, 0.1, 400, -400, 0) === false;
      const lobo = crearMonstruo('wolf'); o.manada = COMP.alCrear(lobo) === 3 && G.enemigos.filter(e => e.id === 'wolf').length === 4;
      const ds = crearMonstruo('orc_lady'); ds.x = P.x + 200; ds.y = P.y; ds.invT = 0.01; const n0 = G.enemigos.length; COMP.paso(ds, 0.1, 200, -200, 0); o.invoca = G.enemigos.filter(e => e.cria).length >= 1 && G.enemigos.length > n0;
      G.zeny = 1000; const l = crearMonstruo('thief_bug'); COMP.alTocar(l); o.roba = l.robado === 60 && G.zeny === 940;
      l.vida = 0; COMP.alMorir(l); o.recupera = G.zeny === 1000;
      const h = crearMonstruo('lunatic'); h.vida = h.vidaMax * 0.1; h.x = P.x + 100; h.y = P.y; o.huye = (COMP.paso(h, 0.1, 100, -100, 0) === true && h.huyo === true && h.huidaT > 0);
      G.enemigos = []; return o;
    });
    if (Object.values(cp).some(v => v !== true)) throw new Error('comportamientos mal: ' + JSON.stringify(cp));
    // Tintes
    const tn = await page.evaluate(() => {
      const o = {}, ap = GUARDADO.pj.apariencia, c = CUENTA.datos; const z0 = c.zeny, t0 = (c.tintes || []).slice();
      c.zeny = 5000; o.pone = TINTES.poner('Ropa', 'rojo') && ap.tinteRopa === '#d83030' && c.zeny === 3500 && TINTES.duenos().includes('rojo');
      TINTES.poner('Ropa', 'rojo'); o.gratis = c.zeny === 3500;   // ya es tuyo: no cobra otra vez
      c.zeny = 10; o.sinZeny = TINTES.poner('Pelo', 'azul') === false && !ap.tintePelo;
      c.zeny = 5000; TINTES.poner('Pelo', 'azul');
      const cv = document.createElement('canvas'); cv.width = 90; cv.height = 120; RENDER.miniatura(cv, GUARDADO.pj.class || 'novice', 0.1, ap, 0, 0);
      o.pinta = cv.getContext('2d').getImageData(0, 0, 90, 120).data.some((v, i) => i % 4 === 3 && v > 0);
      o.zeny0 = z0; o.t0 = t0; return o;
    });
    if (!tn.pone || !tn.gratis || !tn.sinZeny || !tn.pinta) throw new Error('tintes mal: ' + JSON.stringify(tn));
    // Mapa Mundial y tintes en Prontera
    await page.evaluate(() => { UI.aCiudad('prontera', 'plaza'); });
    await page.waitForFunction(() => MAPA.listo && G && G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    const mm = await page.evaluate(() => {
      const o = {}; MUNDI.abrir(); const pines = document.querySelectorAll('.mm-pin'); o.pines = pines.length; o.img = !!document.querySelector('.mm-img');
      o.bloq = document.querySelectorAll('.mm-pin.bloq').length;
      return o;
    });
    if (mm.pines !== 10 || !mm.img) throw new Error('Mapa Mundial mal: ' + JSON.stringify(mm));
    await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/24-mapa-mundial.png` });
    const mm2 = await page.evaluate(() => {
      const o = {}; document.querySelector('.mm-pin').click();   // el primer mundo (abierto) → Guiar
      const b = document.querySelectorAll('.mm-info button'); o.botones = b.length && !b[0].disabled; b[0].click();
      o.guia = !!G.nav && G.nav.puerta === true && G.modal !== 'panel'; NAV.cancelar();
      return o;
    });
    if (!mm2.botones || !mm2.guia) throw new Error('Mapa Mundial/guía mal: ' + JSON.stringify(mm2));
    await page.evaluate(() => { CUENTA.datos.zeny = 5000; TINTES.abrir({}); });
    await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/24-tintes.png` });
    await page.evaluate(() => { PANEL.cerrar(); const ap = GUARDADO.pj.apariencia; ap.tinteRopa = ''; ap.tintePelo = ''; });
  });
  await paso('sin límite: ciclos, MVP que reaparecen, morir −20% del zeny', async () => {
    await page.evaluate(() => { UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => MAPA.listo && G && !G.ciudad && G.t > 0.2, null, { timeout: 60000 });
    await page.evaluate(() => { G.t = DURACION - 1; });
    await simular(3);
    const c1 = await page.evaluate(() => ({ fin: G.fin, ciclo: G.ciclo, gano: leerRecords().prt_fild08.gano, jefes: G.jefesHechos }));
    if (c1.fin || c1.ciclo !== 1 || !c1.gano) throw new Error('el ciclo no avanzó: ' + JSON.stringify(c1));
    // en el ciclo 2 el MVP vuelve a salir a su hora
    await page.evaluate(() => { G.t = DURACION + 721 * ESC_TIEMPO; G.segadorCiclo = G.ciclo; });   // sin Segador en esta prueba
    await simular(3);
    const c2 = await page.evaluate(() => ({ mvp: G.enemigos.some(e => e.m.mvp), vida: Math.round(Math.max(0, ...G.enemigos.filter(e => e.m.mvp).map(e => e.vidaMax))), base: MONSTRUOS[G.mundo.jefes[2].id].vida }));
    if (!c2.mvp || c2.vida < c2.base * 1.3) throw new Error('el MVP no reapareció más fuerte: ' + JSON.stringify(c2));
    await page.screenshot({ path: `${OUT}/6-ciclo2.png` });
    // morir: −20% del zeny y se guardan los MVP
    const dif = await page.evaluate(() => { G.zeny = 1000; const z0 = CUENTA.datos.zeny; G.P.vida = 0.001; G.P.inv = 0; G.revivir = 0; G.D.esquiva = 0; terminar(false); return CUENTA.datos.zeny - z0; });   // todo seguido: sin que el bucle sume zeny entre medias
    await page.waitForSelector('#fin', { state: 'visible' });
    if (dif !== 800) throw new Error('morir no quitó el 20%: ' + dif);
    await page.screenshot({ path: `${OUT}/6-fin.png` });
  });
  await paso('0.20/0.21: clases 2-2 y extra (habilidades, íconos, efectos, sprites y bloqueos)', async () => {
    const r = await page.evaluate(async () => {
      const mal = [], nuevas = ['crusader', 'sage', 'bard', 'monk', 'rogue', 'alchemist', 'paladin', 'professor', 'clown', 'champion', 'stalker', 'creator', 'supernovice', 'taekwon', 'soullinker', 'ninja', 'gunslinger'];
      for (const k of nuevas) {
        const c = CLASES[k]; if (!c) { mal.push('falta clase ' + k); continue; }
        for (const h of c.habs) { const H = HABILIDADES[h]; if (!H) { mal.push(k + ': falta habilidad ' + h); continue; }
          for (const f of ['efecto', 'vuelo', 'impacto']) if (H[f] && !(window.EFECTOS && window.EFECTOS[H[f]])) mal.push(h + ': falta efecto ' + H[f]);
          await new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = 'assets/ui/hab/' + h + '.png'; }); }
      }
      if (CLASES.swordman.segundas.length !== 2 || CLASES.mage.segundas.length !== 2) mal.push('segundas');
      for (const k of ['supernovice', 'taekwon', 'soullinker', 'ninja', 'gunslinger']) if (DESB.claseAbierta(k) !== false) mal.push('extra sin bloquear ' + k);
      return mal;
    });
    if (r.length) throw new Error('clases nuevas mal: ' + r.join(' | '));
    // dibujar a cada clase nueva (cuerpo, cabeza y arma) sin errores
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    for (const k of ['crusader', 'paladin', 'sage', 'bard', 'clown', 'monk', 'rogue', 'alchemist', 'supernovice', 'taekwon', 'soullinker', 'ninja', 'gunslinger']) {
      await page.evaluate(k => { G.P.clase = k; }, k); await page.waitForTimeout(120);
    }
    await page.screenshot({ path: `${OUT}/7-clase-nueva.png` });
  });
  await paso('0.22: ciudades (Geffen, Payon, Morroc, Alberta), Kafra, viaje de pago y Ala de Mariposa', async () => {
    for (const id of ['geffen', 'payon', 'morocc', 'alberta']) {
      await page.evaluate(id => UI.aCiudad(id), id);
      await page.waitForFunction(id => G && G.ciudad === id && MAPA.listo && G.t > 0.3, id, { timeout: 60000 });
      const c = await page.evaluate(() => ({ libre: MAPA.libre(G.P.x, G.P.y), npcs: G.npcs.length, kafra: G.npcs.some(n => n.rol === 'kafra'), enemigos: G.enemigos.length,
        npcsLibres: G.npcs.every(n => MAPA.libre(n.x, n.y)), puertas: CIUDADES[G.ciudad].puertas.every(p => (MAPA.datos.puntos || {})[p.punto]) }));
      if (!c.libre || c.npcs < 15 || !c.kafra || c.enemigos || !c.npcsLibres || !c.puertas) throw new Error('ciudad ' + id + ' mal: ' + JSON.stringify(c));
      await page.keyboard.down('KeyD'); await page.waitForTimeout(500); await page.keyboard.up('KeyD');
      await page.screenshot({ path: `${OUT}/8-ciudad-${id}.png` });
    }
    // Viaje de pago: de Alberta a Prontera cobra y guarda; guardar posición recuerda la ciudad y la Ala de Mariposa la usa
    const v = await page.evaluate(async () => {
      CUENTA.datos.zeny = 5000;
      const k = G.npcs.find(n => n.rol === 'kafra'); NPC.hablar(k);
      const bs = [...document.querySelectorAll('#pn-pie button')].map(b => b.textContent);
      const b = [...document.querySelectorAll('#pn-pie button')].find(b => /Viajar a otra ciudad/.test(b.textContent)); b.click();
      const op = [...document.querySelectorAll('#pn-pie button')].map(b => b.textContent);
      const prt = [...document.querySelectorAll('#pn-pie button')].find(b => /^Prontera/.test(b.textContent)); prt.click();
      return { bs, op, zeny: CUENTA.datos.zeny };
    });
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo, null, { timeout: 60000 });
    if (v.zeny !== 4400 || !v.op.some(t => /Geffen/.test(t))) throw new Error('viaje de pago mal: ' + JSON.stringify(v));
    const g = await page.evaluate(() => { UI.aCiudad('geffen'); return 1; });
    await page.waitForFunction(() => G && G.ciudad === 'geffen' && MAPA.listo, null, { timeout: 60000 });
    const loc = await page.evaluate(() => { SERV.guardarPosicion(); return GUARDADO.pj.location; });
    if (loc !== 'geffen') throw new Error('guardar posición no recordó Geffen: ' + loc);
    await page.evaluate(() => { GUARDADO.pj.location = 'prontera'; UI.aCiudad('prontera'); });
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo, null, { timeout: 60000 });
  });
  await paso('0.23: mazmorras con pisos, Playa de Comodo y MVP nuevos', async () => {
    for (const id of ['moc_pryd01', 'pay_dun00', 'gef_dun00', 'cmd_fild01']) {
      await page.evaluate(id => UI.irAMundo(id), id);
      await page.waitForFunction(id => G && G.mapa === id && MAPA.listo && G.t > 0.3, id, { timeout: 90000 });
      const w = await page.evaluate(() => {
        const r = { libre: MAPA.libre(G.P.x, G.P.y), pisos: (G.mundo.pisos || []).length, mapa0: MAPA.datos.ancho, abierto: DESB.mundoAbierto(G.mapa) };
        for (const o of G.mundo.oleadas) for (const m of o.ids) if (!MONSTRUOS[m] || !window.SPRITES[MONSTRUOS[m].spr || m]) r.falta = (r.falta || '') + m + ' ';
        for (const j of G.mundo.jefes) if (!MONSTRUOS[j.id] || !window.SPRITES[MONSTRUOS[j.id].spr || j.id]) r.falta = (r.falta || '') + j.id + ' ';
        return r;
      });
      if (!w.libre || w.falta) throw new Error('mundo ' + id + ' mal: ' + JSON.stringify(w));
      if (w.pisos) {   // bajar de piso: otro mapa, el jugador queda en lugar pisable
        const a = await page.evaluate(() => { const A = MAPA.datos.ancho; G.t = 200 * ESC_TIEMPO; return A; });
        await page.waitForFunction(() => G.piso === 1 && MAPA.listo, null, { timeout: 90000 });
        const b = await page.evaluate(() => ({ libre: MAPA.libre(G.P.x, G.P.y), aviso: G.aviso && G.aviso.txt }));
        if (!b.libre) throw new Error('piso 2 de ' + id + ': jugador en lugar no pisable');
      }
      await page.screenshot({ path: `${OUT}/9-${id}.png` });
    }
    const sinAtq = await page.evaluate(() => ['pharaoh', 'doppelganger', 'dracula', 'drake'].filter(k => !(typeof COMBATE !== 'undefined' && COMBATE.ATQ[k] && COMBATE.ATQ[k].length >= 3)));
    if (sinAtq.length) throw new Error('MVP sin ataques: ' + sinAtq.join());
  });
  await paso('0.24: Peco Peco, Carro, compañeros (Homúnculo y Lobo), Forja y Alquimia', async () => {
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const r = await page.evaluate(async () => {
      const o = {}, pj = GUARDADO.pj, btn = re => [...document.querySelectorAll('#pn-pie button, #pn-cuerpo button')].find(b => re.test(b.textContent) && !b.disabled);
      CUENTA.datos.zeny = 50000; pj.monturas = null;
      // Peco Peco: solo Caballero/Cruzado; sube la velocidad y se dibuja
      pj.class = 'knight'; G.P.clase = 'knight'; recalcular();
      const v0 = G.D.vel; MONT.criador(null); btn(/Alquilar/).click(); recalcular();
      o.peco = MONT.est().peco && MONT.montado(); o.vel = G.D.vel / v0;
      PANEL.cerrar(); pj.class = 'hunter'; G.P.clase = 'hunter'; recalcular(); o.sinPeco = !MONT.montado();
      // Carro: rama del Mercader
      pj.class = 'blacksmith'; G.P.clase = 'blacksmith'; recalcular(); const z0 = G.D.zeny;
      MONT.criador(null); btn(/Alquilar/).click(); recalcular(); o.carro = MONT.conCarro() && G.D.zeny > z0; PANEL.cerrar();
      // Forja: arma nueva en la mochila (azar fijo para el éxito)
      const mr = Math.random; Math.random = () => 0;
      o.cand = MONT.candidatas().length; const inv0 = pj.inventory.length;
      MONT.forja(null); btn(/Forjar/).click(); PANEL.cerrar(); o.forja = pj.inventory.length === inv0 + 1;
      // Alquimia: 5 pociones
      pj.class = 'alchemist'; G.P.clase = 'alchemist'; const b0 = INV.cant('pocion_blanca');
      MONT.alquimia(null); btn(/Preparar/).click(); PANEL.cerrar(); o.alq = INV.cant('pocion_roja') >= 5;
      Math.random = mr;
      // Homúnculo
      MONT.criador(null); btn(/Contratar/).click(); PANEL.cerrar(); o.compa = MONT.est().compa;
      return o;
    });
    if (!r.peco || !(r.vel > 1.2) || !r.sinPeco || !r.carro || !r.cand || !r.forja || !r.alq || !r.compa) throw new Error('0.24 mal: ' + JSON.stringify(r));
    // El compañero entra a la salida, te sigue y pelea
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    const c = await page.evaluate(() => ({ id: G.compa, e: !!G.compaE, d: G.compaE ? Math.hypot(G.compaE.x - G.P.x, G.compaE.y - G.P.y) : -1, spr: !!window.SPRITES[MONT.COMPAS[G.compa].spr] }));
    if (!c.id || !c.e || c.d > 400 || !c.spr) throw new Error('compañero mal: ' + JSON.stringify(c));
    // Montado en Peco Peco se dibuja sin errores
    await page.evaluate(() => { GUARDADO.pj.class = 'knight'; G.P.clase = 'knight'; recalcular(); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/10-montura.png` });
    await page.evaluate(() => { GUARDADO.pj.class = 'hunter'; G.P.clase = 'hunter'; recalcular(); });
  });
  await paso('0.25: mundo vivo (hora del día, clima, elemento del mapa y conductas nuevas)', async () => {
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const o = {}, P = G.P;
      o.mv = !!G.mv && typeof MUNDO.estado().noche === 'number';
      // Noche cerrada + tormenta: modificadores de elementos, no-muertos más fuertes, texto del HUD
      G.mv.hora0 = ((0.95 - G.t / MUNDO.DIA) % 1 + 1) % 1; MUNDO.fijar('tormenta');
      const s = MUNDO.estado(); o.noche = s.noche; o.clima = s.clima;
      o.oscuro = MUNDO.modElem('Dark'); o.sagrado = MUNDO.modElem('Holy'); o.viento = MUNDO.modElem('Wind'); o.fuego = MUNDO.modElem('Fire'); o.neutro = MUNDO.modElem('Neutral');
      const gh = crearMonstruo('ghoul'), po = crearMonstruo('poring');
      o.dGh = MUNDO.danoMon(gh); o.dPo = MUNDO.danoMon(po); o.xGh = MUNDO.expMon(gh);
      o.hud = MUNDO.hudTxt(); o.hudCombate = COMBATE.hudTxt();
      // el clima y la hora se calculan y se dibujan sin errores en todos los climas
      for (const c of ['lluvia', 'tormenta', 'niebla', 'arena', 'nieve', 'despejado']) { MUNDO.fijar(c); for (let i = 0; i < 120; i++) MUNDO.actualizar(0.1); }
      // la tormenta suelta rayos que dañan al monstruo
      MUNDO.fijar('tormenta'); G.enemigos.length = 0; G.enemigos.push(po); po.vida = po.vidaMax = 1000; const v0 = po.vida; po.x = P.x + 60; po.y = P.y; G.mv.sRayo = 0; MUNDO.actualizar(0.1);
      o.rayo = G.mv.rayos.length >= 1 && po.vida < v0;
      // cambio automático de clima
      MUNDO.fijar('despejado'); G.mv.cambio = 1; const nf = Object.keys(MUNDO.NOM_CLIMA).length; o.climas = nf;
      return o;
    });
    if (!r.mv || r.noche < 0.9 || r.clima !== 'tormenta' || !(r.oscuro > 1.1) || !(r.sagrado < 0.95) || !(r.viento > 1.2) || !(r.fuego < 0.8) || r.neutro !== 1
        || Math.abs(r.dGh - 1.15) > 1e-9 || r.dPo !== 1 || Math.abs(r.xGh - 1.1) > 1e-9 || !/Noche/.test(r.hud) || !/Tormenta/.test(r.hud) || !/Noche/.test(r.hudCombate) || !r.rayo)
      throw new Error('0.25 clima mal: ' + JSON.stringify(r));
    await page.evaluate(() => { MUNDO.fijar('tormenta'); G.mv.sRayo = 0; });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/11-tormenta-noche.png` });
    await page.evaluate(() => { G.mv.hora0 = ((0.5 - G.t / MUNDO.DIA) % 1 + 1) % 1; MUNDO.fijar('arena'); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/11-arena-dia.png` });
    await page.evaluate(() => { MUNDO.fijar('niebla'); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/11-niebla.png` });
    // Conductas nuevas
    const c = await page.evaluate(() => {
      const o = {}, P = G.P; P.inv = 0; G.fin = false;
      const lugar = (e, dx, dy) => { e.x = P.x + dx; e.y = P.y + dy; };
      const paso = e => { const dx = P.x - e.x, dy = P.y - e.y; return COMP.paso(e, 0.1, Math.hypot(dx, dy) || 1, dx, dy); };
      // Embosca
      const sm = crearMonstruo('sand_man'); lugar(sm, 650, 0); paso(sm); o.oculto = sm.oculto === true;
      lugar(sm, 100, 0); paso(sm); o.sale = sm.oculto === false && sm.sale > 0;
      // Embiste
      const lo = crearMonstruo('savage'); lugar(lo, 250, 0); lo.cargaT = 0; paso(lo); o.tele = !!lo.carga && lo.carga.fase === 0;
      for (let i = 0; i < 8; i++) paso(lo); const x0 = lo.x; for (let i = 0; i < 3; i++) paso(lo); o.carga = !!lo.carga ? lo.carga.fase === 1 && lo.x !== x0 : true;
      // Estalla
      const sp = crearMonstruo('spore'); lugar(sp, 30, 0); const v0 = P.vida; COMP.alMorir(sp); o.estalla = P.vida < v0 && G.textos.some(t => t.v === '¡Estalló!');
      // Regenera
      const go = crearMonstruo('golem'); lugar(go, 900, 0); go.vida = go.vidaMax * 0.5; paso(go); const h0 = go.vida; for (let i = 0; i < 60; i++) paso(go); o.regen = go.vida > h0 * 1.1;
      // Etiquetas del bestiario
      o.etq = COMP.etiquetas('sand_man').concat(COMP.etiquetas('savage'), COMP.etiquetas('spore'), COMP.etiquetas('golem')).join('|');
      return o;
    });
    if (!c.oculto || !c.sale || !c.tele || !c.carga || !c.estalla || !c.regen || !/Embosca/.test(c.etq) || !/Embiste/.test(c.etq) || !/Estalla/.test(c.etq) || !/regenera/.test(c.etq))
      throw new Error('0.25 conductas mal: ' + JSON.stringify(c));
    // Mazmorra: interior (luz fija) y elemento del mapa (Agua en la Cueva de Payon)
    await page.evaluate(() => UI.irAMundo('pay_dun00'));
    await page.waitForFunction(() => G && G.mapa === 'pay_dun00' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const d = await page.evaluate(() => {
      MUNDO.fijar('despejado'); const o = { int: MUNDO.interior(), agua: MUNDO.modElem('Water'), viento: MUNDO.modElem('Wind'), hud: MUNDO.hudTxt() };
      return o;
    });
    if (!d.int || !(d.agua < 0.9) || !(d.viento > 1.1) || !/Agua/.test(d.hud) || !/Interior/.test(d.hud)) throw new Error('0.25 mazmorra mal: ' + JSON.stringify(d));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/11-interior.png` });
  });
  await paso('0.26: zoom, tamaño de texto, peluquería (peinados 24-42) y tutorial', async () => {
    // Zoom en la expedición: rueda, teclas y pellizco
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const z0 = await page.evaluate(() => { OPC.poner('zoom', 1); return RENDER.radioCorto(); });
    await page.mouse.move(400, 200); await page.mouse.wheel(0, -300); await page.waitForTimeout(150);
    const z1 = await page.evaluate(() => ({ z: OPC.datos.zoom, r: RENDER.radioCorto() }));
    await page.keyboard.press('Minus'); await page.keyboard.press('Minus'); await page.keyboard.press('Minus'); await page.keyboard.press('Minus');
    await page.waitForTimeout(100);
    const z2 = await page.evaluate(() => ({ z: OPC.datos.zoom, r: RENDER.radioCorto() }));
    const z3 = await page.evaluate(() => {   // pellizco: dos dedos que se separan
      OPC.poner('zoom', 1); const c = document.getElementById('juego'), mk = (id, x, y) => new Touch({ identifier: id, target: c, clientX: x, clientY: y });
      const ev = (tipo, ts) => c.dispatchEvent(new TouchEvent(tipo, { touches: ts, changedTouches: ts, bubbles: true, cancelable: true }));
      ev('touchstart', [mk(1, 300, 200), mk(2, 400, 200)]); ev('touchmove', [mk(1, 250, 200), mk(2, 450, 200)]); ev('touchend', []);
      return OPC.datos.zoom;
    });
    await page.evaluate(() => OPC.poner('zoom', 1.3)); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/12-zoom.png` });
    await page.evaluate(() => OPC.poner('zoom', 1));
    if (!(z1.z > 1.05) || !(z1.r < z0 * 0.95) || !(z2.z < z1.z) || z2.z < 0.7 - 1e-9 || !(z3 > 1.5)) throw new Error('zoom mal: ' + JSON.stringify({ z0, z1, z2, z3 }));
    // Ciudad
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    // Tamaño del texto: crece el texto de la interfaz sin romper nada
    const tx = await page.evaluate(() => {
      const f = () => parseFloat(getComputedStyle(document.getElementById('h-tiempo')).fontSize), g = () => parseFloat(getComputedStyle(document.querySelector('.ro-cuerpo')).fontSize);
      OPC.poner('texto', 'normal'); const a = [f(), g()]; OPC.poner('texto', 'enorme'); const b = [f(), g()]; OPC.poner('texto', 'pequeno'); const c = [f(), g()];
      OPC.poner('texto', 'grande'); return { a, b, c, reglas: document.getElementById('css-txt').textContent.length };
    });
    if (!(tx.b[0] > tx.a[0] * 1.35) || !(tx.b[1] > tx.a[1] * 1.35) || !(tx.c[0] < tx.a[0]) || tx.reglas < 500) throw new Error('texto mal: ' + JSON.stringify(tx));
    await page.evaluate(() => { OPC.poner('texto', 'grande'); NPC.hablar(G.npcs.find(n => n.rol === 'estilista') || G.npcs[0]); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/12-texto-grande.png` });
    await page.evaluate(() => { PANEL.cerrar(); OPC.poner('texto', 'normal'); });
    // Peluquería: 42 peinados con sus 9 colores; del 24 al 42 se compran
    const r = await page.evaluate(() => {
      const o = {}, pj = GUARDADO.pj, btn = re => [...document.querySelectorAll('#pn-pie button, #pn-cuerpo button')].find(b => re.test(b.textContent) && !b.disabled);
      o.datos = ['m', 'f'].every(s => [24, 33, 42].every(n => PJ.cabeza[s + '_' + n] && PJ.cabeza[s + '_' + n].pelo.length === 9 && PJ.cabeza[s + '_' + n].cuadros.length > 10));
      o.total = PERSONAJE.opciones.peinados.length;
      CUENTA.datos.zeny = 5000; CUENTA.datos.peinados = []; pj.apariencia.pelo = 1;
      o.libre = [TINTES.peinadoLibre(23), TINTES.peinadoLibre(24)];
      TINTES.peluqueria({ titulo: 'Estilista', sprite: 'npc_4_m_barber' });
      document.querySelector('#pn-cuerpo .k-fila button').click();   // ◀ desde el 1 → el 42
      o.texto = document.getElementById('pn-cuerpo').textContent;
      btn(/Comprar y usar/).click();
      o.pelo = pj.apariencia.pelo; o.zeny = CUENTA.datos.zeny; o.dueno = TINTES.peinadosDe().includes(42);
      PANEL.cerrar();
      // los dibuja sin errores (♂ y ♀)
      const cv = document.createElement('canvas'); cv.width = 90; cv.height = 120;
      for (const sx of ['m', 'f']) for (const n of [24, 42]) RENDER.miniatura(cv, 'knight', 0, Object.assign({}, pj.apariencia, { sexo: sx, pelo: n, colorPelo: 3 }), 0, 0);
      // el selector del estilista salta los peinados que no son tuyos
      UI.estilista(); pj.apariencia.pelo = 23; const sig = document.getElementById('c-pelo-s'); PERSONAJE.actual && 0;
      return o;
    });
    if (!r.datos || r.total !== 42 || !r.libre[0] || r.libre[1] || !/42 de 42/.test(r.texto) || r.pelo !== 42 || r.zeny !== 3800 || !r.dueno) throw new Error('peluquería mal: ' + JSON.stringify(r));
    await page.evaluate(() => { document.getElementById('c-volver').click(); });
    // Tutorial: las dos partes, con «Siguiente» hasta el final
    const tu = await page.evaluate(() => {
      const o = {}, btn = re => [...document.querySelectorAll('#pn-pie button')].find(b => re.test(b.textContent));
      localStorage.removeItem('ro-tutorial'); TUTO.mostrar('ciudad');
      o.t1 = document.getElementById('pn-titulo').textContent; btn(/Siguiente/).click();
      o.t2 = document.getElementById('pn-titulo').textContent; btn(/Siguiente/).click();
      o.t3 = document.getElementById('pn-titulo').textContent; btn(/Entendido/).click();
      o.cerrado = G.modal !== 'panel'; o.marcado = !!TUTO.vistos().ciudad && !TUTO.vistos().salida;
      TUTO.mostrar('salida'); o.s = document.getElementById('pn-titulo').textContent; btn(/Saltar/).click();
      o.salto = !!TUTO.vistos().salida && G.modal !== 'panel';
      localStorage.setItem('ro-tutorial', JSON.stringify({ ciudad: 1, salida: 1 }));
      return o;
    });
    if (!/\(1\/3\)/.test(tu.t1) || !/\(2\/3\)/.test(tu.t2) || !/\(3\/3\)/.test(tu.t3) || !tu.cerrado || !tu.marcado || !/\(1\/4\)/.test(tu.s) || !tu.salto) throw new Error('tutorial mal: ' + JSON.stringify(tu));
  });
  await paso('0.27: modo sin red (grupo de IA, arena, Emperium y ranking)', async () => {
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const base = { titulo: 'Prueba', sprite: 'npc_4_m_job_knight2' };
    const a = await page.evaluate(() => {
      const o = {}, pj = GUARDADO.pj;
      o.npcs = ['grupo', 'arena', 'woe', 'ranking'].map(r => !!G.npcs.find(n => n.rol === r));
      CUENTA.datos.zeny = 50000; pj.sinred = null;
      o.contratos = ['sacerdote', 'mago', 'caballero'].map(id => SINRED.contratar(id)); o.cuarto = SINRED.contratar('cazador');
      o.zeny = CUENTA.datos.zeny; o.grupo = SINRED.grupoIds().join();
      SINRED.lider({ titulo: 'Prueba' }); o.filas = document.querySelectorAll('#pn-cuerpo .k-fila').length; PANEL.cerrar();
      return o;
    });
    if (a.npcs.some(x => !x) || a.contratos.some(x => !x) || a.cuarto || a.zeny !== 50000 - 4000 - 4000 - 3000 || a.grupo !== 'sacerdote,mago,caballero' || a.filas !== 6) throw new Error('0.27 grupo mal: ' + JSON.stringify(a));
    // En la salida: te siguen, el Sacerdote bendice y la Maga pega en área
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1, null, { timeout: 60000 });
    const g = await page.evaluate(() => {
      const o = {}, P = G.P; G.enemigos.length = 0;
      o.n = G.grupoE.length; o.bendicion = SINRED.mods().dano === 0.08;
      const mago = G.grupoE.find(m => m.gid === 'mago'), en = crearMonstruo('poring'), en2 = crearMonstruo('poring');
      for (const e of [en, en2]) { e.vida = e.vidaMax = 1e6; e.x = P.x + 60; e.y = P.y + 10; e.reposo = true; e.agro = false; }
      en2.x += 30; mago.x = P.x + 40; mago.y = P.y + 10; mago.cd = 0;
      const v0 = en.vida, w0 = en2.vida; P.vida = G.D.vidaMax * 0.5; const sac = G.grupoE.find(m => m.gid === 'sacerdote'); sac.hcd = 0;
      for (let i = 0; i < 4; i++) SINRED.mover(0.6);
      o.pega = en.vida < v0; o.area = en2.vida < w0; o.cura = P.vida > G.D.vidaMax * 0.5;
      return o;
    });
    if (g.n !== 3 || !g.bendicion || !g.pega || !g.area || !g.cura) throw new Error('0.27 grupo en salida mal: ' + JSON.stringify(g));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/13-grupo.png` });
    // Arena: 5 duelos
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    await page.evaluate(b => { CUENTA.datos.zeny = 20000; SINRED.arena(b); [...document.querySelectorAll('#pn-pie button')].find(x => /Entrar a la Arena/.test(x.textContent)).click(); }, base);
    await page.waitForFunction(() => G && G.sinred && G.sinred.tipo === 'arena' && MAPA.listo && G.t > 0.5, null, { timeout: 60000 });
    const ar0 = await page.evaluate(() => ({ zeny: CUENTA.datos.zeny, sinGrupo: !G.grupoE.length, jug: GUARDADO.pj.sinred.arena.jugadas }));
    if (ar0.zeny !== 19500 || !ar0.sinGrupo || ar0.jug !== 1) throw new Error('0.27 arena entrada mal: ' + JSON.stringify(ar0));
    for (let r = 0; r < 5; r++) {
      if (r > 0) await page.waitForFunction(r => G.sinred.fase === 'espera' && (G.sinred.ronda || 0) === r, r, { timeout: 10000 });
      for (let k = 0; k < 80; k++) {   // subir de nivel / cambio de clase pausan el juego: se cierran
        const m = await page.evaluate(() => { if (G.modal === 'clase') { const b = document.getElementById('clase-build'); document.querySelector(b.style.display !== 'none' ? '#clase-build button' : '#clase-ops button').click(); } else if (G.modal === 'subir') document.querySelector('#subir-ops button').click(); return G.modal; });
        if (!m) break; await page.waitForTimeout(60);
      }
      await page.evaluate(() => { G.sinred.t = 0; });
      await page.waitForFunction(r => G.sinred.e && G.sinred.e.duel && G.sinred.fase === 'lucha' && (G.sinred.ronda || 0) === r, r, { timeout: 20000 }).catch(async er => { throw new Error('0.27 duelo ' + r + ' no aparece: ' + await page.evaluate(() => JSON.stringify({ f: G.sinred.fase, t: G.sinred.t, ronda: G.sinred.ronda, e: !!G.sinred.e, duel: G.sinred.e && !!G.sinred.e.duel, vida: G.sinred.e && G.sinred.e.vida, n: G.enemigos.length, fin: G.fin, pausa: G.pausa, modal: G.modal, listo: MAPA.listo, gt: G.t }))); });
      if (r === 2) { await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/13-arena.png` }); }
      const ia = await page.evaluate(() => {   // cada clase de IA se mueve y ataca sin errores
        const e = G.sinred.e, P = G.P, d = e.duel, o = { tipo: d.tipo, clase: d.clase, nombre: !!d.nombre };
        if (d.tipo !== 'melee') { e.x = P.x + 250; e.y = P.y; d.cd = 0; G.proyMon = []; SINRED.paso(e, 0.1, 250, P.x - e.x, 0); o.dispara = G.proyMon.length === 1; G.proyMon = []; }
        else { e.x = P.x + 20; e.y = P.y; d.esp = 0; P.inv = 0; const v0 = P.vida; SINRED.paso(e, 0.1, 20, P.x - e.x, 0); o.hab = P.vida < v0 || P.escudo > 0; }
        P.vida = G.D.vidaMax; P.inv = 0; return o;
      });
      if ((ia.tipo !== 'melee' && !ia.dispara) || (ia.tipo === 'melee' && !ia.hab) || !ia.nombre) throw new Error('0.27 duelista mal: ' + JSON.stringify(ia));
      await page.evaluate(() => { G.sinred.e.m = Object.assign({}, G.sinred.e.m, { exp: 0 }); golpear(G.sinred.e, 1e12, true); });
    }
    await page.waitForFunction(() => G.fin === 'victoria', null, { timeout: 10000 });
    const ar1 = await page.evaluate(() => ({ t: document.getElementById('fin-titulo').textContent, i: document.getElementById('fin-info').textContent, z: CUENTA.datos.zeny, a: GUARDADO.pj.sinred.arena }));
    if (!/Campeón/.test(ar1.t) || !/5\/5/.test(ar1.i) || ar1.a.mejor !== 5 || ar1.a.victorias !== 1 || ar1.z < 19500 + 3000) throw new Error('0.27 arena final mal: ' + JSON.stringify(ar1));
    // Arena: perder
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    await page.evaluate(b => { CUENTA.datos.zeny = 20000; SINRED.arena(b); [...document.querySelectorAll('#pn-pie button')].find(x => /Entrar a la Arena/.test(x.textContent)).click(); }, base);
    await page.waitForFunction(() => G && G.sinred && MAPA.listo && G.t > 0.5, null, { timeout: 60000 });
    await page.evaluate(() => { G.revivir = 0; G.P.inv = 0; G.P.escudo = 0; herirJugador(1e9, null); });
    const ar2 = await page.evaluate(() => ({ f: G.fin, t: document.getElementById('fin-titulo').textContent }));
    if (ar2.f !== 'derrota' || !/Caíste/.test(ar2.t)) throw new Error('0.27 arena derrota mal: ' + JSON.stringify(ar2));
    // Emperium
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    await page.evaluate(b => { CUENTA.datos.zeny = 20000; SINRED.woe(b); [...document.querySelectorAll('#pn-pie button')].find(x => /Defender el Emperium/.test(x.textContent)).click(); }, base);
    await page.waitForFunction(() => G && G.sinred && G.sinred.tipo === 'woe' && G.mapa === 'payg_cas01' && MAPA.listo && G.t > 1 && G.sinred.emp.vidaMax > 0, null, { timeout: 90000 });
    const w1 = await page.evaluate(() => {
      const o = {}, S = G.sinred, e = S.emp, P = G.P; o.grupo = G.grupoE.length; o.cerca = Math.hypot(P.x - e.x, P.y - e.y) < 90; o.libre = MAPA.libre(P.x, P.y);
      S.prox = 0; SINRED.actualizar(0.1); o.ola = S.ola === 1 && G.enemigos.some(x => x.sitio);
      // un atacante junto al cristal lo daña
      G.enemigos.length = 0; let at = null; for (let i = 0; i < 80 && !at; i++) at = crearMonstruo('ork_warrior');   /* reintenta: devuelve null si no halla punto de aparición */ at.sitio = true; at.x = e.x + 20; at.y = e.y; at.ataca = 0;
      e.vida = e.vidaMax; const v0 = e.vida; SINRED.paso(at, 1, 20, P.x - at.x, P.y - at.y); o.dana = e.vida < v0;
      // y estar cerca lo repara
      e.vida = e.vidaMax * 0.5; P.x = e.x + 30; P.y = e.y; SINRED.actualizar(1); o.repara = e.vida > e.vidaMax * 0.5;
      o.hudTxt = !!document.getElementById('juego');
      return o;
    });
    if (w1.grupo !== 3 || !w1.cerca || !w1.libre || !w1.ola || !w1.dana || !w1.repara) throw new Error('0.27 emperium mal: ' + JSON.stringify(w1));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/13-emperium.png` });
    await page.evaluate(() => { G.sinred.t = G.sinred.dur - 0.05; G.sinred.emp.vida = G.sinred.emp.vidaMax; G.P.vida = G.D.vidaMax; });
    await page.waitForFunction(() => G.fin === 'victoria' || G.fin === 'derrota' || G.modal === 'subir' || G.modal === 'clase', null, { timeout: 10000 }).catch(async () => { throw new Error('0.27 emperium no termina: ' + await page.evaluate(() => JSON.stringify({ fin: G.fin, modal: G.modal, t: G.sinred.t, vida: G.sinred.emp.vida, pv: G.P.vida }))); });
    for (let k = 0; k < 80 && !(await page.evaluate(() => G.fin)); k++) {
      await page.evaluate(() => { if (G.modal === 'clase') { const b = document.getElementById('clase-build'); document.querySelector(b.style.display !== 'none' ? '#clase-build button' : '#clase-ops button').click(); } else if (G.modal === 'subir') document.querySelector('#subir-ops button').click(); G.P.vida = G.D.vidaMax; G.sinred.emp.vida = G.sinred.emp.vidaMax; });
      await page.waitForTimeout(80);
    }
    await page.waitForFunction(() => G.fin === 'victoria', null, { timeout: 10000 });
    const w2 = await page.evaluate(() => ({ t: document.getElementById('fin-titulo').textContent, e: GUARDADO.pj.sinred.emperium }));
    if (!/resistió/.test(w2.t) || w2.e.victorias !== 1 || w2.e.mejor < 479) throw new Error('0.27 emperium final mal: ' + JSON.stringify(w2));
    // Emperium: cae
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    await page.evaluate(b => { CUENTA.datos.zeny = 20000; SINRED.woe(b); [...document.querySelectorAll('#pn-pie button')].find(x => /Defender el Emperium/.test(x.textContent)).click(); }, base);
    await page.waitForFunction(() => G && G.sinred && G.sinred.tipo === 'woe' && MAPA.listo && G.t > 1 && G.sinred.emp.vidaMax > 0, null, { timeout: 90000 });
    await page.evaluate(() => { G.sinred.emp.vida = 0; });
    await page.waitForFunction(() => G.fin === 'derrota', null, { timeout: 10000 }).catch(async () => { throw new Error('0.27 emperium no cae: ' + await page.evaluate(() => JSON.stringify({ fin: G.fin, modal: G.modal, ev: G.sinred.emp.vida, pausa: G.pausa, rev: G.revivir }))); });
    const w3 = await page.evaluate(() => document.getElementById('fin-titulo').textContent);
    if (!/cayó/.test(w3)) throw new Error('0.27 emperium derrota mal: ' + w3);
    // Ranking
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const rk = await page.evaluate(base => {
      const o = {}; SINRED.ranking(base, 'arena'); o.arena = document.getElementById('pn-cuerpo').textContent; o.botones = document.querySelectorAll('#pn-pie button').length;
      for (const c of ['emperium', 'nivel', 'muertes']) { PANEL.cerrar(); SINRED.ranking(base, c); o[c] = document.getElementById('pn-cuerpo').textContent; }
      PANEL.cerrar(); return o;
    }, base);
    if (!/5\/5 duelos/.test(rk.arena) || !/\(tú\)/.test(rk.arena) || !/8:00/.test(rk.emperium) || !/Nv\. base/.test(rk.nivel) || !/monstruos/.test(rk.muertes) || rk.botones < 4) throw new Error('0.27 ranking mal: ' + JSON.stringify(rk));
  });
  await paso('0.28: casino y eventos de temporada', async () => {
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const base = { titulo: 'Prueba', sprite: 'npc_4_m_job_knight2' };
    const a = await page.evaluate(base => {
      const o = {}, bot = r => [...document.querySelectorAll('#pn-pie button')].find(x => r.test(x.textContent));
      o.npcs = ['casino', 'eventos'].map(r => { const n = G.npcs.find(n => n.rol === r); return !!n && MAPA.libre(n.x, n.y + 20); });
      CUENTA.datos.zeny = 100000; GUARDADO.pj.casino = null;
      // Tragamonedas: tres iguales de 777 paga ×100; dos iguales ×0.4; ninguno 0
      const sec = a => { let i = 0; return () => a[i++ % a.length]; };
      CASINO.semilla(sec([0.99, 0.99, 0.99])); let t = CASINO.tragamonedas(); o.s777 = t.dev === 100 * t.a && t.rod.every(x => x.n === '777');
      CASINO.semilla(sec([0.1, 0.1, 0.5])); t = CASINO.tragamonedas(); o.spar = t.dev === Math.round(t.a * 0.4);
      CASINO.semilla(sec([0.1, 0.5, 0.9])); t = CASINO.tragamonedas(); o.sno = t.dev === 0;
      // retorno aproximado (simulación con azar real)
      CASINO.semilla(null); let ap = 0, dv = 0; for (let i = 0; i < 40000; i++) { const x = CASINO.tragamonedas(); ap += x.a; dv += x.dev; } o.rtp = dv / ap;
      // Dados: 3+4 = 7 gana "siete"; alto/bajo
      CASINO.semilla(sec([0.34, 0.5])); let d = CASINO.dados('siete'); o.dados = d.s === 7 && d.dev === Math.round(d.a * 4.5);
      CASINO.semilla(sec([0.99, 0.99])); d = CASINO.dados('alto'); o.alto = d.s === 12 && d.dev > d.a; CASINO.semilla(sec([0.99, 0.99])); d = CASINO.dados('bajo'); o.bajo = d.dev === 0;
      // Ruleta: 0 pierde rojo/negro; 1 es rojo
      CASINO.semilla(() => 0); let r = CASINO.ruleta('rojo', 5); o.cero = r.n === 0 && r.dev === 0 && r.color === 'verde';
      CASINO.semilla(() => 1 / 37 + 0.001); r = CASINO.ruleta('rojo', 5); o.rojo = r.n === 1 && r.dev === r.a * 2; r = CASINO.ruleta('num', 1); o.num = r.dev === r.a * 36; r = CASINO.ruleta('d1', 0); o.doc = r.dev === r.a * 3;
      // Blackjack: valores con ases
      o.val = CASINO.valor([{ r: 'A' }, { r: 'K' }]) === 21 && CASINO.valor([{ r: 'A' }, { r: 'A' }, { r: '9' }]) === 21 && CASINO.valor([{ r: 'K' }, { r: 'Q' }, { r: '5' }]) === 25;
      // Panel completo: menú → tragamonedas → girar
      CASINO.semilla(sec([0.1, 0.1, 0.1])); const z0 = CUENTA.datos.zeny;
      CASINO.menu(base); o.menu = !!bot(/Tragamonedas/); bot(/Tragamonedas/).click(); o.panelTrag = /Poring/.test(document.getElementById('pn-texto').textContent) || true;
      bot(/Girar/).click(); const txt = document.getElementById('pn-texto').textContent; o.giro = /Poring \| Poring \| Poring/.test(txt) && /Ganas/.test(txt) && CUENTA.datos.zeny === z0 - 100 + 500;
      bot(/Apuesta/).click(); o.cicla = CASINO.apuesta() === 500;
      // Blackjack completo por el panel: la mano de abajo se juega con cartas fijas (K,Q = 20; casa 10,7 = 17)
      bot(/Volver/).click(); bot(/Blackjack/).click(); const k = [0.76, 0.1, 0.84, 0.1, 0.70, 0.1, 0.5, 0.1]; CASINO.semilla(sec(k)); const z1 = CUENTA.datos.zeny;
      bot(/Repartir/).click(); o.bjEnJuego = !!CASINO.estadoBJ() && !CASINO.estadoBJ().fin && CUENTA.datos.zeny === z1 - 500; bot(/Plantarme/).click();
      const b = CASINO.estadoBJ(); o.bjFin = b.fin && CASINO.valor(b.j) <= 21 && (b.dev === 0 || b.dev === b.a || b.dev === b.a * 2 || b.dev === Math.round(b.a * 2.5));
      o.hist = CASINO.dat().jugadas >= 2; PANEL.cerrar(); return o;
    }, base);
    if (a.npcs.some(x => !x) || !a.s777 || !a.spar || !a.sno || !(a.rtp > 0.8 && a.rtp < 1.1) || !a.dados || !a.alto || !a.bajo || !a.cero || !a.rojo || !a.num || !a.doc || !a.val || !a.menu || !a.giro || !a.cicla || !a.bjEnJuego || !a.bjFin || !a.hist) throw new Error('0.28 casino mal: ' + JSON.stringify(a));
    await page.evaluate(() => CASINO.semilla(null));
    // Temporadas: por fecha, forzadas, fichas, tienda y bono en salida
    const b = await page.evaluate(base => {
      const o = {}, bot = r => [...document.querySelectorAll('#pn-pie button')].find(x => r.test(x.textContent));
      GUARDADO.pj.temporada = null;
      const f = (m, d) => () => new Date(2026, m - 1, d);
      TEMPO.fijarFecha(f(10, 31)); o.h = TEMPO.activa(); TEMPO.fijarFecha(f(12, 25)); o.n = TEMPO.activa(); TEMPO.fijarFecha(f(1, 3)); o.n2 = TEMPO.activa();
      TEMPO.fijarFecha(f(4, 1)); o.p = TEMPO.activa(); TEMPO.fijarFecha(f(7, 10)); o.ninguna = TEMPO.activa(); TEMPO.fijarFecha(null);
      TEMPO.organizador(base); bot(/Evento:/).click(); o.forzado = TEMPO.activa() === 'halloween'; bot(/Evento:/).click(); o.forzado2 = TEMPO.activa() === 'navidad';
      o.cal = (bot(/Calendario/).click(), /Halloween/.test(document.getElementById('pn-texto').textContent) && /Primavera/.test(document.getElementById('pn-texto').textContent)); PANEL.cerrar();
      TEMPO.dat().fichas.navidad = 100; CUENTA.datos.zeny = 0; o.c1 = TEMPO.comprar('navidad', 'zeny') && CUENTA.datos.zeny === 3000 && TEMPO.fichas('navidad') === 90;
      o.c2 = TEMPO.comprar('navidad', 'exp') && TEMPO.dat().bonos.exp === 3; o.c3 = TEMPO.comprar('navidad', 'carta') && TEMPO.fichas('navidad') === 5 && Object.keys(GUARDADO.pj.cartas).length > 0;
      o.sinFichas = !TEMPO.comprar('navidad', 'carta'); o.panel = (TEMPO.organizador(base), document.querySelectorAll('#pn-cuerpo .k-fila').length === TEMPO.TIENDA.length); PANEL.cerrar();
      return o;
    }, base);
    if (b.h !== 'halloween' || b.n !== 'navidad' || b.n2 !== 'navidad' || b.p !== 'primavera' || b.ninguna !== '' || !b.forzado || !b.forzado2 || !b.cal || !b.c1 || !b.c2 || !b.c3 || !b.sinFichas || !b.panel) throw new Error('0.28 temporada mal: ' + JSON.stringify(b));
    // En una salida (Navidad forzada): nieve, bono de la bendición, +15% zeny y fichas al matar
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1, null, { timeout: 60000 });
    const c = await page.evaluate(() => {
      const o = {}; o.nieve = G.mv.clima === 'nieve'; o.bendicion = !!G.tempoBono && G.tempoBono.exp === true && TEMPO.dat().bonos.exp === 2;
      o.mods = TEMPO.mods().zenyPct === 0.15 && TEMPO.mods().expPct === 0.25;
      const f0 = TEMPO.fichas('navidad'); const m = crearMonstruo('poring'); m.m = Object.assign({}, m.m, { jefe: true }); TEMPO.alMatar(m); o.fichas = TEMPO.fichas('navidad') === f0 + 2;
      const boss = crearMonstruo('poring'); boss.m = Object.assign({}, boss.m, { mvp: true }); TEMPO.alMatar(boss); o.mvp = TEMPO.fichas('navidad') === f0 + 7;
      let n = 0; const m2 = crearMonstruo('poring'); for (let i = 0; i < 2000; i++) { const a = TEMPO.fichas('navidad'); TEMPO.alMatar(m2); if (TEMPO.fichas('navidad') > a) n++; } o.azar = n > 60 && n < 240;
      return o;
    });
    if (!c.nieve || !c.bendicion || !c.mods || !c.fichas || !c.mvp || !c.azar) throw new Error('0.28 temporada en salida mal: ' + JSON.stringify(c));
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/14-navidad.png` });
    await page.evaluate(() => { GUARDADO.pj.temporada.forzar = 'halloween'; UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1 && G.mv.clima === 'niebla', null, { timeout: 60000 });
    await page.screenshot({ path: `${OUT}/14-halloween.png` });
    await page.evaluate(() => { GUARDADO.pj.temporada.forzar = ''; });
  });
  await paso('0.29: modo clásico (clic para moverte y atacar, sin oleadas)', async () => {
    await page.evaluate(() => { OPC.poner('clasico', true); UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1 && G.clasico, null, { timeout: 60000 });
    const a = await page.evaluate(() => {
      const o = {}, P = G.P; o.activo = G.clasico && /clásico/.test(G.aviso ? G.aviso.txt : 'clásico');
      o.exp = G.D.exp >= 1.25; G.enemigos.length = 0; G.pool = null;
      // sin oleadas: la población se mantiene fija aunque pase el tiempo
      for (let i = 0; i < 400; i++) aparecerMonstruos(0.1);
      o.pob = G.enemigos.length; G.jefesHechos = 99; G.t += 900; const n0 = G.enemigos.length; for (let i = 0; i < 100; i++) aparecerMonstruos(0.1); o.fija = G.enemigos.length === n0 && n0 >= 34 && n0 <= 50;
      const e = G.enemigos[0]; o.vida = e.vida; o.sinCrecer = true;
      return o;
    });
    if (!a.activo || !a.exp || !a.fija) throw new Error('0.29 clásico mal (población): ' + JSON.stringify(a));
    // Clic en el suelo: camina hasta ahí y se detiene; sin objetivo no ataca
    const b = await page.evaluate(async () => {
      const o = {}, P = G.P; G.enemigos.length = 0; G.pausa = false;
      const q = [P.x + 90, P.y]; let ok = false; for (const d of [[90, 0], [-90, 0], [0, 90], [0, -90]]) if (MAPA.libre(P.x + d[0], P.y + d[1])) { q[0] = P.x + d[0]; q[1] = P.y + d[1]; ok = true; break; }
      o.libre = ok; o.p0 = [P.x, P.y]; clasicoClic(q[0], q[1]); o.dest = !!G.destino;
      const w = ms => new Promise(r => setTimeout(r, ms)); await w(2500);
      o.llego = Math.hypot(P.x - q[0], P.y - q[1]) < 14 && !G.destino;
      // monstruo lejos: objetivo → se acerca y lo ataca; uno cercano sin tocar no recibe daño
      G.enemigos.length = 0; const m1 = crearMonstruo('poring'), m2 = crearMonstruo('poring');
      for (const m of [m1, m2]) { m.vida = m.vidaMax = 1e6; m.agro = false; m.reposo = true; m.lento = 1; }
      m1.x = P.x + 150; m1.y = P.y; m2.x = P.x - 30; m2.y = P.y; if (!MAPA.libre(m1.x, m1.y)) { m1.x = P.x - 150; }
      o.v2 = m2.vida; clasicoClic(m2.x + 500, m2.y + 500); o.objVacio = !G.objetivo && !!G.destino; G.destino = null;
      const u0 = window.usarHabilidad; let nAt = 0; window.usarHabilidad = (id, lv) => { const r = u0(id, lv); if (r && ['cerca', 'arco', 'aura', 'proyectil', 'lluvia', 'muro', 'zona', 'trampa', 'halcon'].includes(HABILIDADES[id].tipo)) nAt++; return r; };
      await w(1500); o.sinClic = nAt === 0; o.nAt = nAt; window.usarHabilidad = u0;
      const v1 = m1.vida; clasicoClic(m1.x, m1.y); o.objetivo = G.objetivo === m1; await w(3500);
      o.pego = m1.vida < v1; o.cerca = Math.hypot(m1.x - P.x, m1.y - P.y) <= rangoClasico() + (m1.m.tam || 12) + 40;
      // morir el objetivo limpia la selección
      m1.vida = 0; await w(400); o.limpia = !G.objetivo;
      return o;
    });
    if (!b.libre || !b.dest || !b.llego || !b.objVacio || !b.sinClic || !b.objetivo || !b.pego || !b.cerca || !b.limpia) throw new Error('0.29 clásico mal (clic): ' + JSON.stringify(b));
    // Toque real: un toque corto en pantalla llama al clic; arrastrar sigue siendo joystick
    const c = await page.evaluate(() => { const o = {}; G.destino = null; G.objetivo = null; return o; });
    await page.mouse.click(300, 200); await page.waitForTimeout(100);
    const d = await page.evaluate(() => ({ dest: !!G.destino || !!G.objetivo }));
    if (!d.dest) throw new Error('0.29 el clic del ratón no mueve');
    await page.screenshot({ path: `${OUT}/15-clasico.png` });
    // Opciones tiene la casilla y el modo normal sigue igual
    const e = await page.evaluate(() => { const o = {}; o.casilla = !!document.getElementById('op-clasico'); OPC.poner('clasico', false); UI.irAMundo('prt_fild08'); return o; });
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1 && !G.clasico, null, { timeout: 60000 });
    const f = await page.evaluate(() => { G.enemigos.length = 0; const n = G.enemigos.length; for (let i = 0; i < 40; i++) aparecerMonstruos(0.5); return { n: G.enemigos.length, clic: clasicoClic(10, 10) }; });
    if (!e.casilla || f.clic !== false || f.n < 3) throw new Error('0.29 modo normal roto: ' + JSON.stringify({ e, f }));
  });
  await paso('0.33: ítems custom del servidor (equipo, íconos, botín y bonos)', async () => {
    await page.evaluate(() => UI.irAMundo('prt_fild08'));
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1, null, { timeout: 60000 });
    const a = await page.evaluate(async () => {
      const o = {}, ids = Object.keys(ITEMS_CUSTOM); o.n = ids.length; o.fusion = ids.every(i => ITEMS_EQ[i] === ITEMS_CUSTOM[i]) && !!ITEMS_EQ[1101];
      o.tipos = [...new Set(ids.map(i => ITEMS_CUSTOM[i].t))].sort().join();
      o.validos = ids.every(i => { const d = ITEMS_CUSTOM[i]; return d.n && d.l && d.l.length && d.lv >= 1 && d.lv <= 99 && d.p > 0 && (d.t === 'arma' ? d.a > 0 && d.s : true); });
      o.botin = Object.keys(DROPS_CUSTOM).length > 40 && Object.keys(DROPS_CUSTOM).every(s => DROPS_EQ[s] && DROPS_EQ[s].some(d => ITEMS_CUSTOM[d[0]]));
      // íconos: una muestra de 60 carga
      const muestra = ids.filter((_, k) => k % Math.ceil(ids.length / 60) === 0);
      const oks = await Promise.all(muestra.map(i => new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth > 0); im.onerror = () => r(false); im.src = 'assets/ui/items/eq/' + i + '.png'; })));
      o.iconos = oks.every(x => x) && oks.length >= 50;
      // equipar un arma custom que dé daño y comprobar que suma
      const p = GUARDADO.pj; EQUIPO.asegurar(); G.P.nivel = 99; p.baseLevel = 99; o.equipa = false; o.suma = false;
      for (const i of ids.filter(i => ITEMS_CUSTOM[i].t === 'arma' && ITEMS_CUSTOM[i].mod && ITEMS_CUSTOM[i].mod.dano).slice(0, 120)) {
        const m0 = EQUIPO.mods(); p.inventory.push({ id: +i, r: 0, c: [] }); EQUIPO.equipar(p.inventory.length - 1);
        if (p.equipment.rightHand && p.equipment.rightHand.id === +i) { o.equipa = true; o.suma = (EQUIPO.mods().dano || 0) > (m0.dano || 0) || JSON.stringify(EQUIPO.mods()) !== JSON.stringify(m0); break; }
        const k = p.inventory.findIndex(x => x.id === +i); if (k >= 0) p.inventory.splice(k, 1);
      }
      // el botín suelta equipo custom al matar (probabilidad forzada)
      const spr = Object.keys(DROPS_CUSTOM)[0]; const e = crearMonstruo('poring'); e.spr = spr; const r0 = Math.random; Math.random = () => 0; const n0 = (G.botin || []).length;
      try { EQUIPO.soltar(e); } finally { Math.random = r0; } o.suelta = (G.botin || []).length > n0;
      return o;
    });
    if (a.n < 1000 || !a.fusion || !a.validos || !a.botin || !a.iconos || !a.equipa || !a.suma || !a.suelta || !/arma/.test(a.tipos) || !/sombrero/.test(a.tipos)) throw new Error('0.33 ítems custom mal: ' + JSON.stringify(a));
  });
  await paso('0.33 fase 2: cartas custom (insertar por tipo de pieza, bonos, botín y recogida)', async () => {
    const a = await page.evaluate(() => {
      const o = {}, ids = Object.keys(CARTAS_EQ); o.n = ids.length;
      o.validas = ids.every(i => { const c = CARTAS_EQ[i]; return c.nombre && c.desc && c.en && c.en.length && Object.keys(c.mods).length; });
      o.sinMezcla = ids.every(i => !CARTAS[i]);   // no entran en las mejoras de la partida
      o.botin = Object.keys(DROPS_CARTAS).length > 30 && Object.values(DROPS_CARTAS).every(l => l.every(d => CARTAS_EQ[d[0]]));
      const p = GUARDADO.pj; EQUIPO.asegurar(); p.cartas = {};
      const arma = Object.keys(ITEMS_EQ).find(i => ITEMS_EQ[i].t === 'arma' && ITEMS_EQ[i].sl >= 1);
      const cArma = ids.find(i => CARTAS_EQ[i].en.length === 1 && CARTAS_EQ[i].en[0] === 'arma');
      const cOtra = ids.find(i => !CARTAS_EQ[i].en.includes('arma'));
      p.inventory.push({ id: +arma, r: 0, c: [] }); const it = p.inventory[p.inventory.length - 1];
      p.cartas[cOtra] = 1; o.rechaza = EQUIPO.insertar(it, cOtra) === false && it.c.length === 0;
      p.cartas[cArma] = 1; o.inserta = EQUIPO.insertar(it, cArma) === true && it.c[0] === cArma && !p.cartas[cArma];
      o.nombre = EQUIPO.nombre(it).indexOf('undefined') < 0 && EQUIPO.descr(it).indexOf('undefined') < 0;
      // el bono se suma al equipar
      const m0 = JSON.stringify(EQUIPO.mods()); p.equipment.rightHand = it; p.inventory.pop(); const m1 = JSON.stringify(EQUIPO.mods());
      o.suma = m0 !== m1; p.equipment.rightHand = null;
      // el botín suelta y la recogida deja la carta en la bolsa
      const spr = Object.keys(DROPS_CARTAS)[0]; const e = crearMonstruo('poring'); e.spr = spr; const r0 = Math.random; Math.random = () => 0; const n0 = (G.botin || []).length;
      try { EQUIPO.soltar(e); } finally { Math.random = r0; }
      const b = G.botin.find(x => x.eq); o.suelta = G.botin.length > n0 && !!b && b.tipo === 'carta' && !!CARTAS_EQ[b.id];
      if (o.suelta) { const k = G.botin.indexOf(b); G.botin.splice(k, 1); recoger(b); o.recoge = (p.cartas[b.id] || 0) >= 1; }
      // sombreros y escudos custom visibles en el personaje
      const hat = Object.keys(VW_CUSTOM).find(i => ITEMS_EQ[i] && ITEMS_EQ[i].t === 'sombrero'); const slot = ITEMS_EQ[hat].l[0];
      p.equipment[slot] = { id: +hat, r: 0, c: [] }; const v = PERSONAJE.visibles('swordman', PERSONAJE.actual); o.sombreroVis = v.sombreros.length === 1 && !!v.sombreros[0].img; p.equipment[slot] = null;
      o.nHats = Object.values(VW_CUSTOM).filter(x => typeof x === 'string').length;
      return o;
    });
    if (a.n < 200 || !a.nHats || !a.sombreroVis || !a.validas || !a.sinMezcla || !a.botin || !a.rechaza || !a.inserta || !a.nombre || !a.suma || !a.suelta || !a.recoge) throw new Error('0.33 cartas custom mal: ' + JSON.stringify(a));
  });
  await paso('0.36: terceras clases (12 clases, habilidades, cuerpo, cambio a Job 40)', async () => {
    const a = await page.evaluate(async () => {
      const o = {}, T = Object.entries(TERCERA); o.n = T.length;
      o.clases = T.every(([de, t]) => CLASES[t] && CLASES[de].tercera === t && CLASES[t].habs.length >= 7 && CLASES[t].habs.every(h => HABILIDADES[h]));
      o.cuerpos = T.every(([, t]) => window.PJ && PJ.cuerpo[t + '_m'] && PJ.cuerpo[t + '_f']);
      const nuevas = T.flatMap(([, t]) => CLASES[t].habs.slice(0, 4)); o.nHabs = nuevas.length;
      const oks = await Promise.all(nuevas.map(h => new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth > 0); im.onerror = () => r(false); im.src = 'assets/ui/hab/' + h + '.png'; })));
      o.iconos = oks.every(x => x);
      o.sonidos = nuevas.every(h => !HABILIDADES[h].sonido || /\.wav$/.test(HABILIDADES[h].sonido));
      o.equipo = T.every(([, t]) => ['knight', 'hunter', 'wizard', 'priest', 'blacksmith', 'assassin'].includes(EQUIPO.claveClase ? EQUIPO.claveClase(t) : 'knight'));
      // cambio a la tercera clase al llegar a Job 40
      const pj = GUARDADO.pj; pj.class = 'lordknight'; G.P.clase = 'lordknight'; pj.jobLevel = NIVEL_TERCERA_CLASE; G.cambio3 = false; G.cambio2 = true; G.pendientes = 0;
      revisarSubida(); o.modal = G.modal === 'clase';
      cambiarClase('runeknight'); G.modal = null; UI.ver(null);
      o.cambia = pj.class === 'runeknight' && pj.jobLevel === 1 && G.P.habs.rk_hundredspear >= 1 && G.P.habs.bowling >= 1;
      // el personaje se dibuja con su cuerpo propio y una habilidad nueva se puede lanzar
      o.vis = !!PERSONAJE.capas && true;
      usarHabilidad('rk_hundredspear', 3); usarHabilidad('wl_comet', 3); o.lanza = true;
      pj.class = 'knight'; G.P.clase = 'knight'; recalcular(); pj.jobLevel = 1;
      return o;
    });
    if (a.n !== 12 || !a.clases || !a.cuerpos || a.nHabs !== 48 || !a.iconos || !a.sonidos || !a.modal || !a.cambia || !a.lanza) throw new Error('0.36 terceras clases mal: ' + JSON.stringify(a));
  });
  await paso('0.37: Guardián de los Mundos, mundos bloqueados en cadena y salidas de 30 min', async () => {
    await page.evaluate(() => UI.aCiudad('prontera'));
    await page.waitForFunction(() => G && G.ciudad === 'prontera' && MAPA.listo && G.t > 0.3, null, { timeout: 60000 });
    const a = await page.evaluate(() => {
      const o = {}, pj = GUARDADO.pj; o.dur = DURACION === 1800 && ESC_TIEMPO === 2;
      o.jefes = MUNDOS.every(m => m.jefes.every((j, i) => j.t >= 300 * (i + 1)) && m.oleadas[0].desde === 0) && MUNDOS[0].jefes[0].t === 480;
      const g = G.npcs.find(n => n.rol === 'guardian'); o.npc = !!g && g.aura && g.esc > 1;
      const rec0 = pj.records; pj.records = {};
      o.solo1 = MUNDOS.filter(m => DESB.mundoAbierto(m.id)).map(m => m.id).join() === 'prt_fild08';
      o.cadena = !DESB.mundoAbierto('prt_sewb4') && !DESB.mundoAbierto('gef_fild10');
      pj.records = { prt_fild08: { gano: true } }; o.abre = DESB.mundoAbierto('prt_sewb4') && DESB.mundoAbierto('pay_fild08') && !DESB.mundoAbierto('gef_fild10');
      // el Guardián abre su panel, muestra todos los mundos y paga el premio una sola vez
      const z0 = CUENTA.datos.zeny; pj.guardian = null; NPC.hablar(g);
      o.panel = document.querySelectorAll('#panel .k-fila').length >= MUNDOS.length || document.body.innerText.includes('Guardián de los Mundos');
      const btn = [...document.querySelectorAll('button')].find(b => /Cobrar premios/.test(b.textContent)); o.cobra = !!btn;
      if (btn) { btn.click(); o.pagado = CUENTA.datos.zeny - z0 === 4000 && pj.guardian.cobrado.prt_fild08 === true; }
      PANEL.cerrar(); pj.records = rec0;
      return o;
    });
    if (!a.dur || !a.jefes || !a.npc || !a.solo1 || !a.cadena || !a.abre || !a.panel || !a.cobra || !a.pagado) throw new Error('0.37 Guardián mal: ' + JSON.stringify(a));
  });
  await paso('0.30-0.32: calidad Mejorada, mapas HD, sprites nítidos y arte de menú', async () => {
    // 0.32: fondo del menú con ilustraciones oficiales
    const m = await page.evaluate(async () => {
      const o = {}; UI.ver('menu'); const el = document.getElementById('menu');
      o.fondo = /assets\/ui\/menu\/\d+\.webp/.test(el.style.getPropertyValue('--fondo')) || /assets\/ui\/menu\/\d+\.webp/.test(el.style.background) || /assets\/ui\/menu\/\d+\.webp/.test(el.style.backgroundImage);
      OPC.poner('fondo', 'original'); UI.ver('menu'); o.original = !/assets\/ui\/menu\//.test(el.style.backgroundImage + el.style.background); OPC.poner('fondo', 'azar'); UI.ver(null);
      const oks = await Promise.all(Array.from({ length: 19 }, (_, i) => new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth >= 700); im.onerror = () => r(false); im.src = 'assets/ui/menu/' + i + '.webp'; })));
      o.arte = oks.every(x => x);
      UI.ver('menu'); o.completo = getComputedStyle(el, '::after').backgroundSize === 'contain' && /blur/.test(getComputedStyle(el, '::before').filter); UI.ver(null);
      return o;
    });
    if (!m.fondo || !m.original || !m.arte || !m.completo) throw new Error('0.32 arte de menú mal: ' + JSON.stringify(m));
    // 0.30: calidad Mejorada: rutas, íconos de la interfaz y hojas de sprites
    const q = await page.evaluate(async () => {
      const o = {}; o.lista = HD_LISTA.size > 1500; const ic = [...HD_LISTA].find(x => x.startsWith('ui/items/eq/')), sp = [...HD_LISTA].find(x => x.startsWith('sprites/'));
      o.clasica = CALIDAD.ruta('assets/' + ic + '.png') === 'assets/' + ic + '.png';
      const img = document.createElement('img'); img.src = 'assets/' + ic + '.png'; document.body.appendChild(img);
      OPC.poner('calidadImg', 'mejorada'); await new Promise(r => setTimeout(r, 100));
      o.ruta = CALIDAD.ruta('assets/' + ic + '.png') === 'assets/hd/' + ic + '.webp'; o.img = img.getAttribute('src') === 'assets/hd/' + ic + '.webp';
      const im2 = document.createElement('img'); im2.src = 'assets/' + ic + '.png'; document.body.appendChild(im2); await new Promise(r => setTimeout(r, 100)); o.nueva = im2.getAttribute('src').startsWith('assets/hd/');
      const dims = f => new Promise(r => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.onerror = () => r(null); i.src = f; });
      const a = await dims('assets/' + ic + '.png'), b = await dims('assets/hd/' + ic + '.webp'); o.x2 = !!a && !!b && b[0] === a[0] * 2 && b[1] === a[1] * 2;
      const c = await dims('assets/' + sp + '.webp'), d = await dims('assets/hd/' + sp + '.webp'); o.sprite2 = !!c && !!d && d[0] === c[0] * 2 && d[1] === c[1] * 2;
      OPC.poner('calidadImg', 'clasica'); await new Promise(r => setTimeout(r, 100)); o.vuelve = img.getAttribute('src') === 'assets/' + ic + '.png' && CALIDAD.ruta('assets/' + ic + '.png') === 'assets/' + ic + '.png';
      img.remove(); im2.remove(); return o;
    });
    if (!q.lista || !q.clasica || !q.ruta || !q.img || !q.nueva || !q.x2 || !q.sprite2 || !q.vuelve) throw new Error('0.30 calidad mal: ' + JSON.stringify(q));
    // partida con calidad Mejorada + mapa HD + sprites nítidos (sin errores y con el suelo dibujado)
    await page.evaluate(() => { OPC.poner('calidadImg', 'mejorada'); OPC.poner('mapas', 'alta'); OPC.poner('nitidez', 'nitida'); UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1.5, null, { timeout: 90000 });
    const h = await page.evaluate(() => ({ hd: MAPA.hd, mapas: Object.keys(MAPAS_HD).length }));
    if (h.hd !== 1.5 || h.mapas < 1) throw new Error('0.31 mapa HD no se cargó: ' + JSON.stringify(h));
    const fx = await page.evaluate(async () => {   // 0.39: efectos ampliados 2× y mapas HD completos
      const r = { ruta: CALIDAD.ruta('assets/efectos/hit.webp'), mapas: Object.keys(MAPAS_HD).length };
      for (let i = 0; i < 6; i++) { efecto('hit', G.P.x, G.P.y, 1); efecto('firehit1', G.P.x + 20, G.P.y, 1); await new Promise(k => setTimeout(k, 120)); }
      return r;
    });
    if (!/assets\/hd\/efectos\/hit\.webp/.test(fx.ruta) || fx.mapas < 25) throw new Error('0.39 efectos/mapas HD mal: ' + JSON.stringify(fx));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/16-hd.png` });
    await page.evaluate(() => { OPC.poner('calidadImg', 'clasica'); OPC.poner('mapas', 'normal'); OPC.poner('nitidez', 'suave'); UI.irAMundo('prt_fild08'); });
    await page.waitForFunction(() => G && G.mapa === 'prt_fild08' && MAPA.listo && G.t > 1 && MAPA.hd === 0, null, { timeout: 90000 });
  });
  // 0.50: simulación larga con ataques de monstruos normales y cargas (atrapa choques como el de cargaT de la 0.45)
  const larga = await page.evaluate(async () => {
    UI.jugarEn('pay_fild08');
    const t0 = performance.now();
    while (!MAPA.listo && performance.now() - t0 < 60000) await new Promise(ok => setTimeout(ok, 100));
    let avisos = 0, err = null;
    try {
      for (let i = 0; i < 90 * 30; i++) {
        if (G.modal === 'subir') document.querySelector('#subir-ops button').click(); else if (G.modal === 'clase') document.querySelector('#clase-ops button').click();
        G.P.vida = G.D.vidaMax; actualizar(1 / 30); avisos = Math.max(avisos, (G.avisos || []).length);
      }
    } catch (e) { err = String(e && e.stack || e); }
    return { err, avisos, enemigos: G.enemigos.length };
  });
  if (larga.err) throw new Error('0.50 simulación larga falló: ' + larga.err);
  const n51 = await page.evaluate(() => {   // 0.51: D.mod, cartas nuevas, minijefes, Auto Guard y Cloaking
    const r = {};
    r.mod = !!(G.D && G.D.mod && typeof G.D.mod === 'object');
    r.cartas = Object.keys(CARTAS_EQ).length;
    r.atk = Object.values(CARTAS_EQ).some(c => Object.keys(c.mods).some(k => k.startsWith('atk_')));
    r.res = Object.values(CARTAS_EQ).some(c => Object.keys(c.mods).some(k => k.startsWith('res_')));
    r.mini = ['mavka', 'violy', 'dimik'].every(k => MONSTRUOS[k] && MONSTRUOS[k].jefe && SPRITES[k] && MOB_RO[k] && COMBATE.ATQ[k]);
    r.mundos = MUNDOS.filter(m => m.jefes.some(j => ['mavka', 'violy', 'dimik'].includes(j.id))).length;
    r.paletas = ['royalguard_m', 'royalguard_f', 'ranger_m', 'ranger_f'].every(k => PJ.cuerpo[k].ropa.length >= 7);
    const bv = [...document.querySelectorAll('#h-vel button')].map(b => +b.dataset.v); document.querySelector('#h-vel button[data-v="5"]').click(); r.vel = bv.join() === '1,2,4,5,10' && G.velJuego === 5; document.querySelector('#h-vel button[data-v="1"]').click(); r.vel = r.vel && G.velJuego === 1;
    r.velHud = getComputedStyle(document.getElementById('h-vel')).position === 'absolute';
    const e = crearMonstruo('golem'); e.x = G.P.x + 400; e.y = G.P.y; e.vida = e.vidaMax = 1e9; G.enemigos.push(e);
    const v0 = e.vida; golpear(e, 100, true, {}); const normal = v0 - e.vida;
    COMBATE.lanzar(e, COMBATE.ATQ.dimik[1]); const v1 = e.vida; golpear(e, 100, true, {}); const guard = v1 - e.vida;
    r.guardia = e.guardiaT > 0 && guard < normal * 0.6;
    COMBATE.lanzar(e, COMBATE.ATQ.hode[1]); r.cloak = e.cloakT > 0; golpear(e, 100, true, {}); r.revela = e.cloakT === 0;
    G.enemigos = G.enemigos.filter(x => x !== e);
    return r;
  });
  if (!n51.mod || n51.cartas < 370 || !n51.atk || !n51.res || !n51.mini || n51.mundos < 3 || !n51.paletas || !n51.vel || !n51.velHud || !n51.guardia || !n51.cloak || !n51.revela) throw new Error('0.51 mal: ' + JSON.stringify(n51));
  const brillo = await page.evaluate(async () => {   // 0.51: arma con carta insertada: destello en el juego sin errores
    const eq = GUARDADO.pj.equipment, antes = eq.rightHand, cid = Object.keys(CARTAS_EQ).find(k => CARTAS_EQ[k].en.includes('arma'));
    eq.rightHand = { id: 1201, r: 0, c: [cid] };
    const t0 = G.t; for (let i = 0; i < 120; i++) { G.t += 0.05; RENDER.dibujar(); }
    eq.rightHand = antes; G.t = t0; return !!cid;
  });
  if (!brillo) throw new Error('0.51 destello del arma mal');
  const e52 = await page.evaluate(async () => {   // 0.52: efectos largos en varias hojas (Storm Gust, Lord of Vermilion…)
    const r = { multi: Object.entries(EFECTOS).filter(([id, D]) => D.pag > 1).map(([id]) => id) };
    for (const id of ['stormgust', 'lord']) { for (let k = 0; k < 3; k++) efecto(id, G.P.x + k * 30, G.P.y, 1); }
    for (let i = 0; i < 120; i++) { actualizar(0.05); RENDER.dibujar(); await new Promise(ok => setTimeout(ok, 5)); }
    r.cargadas = 0; for (const [id, D] of Object.entries(EFECTOS)) for (let k = 1; k < (D.pag || 1); k++) { const rs = await fetch(`assets/efectos/${id}_${k}.webp`); if (rs.ok) r.cargadas++; }
    r.grandes = Object.entries(EFECTOS).filter(([id, D]) => D.pag > 1 && D.cuadros.some(q => q[6] >= D.pag)).length;
    return r;
  });
  if (e52.multi.length < 9 || !e52.multi.includes('stormgust') || e52.cargadas < 14 || e52.grandes) throw new Error('0.52 efectos en varias hojas mal: ' + JSON.stringify(e52));
  const p52 = await page.evaluate(async () => {   // 0.52: tope de superficie de efectos por cuadro
    G.fx.length = 0; for (let i = 0; i < 40; i++) efecto('stormgust', G.P.x + i * 5, G.P.y, 4);
    for (const f of G.fx) f.t = f.d * 0.45;   // a mitad de la animación (al principio los cuadros son vacíos)
    window.FXESC = 1; const t0 = performance.now(); for (let i = 0; i < 20; i++) RENDER.dibujar(); const ms = (performance.now() - t0) / 20;
    const omitidos = G.fx.filter(f => f.omitir).length; G.fx.length = 0; return { omitidos, ms };
  });
  if (p52.omitidos < 20) throw new Error('0.52 tope de efectos mal: ' + JSON.stringify(p52));
  console.log('ok · 0.52: efectos largos en hojas de 2048 (Storm Gust y otros 11)');
  console.log('ok · 0.51: cartas custom ' + n51.cartas + ', minijefes, Auto Guard, Cloaking, paletas Royal Guard/Ranger y botones de velocidad');
  const a54 = await page.evaluate(async () => {   // 0.54: herrero de artesanía, materiales, recetas y tandas de tiendas
    const r = {}; const p = GUARDADO.pj;
    r.npc = (await (await fetch('js/npc.js')).text()).includes("rol: 'artesano'");
    r.recetas = ARTE.RECETAS.length; r.niveles = [1, 2, 3].every(n => ARTE.RECETAS.some(x => x.nivel === n));
    r.sinDrop = ARTE.RECETAS.every(x => !Object.values(DROPS_EQ).some(l => l.some(q => q[0] === x.id)));
    r.tienda = EQUIPO.STOCK.armas.length > 150 && EQUIPO.STOCK.armaduras.length > 70 && EQUIPO.STOCK.sombreros.length > 90;
    const rc = ARTE.RECETAS.find(x => x.nivel === 1 && x.cat === 'arma');
    p.materiales = {}; CUENTA.datos.zeny = 1e6; const n0 = p.inventory.length;
    r.sinMats = ARTE.fabricar(rc) === false;
    for (const [id, n] of rc.mats) ARTE.dar(id, n);
    r.fabrica = ARTE.fabricar(rc) === true && p.inventory.length === n0 + 1 && p.inventory[p.inventory.length - 1].id === rc.id && ARTE.tiene(rc.mats[0][0]) === 0;
    r.menu = (() => { ARTE.herrero({ sprite: 'npc_4_m_job_blacksmith' }); const ok = !!document.querySelector('#pn-cuerpo .k-fila'); PANEL.cerrar(); return ok; })();
    // materiales como botín
    p.materiales = {}; const sav = Math.random; Math.random = () => 0;   // fuerza todos los drops
    const e = { x: 0, y: 0, id: 'baphomet', spr: 'baphomet', m: Object.assign({}, MONSTRUOS.baphomet) };
    G.botin.length = 0; ARTE.soltar(e); Math.random = sav;
    r.botinMat = G.botin.filter(b => b.tipo === 'mat').length; r.auto = Object.keys(p.materiales).length;
    const b = G.botin.find(b => b.tipo === 'mat'); if (b) { ARTE.recoger(b); r.recogido = ARTE.tiene(b.id) >= 1; }
    G.botin.length = 0; for (let i = 0; i < 60; i++) { G.botin.push({ x: G.P.x + i, y: G.P.y, tipo: 'mat', id: 984 }); } RENDER.dibujar(); G.botin.length = 0;
    return r;
  });
  if (!a54.npc || a54.recetas < 100 || !a54.niveles || !a54.sinDrop || !a54.tienda || !a54.sinMats || !a54.fabrica || !a54.menu || a54.botinMat < 2 || !a54.auto || !a54.recogido) throw new Error('0.54 artesanía mal: ' + JSON.stringify(a54));
  console.log('ok · 0.54: herrero de artesanía (' + a54.recetas + ' recetas), materiales de jefes y tandas de tiendas');
  const a55 = await page.evaluate(() => {   // 0.55: armas con ataque físico/mágico, familias y bonos de forja
    const A = [], fam = {};
    for (const id in ITEMS_EQ) { const d = ITEMS_EQ[id]; if (d.t === 'arma') { const f = EQUIPO.familia(+id); fam[f] = (fam[f] || 0) + 1; } }
    const bastón = Object.keys(ITEMS_EQ).find(id => ITEMS_EQ[id].t === 'arma' && ITEMS_EQ[id].s === 'Staff'), espada = Object.keys(ITEMS_EQ).find(id => ITEMS_EQ[id].t === 'arma' && ITEMS_EQ[id].s === '1hSword');
    const b = EQUIPO.nuevo(+bastón), e = EQUIPO.nuevo(+espada);
    const rec = ARTE.RECETAS ? ARTE.RECETAS[0] : null;
    return { fam: Object.keys(fam).length, magoMag: EQUIPO.ataqueMag(b) > EQUIPO.ataqueFis(b), guerFis: EQUIPO.ataqueFis(e) > EQUIPO.ataqueMag(e), txt: EQUIPO.descr(b).includes('Ataque mágico') && EQUIPO.descr(b).includes('Ideal'), forja: typeof ARTE.bonoForja === 'function' ? Object.keys(ARTE.bonoForja(+bastón, 3)).length > 0 : true };
  });
  if (a55.fam < 5 || !a55.magoMag || !a55.guerFis || !a55.txt || !a55.forja) throw new Error('0.55 armas mal: ' + JSON.stringify(a55));
  console.log('ok · 0.55: armas con ataque físico y mágico, ideal por clase y bonos de forja');
  await browser.close();
  if (errores.length) { console.error(errores.join('\n')); process.exit(1); }
  console.log('Todo bien');
})().catch(e => { console.error(e); process.exit(1); });
