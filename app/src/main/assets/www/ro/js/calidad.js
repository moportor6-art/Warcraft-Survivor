'use strict';
// CALIDAD (0.30): Clásica (recursos originales de RO) o Mejorada (versión ampliada 2× con Real-ESRGAN de esos mismos recursos, en assets/hd/).
// Nunca se genera contenido nuevo: solo se mejora la resolución de lo que ya existe. Las rutas ampliadas salen de HD_LISTA (js/hd-datos.js).
const CALIDAD = (() => {
  const activa = () => typeof OPC !== 'undefined' && OPC.datos.calidadImg === 'mejorada' && typeof HD_LISTA !== 'undefined';
  const tiene = clave => typeof HD_LISTA !== 'undefined' && HD_LISTA.has(clave);
  const RE = /^(?:\.\/)?assets\/((?:(?:ui\/(?:items|hab|cartas|menu|carga)|sprites|efectos)\/[^?#]*)|ui\/kafra|ui\/mapamundi|ui\/inicio)\.(?:png|webp)$/;
  // ruta de un recurso: la ampliada si la opción está activa y existe
  function ruta(p) { if (!activa()) return p; const m = RE.exec(p); return m && tiene(m[1]) ? 'assets/hd/' + m[1] + '.webp' : p; }
  // Las imágenes de la interfaz (íconos de ítems, habilidades y cartas) se cambian solas, sin tocar cada ventana
  function aplicar(img) {
    if (!(img instanceof HTMLImageElement)) return;
    const s = img.getAttribute('src'); if (!s) return;
    if (activa()) {
      const n = ruta(s);
      if (n !== s) { img.dataset.src0 = s; img.setAttribute('src', n); }
    } else if (img.dataset.src0) { const o = img.dataset.src0; delete img.dataset.src0; img.setAttribute('src', o); }
  }
  function repasar() { document.querySelectorAll('img').forEach(aplicar); }
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'attributes') aplicar(m.target);
        else for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; if (n.tagName === 'IMG') aplicar(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(aplicar); }
      }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  }
  // 0.48: la interfaz hecha con CSS (marcos, botones, barras) cambia con la clase `hd` en <html>
  const marcar = () => document.documentElement.classList.toggle('hd', activa());
  OPC.alCambiar(k => { if (k === 'calidadImg') { repasar(); marcar(); } });
  repasar(); marcar();
  return { activa, tiene, ruta, repasar };
})();
