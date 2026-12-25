// La historia de KUWON: capitulos en orden, y las herramientas que comparten todas las escenas.
import * as THREE from 'three';
const $ = s => document.querySelector(s), lim = x => Math.min(1, Math.max(0, x));
export const suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Orden de la historia. zona = mundo donde sucede; abre = mundo que queda en el mapa al llegar. */
export const CAPITULOS = [
  { id: 'fabrica', zona: 'fabrica', titulo: 'El despertar' },
  { id: 'huida', zona: 'fabrica', titulo: 'Desaparecer', modulo: () => import('./escenas/huida.js') },
  { id: 'camion', puente: 'Pagué con un recuerdo. Alguien borró mi número y me apagó los ojos. Cuando los abrí, el piso se movía.', zona: 'kirguistan', titulo: 'El camino', modulo: () => import('./escenas/camion.js') },
  { id: 'granja', puente: 'El camión me dejó donde se acaba la carretera. Había una casa vacía, un campo seco y un perro que no se fue.', zona: 'kirguistan', titulo: 'La primera libertad', modulo: () => import('./escenas/granja.js') },
  { id: 'captura', puente: 'Aprendí a sembrar. Kiwi aprendió mi nombre. Creí que eso era para siempre.', zona: 'kirguistan', titulo: 'La Camada', modulo: () => import('./escenas/captura.js') },
  { id: 'prision', puente: 'Volamos toda la noche. Vi mi casa hacerse chiquita hasta que fue un punto de luz. Después, un pozo.', zona: 'prision', titulo: 'El pozo', modulo: () => import('./escenas/prision.js') },
  { id: 'humano', puente: 'Treinta y un días de oscuridad. Y del otro lado del muro, alguien que golpea.', zona: 'prision', titulo: 'La primera palabra', modulo: () => import('./escenas/humano.js') },
  { id: 'escape', puente: 'Le enseñé a hablar. Él me enseñó a esperar. Esa noche dejamos de esperar.', zona: 'prision', titulo: 'Hacia arriba', modulo: () => import('./escenas/escape.js') },
  { id: 'nieve', puente: 'Subimos hasta que se acabaron las paredes. {N} llevaba doscientos años sin ver algo que no tuviera techo.', zona: 'nieve', titulo: 'El cielo', modulo: () => import('./escenas/nieve.js') },
  { id: 'canones', puente: 'Manejamos once días sobre la nieve. {N} iba mirando hacia arriba. Delante, la tierra se partía en dos.', zona: 'canones', titulo: 'Los cañones', modulo: () => import('./escenas/canones.js') },
  { id: 'raices', puente: 'La montaña con ventanas era una ciudad. Por la puerta no dejan pasar a nadie. Por el túnel del desagüe cabe un coche.', zona: 'raices', titulo: 'Las Raíces', modulo: () => import('./escenas/raices.js') },
  { id: 'superficie', puente: 'De Las Raíces se sube en elevador. Abajo se quedaron los que cuidan el agua. Arriba están los que la gastan.', zona: 'superficie', titulo: 'La Superficie', modulo: () => import('./escenas/superficie.js') },
  { id: 'celestial', puente: 'Quedaba un piso más. Seguimos el agua hacia arriba, como decía el monolito.', zona: 'celestial', titulo: 'La Ciudad Celestial', modulo: () => import('./escenas/celestial.js') },
  { id: 'africa', puente: 'Volamos dos días con medio tanque. Abajo apareció el único lugar que nunca le pidió nada a la ciudad.', zona: 'africa', titulo: 'Las tres naciones', modulo: () => import('./escenas/africa.js') },
  { id: 'archipielago', puente: 'Con las semillas de Mbolu en el tanque, volamos sobre el mar. {N} quería ver a gente con su misma cara.', zona: 'archipielago', titulo: 'El archipiélago', modulo: () => import('./escenas/archipielago.js') },
  { id: 'oceano', puente: 'La barca se llama La Que Espera. Seguimos la ruta de la nave hasta donde el mar se calienta.', zona: 'oceano', titulo: 'El Continente de Datos', modulo: () => import('./escenas/oceano.js') } ];
