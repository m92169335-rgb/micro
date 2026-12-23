// Grabaciones reales (herramientas/grabaciones.py; autores en sonidos/CREDITOS.md). Las usan Suiza, Francia y la vuelta al mundo.
export const LAZOS = {motor: 3.0, motorA: 2.9, diesel: 4.0, moto: 4.0, lancha: 14.0, jet: 4.0, tren: 4.2, mar: 26.0, ciudad: 19.0, charla: 13.0, pajaros: 40.0, grillos: 18.0, viento: 11.0, lluvia: 16.0, publico: 3.4, derrumbe: 4.0, sirena: 4.0}, CADA = { asfalto: 5, nieve: 5, grava: 5, madera: 5, pasto: 2, ladra: 2, claxon: 2, trueno: 2 };
const B = {}; /** Baja y prepara una grabación la primera vez que se pide. */
export const trae = (A, n) => B[n] ??= fetch(`./sonidos/g_${n}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => A.decodeAudioData(b)).then(b => B[n].b = b).catch(e => { console.warn('sin grabación ' + n, e); });
export const lista = n => B[n]?.b;
/** Fuente que se repite sin brincos (cada archivo trae .15 s de más en las orillas). */
export function vuelta(A, n) { const s = A.createBufferSource(); s.buffer = lista(n); s.loop = true; s.loopStart = .15; s.loopEnd = .15 + LAZOS[n]; return s; }
