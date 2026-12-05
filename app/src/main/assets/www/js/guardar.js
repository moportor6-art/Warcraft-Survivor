'use strict';
// Guardado en el teléfono (localStorage): perfil (oro, desbloqueos, mejoras, récords) y ajustes.
const CLAVE_PERFIL = 'wcs_perfil', CLAVE_AJ = 'wcs_ajustes';
function leer(k, def) { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? Object.assign(def, v) : def; } catch (e) { return def; } }
const PERFIL = leer(CLAVE_PERFIL, {
  oro: 0, pjs: {}, mejoras: {}, mapas: { lordaeron: true }, ganados: {}, records: {}, partidas: 0, muertes: 0, matados: 0, ultimoPj: 'soldado', ultimoMapa: 'lordaeron', modo: 'normal',
});
const AJ = leer(CLAVE_AJ, {
  sfx: true, musica: true, volSfx: 0.8, volMus: 0.6, fps: 0, numeros: true, vibrar: true, autoUlt: false, zoom: 1, sombras: true, joyFijo: false, cine: true,
});
function guardarPerfil() { try { localStorage.setItem(CLAVE_PERFIL, JSON.stringify(PERFIL)); } catch (e) { /* lleno */ } }
function guardarAjustes() { try { localStorage.setItem(CLAVE_AJ, JSON.stringify(AJ)); } catch (e) { /* lleno */ } }
function pjDesbloqueado(id) { const p = PJ[id]; if (p.secreto || p.vence) return !!PERFIL.pjs[id]; return !p.precio || !!PERFIL.pjs[id]; }   // (0.12) las unidades caras también se desbloquean
function mapaDesbloqueado(i) { const a = mapaAnterior(i); return a < 0 || !!PERFIL.ganados[MAPAS[a].id] || !!PERFIL.mapas[MAPAS[i].id]; }
// Moneda de cada franquicia: oro (Warcraft), minerales (StarCraft), oro de Tristram (Diablo)
function moneda(fq) { const k = FRANQ[fq || 'warcraft'].moneda; return PERFIL[k] || 0; }
function sumarMoneda(fq, n) { const k = FRANQ[fq || 'warcraft'].moneda; PERFIL[k] = (PERFIL[k] || 0) + n; }