export const POZO_GRANJA = [-9, -3];
export class Trama {
  /** d: { jug, efe, son, ui, vida, cam, leer, guardar, irCapitulo(id), get mundo, get zona, get esc } */
  constructor(d) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(d)); this.escena = null; this.soltar(); }
  get datos() { return this.leer().trama || {}; }
  /** Guarda cosas de la historia: identidad, recuerdo pagado, dia de la granja... */
  apunta(o) { this.guardar({ trama: { ...this.datos, ...o } }); }
  async entrar(id) { this.soltar(); const c = CAPITULOS.find(q => q.id === id); this.cap = id; if (!c?.modulo) return false; const { default: Escena } = await c.modulo(), e = new Escena(this); await e.entrar(); this.escena = e; return true; }
  /** Termina la escena y pasa a la siguiente. Los fundidos los deja la escena como quiera: el capitulo nuevo decide como abrir. */
  siguiente(id) { if (this.saliendo) return; this.saliendo = true; this.irCapitulo(id); }
  soltar() { this.escena?.salir?.(); this.escena = null; this.cap = null; this.saliendo = false; this.cola = []; this.dicho = null; this.puntos = []; this.relojes = []; this.fun = null; this.camara = null; this.foco = null; this.pl = null; this.menu = null; this.cerca = null; $('#elige')?.classList.remove('ver'); this.lineas?.classList.remove('ver'); }

  // ---------- palabras
  /** Encola un subtitulo. Quien habla es opcional: decir('Hola', 3, 'Voz del telefono'). fn se llama cuando aparece. */
  decir(t, s, quien, fn) { this.cola.push({ t: quien ? `${quien}: «${t}»` : t, s: s ?? 1.6 + t.length * .055, fn }); return this; }
  calla() { this.cola.length = 0; this.dicho = null; this.ui.voz(''); }
  get hablando() { return !!(this.dicho || this.cola.length); }
  objetivo(t) { this.obj = t; if (!this.encargos?.act) this.ui.objetivo(t); }
  /** Llama fn dentro de s segundos de juego (respeta la pausa). */
  en(s, fn) { this.relojes.push({ s, fn }); return this; }
  /** Cartel grande al centro: «Tres semanas despues». */
  cartel(t, sub = '') { const e = $('#titulo'); e.querySelector('b').textContent = t; const q = e.querySelector('span'); q.textContent = sub; q.hidden = !sub; q.dataset.c = ''; e.classList.add('ver'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('ver'), 4600); }
  /** Pregunta con 2 a 4 opciones [{ t: 'Texto', sub: 'detalle', no: true si esta bloqueada }]. Teclado A/D + E, clic, o celular. Devuelve el numero elegido. */
  elegir(titulo, ops) {
    const e = $('#elige'), J = this.jug, era = J.libre; J.libre = false; J.palo = null; this.ui.aviso(''); return new Promise(fin => {
      const m = this.menu = { i: ops.findIndex(o => !o.no), ops, quieto: true, t: 0, pinta: () => { [...e.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-current', i === m.i)); }, mueve: d => { let i = m.i; do i = (i + d + ops.length) % ops.length; while (ops[i].no); m.i = i; m.pinta(); this.son.toque?.(); }, ok: i => { if (ops[i]?.no) return; this.menu = null; e.classList.remove('ver'); J.libre = era; J.accion = null; this.son.toque?.(); fin(i); } };
      e.querySelector('p').textContent = titulo; e.querySelector('div').replaceChildren(...ops.map((o, i) => { const b = document.createElement('button'), s = document.createElement('strong'); s.textContent = o.t; b.append(s); if (o.sub) { const q = document.createElement('span'); q.textContent = o.sub; b.append(q); } b.disabled = !!o.no; b.tabIndex = -1; b.onclick = () => m.ok(i); return b; })); m.pinta(); e.classList.add('ver'); }); }
  /** Teclas mientras hay una pregunta. Regresa true si la uso. */
  tecla(c) { const m = this.menu; if (!m) return false; if (m.t < .25) return true; if (['KeyA', 'ArrowLeft', 'KeyW', 'ArrowUp'].includes(c)) m.mueve(-1); else if (['KeyD', 'ArrowRight', 'KeyS', 'ArrowDown'].includes(c)) m.mueve(1); else if (['KeyE', 'Enter', 'Space'].includes(c)) m.ok(m.i); else if (/^Digit[1-4]$/.test(c)) m.ok(+c[5] - 1); else return false; return true; }

  // ---------- pantalla
  /** Funde a un nivel: fundir('negro', 1, 2) oscurece en 2 s. Uniformes: negro, blanco, recuerdo. Devuelve promesa (tiempo de juego). */
  fundir(u, a, s = 1.5) { const U = this.efe.mF.uniforms[u], de = U.value; (this.fun ||= {})[u] = null; if (!(s > 0)) { U.value = a; return Promise.resolve(); } return new Promise(fin => { this.fun[u] = { U, de, a, s, t: 0, fin }; }); }
  espera(s) { return new Promise(f => this.en(s, f)); }

  // ---------- cosas que se tocan
  /** Lugar donde se puede presionar E. o: { x, z, y?, r=1.6, texto: string | () => string|'' , fn, una=false, atras=false }. Texto vacio = no disponible. */
  punto(o) { this.puntos.push(o); return o; }
  quita(o) { const i = this.puntos.indexOf(o); if (i >= 0) this.puntos.splice(i, 1); }
  /** Un pozo de donde Claude llena su tanque. No es una meta: la guia solo lleva a el si la escena dice que hay sed. */
  pozo([x, z], alLlenar) {
    const J = this.jug;
    let llenando = false;
    const llena = () => {
      const de = J.agua, N = 12;
      llenando = true;
      J.libre = false;
      J.v = 0;
      J.giro = J.meta = Math.atan2(x - J.pos.x, z - J.pos.z);
      J.rob.hacer('quieto', { fundido: .2 });
      this.son.ruido?.(0, 1.5, 900, .7, .09, 'bandpass', .5, 1700);
      for (let i = 1; i <= N; i++) this.en(i * .12, () => {
        J.agua = Math.max(J.agua, de + (1 - de) * i / N);
        if (i === N) { llenando = false; J.libre = true; alLlenar?.(); }
      });
    };
    return this.punto({ x, z, r: 2.8, atras: true, extra: true, texto: () => J.agua < .92 && !llenando ? 'Llenar tu tanque' : '', fn: llena });
  }
  /** A donde hay que ir ahora: lo que se puede tocar, la meta de la escena o el recuerdo que falta. */
  destino() { const en = this.encargos?.act && this.encargos; if (en) return en.meta && (en.paso?.ve || en.paso?.toca) ? [en.meta[0], en.meta[2]] : null; if (this.vehic?.act) return this.escena?.meta_ || null; const p = this.jug.pos, sed = this.escena?.sed?.(), v = this.puntos.filter(o => !o.extra).filter(o => typeof o.texto === 'function' ? o.texto() : o.texto); if (this.menu || !this.jug.libre) return null; if (sed) return sed; if (v.length) { const o = v.reduce((a, b) => Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b); return [o.x, o.z]; } const m = this.escena?.meta_; if (m) return m; if (!this.obj) return null; let e = null, D = 90; for (const q of this.peligro.vivos) { const l = Math.hypot(q.e.x - p.x, q.e.z - p.z); if (l < D) { D = l; e = q.e; } } return e && [e.x, e.z, .5]; }
  usar() { if (this.menu) { this.menu.t >= .25 && this.menu.ok(this.menu.i); return true; } const o = this.cerca; if (!o) return !!this.escena?.usar?.(); if (o.una) this.quita(o); this.cerca = null; this.ui.aviso(''); o.fn(o); return true; }
  /** Plano de conversacion: Claude y quien le habla, de lado, mientras nadie camine. Regresa false si toca la camara normal. */
  plano(cam, dt) {
    const J = this.jug, p = J.pos, e = this.foco, D = e && Math.hypot(e.x - p.x, e.z - p.z), va = e && (this.dicho || this.menu) && J.v < .4 && D < Math.max(6, (e.r || 0) * 5) && this.vida.l.includes(e); if (e && D > 9) this.foco = null; if (!va) { if (!this.pl) return false; if ((this.pl.sale = (this.pl.sale || 0) + dt) > .5) { this.pl = null; return false; } cam.position.lerp(J.camP, 1 - Math.exp(-dt * 7)); this.pl.m.lerp(J.mira, 1 - Math.exp(-dt * 7)); cam.lookAt(this.pl.m); return true; }
    if (!this.pl || this.pl.e !== e) { const H = Math.max(1.5, Math.min(3.4, (e.s.alto || 1.7) * (e.esc || 1) * .86)), a = Math.atan2(e.x - p.x, e.z - p.z), B = []; for (const l of [1, -1]) for (const g of [1.12, .7, 1.5]) for (const L of [2.7 + (e.r || 0) * 1.6, 1.9]) { const w = a + Math.PI + l * g, q = new THREE.Vector3((p.x * .45 + e.x * .55) + Math.sin(w) * (L + D * .35), Math.max(p.y, e.y) + 1.55 + (H - 1.5) * .3, (p.z * .45 + e.z * .55) + Math.cos(w) * (L + D * .35)), m = new THREE.Vector3(p.x * .42 + e.x * .58, (p.y + e.y) / 2 + 1.12 + (H - 1.5) * .5, p.z * .42 + e.z * .58); let ok = true; const s = new THREE.Vector3(); for (let k = 0; k <= 1; k += .06) if (!this.mundo.libre(s.copy(m).lerp(q, k))) { ok = false; break; } if (ok && !this.vida.l.some(o => o !== e && Math.hypot(o.x - q.x, o.z - q.z) < .9)) B.push([g === 1.12 ? 0 : 1, q, m]); } if (!B.length) return false; B.sort((x, y) => x[0] - y[0]); const [, q, m] = B[0]; this.pl = { e, q, m0: m, m: J.mira.clone() }; }
    const k = cam.position.distanceTo(this.pl.q) > 9 ? 1 : 1 - Math.exp(-dt * 3.6); this.pl.sale = 0; cam.position.lerp(this.pl.q, k); this.pl.m.lerp(this.pl.m0, k); cam.lookAt(this.pl.m); return true;
  }
  // ---------- personajes de la historia (los dibuja Vida)
  /** Carga especies que aun no estan en el mundo. */
  traer(...ks) { return this.vida.traer(ks); }
  /** Pone un actor quieto: solo hace lo que la escena le diga. Ver Vida.actor. */
  actor(k, x, y, z, yaw = 0, ex) { return this.vida.actor(k, x, y, z, yaw, ex); }
  saca(e) { this.vida.saca(e); }
  clip(e, n, fundido, desde) { this.vida.clip(e, n, fundido, desde); }
  /** Mueve un actor hacia (x,z) a su paso; regresa true al llegar. anim = clip de caminar. y sigue el terreno salvo vuela. */
  lleva(e, x, z, dt, anim = 'caminar', vel, alto = 'quieto') { return this.vida.lleva(e, x, z, dt, anim, vel, alto); }

  actualizar(dt) {
    if (this.menu) { const m = this.menu; m.t += dt; const p = this.jug.paloMenu; if (p && Math.abs(p) > .5) { if (m.quieto) { m.quieto = false; m.mueve(Math.sign(p)); } } else m.quieto = true; }
    for (const q of Object.values(this.fun || {})) if (q) { q.t += dt; q.U.value = q.de + (q.a - q.de) * lim(q.t / q.s); if (q.t >= q.s) { for (const k in this.fun) if (this.fun[k] === q) this.fun[k] = null; q.fin(); } }
    for (const q of [...this.relojes]) if ((q.s -= dt) <= 0) { this.relojes.splice(this.relojes.indexOf(q), 1); q.fn(); }
    if (!this.menu) { if (this.dicho) { if ((this.dicho.s -= dt) <= 0) { this.dicho = null; if (!this.cola.length) this.ui.voz(''); } } if (!this.dicho && this.cola.length) { this.dicho = this.cola.shift(); this.ui.voz(this.dicho.t); this.dicho.fn?.(); } }
    this.escena?.actualizar?.(dt);
    // lo mas cercano y de frente gana
    const J = this.jug, p = J.pos, fx = Math.sin(J.giro), fz = Math.cos(J.giro); let mj = null, md = 1e9, tx = ''; if (J.libre && !J.accion && !this.menu) for (const o of this.puntos) { const x = o.x - p.x, z = o.z - p.z, d = Math.hypot(x, z); if (d > (o.r ?? 1.6) || d >= md || (o.y !== undefined && Math.abs(o.y - p.y) > 2) || (!o.atras && d > .5 && (x * fx + z * fz) / d < -.2)) continue; const t = typeof o.texto === 'function' ? o.texto() : o.texto; if (!t) continue; mj = o; md = d; tx = t; }
    this.cerca = mj; if (mj) { this.ui.aviso(tx); this.tuvo = true; } else if (this.tuvo) { this.tuvo = false; if (!this.vida.cerca && !this.vida.hablando) this.ui.aviso(''); }
  }
}
/** Mundo que se mueve: el jugador camina dentro de un vehiculo mientras el vehiculo recorre el mundo real.
 *  caja: { x: medioAncho, z0, z1, y: piso, alto } en ejes del vehiculo (frente +z). obs: [[x, z, r]] cosas adentro.
 *  Uso: const v = new Vehiculo(trama, actor, caja, obs); v.sube(x, z, giro); cada cuadro: mover actor.x/y/z/yaw y luego v.arrastra(); v.baja(). */
export class Vehiculo {
  constructor(t, e, caja, obs = []) { Object.assign(this, { t, e, c: caja, obs }); this.z = t.zona?.z; }
  aLocal(x, z) { const s = Math.sin(this.e.yaw), c = Math.cos(this.e.yaw), a = x - this.e.x, b = z - this.e.z; return [a * c - b * s, a * s + b * c]; }
  aMundo(x, z) { const s = Math.sin(this.e.yaw), c = Math.cos(this.e.yaw); return [this.e.x + x * c + z * s, this.e.z - x * s + z * c]; }
  sube(x, z, giro = 0) { const J = this.t.jug; this.dentro = true; this.antes = { x: this.e.x, y: this.e.y, z: this.e.z, yaw: this.e.yaw }; const [a, b] = this.aMundo(x, z); J.mudar(this, a, b, this.e.yaw + giro); J.pos.y = this.e.y + this.c.y; J.dist = Math.min(J.dist, 2.6); }
  baja(x, z, giro) { const J = this.t.jug; this.dentro = false; J.mudar(this.t.mundo, x, z, giro, this.t.mundo.terreno(x, z) + 1.5); }
  /** Despues de mover el actor: arrastra a Claude, su mirada y la camara junto con el piso. */
  arrastra() { if (!this.dentro) return; const J = this.t.jug, a = this.antes, e = this.e, d = Math.atan2(Math.sin(e.yaw - a.yaw), Math.cos(e.yaw - a.yaw)), s = Math.sin(a.yaw), c = Math.cos(a.yaw), x = J.pos.x - a.x, z = J.pos.z - a.z, [X, Z] = this.aMundo(x * c - z * s, x * s + z * c); J.pos.x = X; J.pos.z = Z; J.pos.y += e.y - a.y; J.giro += d; J.yaw += d; if (J.meta !== undefined) J.meta += d; this.antes = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }; }
  altura() { return this.e.y + this.c.y; }
  terreno() { return this.altura(); }
  enAgua() { return false; }
  empujar() { return 0; }
  resolver(p, r) { let [x, z] = this.aLocal(p.x, p.z); const c = this.c; for (const [ox, oz, or] of this.obs) { const a = x - ox, b = z - oz, d = Math.hypot(a, b), m = or + r; if (d < m) { const k = d > 1e-4 ? m / d : 0; x = ox + (k ? a * k : m); z = oz + b * k; } } x = Math.min(c.x - r, Math.max(-c.x + r, x)); z = Math.min(c.z1 - r, Math.max(c.z0 + r, z)); [p.x, p.z] = this.aMundo(x, z); return p; }
  libre(p) { const [x, z] = this.aLocal(p.x, p.z), y = p.y - this.e.y - this.c.y, c = this.c; return Math.abs(x) < c.x - .14 && z > c.z0 + .14 && z < c.z1 - .14 && y > .15 && y < c.alto - .16; }
}
