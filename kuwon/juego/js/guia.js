// La guia: una marca discreta que dice hacia donde sigue la historia y cuanto falta.
import { Vector3 } from 'three';
export class Guia {
  constructor(el) { this.el = el; this.n = el.querySelector('span'); this.v = new Vector3(); this.y = 0; }
  /** d = [x, z] o null */
  actualizar(d, jug, mundo, cam) {
    const p = jug.pos, L = d ? Math.hypot(d[0] - p.x, d[1] - p.z) : 0, ver = !!d && L > 3.2; this.el.classList.toggle('ver', ver); if (!ver) { this.k = null; return; }
    const k = d[0].toFixed(0) + ',' + d[1].toFixed(0); if (k !== this.k || Math.abs(L - (this.L ?? 0)) > 12) { this.k = k; this.L = L; const t = mundo.terreno ? mundo.terreno(d[0], d[1]) : mundo.altura(d[0], d[1], p.y + 1); this.y = Math.abs(t - p.y) > 40 || !isFinite(t) ? p.y : Math.max(t, p.y - 30); }
    const v = this.v.set(d[0], this.y + 2.3, d[1]).applyMatrix4(cam.matrixWorldInverse), atras = v.z > -.1; if (atras) v.z = -.1; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (atras) { const s = Math.sign(x) || 1; x = s * 2; y = -.2; } const q = Math.max(Math.abs(x) / .9, 1); const fuera = q > 1; x /= q; y = Math.max(-.62, Math.min(.72, y / q));
    this.el.style.transform = `translate(${((x * .5 + .5) * innerWidth).toFixed(0)}px,${((.5 - y * .5) * innerHeight).toFixed(0)}px) translate(-50%,-50%)`; this.el.dataset.lado = fuera ? (x > 0 ? 'der' : 'izq') : ''; const t = Math.round(L) + ' m'; if (this.n.textContent !== t) this.n.textContent = t;
  }
}
