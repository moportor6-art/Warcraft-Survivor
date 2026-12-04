// Lee un .blp de Warcraft III con mdx-m3-viewer y escribe sus píxeles RGBA (uso: node blp.cjs entrada.blp salida.raw)
global.ImageData = class { constructor(a, b, c) { if (typeof a === 'number') { this.width = a; this.height = b; this.data = new Uint8ClampedArray(a * b * 4); } else { this.data = a; this.width = b; this.height = c; } } };
const MV = require(process.env.MDX_VIEWER || '/home/claude/pw/node_modules/mdx-m3-viewer'); const fs = require('fs');
const im = new MV.parsers.blp.Image(); im.load(new Uint8Array(fs.readFileSync(process.argv[2])));
const d = im.getMipmap(0); fs.writeFileSync(process.argv[3], Buffer.from(d.data.buffer)); console.log(d.width, d.height);
