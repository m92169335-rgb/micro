// Los mundos de KUWON: nombres, mapa con fotos y lugares por descubrir.
const $ = s => document.querySelector(s);
export const NOMBRES = {
  fabrica: { nombre: 'Fábrica Jiun', donde: 'Beijing', clase: 'ciudad', texto: 'Donde abriste los ojos.' },
  kirguistan: { nombre: 'Kirguistán', donde: 'La granja', clase: 'verde', texto: 'Tierra, viento y agua limpia. Aquí nadie te persigue.' },
  prision: { nombre: 'La Megaprisión', donde: 'Lugar secreto', clase: 'roja', texto: 'Miles de celdas. Una sola voz que casi olvidó hablar.' },
  nieve: { nombre: 'El Paso Blanco', donde: 'Sobre la prisión', clase: 'gris', texto: 'La nieve que tapa el pozo. El primer cielo en doscientos años.' },
  canones: { nombre: 'Los Cañones', donde: 'El exterior', clase: 'negra', texto: 'Empieza en lo conocido y termina donde los mapas se apagan.' },
  raices: { nombre: 'Las Raíces', donde: 'Megaciudad, nivel 1', clase: 'ciudad', texto: 'Millones viven aquí abajo, cuidando que el calor no gane.' },
  superficie: { nombre: 'La Superficie', donde: 'Megaciudad, nivel 2', clase: 'ciudad', texto: 'Donde se cruzan todos: humanos, robots y Kirks.' },
  celestial: { nombre: 'La Ciudad Celestial', donde: 'Megaciudad, nivel 3', clase: 'ciudad', texto: 'Sobre las nubes sobra el agua.' },
  oceano: { nombre: 'El Continente de Datos', donde: 'Medio del océano', clase: 'gris', texto: 'Tan grande como Australia. El mundo entero depende de él.' },
  africa: { nombre: 'Las Tres Naciones', donde: 'África', clase: 'verde', texto: 'Tres pueblos libres, tres maneras de ganarle al desierto.' },
  archipielago: { nombre: 'El Archipiélago', donde: 'Sudamérica', clase: 'gris', texto: 'Los últimos humanos como los de antes.' } };
const CLASE = { verde: 'Zona verde', gris: 'Zona gris', roja: 'Zona roja', negra: 'Zona negra', ciudad: 'Ciudad' };
export class Lugares {
  constructor(ui, leer, guardar, ir, abierto = () => true) { Object.assign(this, { ui, leer, guardar, ir, abierto }); this.vistos = new Set(leer().vistos || []); this.l = []; this.tot = {}; this.te = 0; }
  entrar(id, zona, callado) { this.id = id; this.callado = callado; this.l = zona ? zona.z.lugares : []; const t = { ...(this.leer().tot || {}) }; if (zona) { t[id] = this.l.length; this.guardar({ tot: t }); } this.#cuenta(); }
  #cuenta() { if (this.callado || !this.l.length) return; const n = this.l.filter(q => this.vistos.has(this.id + '.' + q.id)).length; this.ui.objetivo(n === this.l.length ? `${NOMBRES[this.id].nombre} · descubriste todo` : `${NOMBRES[this.id].nombre} · ${n} de ${this.l.length} lugares`); }
  titulo(id) { const e = $('#titulo'); e.querySelector('b').textContent = NOMBRES[id].nombre; const s = e.querySelector('span'); s.textContent = CLASE[NOMBRES[id].clase]; s.hidden = false; s.dataset.c = NOMBRES[id].clase; e.classList.add('ver'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('ver'), 5200); }
  actualizar(dt, jug) { if (this.te > 0 && (this.te -= dt) <= 0) this.ui.voz(''); const p = jug.pos; for (const q of this.l) { if (Math.hypot(p.x - q.p[0], p.z - q.p[2]) > q.r || Math.abs(p.y - q.p[1]) > 9) continue; const k = this.id + '.' + q.id; if (this.ya === k) return; this.ya = k; const nuevo = !this.vistos.has(k); this.ui.voz((nuevo ? 'Descubriste: ' : '') + q.nombre + '. ' + q.texto); this.te = 6.5; if (nuevo) { this.vistos.add(k); this.guardar({ vistos: [...this.vistos] }); this.#cuenta(); this.al?.(); } return; } if (this.ya && this.te <= 0) this.ya = null; }
  pintar(actual) { const tot = this.leer().tot || {}, c = $('#tarjetas'); c.replaceChildren(...Object.entries(NOMBRES).map(([id, n]) => { const b = document.createElement('button'), v = [...this.vistos].filter(k => k.startsWith(id + '.')).length; b.className = 'mundo'; b.dataset.id = id; if (id === actual) b.setAttribute('aria-current', 'true'); const im = document.createElement('img'); im.src = `fotos/${id}.webp`; im.alt = ''; const t = document.createElement('strong'); t.textContent = n.nombre; const d = document.createElement('span'); d.textContent = n.donde + (tot[id] ? ` · ${v} de ${tot[id]} lugares` : ''); const s = document.createElement('i'); s.textContent = CLASE[n.clase]; s.dataset.c = n.clase; b.append(im, s, t, d); if (!this.abierto(id)) { b.disabled = true; im.removeAttribute('src'); im.hidden = true; s.hidden = true; t.textContent = 'Por descubrir'; d.textContent = 'Llegarás aquí con la historia'; } b.onclick = () => this.ir(id); return b; })); }
}
