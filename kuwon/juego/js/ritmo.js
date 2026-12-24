// Cuida la fluidez: ajusta la resolucion poco a poco y, si no basta, el detalle de lo lejano.
export class Ritmo {
  /** al: { escala(v), detalle(v), bajar() -> bool } */
  constructor(al) { this.al = al; this.modo = 'auto'; this.meta = 60; this.reinicia(); }
  /** 'auto', '30' o '60': treinta parejos se sienten mejor que brincar entre 25 y 45. */
  fija(m) { this.modo = m; this.meta = m === '30' ? 30 : 60; this.reinicia(); this.al.escala(1); this.al.detalle(1); }
  /** Milisegundos minimos entre cuadros. */
  get tope() { return this.meta === 30 ? 29.5 : 0; }
  reinicia() { if (this.modo === 'auto') this.meta = 60; this.k = 1; this.det = 1; this.n = this.s = 0; this.bien = 0; this.espera = 5; this.salta = 60; this.sube = false; this.antes = 0; this.ms = 16; }
  /** Un cuadro duro ms milisegundos. */
  mide(ms) {
    if (ms > 1200) { this.salta = 30; return; } if (this.salta > 0) { this.salta--; return; } this.s += ms; if (++this.n < 40 && (this.n < 4 || this.s < 1500)) return; const T = this.s / 1000, m = this.ms = this.s / this.n; this.n = this.s = 0;
    const f = 60 / this.meta; if (m > 18.6 * f) {
      this.bien = 0; if (this.sube) { this.sube = false; this.espera = Math.min(60, this.espera * 2); }
      // la resolucion ya bajo y no ayudo: el freno esta en otra parte
      if (this.antes && m > this.antes * .94 && this.k < .86 && this.det > .5) { this.det = Math.max(.45, this.det * .75); this.al.detalle(this.det); this.antes = 0; this.salta = 12; return; }
      if (this.k > .56) { this.antes = m; this.#pon(Math.max(.55, this.k * Math.min(.95, Math.max(.8, Math.sqrt(16 * f / m))))); } else if (this.det > .5) { this.det = Math.max(.45, this.det * .75); this.al.detalle(this.det); this.salta = 12; } else if (this.modo === 'auto' && this.meta === 60 && m > 19.5 && m < 36) { this.meta = 30; this.antes = 0; this.det = 1; this.al.detalle(1); this.#pon(.8); this.salta = 40; } else if (m > 26 * f && this.al.bajar()) { this.antes = 0; this.salta = 60; }
    } else { this.antes = 0; this.bien += T; if (this.sube && this.bien > 4) { this.sube = false; this.espera = 5; } if (this.bien > this.espera && this.k < 1) { this.bien = 0; this.sube = true; this.#pon(Math.min(1, this.k + .07)); } }
  }
  #pon(k) { this.k = k; this.al.escala(k); this.salta = 6; }
}
export function tarjeta(r) { const gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'), t = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); const m = t.match(/(NVIDIA[^,(]*|GeForce[^,(]*|Radeon[^,(]*|AMD[^,(]*|Intel[^,]*|Apple[^,(]*|SwiftShader)/i); return (m ? m[1] : t).replace(/\((R|TM)\)/gi, '').replace(/\s*(Laptop GPU|Direct3D.*|vs_.*|\(0x.*)$/i, '').replace(/\s*\(0x.*$/, '').trim(); }
