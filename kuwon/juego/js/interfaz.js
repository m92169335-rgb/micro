// La interfaz de KUWON: casi todo vive en Claude. El agua es su tanque; el dano, grietas; el camino, un hilo de gotas.
import { Vector3 } from 'three';
import { Hilo } from './hilo.js';
import { Faro } from './faro.js';
const $ = s => document.querySelector(s), V = new Vector3();
/** Lo que Claude recuerda de cada capitulo: foto y frase. */
const RECUERDO = { fabrica: ['fabrica', 'Desperté aquí'], granja: ['kirguistan', 'La granja con Kiwi'], prision: ['prision', 'El pozo'], humano: ['prision', 'Una voz tras el muro'], nieve: ['nieve', 'Su primer cielo'], canones: ['canones', 'Los que cruzamos'], raices: ['raices', 'Los que cuidan el agua'], superficie: ['superficie', 'La ciudad que no duerme'], celestial: ['celestial', 'Donde sobra el agua'], africa: ['africa', 'Tres pueblos libres'], archipielago: ['archipielago', 'La gente de antes'], oceano: ['oceano', 'La última puerta'] };
const VENDIDO = { servidor: 'El servidor', mensaje: 'El mensaje' };
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Fractura de ceramica: rectas cortas que cambian de rumbo de golpe y se abren en Y. */
function fractura(x, y, a, L, R, o, r = 1) {
  while (L > 0) { const p = 16 + R() * 46, q = a + (R() - .5) * .95, u = x + Math.cos(q) * p, v = y + Math.sin(q) * p; o.push([x, y, u, v, r]); x = u; y = v; L -= p; r *= .86; if (R() < .3 && r > .3) fractura(x, y, a + (R() < .5 ? -1 : 1) * (.55 + R() * .6), L * .55, R, o, r * .62); }
  return o; }
