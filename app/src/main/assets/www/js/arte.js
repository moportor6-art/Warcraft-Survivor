'use strict';
// ═══════════════════════════════════════════════════════════════════════════
//  ARTE: personajes, enemigos y decorado dibujados por código.
//  Cada "look" se pinta una vez por cuadro de animación y se guarda en caché.
//  Cuando haya sprites renderizados de Warcraft III, SPRITES (datos.js) los sustituye.
// ═══════════════════════════════════════════════════════════════════════════

// f: h humanoide · b bestia · a araña · v volador · e elemental · c centauro
// cab: normal · hocico · pez · calavera · casco · capucha · tauren · oso · demonio · insecto
const LOOKS = {
  // ── Unidades ──
  soldado:   { f: 'h', piel: '#f0c8a0', ropa: '#3a62c0', ropa2: '#c0c8d8', cab: 'casco', casco: '#c0c8d8', arma: 'espada', escudo: '#3a62c0' },
  fusilero:  { f: 'h', tam: 0.85, piel: '#e8b890', ropa: '#3a62c0', ropa2: '#8a6a40', cab: 'casco', casco: '#a08050', barba: '#c06030', arma: 'fusil' },
  grunt:     { f: 'h', tam: 1.1, piel: '#6aa04a', ropa: '#8a3020', ropa2: '#606060', cab: 'normal', pelo: '#202020', arma: 'hacha', colmillos: true },
  cazador:   { f: 'h', piel: '#5aa0a0', ropa: '#8a3020', ropa2: '#c0a060', cab: 'normal', pelo: '#d04030', arma: 'lanza', colmillos: true },
  necrofago: { f: 'h', tam: 0.95, piel: '#a0a890', ropa: '#5a4a6a', ropa2: '#404040', cab: 'calavera', arma: 'garras', encorvado: true, ojos: '#ff4040' },
  necromante:{ f: 'h', piel: '#d0c8c0', ropa: '#3a2a4a', ropa2: '#7a5aa0', cab: 'capucha', capucha: '#2a1a3a', tunica: true, arma: 'baston', orbe: '#a070ff', ojos: '#c080ff' },
  arquera:   { f: 'h', piel: '#b0a0e0', ropa: '#2a5a6a', ropa2: '#c0d0e0', cab: 'normal', pelo: '#e0e8ff', orejas: true, arma: 'arco' },
  driada:    { f: 'c', piel: '#a0d080', ropa: '#5a8a3a', ropa2: '#c0e090', cab: 'normal', pelo: '#e0a040', orejas: true, arma: 'lanza', cuerpo: '#8ab060' },
  // ── Héroes ──
  arthas_paladin: { f: 'h', tam: 1.1, piel: '#f0c8a0', ropa: '#c0c8d8', ropa2: '#ffd040', capa: '#3060c0', cab: 'normal', pelo: '#f0e080', arma: 'martillo', aura: '#fff0a0' },
  arthas_supremo: { f: 'h', tam: 1.15, piel: '#f0c8a0', ropa: '#f0e8c0', ropa2: '#ffd040', capa: '#f0f0ff', cab: 'normal', pelo: '#fff0a0', arma: 'martillo', aura: '#ffffa0', halo: true },
  arthas_dk:  { f: 'h', tam: 1.15, piel: '#d0d8e0', ropa: '#404858', ropa2: '#8ab0d0', capa: '#202838', cab: 'casco', casco: '#505868', cuernos: '#8090a0', arma: 'runa', ojos: '#80e0ff', aura: '#80c0ff' },
  rey_exanime:{ f: 'h', tam: 1.25, piel: '#d0e0f0', ropa: '#3a4a60', ropa2: '#a0d0f0', capa: '#1a2840', cab: 'casco', casco: '#6080a0', corona: '#a0e0ff', arma: 'runa', ojos: '#a0f0ff', aura: '#a0e0ff' },
  jaina:     { f: 'h', piel: '#f0d0b0', ropa: '#f0f0ff', ropa2: '#5a7ad0', cab: 'normal', pelo: '#f8e070', tunica: true, arma: 'baston', orbe: '#c0a0ff', capa: '#5a7ad0' },
  muradin:   { f: 'h', tam: 0.95, piel: '#e8b890', ropa: '#6080a0', ropa2: '#c0a040', cab: 'casco', casco: '#c0a040', barba: '#b04020', arma: 'martillo', ancho: 1.3 },
  kael:      { f: 'h', piel: '#f0d0b0', ropa: '#c03030', ropa2: '#ffd040', capa: '#ffd040', cab: 'normal', pelo: '#f8e8a0', orejas: true, tunica: true, arma: 'baston', orbe: '#80ff80' },
  kael_vil:  { f: 'h', piel: '#e0d0b0', ropa: '#6a2a2a', ropa2: '#80ff60', capa: '#2a6a2a', cab: 'normal', pelo: '#f8e8a0', orejas: true, tunica: true, arma: 'baston', orbe: '#60ff40', ojos: '#80ff60', aura: '#60ff40' },
  grom:      { f: 'h', tam: 1.05, piel: '#6aa04a', ropa: '#5a3a20', ropa2: '#c0c0c0', cab: 'normal', pelo: '#202020', arma: 'katana', colmillos: true },
  grom_sangre:{ f: 'h', tam: 1.1, piel: '#a03a2a', ropa: '#3a1a10', ropa2: '#ff4030', cab: 'normal', pelo: '#101010', arma: 'katana', colmillos: true, ojos: '#ff3020', aura: '#ff3020' },
  thrall:    { f: 'h', tam: 1.1, piel: '#6aa04a', ropa: '#5a5a70', ropa2: '#c0c0d0', capa: '#8a3020', cab: 'normal', pelo: '#202020', arma: 'martillo', colmillos: true, aura: '#a0e0ff' },
  cairne:    { f: 'h', tam: 1.35, piel: '#8a6a4a', ropa: '#a08050', ropa2: '#e0e0d0', cab: 'tauren', cuernos: '#e8e0c0', arma: 'totem', ancho: 1.2 },
  rokhan:    { f: 'h', tam: 1.05, piel: '#5aa0b0', ropa: '#4a2a1a', ropa2: '#c0ff80', cab: 'mascara', pelo: '#e04020', arma: 'lanza', colmillos: true },
  kelthuzad_vivo:{ f: 'h', piel: '#e0c8b0', ropa: '#2a1a3a', ropa2: '#8a6aa0', cab: 'capucha', capucha: '#3a2a4a', tunica: true, arma: 'baston', orbe: '#a0e0ff', barba: '#d0d0d0' },
  kelthuzad: { f: 'h', tam: 1.15, piel: '#e0e8f0', ropa: '#3a2a5a', ropa2: '#a0e0ff', capa: '#5a3a7a', cab: 'calavera', tunica: true, flota: true, arma: 'baston', orbe: '#a0f0ff', ojos: '#80f0ff', aura: '#a0e0ff' },
  tichondrius:{ f: 'h', tam: 1.2, piel: '#5a4a7a', ropa: '#3a2a4a', ropa2: '#a080c0', cab: 'demonio', cuernos: '#2a2a2a', alas: '#3a2a4a', arma: 'garras', ojos: '#80ff60', cola: '#5a4a7a' },
  anubarak:  { f: 'a', tam: 1.3, piel: '#4a5a3a', ropa: '#6a7a4a', ropa2: '#c0d080', ojos: '#a0ff60' },
  sylvanas_viva:{ f: 'h', piel: '#f0d0b0', ropa: '#2a5a3a', ropa2: '#c0a060', capa: '#2a5a3a', cab: 'capucha', capucha: '#2a5a3a', pelo: '#f8e8a0', orejas: true, arma: 'arco' },
  sylvanas_banshee:{ f: 'h', piel: '#c0d8e8', ropa: '#8ab0c8', ropa2: '#e0f0ff', cab: 'normal', pelo: '#e0f0ff', orejas: true, tunica: true, flota: true, alpha: 0.7, ojos: '#e0f8ff', arma: 'arco' },
  sylvanas_oscura:{ f: 'h', tam: 1.1, piel: '#a0a8c0', ropa: '#2a2a3a', ropa2: '#8040a0', capa: '#3a1a4a', cab: 'capucha', capucha: '#2a1a3a', pelo: '#e0e0f0', orejas: true, arma: 'arco', ojos: '#ff4060', aura: '#8040a0' },
  illidan:   { f: 'h', tam: 1.1, piel: '#9080c0', ropa: '#3a2a3a', ropa2: '#80ff60', cab: 'normal', pelo: '#101010', orejas: true, venda: true, cuernos: '#3a3a3a', arma: 'gujas', tatuajes: '#80ff60' },
  illidan_demonio:{ f: 'h', tam: 1.3, piel: '#4a3a5a', ropa: '#2a1a2a', ropa2: '#80ff60', cab: 'demonio', cuernos: '#2a2a2a', alas: '#3a2a4a', venda: true, arma: 'gujas', aura: '#80ff60', tatuajes: '#80ff60' },
  tyrande:   { f: 'h', piel: '#b8a8e8', ropa: '#e0e8ff', ropa2: '#7080c0', cab: 'normal', pelo: '#4a6ab0', orejas: true, arma: 'arco', montura: '#e0e8ff' },
  malfurion: { f: 'c', tam: 1.15, piel: '#9080c0', ropa: '#4a7a3a', ropa2: '#c0a060', cab: 'normal', pelo: '#3a6a3a', barba: '#3a6a3a', cuernos: '#a08060', orejas: true, arma: 'baston', orbe: '#a0ff90', cuerpo: '#6a5a40' },
  maiev:     { f: 'h', tam: 1.05, piel: '#a090d0', ropa: '#3a3a5a', ropa2: '#a0b0e0', capa: '#2a2a4a', cab: 'casco', casco: '#5a5a7a', arma: 'guja' },
  vashj:     { f: 'h', tam: 1.15, piel: '#5ab0a0', ropa: '#2a6a6a', ropa2: '#e0c060', cab: 'normal', pelo: '#2a4a8a', orejas: true, cola: '#4a9a8a', sinPiernas: true, arma: 'arco', brazos4: true },
  chen:      { f: 'h', tam: 1.15, piel: '#f0f0f0', ropa: '#a04020', ropa2: '#e0c060', cab: 'oso', pelo: '#2a2a2a', arma: 'baston', ancho: 1.3, barril: true },
  rexxar:    { f: 'h', tam: 1.25, piel: '#7a9a5a', ropa: '#6a4a2a', ropa2: '#c0a080', cab: 'normal', pelo: '#2a2a2a', barba: '#2a2a2a', colmillos: true, arma: 'hacha', ancho: 1.15 },
  magtheridon:{ f: 'h', tam: 1.4, piel: '#b04030', ropa: '#4a2a1a', ropa2: '#ffb040', cab: 'demonio', cuernos: '#3a2a1a', alas: '#6a2a1a', arma: 'hacha', ancho: 1.4, ojos: '#ffe040', cola: '#b04030' },
  tinker:    { f: 'h', tam: 0.8, piel: '#8ac060', ropa: '#6a6a70', ropa2: '#e0a040', cab: 'casco', casco: '#a08040', orejas: true, arma: 'llave', gafas: true },
  firelord:  { f: 'e', tam: 1.2, piel: '#ff7020', ropa: '#4a2010', ropa2: '#ffd040', ojos: '#ffff80' },
  alquimista:{ f: 'h', tam: 1.35, piel: '#c0a080', ropa: '#8a5a3a', ropa2: '#a0ff40', cab: 'normal', pelo: '#3a2a1a', arma: 'puno', ancho: 1.4, jinete: '#8ac060' },
  // ── Enemigos ──
  kobold:    { f: 'h', tam: 0.75, piel: '#8a6a4a', ropa: '#5a4a3a', ropa2: '#ffe060', cab: 'hocico', arma: 'pico', vela: true },
  gnoll:     { f: 'h', tam: 0.95, piel: '#b09060', ropa: '#6a4a2a', ropa2: '#c0c0c0', cab: 'hocico', arma: 'garrote', encorvado: true },
  gnoll_arq: { f: 'h', tam: 0.95, piel: '#a08050', ropa: '#4a5a2a', ropa2: '#c0c0c0', cab: 'hocico', arma: 'arco', encorvado: true },
  lobo:      { f: 'b', piel: '#7a7a80', ropa2: '#5a5a60' },
  murloc:    { f: 'h', tam: 0.75, piel: '#5aa06a', ropa: '#4a8a5a', ropa2: '#e0e070', cab: 'pez', arma: 'lanza' },
  bandido:   { f: 'h', piel: '#e0b090', ropa: '#5a4a3a', ropa2: '#8a2020', cab: 'capucha', capucha: '#3a3a3a', arma: 'espada' },
  ogro:      { f: 'h', tam: 1.5, piel: '#b08a6a', ropa: '#6a4a2a', ropa2: '#8a8a8a', cab: 'normal', arma: 'garrote', ancho: 1.5, colmillos: true },
  zombi:     { f: 'h', piel: '#9ab08a', ropa: '#6a5a4a', ropa2: '#4a3a3a', cab: 'normal', pelo: '#4a3a2a', encorvado: true, ojos: '#e0ff80' },
  esqueleto: { f: 'h', piel: '#e8e4d8', ropa: '#e8e4d8', ropa2: '#a09a8a', cab: 'calavera', arma: 'espada', huesos: true, ojos: '#ff6040' },
  acolito:   { f: 'h', piel: '#e0c0b0', ropa: '#3a2a4a', ropa2: '#a070ff', cab: 'capucha', capucha: '#2a1a3a', tunica: true, arma: 'baston', orbe: '#b080ff' },
  abominacion:{ f: 'h', tam: 1.6, piel: '#c0c8a8', ropa: '#a0a890', ropa2: '#802020', cab: 'calavera', arma: 'gancho', ancho: 1.8, puntos: true },
  gargola:   { f: 'v', piel: '#6a6a7a', ropa: '#4a4a5a', ojos: '#ff4040' },
  arana_cripta:{ f: 'a', piel: '#3a4a3a', ropa: '#5a6a3a', ojos: '#a0ff60' },
  satiro:    { f: 'h', piel: '#a06040', ropa: '#5a3a2a', ropa2: '#80ff60', cab: 'demonio', cuernos: '#3a2a1a', cabra: true, arma: 'garras' },
  satiro_br: { f: 'h', piel: '#8a5a4a', ropa: '#3a2a2a', ropa2: '#80ff60', cab: 'demonio', cuernos: '#2a2a1a', cabra: true, arma: 'baston', orbe: '#80ff60' },
  furbolg:   { f: 'h', tam: 1.35, piel: '#6a4a2a', ropa: '#5a3a1a', ropa2: '#c0a060', cab: 'oso', pelo: '#6a4a2a', arma: 'garrote', ancho: 1.4 },
  centauro:  { f: 'c', tam: 1.1, piel: '#c09070', ropa: '#6a4a2a', ropa2: '#c0a080', cab: 'normal', pelo: '#2a1a1a', arma: 'arco', cuerpo: '#8a6a4a' },
  cazador_vil:{ f: 'b', tam: 1.1, piel: '#a04030', ropa2: '#80ff60', ojos: '#80ff60' },
  nerubiano: { f: 'a', tam: 0.9, piel: '#3a3a4a', ropa: '#5a5a7a', ojos: '#c0a0ff' },
  wendigo:   { f: 'h', tam: 1.35, piel: '#e0e8f0', ropa: '#c0c8d0', ropa2: '#8090a0', cab: 'oso', pelo: '#f0f4f8', cuernos: '#a0a0a0', arma: 'garras', ancho: 1.3 },
  lobo_escarcha:{ f: 'b', piel: '#d0e0f0', ropa2: '#a0c0e0', ojos: '#80e0ff' },
  gigante:   { f: 'h', tam: 2, piel: '#8ab0d0', ropa: '#5a7a9a', ropa2: '#c0e0ff', cab: 'normal', pelo: '#e0f0ff', barba: '#e0f0ff', arma: 'garrote', ancho: 1.5 },
  wyrm:      { f: 'v', tam: 1.5, piel: '#a0c8e0', ropa: '#e0f0ff', ojos: '#80f0ff', dragon: true },
  guardia_vil:{ f: 'h', tam: 1.3, piel: '#a03a2a', ropa: '#3a3a3a', ropa2: '#80ff60', cab: 'casco', casco: '#4a4a4a', cuernos: '#2a2a2a', arma: 'hacha', ancho: 1.3, ojos: '#80ff60' },
  infernal:  { f: 'e', tam: 1.4, piel: '#4a4a3a', ropa: '#2a2a20', ropa2: '#80ff40', ojos: '#80ff40', roca: true },
  apocaliptico:{ f: 'h', tam: 1.7, piel: '#8a2a2a', ropa: '#2a1a1a', ropa2: '#ff6030', cab: 'demonio', cuernos: '#1a1a1a', alas: '#4a1a1a', arma: 'espada', ancho: 1.4, ojos: '#ffd040', cola: '#8a2a2a' },
  archimonde:{ f: 'h', tam: 2.2, piel: '#4a5a9a', ropa: '#2a2a4a', ropa2: '#80ff60', cab: 'demonio', cuernos: '#2a2a3a', arma: 'puno', ancho: 1.5, ojos: '#80ff60', aura: '#80ff60', tatuajes: '#80ff60' },
  // ── Invocaciones ──
  el_agua:   { f: 'e', piel: '#4a90e0', ropa: '#2a60b0', ropa2: '#c0e8ff', ojos: '#e0ffff', agua: true },
  fenix:     { f: 'v', tam: 1.3, piel: '#ff8030', ropa: '#ffd040', ojos: '#ffff80', ave: true },
  lobo_esp:  { f: 'b', piel: '#9ad0ff', ropa2: '#c0e8ff', alpha: 0.75, ojos: '#e0ffff' },
  serpiente: { f: 'e', tam: 0.8, piel: '#5aa040', ropa: '#3a7020', ropa2: '#e0e060', ojos: '#ffff60', serp: true },
  escarabajo:{ f: 'a', tam: 0.55, piel: '#3a4a2a', ropa: '#6a8a3a', ojos: '#c0ff60' },
  treant:    { f: 'h', tam: 1.2, piel: '#6a4a2a', ropa: '#5a3a1a', ropa2: '#5a9a3a', cab: 'arbol', arma: 'puno', ancho: 1.2 },
  vengadora: { f: 'h', tam: 1.6, piel: '#a0b0ff', ropa: '#5060a0', ropa2: '#e0e8ff', cab: 'casco', casco: '#7080c0', arma: 'guja', alpha: 0.75, aura: '#a0b0ff' },
  panda:     { f: 'h', tam: 1.1, piel: '#f0f0f0', ropa: '#4060c0', ropa2: '#ffd040', cab: 'oso', pelo: '#2a2a2a', arma: 'baston', ancho: 1.3, aura: '#a0d0ff' },
  oso:       { f: 'b', tam: 1.4, piel: '#6a4a2a', ropa2: '#4a3a1a' },
  puercoespin:{ f: 'b', tam: 0.8, piel: '#8a7050', ropa2: '#e0d0b0', puas: true },
  goblin_mec:{ f: 'h', tam: 0.6, piel: '#a0a0a8', ropa: '#6a6a70', ropa2: '#ffc040', cab: 'casco', casco: '#8a8a90', arma: 'llave', ojos: '#ff4040' },
  engendro:  { f: 'e', tam: 0.75, piel: '#ff6020', ropa: '#4a2010', ropa2: '#ffd040', ojos: '#ffff80' },
};

