// Lugares peligrosos del mundo abierto: aparecen cuando te acercas y se quedan en paz cuando los vences.
const PISO = { celestial: 0, oceano: 7 };
export const NIDOS = [
  { id: 'mina', m: 'kirguistan', en: [-150, -40], l: ['garrapata', 'garrapata', 'garrapata', 'garrapata'], pago: 15, t: 'Se bebían el arroyo. Ya no.' },
  { id: 'viad', camino: true, m: 'canones', en: [112, 288], l: ['garza', 'garrapata', 'garrapata'], pago: 20, t: 'Alguien vigilaba este paso desde hace siglos.' },
  { id: 'rojo', camino: true, m: 'canones', en: [34, -90], l: ['yunque', 'rastreador', 'rastreador'], pago: 25, t: 'La zona roja está un poco menos roja.' },
  { id: 'madre', camino: true, m: 'canones', en: [-50, -420], l: ['madre'], pago: 120, t: 'No sonaba enojada. Sonaba como quien cuida algo. Ojalá hubiera otra manera.', lejos: 34 },
  { id: 'patio', camino: true, m: 'raices', en: [92, 96], l: ['muro', 'garrapata', 'garrapata'], pago: 20, t: 'Los vecinos vuelven a pasar por aquí.' },
  { id: 'azotea', m: 'superficie', en: [-216, 72], l: ['muro', 'oficial', 'garza'], pago: 30, t: 'La Ciberpolicía va a tener que llenar muchos formularios.' },
  { id: 'jiun', m: 'superficie', en: [-300, 360], l: ['yunque', 'yunque', 'rastreador'], pago: 35, t: 'Eran de mi misma fábrica. Nadie les preguntó nunca nada.' },
  { id: 'regula', m: 'oceano', en: [-168, 84], l: ['regulador'], pago: 120, t: 'El ojo se cierra. Por un momento, el mar suena más fuerte que los servidores.', lejos: 40 },
  { id: 'torre', m: 'oceano', en: [168, 100], l: ['muro', 'garza', 'garrapata', 'garrapata'], pago: 30, t: 'Una guardia menos entre la gente y su agua.' },
  { id: 'ruta', m: 'africa', en: [60, 180], l: ['yunque', 'garrapata', 'garrapata', 'garza'], pago: 30, t: 'El camino entre las tres naciones está abierto.' },
  { id: 'cala', m: 'archipielago', en: [120, 90], l: ['rastreador', 'garza', 'muro'], pago: 30, t: 'Hoy la nave no encontró a nadie.' }];
export class Nidos {
  constructor(c) { Object.assign(this, c); this.l = []; }
  get hechos() { return this.leer().nidos || []; }
  soltar() { this.l = []; this.act = null; }
  sitio(w, x, z) { const v = this.jug.pos.clone(), y = Math.max(PISO[w.z.id || this.id] ?? -1e9, w.terreno(x, z)) + 2.2; for (const R of [0, 2, 4, 6, 9]) for (let i = 0; i < 10; i++) { const X = x + Math.cos(i * .628) * R, Z = z + Math.sin(i * .628) * R, h = w.altura(X, Z, y); if (h > y + .6 || w.z.agua !== undefined && h < w.z.agua + .1) continue; v.set(X, h, Z); w.choca.resolver(v, .7); if (Math.hypot(v.x - X, v.z - Z) < .1) return [X, h, Z]; } return null; }
  async entrar(id, w) { this.soltar(); this.id = id; if (!w?.z) return; this.w = w; const N = NIDOS.filter(n => n.m === id && !this.hechos.includes(n.id)), turno = this.turno = (this.turno || 0) + 1; if (!N.length) return; await this.vida.traer([...new Set(N.flatMap(n => [...n.l, ...(n.l.includes('madre') ? ['cachorro'] : n.l.includes('regulador') ? ['garrapata'] : [])]))]); if (turno === this.turno) this.l = N.map(n => ({ n, p: this.sitio(w, ...n.en) })).filter(q => q.p); }
  metas() { return this.l.map(q => ({ n: 'nido ' + q.n.id, x: q.p[0], y: q.p[1], z: q.p[2], r: 5 })); }
  actualizar() {
    if (!this.l.length) return; const t = this.trama(), p = this.jug.pos, P = this.peligro; const E = t?.escena; if (E && !E.abierta) { this.act = null; return; } const a = this.act;
    if (a) { const d = Math.hypot(a.p[0] - p.x, a.p[2] - p.z), v = a.e.filter(q => q.est !== 'fuera' && P.l.includes(q)); if (!v.length && a.e.every(q => q.est === 'fuera' || !P.l.includes(q)) && this.jug.vida > 0) { this.l = this.l.filter(q => q !== a); this.act = null; this.guardar({ nidos: [...this.hechos, a.n.id] }); this.locales().gana(a.n.pago); t.decir(a.n.t); } else if (d > 85) { for (const q of a.e) if (P.l.includes(q)) P.quita(q); this.act = null; } return; }
    if (this.jug.vehiculo || P.l.length || t?.menu || E && (E.paz || t.dicho || !this.jug.libre)) return; for (const q of this.l) { if (E && q.n.camino) continue; /* estan sobre la ruta de la historia: esperan al paseo libre */ const d = Math.hypot(q.p[0] - p.x, q.p[2] - p.z); if (d < (q.n.lejos || 44) && d > 9 && Math.abs(q.p[1] - p.y) < 14) { this.act = q; P.punto = [p.x, p.z, p.y + .4]; q.e = q.n.l.map((k, i) => { const s = this.sitio(this.w, q.p[0] + Math.cos(i * 2.4) * 3.2 * i ** .6, q.p[2] + Math.sin(i * 2.4) * 3.2 * i ** .6) || q.p; return P.pon(k, s[0], Math.abs(s[1] - q.p[1]) < 3 ? s[1] : q.p[1], s[2], Math.atan2(p.x - s[0], p.z - s[2]) + 2.2); }); break; } }
  }
}