export class Interfaz {
  /** c: { jug, trama(), vida, cerca() -> cosa que se puede tocar } */
  constructor(c) { Object.assign(this, c); this.hilo = new Hilo(); this.faro = new Faro(); this.p = {}; this.x = this.y = 0; this.#orilla(); }
  #orilla() {
    const R = azar(77), G = [[], [], []]; for (const [x, y, n] of [[0, 90, 0], [1600, 700, 0], [1600, 60, 1], [0, 620, 1], [420, 900, 1], [1180, 0, 1], [0, 330, 2], [1600, 380, 2], [380, 0, 2], [1230, 900, 2], [0, 880, 2], [1600, 890, 2]]) fractura(x, y, Math.atan2(450 - y, 800 - x) + (R() - .5) * .5, 150 + R() * 190, R, G[n]);
    const d = l => l.map(([a, b, c, e, r]) => `M${a.toFixed(0)} ${b.toFixed(0)}L${c.toFixed(0)} ${e.toFixed(0)}`).join(''), partes = l => [[1, .62, 2.6], [.62, .34, 1.7], [.34, 0, 1]].map(([a, b, w]) => `<path stroke-width="${w}" d="${d(l.filter(q => q[4] <= a && q[4] > b))}"/>`).join('');
    $('#orilla').innerHTML = `<i></i><svg viewBox="0 0 1600 900" preserveAspectRatio="none">${G.map(l => `<g><g class="s" transform="translate(1.5 2)">${partes(l)}</g><g>${partes(l)}</g></g>`).join('')}</svg>`; this.gr = [...$('#orilla').querySelectorAll('svg>g')]; this.vin = $('#orilla i');
  }
  #pon(k, e, prop, v) { if (this.p[k] !== v) { this.p[k] = v; e.style[prop] = v; } }
  actualizar(dt, { cam, mundo, esc, exp, destino, suelo, encargo, encima }) {
    const J = this.jug, t = this.trama(), sed = J.agua < .15, mal = J.vida < .35, d = Math.max(0, 1 - J.vida);
    // dano: tres tandas de grietas. sed o cuerpo roto: el tanque late en rojo
    this.gr.forEach((g, i) => this.#pon('g' + i, g, 'opacity', Math.min(1, Math.max(0, (d - [.12, .38, .62][i]) * 5)).toFixed(2))); const rojo = Math.min(1, Math.max(mal ? .55 + (.35 - J.vida) : d * .35, sed ? .42 : 0, J.calor > .6 ? (J.calor - .6) * 1.6 : 0)); this.#pon('v', this.vin, 'opacity', rojo.toFixed(2)); J.rob.alarma = sed || mal ? 1 : 0;
    // el tanquecito solo sale si no ves la espalda de Claude y te hace falta saberlo
    if (Math.abs(J.agua - (this.a0 ?? J.agua)) > .035) { this.a0 = J.agua; this.ta = 3.5; } this.a0 ??= J.agua; this.ta = Math.max(0, (this.ta || 0) - dt); cam.getWorldDirection(V); const espalda = V.x * Math.sin(J.giro) + V.z * Math.cos(J.giro) > .35 && !J.vehiculo && !J.apunta && !encima, tq = $('#agua'), ver = !espalda && J.libre && (this.ta > 0 || J.agua < .3); if (ver !== this.tv) { this.tv = ver; tq.classList.toggle('ver', ver); } this.#pon('a', tq.lastElementChild, 'transform', `scaleY(${J.agua.toFixed(2)})`); if (sed !== this.ts) { this.ts = sed; tq.classList.toggle('poca', sed); }
    this.hilo.actualizar(dt, J.vehiculo || destino?.length > 2 || t?.cap === 'camion' ? null : destino, J, mundo, esc, exp, J.libre && !J.accion && !t?.dicho && !t?.menu && !this.vida.hablando && J.estado === 'suelo'); const m = !!destino && !encargo; if (m !== this.mk) { this.mk = m; $('#guia').classList.toggle('marca', m); }
    this.#faro(dt, destino, suelo, cam, mundo, esc, exp);
    this.#placa(cam, dt);
  }
  /** La luz va en el piso exacto de la meta. En una pelea no sale: ahi manda el enemigo. */
  #faro(dt, d, suelo, cam, mundo, esc, exp) {
    const J = this.jug, f = this.faro, r = this.hilo.rumbo; if (f.g.parent !== esc) esc.add(f.g); const k = d ? d[0].toFixed(1) + ',' + d[1].toFixed(1) + r.llego : null;
    if (k && k !== this.fk) { const h = mundo.altura(d[0], d[1], r.llego && r.via ? r.via.at(-1)[1] + 1.4 : Math.max(suelo ?? 0, J.pos.y) + 1.4); this.fy = Number.isFinite(h) ? h : J.pos.y; } this.fk = k;
    if (this.trama()?.cap === 'camion') this.fy = J.pos.y;
    f.actualizar(dt, d && d.length < 3 ? d : null, this.fy ?? 0, cam, exp, !!J.vehiculo);
  }
  /** La placa de «E» flota junto a lo que vas a tocar. */
  #placa(cam, dt) {
    const e = $('#aviso'); if (!e.classList.contains('ver')) { this.pl = false; return; } const q = this.cerca(), W = innerWidth, H = innerHeight; let x = W * .5, y = H * .66;
    if (q) { V.set(q.x, q.y + (q.alto ?? 1.2), q.z).project(cam); if (V.z < 1) { x = Math.min(W - e.offsetWidth - 24, Math.max(24, (V.x * .5 + .5) * W + 46)); y = Math.min(H * .74, Math.max(H * .16, (.5 - V.y * .5) * H)); } else x -= e.offsetWidth / 2; } else x -= e.offsetWidth / 2;
    const k = this.pl ? 1 - Math.exp(-dt * 12) : 1; this.pl = true; this.x += (x - this.x) * k; this.y += (y - this.y) * k; e.style.transform = `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)`;
  }
  /** Pausa: los recuerdos de Claude flotan alrededor. El que vendio es un hueco. */
  mente(datos, cap, orden, vistos) {
    const i = orden.indexOf(cap), l = (i >= 0 ? orden.slice(0, i + 1).filter(k => RECUERDO[k]).map(k => RECUERDO[k]) : vistos.map(z => Object.values(RECUERDO).find(r => r[0] === z)).filter(Boolean)), u = []; for (const r of l.reverse()) if (!u.some(q => q[0] === r[0]) && u.length < 4) u.push(r); if (!u.length) u.push(RECUERDO.fabrica);
    const S = [[8, 5, 17, -6], [62, 7, 16, 6], [70, 44, 14, -4], [60, 73, 15, 6]], hue = [6, 66, 14, 5], caja = ([x, y, w, g], dentro, t, k) => `<figure style="left:${x}%;top:${y}%;width:${w}vw;--g:${g}deg;--d:${k * -1.7}s">${dentro}<figcaption>${t}</figcaption></figure>`;
    const forma = (n) => { const R = azar(n * 919 + 13); return Array.from({ length: 11 }, (_, j) => { const a = 2 * Math.PI * (j + (R() - .5) * .5) / 11, k = .92 + R() * .24; return [Math.min(100, Math.max(0, 50 + 50 * Math.cos(a) * k)), Math.min(68, Math.max(0, 34 + 34 * Math.sin(a) * k))].map(v => v.toFixed(1)).join(); }).join(' '); };
    $('#mente').innerHTML = u.reverse().map(([z, t], k) => { const f = forma(k + 1); return caja(S[k], `<svg viewBox="-3 -3 106 74"><clipPath id="cR${k}"><polygon points="${f}"/></clipPath><image href="fotos/${z}.webp" x="-6" width="112" height="68" preserveAspectRatio="xMidYMid slice" clip-path="url(#cR${k})"/><polygon points="${f}" fill="none" stroke="#e9e4da" stroke-width="4"/><polygon points="${f}" fill="none" stroke="#d39a45" stroke-width="1.3"/></svg>`, t, k); }).join('') + (datos.pago ? caja(hue, `<svg viewBox="-3 -3 106 74"><polygon points="${forma(9)}" fill="#050404d9" stroke="#d39a45" stroke-width=".9" stroke-dasharray="3 3"/><text x="50" y="38" text-anchor="middle">Vendido</text></svg>`, VENDIDO[datos.pago] || '', 5) : '');
  }
}
/** Rostro de Claude para la pausa. Busca un lado desde donde quepa la camara. */
export function retrato(jug, cam, mundo) {
  const p = jug.pos, alto = jug.agachado ? 1.0 : 1.58; for (const [a, lado] of [[0, 1], [0, -1], [.7, 1], [-.7, -1], [1.3, 1], [-1.3, -1]]) {
    const g = jug.giro + a, f = [Math.sin(g), Math.cos(g)], l = [Math.cos(g) * lado, -Math.sin(g) * lado], q = new Vector3(p.x + f[0] * 1.2 + l[0] * .5, p.y + alto + .05, p.z + f[1] * 1.2 + l[1] * .5); let ok = true; for (let i = 1; i <= 6 && ok; i++) { V.set(p.x + (q.x - p.x) * (.35 + i * .12), q.y, p.z + (q.z - p.z) * (.35 + i * .12)); ok = mundo.libre(V); } if (!ok) continue;
    // Claude queda a la derecha; el menu, a la izquierda
    const d = new Vector3(p.x - q.x, 0, p.z - q.z), L = d.length(); d.normalize(); const der = new Vector3(-d.z, 0, d.x); cam.position.copy(q); cam.lookAt(p.x - der.x * L * .24, p.y + alto - .06, p.z - der.z * L * .24); cam.updateMatrixWorld(); return true; }
  return false;
}
