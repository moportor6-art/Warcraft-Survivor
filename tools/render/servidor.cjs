// Servidor local de los datos de WC3 con rutas sin distinguir mayúsculas (como el juego)
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = '/home/claude/wc3data/War3.w3mod', PAG = __dirname;
const idx = new Map();
(function rec(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) rec(p); else idx.set(path.relative(RAIZ, p).toLowerCase(), p); } })(RAIZ);
const loc = '_locales/eses.w3mod/';
module.exports = (port, cb) => http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (u.startsWith('/w3/')) {
    let k = u.slice(4).replace(/\\/g, '/').toLowerCase();
    if (/teamglow/.test(k)) { r.writeHead(200, { 'Content-Type': 'image/png' }); return fs.createReadStream(path.join(PAG, 'pag/vacio.png')).pipe(r); }
    const f = idx.get(loc + k) || idx.get(k) || idx.get(k.replace(/\.(tga|dds)$/, '.blp'));
    if (!f) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': 'application/octet-stream' }); return fs.createReadStream(f).pipe(r);
  }
  const f = path.join(PAG, u === '/' ? 'pag/index.html' : u);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1', cb);
module.exports.idx = idx;