const ARTE = (() => {
  const SC = 2;                // resolución interna de la caché
  const cache = new Map();
  const sprites = {};
  for (const [id, src] of Object.entries(SPRITES)) { const im = new Image(); im.src = src; sprites[id] = im; }

  const P = Math.PI;
  function oscur(c, f) {   // oscurece/aclara un color #rrggbb
    const n = parseInt(c.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, r * f)); g = Math.max(0, Math.min(255, g * f)); b = Math.max(0, Math.min(255, b * f));
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function circ(x, c, y, r) { x.beginPath(); x.arc(c, y, r, 0, P * 2); x.fill(); }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }

  function arma(x, L, hx, hy, sw) {
    const a = L.arma; if (!a) return;
    x.save(); x.translate(hx, hy); x.rotate(-0.6 + sw * 0.25);
    x.lineCap = 'round';
    if (a === 'espada' || a === 'katana' || a === 'runa') {
      x.fillStyle = a === 'runa' ? '#b0e0ff' : '#e8eef8';
      x.beginPath(); x.moveTo(-1.5, 0); x.lineTo(1.5, 0); x.lineTo(a === 'katana' ? 0.5 : 1.2, -22); x.lineTo(0, -25); x.lineTo(-1.2, -22); x.fill();
      if (a === 'runa') { x.fillStyle = '#60c0ff'; for (let i = 0; i < 4; i++) x.fillRect(-0.6, -5 - i * 4.5, 1.2, 2); }
      x.fillStyle = '#c0a040'; x.fillRect(-4.5, -1, 9, 2.5); x.fillStyle = '#5a3a20'; x.fillRect(-1, 1, 2, 5);
    } else if (a === 'martillo') {
      x.fillStyle = '#7a5a30'; x.fillRect(-1.2, -18, 2.4, 24);
      x.fillStyle = '#c8c8d0'; rr(x, -6, -24, 12, 8, 2); x.fillStyle = '#ffd040'; x.fillRect(-1.5, -24, 3, 8);
    } else if (a === 'hacha' || a === 'pico') {
      x.fillStyle = '#7a5a30'; x.fillRect(-1.2, -20, 2.4, 26);
      x.fillStyle = '#c8c8d0'; x.beginPath();
      if (a === 'pico') { x.moveTo(-8, -18); x.quadraticCurveTo(0, -23, 8, -18); x.lineTo(0, -20); x.fill(); }
      else { x.moveTo(1, -20); x.quadraticCurveTo(12, -16, 10, -6); x.lineTo(1, -10); x.fill(); }
    } else if (a === 'garrote' || a === 'totem') {
      x.fillStyle = a === 'totem' ? '#a07040' : '#6a4a2a'; rr(x, -2.5, -22, 5, 28, 2); x.beginPath(); x.ellipse(0, -21, 4.5, 6, 0, 0, P * 2); x.fill();
      if (a === 'totem') { x.fillStyle = '#e0c060'; x.fillRect(-3, -18, 6, 2); x.fillStyle = '#c03030'; x.fillRect(-3, -14, 6, 2); }
    } else if (a === 'baston') {
      x.fillStyle = '#6a4a2a'; x.fillRect(-1, -24, 2, 32);
      if (L.orbe) { x.fillStyle = L.orbe; x.shadowColor = L.orbe; x.shadowBlur = 6; circ(x, 0, -26, 3.8); x.shadowBlur = 0; }
    } else if (a === 'lanza' || a === 'gancho') {
      x.fillStyle = '#7a5a30'; x.fillRect(-1, -26, 2, 34); x.fillStyle = '#d0d8e0';
      x.beginPath(); x.moveTo(-2.5, -25); x.lineTo(0, -33); x.lineTo(2.5, -25); x.fill();
    } else if (a === 'arco') {
      x.strokeStyle = '#8a6a3a'; x.lineWidth = 2; x.beginPath(); x.arc(-4, -8, 12, -1.1, 1.1); x.stroke();
      x.strokeStyle = '#e0e0e0'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(1, -18.5); x.lineTo(1, 2.5); x.stroke();
    } else if (a === 'gujas' || a === 'guja') {
      x.strokeStyle = L.ropa2 || '#a0ffa0'; x.lineWidth = 2.5; x.beginPath(); x.arc(0, -10, 9, -2.2, 0.8); x.stroke();
      if (a === 'gujas') { x.beginPath(); x.arc(0, -10, 9, 0.9, 3.6); x.stroke(); }
      x.fillStyle = '#5a3a20'; x.fillRect(-1, -12, 2, 6);
    } else if (a === 'fusil') {
      x.rotate(0.9); x.fillStyle = '#6a4a2a'; x.fillRect(-4, -2, 10, 4); x.fillStyle = '#707078'; x.fillRect(4, -1.2, 14, 2.4);
    } else if (a === 'garras') {
      x.strokeStyle = '#e8e0d0'; x.lineWidth = 1.3; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(i * 2, 0); x.lineTo(i * 3 + 2, -8); x.stroke(); }
    } else if (a === 'llave') {
      x.fillStyle = '#b0b0b8'; x.fillRect(-1.2, -16, 2.4, 20); x.beginPath(); x.arc(0, -17, 4, 0, P * 2); x.fill(); x.fillStyle = '#000'; x.fillRect(-1.5, -22, 3, 4);
    } else if (a === 'puno') {
      x.fillStyle = L.piel; circ(x, 0, -2, 4.5);
    }
    x.restore();
  }

  // Humanoide visto de 3/4, mirando a la derecha; pies en (0,0); fr: 0..3 (caminar)
  function humanoide(x, L, fr) {
    const t = L.tam || 1, an = L.ancho || 1;
    const sw = Math.sin(fr * P / 2);
    const bob = Math.abs(sw) * 1.2;
    x.save(); x.scale(t, t);
    if (L.flota) x.translate(0, -4 - sw);
    if (L.alpha) x.globalAlpha = L.alpha;
    const torsoY = -17 - (L.encorvado ? -2 : 0) - bob;
    // alas y capa (detrás)
    if (L.alas) {
      x.fillStyle = L.alas;
      for (const s of [-1, 1]) {
        x.beginPath(); x.moveTo(-2, torsoY + 2); x.lineTo(-14 * an + s * 2, torsoY - 12 - sw * 3); x.lineTo(-20 * an, torsoY - 2); x.lineTo(-16 * an, torsoY + 4); x.lineTo(-11 * an, torsoY + 2); x.lineTo(-6, torsoY + 8); x.fill();
        x.globalAlpha *= 0.8;
      }
      x.globalAlpha = L.alpha || 1;
    }
    if (L.cola) { x.strokeStyle = L.cola; x.lineWidth = 3; x.beginPath(); x.moveTo(-3, -9); x.quadraticCurveTo(-14, -6 + sw * 2, -16, -14); x.stroke(); }
    if (L.capa) { x.fillStyle = L.capa; x.beginPath(); x.moveTo(-4 * an, torsoY); x.lineTo(4 * an - 3, torsoY); x.lineTo(-2, -2); x.lineTo(-9 * an - sw, -1); x.fill(); }
    if (L.jinete) {   // goblin encima (alquimista)
      x.fillStyle = L.jinete; circ(x, -2, torsoY - 14, 4); x.fillStyle = '#5a4a3a'; rr(x, -5, torsoY - 11, 7, 7, 2);
    }
    // piernas / túnica / cola de naga
    if (L.sinPiernas) {
      x.fillStyle = L.cola || L.piel; x.beginPath(); x.moveTo(-4, torsoY + 10); x.quadraticCurveTo(-6 + sw * 3, -2, 4, 0); x.lineTo(5, -3); x.quadraticCurveTo(2, torsoY + 12, 4, torsoY + 8); x.fill();
    } else if (L.tunica) {
      x.fillStyle = oscur(L.ropa, 0.85); x.beginPath(); x.moveTo(-4.5 * an, torsoY + 6); x.lineTo(4.5 * an, torsoY + 6); x.lineTo(6.5 * an + sw, 0); x.lineTo(-6.5 * an + sw, 0); x.fill();
      x.fillStyle = L.ropa2; x.fillRect(-6 * an + sw, -1.5, 12.5 * an, 1.5);
    } else if (L.cabra) {
      x.fillStyle = oscur(L.piel, 0.7);
      for (const s of [-1, 1]) { x.save(); x.translate(s * 2.5, torsoY + 8); x.rotate(sw * 0.4 * s); x.beginPath(); x.moveTo(-2, 0); x.lineTo(2, 0); x.lineTo(3, 5); x.lineTo(-1, 9); x.lineTo(1, 9); x.lineTo(-2, 0); x.fill(); x.restore(); }
    } else {
      const pc = L.huesos ? L.piel : oscur(L.ropa, 0.6);
      for (const s of [-1, 1]) {
        x.save(); x.translate(s * 2.4 * an, torsoY + 7); x.rotate(sw * 0.45 * s);
        x.fillStyle = pc; x.fillRect(-1.8 * an, 0, 3.6 * an, 9 + bob); x.fillStyle = '#3a2a1a'; x.fillRect(-2 * an, 8 + bob, 4.5 * an, 2.5);
        x.restore();
      }
    }
    // brazo de atrás + escudo
    x.fillStyle = oscur(L.piel, 0.8); x.fillRect(-6.5 * an, torsoY + 1, 3, 9);
    if (L.escudo) { x.fillStyle = L.escudo; x.strokeStyle = '#d0d8e0'; x.lineWidth = 1; x.beginPath(); x.moveTo(-9 * an, torsoY); x.lineTo(-2 * an, torsoY); x.lineTo(-2 * an, torsoY + 8); x.lineTo(-5.5 * an, torsoY + 12); x.lineTo(-9 * an, torsoY + 8); x.closePath(); x.fill(); x.stroke(); }
    if (L.brazos4) { x.fillStyle = oscur(L.piel, 0.75); x.fillRect(-7 * an, torsoY + 5, 3, 7); }
    // torso
    x.fillStyle = L.huesos ? L.piel : L.ropa; rr(x, -5 * an, torsoY, 10 * an, 11, 3);
    if (L.huesos) { x.fillStyle = '#8a8478'; for (let i = 0; i < 3; i++) x.fillRect(-4 * an, torsoY + 2 + i * 3, 8 * an, 1); }
    if (L.puntos) { x.strokeStyle = '#602020'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-4, torsoY + 3); x.lineTo(4, torsoY + 8); x.stroke(); }
    if (L.tatuajes) { x.strokeStyle = L.tatuajes; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-3, torsoY + 2); x.lineTo(0, torsoY + 6); x.lineTo(3, torsoY + 2); x.stroke(); }
    if (!L.huesos) { x.fillStyle = L.ropa2; x.fillRect(-5 * an, torsoY + 7, 10 * an, 1.8); }
    if (L.barril) { x.fillStyle = '#8a5a2a'; rr(x, -9 * an, torsoY + 1, 5, 7, 1.5); }
    // hombreras
    if (L.cab === 'casco' || L.ropa2 && !L.tunica && !L.huesos) { x.fillStyle = L.ropa2; circ(x, -4.5 * an, torsoY + 1.5, 2.5); circ(x, 4.5 * an, torsoY + 1.5, 2.5); }
    // cabeza
    const hy = torsoY - 5;
    cabeza(x, L, hy, an);
    // brazo de delante + arma
    x.fillStyle = L.piel; x.fillRect(3.5 * an, torsoY + 1, 3, 8);
    arma(x, L, 5 * an, torsoY + 9, sw);
    if (L.halo) { x.strokeStyle = '#fff6a0'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(0, hy - 8, 6, 2, 0, 0, P * 2); x.stroke(); }
    x.restore();
  }

  function cabeza(x, L, hy, an) {
    const c = L.cab || 'normal';
    const piel = L.piel;
    if (c === 'arbol') {
      x.fillStyle = L.ropa2; circ(x, 0, hy - 4, 9); circ(x, -6, hy, 6); circ(x, 6, hy, 6);
      x.fillStyle = '#ffe060'; circ(x, 2, hy + 1, 1.2); circ(x, -2, hy + 1, 1.2); return;
    }
    if (c === 'tauren' || c === 'oso') {
      x.fillStyle = c === 'oso' && L.pelo ? L.pelo : piel; circ(x, 0, hy, 6.2);
      x.fillStyle = c === 'oso' ? piel : oscur(piel, 1.15); x.beginPath(); x.ellipse(4.5, hy + 1.5, 3.6, 3, 0, 0, P * 2); x.fill();
      x.fillStyle = '#1a1a1a'; circ(x, 7.5, hy + 0.5, 1.1);
      if (c === 'oso') { x.fillStyle = L.pelo || '#3a2a1a'; circ(x, -3, hy - 5, 2.4); circ(x, 3, hy - 5, 2.4); x.fillStyle = '#1a1a1a'; circ(x, 2.5, hy - 1.5, 1.6); }
    } else if (c === 'hocico') {
      x.fillStyle = piel; circ(x, 0, hy, 5); x.beginPath(); x.ellipse(5, hy + 1.5, 4.5, 2.6, 0, 0, P * 2); x.fill();
      x.fillStyle = oscur(piel, 0.7); x.beginPath(); x.moveTo(-3, hy - 3); x.lineTo(-1, hy - 9); x.lineTo(1, hy - 3); x.fill();
      x.fillStyle = '#1a1a1a'; circ(x, 9, hy + 1, 1);
    } else if (c === 'pez') {
      x.fillStyle = piel; x.beginPath(); x.ellipse(1, hy + 1, 7, 6, 0, 0, P * 2); x.fill();
      x.fillStyle = L.ropa2; x.beginPath(); x.moveTo(-4, hy - 4); x.lineTo(0, hy - 10); x.lineTo(3, hy - 4); x.fill();
      x.fillStyle = '#fff'; circ(x, 4, hy - 1, 2.2); x.fillStyle = '#000'; circ(x, 4.6, hy - 1, 1); x.fillStyle = '#c03030'; x.fillRect(4, hy + 3, 4, 1.5);
      return;
    } else if (c === 'calavera') {
      x.fillStyle = L.huesos ? piel : '#e8e4d8'; circ(x, 0, hy, 5.5); x.fillRect(-2, hy + 3, 6, 3);
      x.fillStyle = '#2a2a2a'; circ(x, 1.5, hy - 0.5, 1.6); circ(x, 4.2, hy - 0.5, 1.3);
    } else if (c === 'demonio') {
      x.fillStyle = piel; circ(x, 0, hy, 5.5); x.beginPath(); x.ellipse(4, hy + 2, 3, 2.5, 0, 0, P * 2); x.fill();
    } else if (c === 'mascara') {
      x.fillStyle = piel; circ(x, 0, hy, 5.5); x.fillStyle = '#e8dcc0'; rr(x, 1, hy - 4, 6, 8, 2); x.fillStyle = '#c02020'; x.fillRect(2, hy - 1, 4, 1);
    } else {
      x.fillStyle = piel; circ(x, 0, hy, 5.5);
      x.fillStyle = oscur(piel, 0.9); circ(x, 4.5, hy + 1, 1.8);
    }
    if (L.orejas) { x.fillStyle = piel; x.beginPath(); x.moveTo(-2, hy - 1); x.lineTo(-10, hy - 6); x.lineTo(-3, hy + 2); x.fill(); }
    if (L.pelo && c !== 'oso' && c !== 'tauren') {
      x.fillStyle = L.pelo; x.beginPath(); x.arc(0, hy - 0.5, 5.8, P * 0.95, P * 2.05); x.fill(); x.fillRect(-5.8, hy - 1, 3, 7);
    }
    if (L.barba) { x.fillStyle = L.barba; x.beginPath(); x.moveTo(-1, hy + 2); x.lineTo(6, hy + 2); x.lineTo(3, hy + 10); x.lineTo(-1, hy + 7); x.fill(); }
    if (c === 'casco') {
      x.fillStyle = L.casco; x.beginPath(); x.arc(0, hy - 0.5, 6.2, P, P * 2); x.fill(); x.fillRect(-6.2, hy - 1, 3, 5);
      x.fillStyle = oscur(L.casco, 0.7); x.fillRect(-6.2, hy - 1.5, 12.4, 1.4);
    }
    if (c === 'capucha') {
      x.fillStyle = L.capucha; x.beginPath(); x.arc(0, hy, 7, P * 0.6, P * 2.1); x.lineTo(5, hy + 6); x.lineTo(-6, hy + 6); x.fill();
      x.fillStyle = '#100810'; circ(x, 3, hy + 1, 3.4);
    }
    if (L.cuernos) {
      x.strokeStyle = L.cuernos; x.lineWidth = 2.2; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-2, hy - 4); x.quadraticCurveTo(-6, hy - 12, -1, hy - 14); x.stroke();
      x.beginPath(); x.moveTo(2, hy - 4); x.quadraticCurveTo(6, hy - 11, 4, hy - 15); x.stroke();
    }
    if (L.corona) { x.fillStyle = L.corona; x.beginPath(); x.moveTo(-6, hy - 4); for (let i = 0; i < 5; i++) { x.lineTo(-6 + i * 3 + 1.5, hy - 11 - (i % 2) * 3); x.lineTo(-6 + i * 3 + 3, hy - 5); } x.fill(); }
    if (L.venda) { x.fillStyle = '#2a2a2a'; x.fillRect(-1, hy - 2.5, 7.5, 2.4); }
    if (L.gafas) { x.fillStyle = '#80c0ff'; circ(x, 3.5, hy - 1, 2); }
    if (L.colmillos) { x.fillStyle = '#fff'; x.fillRect(4.5, hy + 2.5, 1, 2); x.fillRect(6, hy + 2.5, 1, 2); }
    if (L.vela) { x.fillStyle = '#f0e0b0'; x.fillRect(-1, hy - 10, 2, 5); x.fillStyle = '#ffd040'; circ(x, 0, hy - 11, 1.6); }
    // ojos
    if (c !== 'pez' && c !== 'calavera' && !L.venda && c !== 'mascara') { x.fillStyle = L.ojos || '#1a1a1a'; circ(x, 3.2, hy - 1, 1.05); }
    else if (L.ojos && (c === 'calavera')) { x.fillStyle = L.ojos; circ(x, 1.5, hy - 0.5, 1); circ(x, 4.2, hy - 0.5, 0.8); }
    if (L.ojos && L.venda) { x.fillStyle = L.ojos; x.fillRect(2, hy - 2, 3, 1.4); }
  }

  function bestia(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t); if (L.alpha) x.globalAlpha = L.alpha;
    x.fillStyle = oscur(L.piel, 0.7);
    for (const [px, s] of [[-7, 1], [6, -1]]) { x.save(); x.translate(px, -7); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 7); x.restore(); }
    x.fillStyle = L.piel; x.beginPath(); x.ellipse(0, -10 - Math.abs(sw), 11, 6, 0, 0, P * 2); x.fill();
    x.fillStyle = oscur(L.piel, 0.85);
    for (const [px, s] of [[-5, -1], [8, 1]]) { x.save(); x.translate(px, -7); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 7); x.restore(); }
    x.fillStyle = L.ropa2 || L.piel; x.beginPath(); x.moveTo(-10, -12); x.quadraticCurveTo(-17, -16 + sw * 2, -18, -10); x.lineTo(-10, -9); x.fill();
    x.fillStyle = L.piel; circ(x, 11, -15, 5); x.beginPath(); x.ellipse(15.5, -13.5, 4, 2.5, 0, 0, P * 2); x.fill();
    x.beginPath(); x.moveTo(8, -18); x.lineTo(9, -24); x.lineTo(12, -19); x.fill();
    x.fillStyle = L.ojos || '#1a1a1a'; circ(x, 13, -16, 1.1);
    if (L.puas) { x.strokeStyle = L.ropa2; x.lineWidth = 1; for (let i = -8; i <= 6; i += 3) { x.beginPath(); x.moveTo(i, -14); x.lineTo(i - 2, -21); x.stroke(); } }
    x.restore();
  }

  function arana(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t);
    x.strokeStyle = oscur(L.piel, 0.7); x.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const k = (i % 2 ? 1 : -1) * sw * 2;
      x.beginPath(); x.moveTo(-2 + i * 3, -9); x.lineTo(-9 + i * 5 + k, -16); x.lineTo(-12 + i * 6 + k, -1); x.stroke();
    }
    x.fillStyle = L.ropa || L.piel; x.beginPath(); x.ellipse(-7, -11, 9, 7, 0, 0, P * 2); x.fill();
    x.fillStyle = L.piel; x.beginPath(); x.ellipse(5, -12, 6, 5, 0, 0, P * 2); x.fill();
    x.strokeStyle = L.ropa2 || '#c0c0c0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(10, -12); x.lineTo(14, -9); x.moveTo(10, -14); x.lineTo(15, -15); x.stroke();
    x.fillStyle = L.ojos || '#ff4040'; circ(x, 8, -14, 1.1); circ(x, 9.5, -12.5, 0.9);
    x.restore();
  }

  function volador(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t); x.translate(0, -12 - sw * 2);
    x.fillStyle = L.ave ? L.ropa : oscur(L.piel, 0.8);
    for (const s of [1, -1]) { x.beginPath(); x.moveTo(-2, -4); x.lineTo(-8, -16 * s * 0.6 - 4 - sw * 6); x.lineTo(-18, -2 - sw * 3); x.lineTo(-6, 2); x.fill(); }
    x.fillStyle = L.piel; x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, P * 2); x.fill();
    if (L.dragon || L.ave) { x.beginPath(); x.moveTo(-8, 0); x.lineTo(-20, 3 + sw * 2); x.lineTo(-8, 3); x.fill(); }
    circ(x, 9, -3, L.dragon ? 5 : 4);
    if (L.dragon) { x.beginPath(); x.moveTo(12, -3); x.lineTo(19, -1); x.lineTo(12, 0); x.fill(); x.fillStyle = L.ropa; x.beginPath(); x.moveTo(7, -7); x.lineTo(5, -13); x.lineTo(9, -7); x.fill(); }
    if (L.ave) { x.fillStyle = '#ffd040'; x.beginPath(); x.moveTo(12, -3); x.lineTo(16, -2); x.lineTo(12, -1); x.fill(); }
    else if (!L.dragon) { x.fillStyle = oscur(L.piel, 0.6); x.beginPath(); x.moveTo(7, -6); x.lineTo(6, -11); x.lineTo(10, -6); x.fill(); }
    x.fillStyle = L.ojos || '#ff4040'; circ(x, 10.5, -3.5, 1.1);
    x.restore();
  }

  function elemental(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t);
    if (L.serp) {
      x.fillStyle = L.ropa; rr(x, -6, -6, 12, 6, 2);
      x.fillStyle = L.piel; x.beginPath(); x.moveTo(-3, -5); x.quadraticCurveTo(-6, -16, 2 + sw, -22); x.lineTo(6, -20); x.quadraticCurveTo(1, -14, 3, -5); x.fill();
      circ(x, 4, -21, 3.5); x.fillStyle = L.ojos; circ(x, 5.5, -22, 0.9); x.restore(); return;
    }
    x.translate(0, -sw);
    x.fillStyle = L.ropa; x.beginPath(); x.ellipse(0, -2, 8, 3, 0, 0, P * 2); x.fill();
    x.fillStyle = L.piel;
    if (L.roca) {
      rr(x, -8, -22, 16, 18, 4); circ(x, 0, -26, 6);
      x.fillStyle = L.ropa; rr(x, -13, -20, 5, 12, 2); rr(x, 8, -20, 5, 12, 2);
      x.strokeStyle = L.ropa2; x.lineWidth = 1; x.beginPath(); x.moveTo(-5, -18); x.lineTo(-1, -12); x.lineTo(4, -16); x.stroke();
      x.fillStyle = L.ropa2; x.globalAlpha = 0.8; circ(x, 0, -33 - sw * 2, 4); x.globalAlpha = 1;
    } else {
      x.beginPath(); x.moveTo(-7, -3); x.quadraticCurveTo(-11, -16, -5, -24); x.quadraticCurveTo(0, -34 - sw * 2, 5, -24); x.quadraticCurveTo(11, -16, 7, -3); x.fill();
      x.fillStyle = L.ropa2; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(1, -17, 3, 6, 0, 0, P * 2); x.fill(); x.globalAlpha = 1;
      x.fillStyle = L.piel; circ(x, -9, -14 + sw, 3); circ(x, 9, -14 - sw, 3);
    }
    x.fillStyle = L.ojos || '#fff'; circ(x, 1.5, L.roca ? -27 : -22, 1.2); circ(x, 4.2, L.roca ? -27 : -22, 1.1);
    x.restore();
  }

  function centauro(x, L, fr) {
    const t = L.tam || 1, sw = Math.sin(fr * P / 2);
    x.save(); x.scale(t, t);
    const cu = L.cuerpo || L.piel;
    x.fillStyle = oscur(cu, 0.75);
    for (const [px, s] of [[-9, 1], [3, -1]]) { x.save(); x.translate(px, -9); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 9); x.restore(); }
    x.fillStyle = cu; x.beginPath(); x.ellipse(-3, -12, 11, 5.5, 0, 0, P * 2); x.fill();
    x.fillStyle = oscur(cu, 0.6); x.beginPath(); x.moveTo(-13, -13); x.quadraticCurveTo(-19, -10, -17, -4); x.lineTo(-13, -10); x.fill();
    x.fillStyle = oscur(cu, 0.85);
    for (const [px, s] of [[-6, -1], [6, 1]]) { x.save(); x.translate(px, -9); x.rotate(sw * 0.5 * s); x.fillRect(-1.5, 0, 3, 9); x.restore(); }
    x.translate(6, -10);
    humanoide(x, Object.assign({}, L, { f: 'h', tam: 1, sinPiernas: false, tunica: false, capa: null }), -1);
    x.restore();
  }

  const PINTA = { h: humanoide, b: bestia, a: arana, v: volador, e: elemental, c: centauro };

  // Devuelve la imagen en caché de un look (fr 0..3, izq: mirando a la izquierda)
  function cuadro(id, fr, izq) {
    const k = id + '|' + fr + '|' + (izq ? 1 : 0);
    let c = cache.get(k);
    if (c) return c;
    const L = LOOKS[id] || LOOKS.soldado;
    const t = (L.tam || 1) * (L.ancho || 1);
    const w = Math.ceil(64 * Math.max(1, t)), h = Math.ceil(72 * (L.tam || 1) + 20);
    c = document.createElement('canvas'); c.width = w * SC; c.height = h * SC;
    const x = c.getContext('2d');
    x.scale(SC, SC); x.translate(w / 2, h - 4);
    if (izq) x.scale(-1, 1);
    if (L.montura) { x.save(); x.fillStyle = L.montura; x.beginPath(); x.ellipse(-2, -9, 13, 6, 0, 0, P * 2); x.fill(); circ(x, 11, -14, 4.5); x.fillStyle = '#5a5a80'; x.fillRect(-12, -6, 3, 6); x.fillRect(8, -6, 3, 6); x.restore(); x.translate(0, -8); }
    (PINTA[L.f] || humanoide)(x, L, fr);
    c.ox = w / 2; c.oy = h - 4; c.w = w; c.h = h;
    cache.set(k, c);
    return c;
  }

  // Dibuja un look en el mundo (x, y = pies). esc: escala extra (jefes, Avatar)
  function dibujar(ctx, id, px, py, fr, izq, esc, blanco) {
    const sp = sprites[id];
    if (sp && sp.complete && sp.naturalWidth) {   // sprite real (cuando lo haya)
      const s = esc || 1, w = sp.naturalWidth / 4, hh = sp.naturalHeight / 2;
      ctx.drawImage(sp, (fr % 4) * w, izq ? hh : 0, w, hh, px - w * s / 2, py - hh * s + 4, w * s, hh * s);
      return;
    }
    const c = cuadro(id, fr & 3, izq);
    const s = esc || 1;
    if (blanco) { ctx.save(); ctx.filter = 'brightness(3)'; }
    ctx.drawImage(c, px - c.ox * s, py - c.oy * s, c.w * s, c.h * s);
    if (blanco) ctx.restore();
  }

  // Retrato (menús)
  function retrato(canvas, id, esc) {
    const x = canvas.getContext('2d');
    x.clearRect(0, 0, canvas.width, canvas.height);
    const c = cuadro(id, 0, false);
    const s = (esc || 1) * Math.min(canvas.width / c.w, canvas.height / c.h) * 0.95;
    x.drawImage(c, canvas.width / 2 - c.ox * s, canvas.height - 6 - c.oy * s + (c.h - c.oy) * s * 0.5, c.w * s, c.h * s);
  }

  // ── Decorado del suelo ──
  const decoCache = new Map();
  function deco(tipo, v) {
    const k = tipo + v;
    let c = decoCache.get(k);
    if (c) return c;
    c = document.createElement('canvas'); c.width = 96 * SC; c.height = 112 * SC;
    const x = c.getContext('2d'); x.scale(SC, SC); x.translate(48, 104);
    const r = (n) => { const s = Math.sin((v + 1) * 99.3 + n * 12.9) * 43758.5; return s - Math.floor(s); };
    const sombra = (w) => { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, 0, w, w * 0.35, 0, 0, P * 2); x.fill(); };
    if (tipo === 'arbol' || tipo === 'arbol_v' || tipo === 'arbol_q') {
      sombra(22);
      x.fillStyle = tipo === 'arbol_q' ? '#2a1a14' : '#5a3a20'; x.fillRect(-4, -30, 8, 30);
      const cols = tipo === 'arbol' ? ['#2f6a2a', '#3a7a30', '#4a8a3a'] : tipo === 'arbol_v' ? ['#2a5a6a', '#3a6a7a', '#6a4a8a'] : ['#3a2a20', '#2a1a14', '#4a2a1a'];
      if (tipo === 'arbol_q') { x.strokeStyle = '#2a1a14'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, -26); x.lineTo(-18 + i * 12, -52 - r(i) * 14); x.stroke(); } x.fillStyle = '#ff6020'; circ(x, -6, -20, 2); }
      else for (let i = 0; i < 5; i++) { x.fillStyle = cols[i % 3]; circ(x, -12 + r(i) * 24, -40 - r(i + 5) * 22, 13 + r(i + 9) * 6); }
      if (tipo === 'arbol_v') { x.fillStyle = '#c0a0ff'; circ(x, -6, -48, 1.5); circ(x, 8, -38, 1.5); }
    } else if (tipo === 'pino_n') {
      sombra(16); x.fillStyle = '#4a3a2a'; x.fillRect(-3, -14, 6, 14);
      for (let i = 0; i < 3; i++) { x.fillStyle = '#2a4a3a'; x.beginPath(); x.moveTo(-18 + i * 4, -12 - i * 16); x.lineTo(0, -40 - i * 16); x.lineTo(18 - i * 4, -12 - i * 16); x.fill(); x.fillStyle = '#f0f6fa'; x.beginPath(); x.moveTo(-10 + i * 3, -26 - i * 16); x.lineTo(0, -40 - i * 16); x.lineTo(10 - i * 3, -26 - i * 16); x.fill(); }
    } else if (tipo === 'roca' || tipo === 'roca_n') {
      sombra(16); x.fillStyle = tipo === 'roca_n' ? '#a8b4c0' : '#7a7870'; x.beginPath(); x.moveTo(-16, 0); x.lineTo(-12, -14 - r(1) * 6); x.lineTo(2, -20); x.lineTo(15, -10); x.lineTo(16, 0); x.fill();
      x.fillStyle = tipo === 'roca_n' ? '#e8f0f6' : '#9a988e'; x.beginPath(); x.moveTo(-12, -14); x.lineTo(2, -20); x.lineTo(4, -12); x.fill();
    } else if (tipo === 'flor' || tipo === 'flor_v') {
      const cs = tipo === 'flor' ? ['#ffe060', '#ff8090', '#ffffff'] : ['#c0a0ff', '#80e0ff', '#ffffff'];
      for (let i = 0; i < 5; i++) { x.fillStyle = '#2a6a2a'; x.fillRect(-10 + r(i) * 20, -6 - r(i + 3) * 6, 1, 6); x.fillStyle = cs[i % 3]; circ(x, -10 + r(i) * 20, -7 - r(i + 3) * 6, 2); }
    } else if (tipo === 'arbusto') {
      sombra(14); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#3a7a30' : '#2f6a2a'; circ(x, -8 + i * 5, -8 - r(i) * 4, 8); }
    } else if (tipo === 'hongo') {
      x.fillStyle = '#e0d8c0'; x.fillRect(-1.5, -7, 3, 7); x.fillStyle = '#c03030'; x.beginPath(); x.arc(0, -7, 5, P, 0); x.fill(); x.fillStyle = '#fff'; circ(x, -2, -9, 1);
    } else if (tipo === 'ruina' || tipo === 'casa_q') {
      sombra(24); x.fillStyle = '#6a6058'; x.fillRect(-20, -26 - r(1) * 10, 10, 26 + r(1) * 10); x.fillRect(8, -18, 12, 18); x.fillRect(-20, -8, 40, 8);
      if (tipo === 'casa_q') { x.fillStyle = '#3a2a20'; x.fillRect(-10, -20, 18, 20); x.fillStyle = '#ff7020'; x.globalAlpha = 0.8; circ(x, 0, -24, 6); circ(x, -4, -30, 4); x.globalAlpha = 1; }
    } else if (tipo === 'fuego') {
      x.fillStyle = '#3a2a20'; x.fillRect(-6, -3, 12, 3); x.fillStyle = '#ff6020'; x.beginPath(); x.moveTo(-6, -2); x.quadraticCurveTo(0, -20, 6, -2); x.fill(); x.fillStyle = '#ffd040'; x.beginPath(); x.moveTo(-3, -2); x.quadraticCurveTo(0, -12, 3, -2); x.fill();
    } else if (tipo === 'hueso') {
      x.strokeStyle = '#e8e4d8'; x.lineWidth = 2; x.beginPath(); x.moveTo(-8, -2); x.lineTo(8, -4); x.moveTo(-4, -6); x.lineTo(4, 0); x.stroke(); x.fillStyle = '#e8e4d8'; circ(x, 10, -6, 3);
    } else if (tipo === 'luz') {
      x.fillStyle = 'rgba(160,200,255,.35)'; circ(x, 0, -12, 10); x.fillStyle = '#c0e0ff'; circ(x, 0, -12, 2.5);
    } else if (tipo === 'hielo') {
      sombra(12); x.fillStyle = '#a0d0f0'; x.beginPath(); x.moveTo(-8, 0); x.lineTo(-4, -22); x.lineTo(0, -6); x.lineTo(4, -28); x.lineTo(9, 0); x.fill(); x.fillStyle = '#e0f4ff'; x.beginPath(); x.moveTo(-4, -22); x.lineTo(-2, -8); x.lineTo(4, -28); x.fill();
    } else if (tipo === 'crater') {
      x.fillStyle = '#2a1a14'; x.beginPath(); x.ellipse(0, -4, 20, 8, 0, 0, P * 2); x.fill(); x.fillStyle = '#80ff40'; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(0, -4, 10, 4, 0, 0, P * 2); x.fill(); x.globalAlpha = 1;
    }
    c.ox = 48; c.oy = 104;
    decoCache.set(k, c);
    return c;
  }

  // Textura del suelo de un mapa (se repite)
  const sueloCache = new Map();
  function suelo(mapa) {
    let c = sueloCache.get(mapa.id);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = mapa.suelo[0]; x.fillRect(0, 0, 256, 256);
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 260; i++) {
      x.fillStyle = mapa.suelo[1 + (i % 2)]; x.globalAlpha = 0.35 + r() * 0.4;
      const px = r() * 256, py = r() * 256, w = 2 + r() * 10;
      x.beginPath(); x.ellipse(px, py, w, w * 0.6, 0, 0, P * 2); x.fill();
      if (px < w || px > 256 - w || py < w || py > 256 - w) {   // que se repita sin cortes
        for (const [dx, dy] of [[256, 0], [-256, 0], [0, 256], [0, -256]]) { x.beginPath(); x.ellipse(px + dx, py + dy, w, w * 0.6, 0, 0, P * 2); x.fill(); }
      }
    }
    x.globalAlpha = 1;
    sueloCache.set(mapa.id, c);
    return c;
  }

  // ── Sprites renderizados de los modelos de Warcraft III (sprites-datos.js + assets/sprites/<id>/aN.webp) ──
  const META = typeof SPRITES_META !== 'undefined' ? SPRITES_META : {};
  const imgs = new Map(), resol = new Map();
  const ESC_SPR = 0.5;   // tamaño en el juego de 1 píxel del render
  const PAT = {
    stand: [/^stand( - 1| 1)?$/i, /^stand ready$/i, /^stand\b(?!.*(victory|channel|alternate|swim))/i, /^stand/i],
    walk: [/^walk( - 1| 1)?$/i, /^walk(?!.*(alternate|swim|defend))/i, /^walk/i],
    attack: [/^attack(?!.*(alternate|defend|walk|swim|upgrade|slam|throw))/i, /^attack(?!.*(swim|upgrade))/i, /^spell attack/i, /^spell/i],
    spell: [/^spell(?!.*(alternate|channel|swim|eattree|throw))/i, /^spell(?!.*(swim|eattree))/i, /^stand channel/i, /^attack/i],
    channel: [/^stand channel/i, /^spell channel/i, /^spell/i],
    death: [/^death(?!.*(alternate|swim))/i, /^death/i],
    victory: [/victory/i, /^stand ready/i],
    morph: [/^morph(?!.*alternate)/i],
    spin: [/spin/i],
  };
  function resolver(id, tipo, alt) {
    const k = id + '|' + tipo + '|' + (alt ? 1 : 0);
    if (resol.has(k)) return resol.get(k);
    const m = META[id]; let lista = [];
    if (m) {
      const nombres = Object.keys(m.anims);
      const conAlt = n => /alternate/i.test(n);
      for (const re of PAT[tipo] || PAT.stand) {
        let c = nombres.filter(n => re.test(n.replace(/ alternate/i, '')) && conAlt(n) === !!alt);
        if (!c.length && alt) c = nombres.filter(n => re.test(n) && !conAlt(n));
        if (c.length) { lista = c; break; }
      }
      if (!lista.length && tipo !== 'stand') lista = resolver(id, 'stand', alt);
      if (!lista.length && !alt) lista = nombres.slice(0, 1);   // efectos: su única animación
    }
    resol.set(k, lista);
    return lista;
  }
  function imagen(id, a) {
    const k = id + '/' + a.f;
    let im = imgs.get(k);
    if (!im) { im = new Image(); im.decoding = 'async'; im.src = 'assets/sprites/' + k; imgs.set(k, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  function tieneSprite(id) { return !!META[id]; }
  // Duración (s) de una animación a velocidad normal
  function duracion(id, tipo, alt) { const l = resolver(id, tipo, alt); return l.length ? META[id].anims[l[0]].dur / 1000 : 0; }
  // ang: hacia dónde mira en la pantalla (radianes, 0 = derecha, +y abajo) · t: segundos desde que empezó · vel: velocidad de reproducción
  function sprite(ctx, id, tipo, t, ang, px, py, esc, op) {
    const l = resolver(id, tipo, op && op.alt);
    if (!l.length) return false;
    const nombre = l.length > 1 ? l[(op && op.variante || 0) % l.length] : l[0];
    const a = META[id].anims[nombre];
    const im = imagen(id, a);
    if (!im) {   // aún cargando: intenta con la de estar quieto
      if (tipo !== 'stand') return sprite(ctx, id, 'stand', t, ang, px, py, esc, op);
      return false;
    }
    let dx = Math.cos(ang), dy = Math.sin(ang);
    const M = META[id], nd = M.dirs || 5;
    const una = nd === 1 || a.d1;   // efectos (o muertes de StarCraft) de una sola dirección
    const vuelta = M.vuelta && !una;   // Diablo II: todas las direcciones en la hoja (S, SE, E, NE, N…), sin espejo
    const espejo = !una && !vuelta && dx < -0.01;
    if (espejo) dx = -dx;
    const deg = Math.atan2(dy, dx) * 180 / Math.PI;
    const fila = una ? 0 : vuelta ? ((Math.round((90 - deg) / (360 / nd)) % nd) + nd) % nd : Math.max(0, Math.min(nd - 1, Math.round((90 - deg) / (180 / (nd - 1)))));
    const dur = a.dur / 1000 / ((op && op.vel) || 1);
    let k = Math.floor(t / dur * a.n);
    k = (op && op.unaVez) ? Math.min(a.n - 1, k) : ((k % a.n) + a.n) % a.n;
    // cruce de franquicias: los modelos de Warcraft se ven algo mayores en los mapas de StarCraft y al revés
    const cruce = typeof MAPA !== 'undefined' && MAPA.activo && !(op && op.sinCruce) ? MAPA.d2 ? (/^d2_/.test(id) ? 1 : 0.9) : (MAPA.sc ? (M.px || M.hd ? 1 : 1.2) : (M.px || M.hd ? 0.9 : 1)) : 1;
    const s = ESC_SPR * (esc || 1) * (M.esc || 1) * cruce;
    const w = a.w * s, h = a.h * s;
    const pixel = M.px && ctx.imageSmoothingEnabled; if (pixel) ctx.imageSmoothingEnabled = false;   // pixel art de StarCraft: sin suavizar
    const luz = M.luz && !(op && op.blanco);   // efectos de Diablo II: mezcla aditiva como el original
    if (luz) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (op && op.alfa != null) ctx.globalAlpha *= op.alfa; }
    else if (op && (op.filtro || op.alfa != null)) { ctx.save(); if (op.filtro) ctx.filter = op.filtro; if (op.alfa != null) ctx.globalAlpha *= op.alfa; }
    if (op && op.blanco) { ctx.save(); ctx.filter = 'brightness(2.2)'; }
    if (espejo) { ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); ctx.drawImage(im, k * a.w, fila * a.h, a.w, a.h, -a.ox * s, py - a.oy * s, w, h); ctx.restore(); }
    else ctx.drawImage(im, k * a.w, fila * a.h, a.w, a.h, px - a.ox * s, py - a.oy * s, w, h);
    if (op && op.blanco) ctx.restore();
    if (luz || (op && (op.filtro || op.alfa != null))) ctx.restore();
    if (pixel) ctx.imageSmoothingEnabled = true;
    return true;
  }
  // Tamaño en el juego de un sprite (para escalar personajes de otras franquicias)
  function escalaBase(id) { return META[id] ? (META[id].esc || 1) : 1; }
  // Carga por adelantado las animaciones principales de unos personajes
  function precargar(ids) {
    for (const id of ids) { if (!META[id]) continue; for (const t of ['stand', 'walk', 'attack', 'spell', 'death']) for (const n of resolver(id, t, false).slice(0, 2)) imagen(id, META[id].anims[n]); }
  }
  // Retrato con sprite real (si lo hay)
  const retratoProc = retrato;
  function retratoSpr(canvas, id, esc) {
    if (!META[id]) return retratoProc(canvas, id, esc);
    const l = resolver(id, 'stand', false), a = META[id].anims[l[0]];
    const pinta = () => {
      const im = imagen(id, a); if (!im) return false;
      const x = canvas.getContext('2d'); x.clearRect(0, 0, canvas.width, canvas.height);
      const M = META[id], fila = (M.dirs || 5) === 1 || a.d1 || M.vuelta ? 0 : M.dirs === 9 ? 2 : 1;
      const s = Math.min(canvas.width / a.w, canvas.height / a.h) * 0.95 * (esc || 1);
      if (M.px) x.imageSmoothingEnabled = false;
      x.drawImage(im, 0, fila * a.h, a.w, a.h, canvas.width / 2 - a.w * s / 2, canvas.height - a.h * s, a.w * s, a.h * s);
      x.imageSmoothingEnabled = true;
      return true;
    };
    if (!pinta()) { retratoProc(canvas, id, esc); const im = imgs.get(id + '/' + a.f); if (im) im.addEventListener('load', pinta, { once: true }); }
  }

  return { dibujar, retrato: retratoSpr, deco, suelo, cuadro, oscur, sprite, tieneSprite, duracion, precargar, escalaBase, ESC_SPR, META };
})();
