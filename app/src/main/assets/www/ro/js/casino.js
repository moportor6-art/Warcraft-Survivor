'use strict';
// CASINO (0.28): el Casino de Prontera. Tragamonedas, Dados, Ruleta y Blackjack con zeny. Todo local, sin red.
// El azar se puede fijar con CASINO.semilla(fn) para las pruebas. Retornos aproximados: tragamonedas 94%, dados 92%, ruleta 97%, blackjack 98%.
const CASINO = (() => {
  const fmt = n => Math.floor(n).toLocaleString('es-MX');
  let azar = Math.random;
  const semilla = f => { azar = f || Math.random; };
  const APUESTAS = [100, 500, 2000, 10000, 50000];
  const dat = () => {
    const pj = GUARDADO.pj; if (!pj) return null;
    const s = pj.casino || (pj.casino = {});
    for (const k of ['jugadas', 'ganado', 'perdido', 'mejor', 'racha', 'mejorRacha', 'apuesta']) if (typeof s[k] !== 'number') s[k] = k === 'apuesta' ? 0 : 0;
    return s;
  };
  const apuesta = () => { const s = dat(), z = CUENTA.datos.zeny; let i = s.apuesta; while (i > 0 && APUESTAS[i] > z) i--; return APUESTAS[i]; };
  const puedeApostar = () => CUENTA.datos.zeny >= APUESTAS[0];
  const cicloApuesta = () => { const s = dat(); s.apuesta = (s.apuesta + 1) % APUESTAS.length; if (APUESTAS[s.apuesta] > CUENTA.datos.zeny) s.apuesta = 0; };
  // cobra la apuesta; devuelve false si no alcanza
  function cobrar(a) { if (CUENTA.datos.zeny < a) return false; CUENTA.datos.zeny -= a; return true; }
  // paga lo que devuelve la casa (incluye la apuesta) y anota la partida
  function pagar(a, devuelto) {
    const s = dat(); CUENTA.datos.zeny += devuelto; s.jugadas++;
    const gan = devuelto - a;
    if (gan > 0) { s.ganado += gan; s.racha++; s.mejorRacha = Math.max(s.mejorRacha, s.racha); s.mejor = Math.max(s.mejor, gan); } else if (gan < 0) { s.perdido += -gan; s.racha = 0; }
    GUARDADO.guardar(); return gan;
  }
  const res = gan => gan > 0 ? `¡Ganas ${fmt(gan)} z!` : gan < 0 ? `Pierdes ${fmt(-gan)} z.` : 'Empate: recuperas tu apuesta.';
  const barra = () => `Tienes ${fmt(CUENTA.datos.zeny)} z · Apuesta: ${fmt(apuesta())} z`;
  const btnApuesta = (reabrir) => ({ txt: `Apuesta: ${fmt(apuesta())} z`, fn: () => { cicloApuesta(); reabrir(); } });

  // ---------------------------------------------------------------- Tragamonedas
  const SIMB = [{ n: 'Poring', p: 0.40, x: 5 }, { n: 'Zeny', p: 0.28, x: 10 }, { n: 'Carta', p: 0.18, x: 20 }, { n: 'Emperium', p: 0.10, x: 50 }, { n: '777', p: 0.04, x: 100 }];
  const tirar = () => { let r = azar(), a = 0; for (const s of SIMB) { a += s.p; if (r < a) return s; } return SIMB[0]; };
  function tragamonedas(r) {   // juega una tirada: { rodillos, devuelto }
    const R = [tirar(), tirar(), tirar()], a = apuesta();
    let k = 0;
    if (R[0] === R[1] && R[1] === R[2]) k = R[0].x; else if (R[0] === R[1] || R[1] === R[2] || R[0] === R[2]) k = 0.4;
    return { rod: R, dev: Math.round(a * k), a };
  }
  // ---------------------------------------------------------------- Dados (2d6)
  function dados(eleccion) {
    const a = apuesta(), d1 = 1 + Math.floor(azar() * 6), d2 = 1 + Math.floor(azar() * 6), s = d1 + d2;
    const gana = eleccion === 'alto' ? s >= 8 : eleccion === 'bajo' ? s <= 6 : s === 7;
    const x = eleccion === 'siete' ? 4.5 : 2.2;
    return { d1, d2, s, a, dev: gana ? Math.round(a * x) : 0 };
  }
  // ---------------------------------------------------------------- Ruleta europea (0-36)
  const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const colorDe = n => n === 0 ? 'verde' : ROJOS.has(n) ? 'rojo' : 'negro';
  function ruleta(ap, num) {   // ap: 'rojo' | 'negro' | 'par' | 'impar' | 'd1' | 'd2' | 'd3' | 'num'
    const a = apuesta(), n = Math.floor(azar() * 37);
    let x = 0;
    if (ap === 'rojo' || ap === 'negro') x = colorDe(n) === ap ? 2 : 0;
    else if (ap === 'par') x = n && n % 2 === 0 ? 2 : 0;
    else if (ap === 'impar') x = n % 2 === 1 ? 2 : 0;
    else if (ap[0] === 'd') x = n && Math.ceil(n / 12) === +ap[1] ? 3 : 0;
    else x = n === num ? 36 : 0;
    return { n, color: colorDe(n), a, dev: Math.round(a * x) };
  }
  // ---------------------------------------------------------------- Blackjack
  const PALOS = ['♠', '♥', '♦', '♣'], RANGOS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const carta = () => ({ r: RANGOS[Math.floor(azar() * 13)], p: PALOS[Math.floor(azar() * 4)] });
  const valor = m => { let t = 0, a = 0; for (const c of m) { if (c.r === 'A') { a++; t += 11; } else t += ['J', 'Q', 'K'].includes(c.r) ? 10 : +c.r; } while (t > 21 && a) { t -= 10; a--; } return t; };
  const txtMano = m => m.map(c => c.r + c.p).join(' ');
  let bj = null;
  function bjEmpezar() {
    const a = apuesta(); if (!cobrar(a)) return null;
    bj = { a, j: [carta(), carta()], c: [carta(), carta()], fin: false, msg: '' };
    if (valor(bj.j) === 21) bjPlantar();
    return bj;
  }
  function bjPedir() { if (!bj || bj.fin) return; bj.j.push(carta()); if (valor(bj.j) > 21) bjCerrar(0, 'Te pasaste de 21.'); else if (valor(bj.j) === 21) bjPlantar(); }
  function bjDoblar() { if (!bj || bj.fin || bj.j.length !== 2 || !cobrar(bj.a)) return; bj.a *= 2; bj.j.push(carta()); if (valor(bj.j) > 21) bjCerrar(0, 'Te pasaste de 21.'); else bjPlantar(); }
  function bjPlantar() {
    if (!bj || bj.fin) return;
    const j = valor(bj.j), natural = j === 21 && bj.j.length === 2;
    while (valor(bj.c) < 17) bj.c.push(carta());
    const c = valor(bj.c), cnat = c === 21 && bj.c.length === 2;
    if (natural && !cnat) bjCerrar(Math.round(bj.a * 2.5), '¡Blackjack!');
    else if (c > 21) bjCerrar(bj.a * 2, 'La casa se pasó.');
    else if (j > c) bjCerrar(bj.a * 2, 'Tu mano gana.');
    else if (j === c && natural === cnat) bjCerrar(bj.a, 'Empate.');
    else bjCerrar(0, 'La casa gana.');
  }
  function bjCerrar(dev, msg) { bj.fin = true; bj.dev = dev; bj.gan = pagar(bj.a, dev); bj.msg = msg; }

  // ---------------------------------------------------------------- Ventanas
  function menu(base) {
    const s = dat();
    const sub = (txt, f) => ({ txt, fn: () => f(base), off: !puedeApostar() });
    PANEL.abrir(Object.assign({}, base, { titulo: 'Casino de Prontera', opciones: [
      sub('Tragamonedas', pTrag), sub('Dados', pDados), sub('Ruleta', pRuleta), sub('Blackjack', pBJ),
    ], texto: `Bienvenido, aventurero. Apuesta con tu zeny: ${barra()}.\nHistorial: ${fmt(s.jugadas)} jugadas · ganado ${fmt(s.ganado)} z · perdido ${fmt(s.perdido)} z · mejor premio ${fmt(s.mejor)} z · mejor racha ${s.mejorRacha}.\nJuega con medida: aquí no hay premios que valgan lo que cuesta una buena Katar.` }));
  }
  const salir = base => ({ txt: 'Volver al salón', fn: () => menu(base) });
  function pTrag(base, ult) {
    const reabrir = () => pTrag(base, ult);
    PANEL.abrir(Object.assign({}, base, { titulo: 'Tragamonedas', opciones: [
      { txt: 'Girar', off: CUENTA.datos.zeny < apuesta(), fn: () => {
        const a = apuesta(); if (!cobrar(a)) return; const t = tragamonedas(), g = pagar(a, t.dev);
        pTrag(base, `[ ${t.rod.map(x => x.n).join(' | ')} ]\n${res(g)}`);
      } }, btnApuesta(reabrir), salir(base),
    ], texto: `${ult || 'Tres iguales pagan ×5 (Poring), ×10 (Zeny), ×20 (Carta), ×50 (Emperium) y ×100 (777). Dos iguales devuelven el 40%.'}\n${barra()}` }));
  }
  function pDados(base, ult) {
    const reabrir = () => pDados(base, ult);
    const j = e => ({ txt: e === 'alto' ? 'Alto 8-12 (×2.2)' : e === 'bajo' ? 'Bajo 2-6 (×2.2)' : 'Siete (×4.5)', off: CUENTA.datos.zeny < apuesta(), fn: () => {
      const a = apuesta(); if (!cobrar(a)) return; const t = dados(e), g = pagar(a, t.dev);
      pDados(base, `Salió ${t.d1} + ${t.d2} = ${t.s}. ${res(g)}`);
    } });
    PANEL.abrir(Object.assign({}, base, { titulo: 'Dados', opciones: [j('alto'), j('bajo'), j('siete'), btnApuesta(reabrir), salir(base)],
      texto: `${ult || 'Se lanzan dos dados. Elige Alto, Bajo o Siete justo.'}\n${barra()}` }));
  }
  let ruNum = 17;
  function pRuleta(base, ult) {
    const reabrir = () => pRuleta(base, ult);
    const j = (ap, txt) => ({ txt, off: CUENTA.datos.zeny < apuesta(), fn: () => {
      const a = apuesta(); if (!cobrar(a)) return; const t = ruleta(ap, ruNum), g = pagar(a, t.dev);
      pRuleta(base, `Cayó el ${t.n} (${t.color}). ${res(g)}`);
    } });
    PANEL.abrir(Object.assign({}, base, { titulo: 'Ruleta', opciones: [
      j('rojo', 'Rojo ×2'), j('negro', 'Negro ×2'), j('par', 'Par ×2'), j('impar', 'Impar ×2'), j('d1', '1-12 ×3'), j('d2', '13-24 ×3'), j('d3', '25-36 ×3'),
      j('num', `Número ${ruNum} ×36`), { txt: 'Número ±1', fn: () => { ruNum = (ruNum + 1) % 37; reabrir(); } }, { txt: 'Número +7', fn: () => { ruNum = (ruNum + 7) % 37; reabrir(); } },
      btnApuesta(reabrir), salir(base),
    ], texto: `${ult || 'Ruleta europea con casilla 0 (la casa gana con el 0). Elige tu apuesta.'}\n${barra()}` }));
  }
  function pBJ(base) {
    const reabrir = () => pBJ(base);
    if (!bj || bj.fin) {
      PANEL.abrir(Object.assign({}, base, { titulo: 'Blackjack', opciones: [
        { txt: 'Repartir', off: CUENTA.datos.zeny < apuesta(), fn: () => { bjEmpezar(); pBJ(base); } }, btnApuesta(reabrir), salir(base),
      ], texto: `${bj ? `Tu mano: ${txtMano(bj.j)} (${valor(bj.j)}) · Casa: ${txtMano(bj.c)} (${valor(bj.c)})\n${bj.msg} ${res(bj.gan)}\n` : 'Llega a 21 sin pasarte. La casa se planta en 17. Blackjack paga ×2.5 y ganar ×2.\n'}${barra()}` }));
      return;
    }
    PANEL.abrir(Object.assign({}, base, { titulo: 'Blackjack', opciones: [
      { txt: 'Pedir carta', fn: () => { bjPedir(); pBJ(base); } }, { txt: 'Plantarme', fn: () => { bjPlantar(); pBJ(base); } },
      { txt: 'Doblar', off: bj.j.length !== 2 || CUENTA.datos.zeny < bj.a, fn: () => { bjDoblar(); pBJ(base); } },
    ], texto: `Tu mano: ${txtMano(bj.j)} (${valor(bj.j)})\nCasa: ${bj.c[0].r}${bj.c[0].p} y una carta oculta\nApuesta en juego: ${fmt(bj.a)} z`, cerrar: 'Cerrar (pierdes la mano)',
      alCerrar: () => { if (bj && !bj.fin) bjCerrar(0, 'Abandonaste la mesa.'); } }));
  }

  return { menu, semilla, apuesta, tragamonedas, dados, ruleta, colorDe, valor, dat, pagar, cobrar, APUESTAS, SIMB, bjEmpezar, bjPedir, bjPlantar, bjDoblar, estadoBJ: () => bj, reset: () => { bj = null; } };
})();
