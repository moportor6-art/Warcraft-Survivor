// Simulador de balance: cada personaje juega solo (se aleja de los enemigos y recoge experiencia) en un mapa,
// elige mejoras al azar con prioridad y se mide cuánto aguanta, cuántos derrota y qué nivel alcanza.
// uso: node tools/balance.cjs [minutos] [mapa warcraft] [mapa starcraft] [hilos] [id ...]
const { chromium } = require('/home/claude/pw/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.resolve(__dirname, '../app/src/main/assets/www');
const MIN = +(process.argv[2] || 8), MW = process.argv[3] || 'templo', MS = process.argv[4] || 'aiur', HILOS = +(process.argv[5] || 4);
const SOLO = process.argv.slice(6);
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(WWW, p);
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', main);
async function main() {
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const pg0 = await b.newPage(); await pg0.goto(base); await new Promise(r => setTimeout(r, 800));
  const ids = SOLO.length ? SOLO : await pg0.evaluate(() => Object.keys(PJ).filter(k => k !== 'oveja'));
  const res = {};
  let cola = ids.slice();
  async function hilo() {
    const page = await b.newPage(); await page.goto(base); await new Promise(r => setTimeout(r, 800));
    while (cola.length) {
      const id = cola.shift();
      res[id] = await page.evaluate(async ([id, MIN, MW, MS]) => {
        AJ.cine = false; AJ.autoUlt = true; AJ.sfx = false; AJ.musica = false; AJ.numeros = false;
        UI.mostrarSubida = ops => { const o = ops.find(o => o.tipo === 'ult') || ops.find(o => o.tipo === 'hab' && !o.lvl) || ops.find(o => o.tipo === 'hab') || ops[0]; aplicarOpcion(o); };
        UI.mostrarDestino = ds => elegirDestino(ds.opciones[(Math.random() * ds.opciones.length) | 0]);
        UI.mostrarCofre = () => {}; UI.mostrarVictoria = () => { G.extra = true; }; UI.finPartida = () => {}; UI.anunciar = () => {};
        const mapa = MAPAS.findIndex(m => m.id === (fqDe(id) === 'starcraft' ? MS : MW));
        if (MIN === 0) {   // modo daño: kit al máximo, invulnerable, contra muñecos (uno solo y una horda)
          const medir = async (n, seg) => {
            nuevaPartida(id, mapa, 'normal'); UI.pantalla(null);
            const p = G.p, d = PJ[id];
            for (const k of d.kit) { const h = p.habs.find(h => h.id === k); if (h) h.lvl = 5; else p.habs.push({ id: k, lvl: 5, t: 0.1 }); }
            if (d.ult) p.ult = { id: d.ult, lvl: 3, carga: 0 };
            recalcular(); p.vida = p.vidaMax = 1e9; G.en = []; G.al = [];
            ENTRADA.dir = () => ({ x: 0, y: 0 });
            G.sigSpawn = 1e9; G.sigElite = 1e9; G.sigCerco = 1e9; G.mapa = Object.assign({}, G.mapa, { jefes: [], oleadas: [[0, ['kobold']]] });
            const muneco = () => { const a = Math.random() * 6.283, r = n === 1 ? 34 : 25 + Math.random() * 90; const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.8; const e = generarEnemigo('kobold', x, y, { vida: 1e7, vidaMax: 1e7, vel: 0, dano: 0, dispara: null, fijo: true }); if (e) { e.x = x; e.y = y; e.x0 = x; e.y0 = y; } return e; };
            for (let i = 0; i < n; i++) muneco();
            const dt = 1 / 30; let pasos = seg * 30;
            while (pasos-- > 0) { G.modal = null; G.pausa = false; p.vida = p.vidaMax; actualizar(dt); for (const e of G.en) if (e.x0 != null) { e.x = e.x0; e.y = e.y0; e.stun = 0; } }
            return G.en.reduce((s, e) => s + (e.vidaMax - Math.max(0, e.vida)), 0) / seg;
          };
          const uno = await medir(1, 30), horda = await medir(30, 30);
          const d = PJ[id], st = G.p.st;
          const ehp = d.vida * (1 + 0.06 * d.arm);
          return { uno: Math.round(uno), horda: Math.round(horda), ehp: Math.round(ehp), vel: d.vel };
        }
        nuevaPartida(id, mapa, 'normal'); UI.pantalla(null);
        const p = G.p;
        // piloto automático: huye de los enemigos cercanos y va a por la experiencia
        ENTRADA.dir = () => {
          let vx = 0, vy = 0;
          for (const e of G.en) { const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy; if (d2 < 220 * 220 && d2 > 1) { const w = (e.jefe ? 4 : 1) / d2; vx += dx * w; vy += dy * w; } }
          for (const z of G.peligros) { const dx = p.x - z.x, dy = p.y - z.y, d2 = dx * dx + dy * dy; if (d2 < (z.r + 40) ** 2) { vx += dx / (d2 + 1) * 6; vy += dy / (d2 + 1) * 6; } }
          let l = Math.hypot(vx, vy);
          if (l < 1e-5) { let g = null, md = 1e12; for (const q of G.gemas) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < md) { md = d; g = q; } } if (g) { vx = g.x - p.x; vy = g.y - p.y; l = Math.hypot(vx, vy); } }
          return l > 1e-5 ? { x: vx / l, y: vy / l } : { x: 0, y: 0 };
        };
        const dt = 1 / 30;
        let pasos = MIN * 60 * 30;
        const t0 = performance.now();
        while (pasos-- > 0 && !G.fin) { G.modal = null; G.pausa = false; actualizar(dt); }
        return { t: Math.round(G.t), kills: G.kills, nivel: p.nivel, vivo: !G.fin, dano: Math.round(G.danoHecho), ms: Math.round(performance.now() - t0), destino: p.destino || '' };
      }, [id, MIN, MW, MS]);
      process.stdout.write(id + ' ' + JSON.stringify(res[id]) + '\n');
    }
  }
  await Promise.all(Array.from({ length: HILOS }, hilo));
  fs.writeFileSync('/tmp/balance.json', JSON.stringify(res, null, 0));
  await b.close(); srv.close();
}
