'use strict';
// Íconos originales de StarCraft y Diablo II (iconos-datos.js + assets/iconos/): en HTML y para dibujar en el canvas.
// Si una habilidad no tiene ícono, se usa su emoji de siempre.
const ICO = (() => {
  const D = typeof ICONOS !== 'undefined' ? ICONOS : { hab: {}, obj: {}, mej: {}, otros: {} };
  const imgs = new Map();
  function archivo(g, id) { const n = D[g] && D[g][id]; return n ? 'assets/iconos/' + n + (/\.(png|webp)$/.test(n) ? '' : '.webp') : null; }   // (0.24) los de Ragnarok son ../../ro/…png
  function html(g, id, emoji, cls) { const f = archivo(g, id); return f ? `<img class="btn-ico${cls ? ' ' + cls : ''}" src="${f}" alt="">` : (emoji || ''); }
  function img(g, id) {
    const f = archivo(g, id); if (!f) return null;
    let im = imgs.get(f); if (!im) { im = new Image(); im.src = f; imgs.set(f, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  return { archivo, html, img };
})();
