// Herramientas de cinematica: una camara que nunca corta, el marco de cine y las chispas.
import * as THREE from 'three';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Una sola toma: claves [segundo, x,y,z de la camara, x,y,z de lo que mira, apertura], unidas con una curva suave. */
export class Toma {
  constructor(l) { this.l = l; const n = l.length; this.m = l.map((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], d = b[0] - a[0] || 1; return q.map((_, k) => k && !q.quieta ? (b[k] - a[k]) / d : 0); }); }
  en(t) { const l = this.l; let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; const a = l[i], b = l[i + 1], h = b[0] - a[0], u = lim((t - a[0]) / h), u2 = u * u, u3 = u2 * u; return a.map((v, k) => k ? v * (2 * u3 - 3 * u2 + 1) + this.m[i][k] * h * (u3 - 2 * u2 + u) + b[k] * (3 * u2 - 2 * u3) + this.m[i + 1][k] * h * (u3 - u2) : t); }
}
export class Marco {
  constructor() { const e = this.e = document.createElement('div'); e.id = 'cine'; e.innerHTML = '<i></i><i></i><p></p><b><kbd>F</kbd><span>Patada</span></b>'; document.body.append(e); document.body.classList.add('cine'); requestAnimationFrame(() => e.classList.add('ver')); }
  nota(t) { this.e.querySelector('p').textContent = t; }
  /** Muestra la tecla F con lo que hace. */
  pide(v, texto) { if (texto) this.e.querySelector('span').textContent = texto; this.e.classList.toggle('pide', v); }
  fin() { document.body.classList.remove('cine'); this.e.remove(); }
}
export class Chispas {
  constructor(esc, n = 260, color = '5.,2.1,.6', gordo = 14) { this.n = n; this.i = 0; const g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3).fill(-999); this.v = new Float32Array(n * 3); this.t = new Float32Array(n); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('vida', new THREE.BufferAttribute(this.t, 1)); this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float vida;varying float a;void main(){a=vida;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(34./-q.z,1.5,' + gordo.toFixed(1) + ')*step(.01,vida);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(' + color + ')*smoothstep(.5,.1,d),min(1.,a*2.));}' })); this.o.frustumCulled = false; this.o.renderOrder = 6; esc.add(this.o); }
  salta(x, y, z, c = 40, f = 5) { for (let k = 0; k < c; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, h = Math.random() * 2 - .6, r = f * (.3 + Math.random()); this.p.set([x, y, z], i * 3); this.v.set([Math.cos(a) * r, h * f * .6, Math.sin(a) * r], i * 3); this.t[i] = .5 + Math.random() * .7; } }
  paso(dt) { for (let i = 0; i < this.n; i++) if (this.t[i] > 0) { this.t[i] -= dt; this.v[i * 3 + 1] -= 7 * dt; for (let k = 0; k < 3; k++) this.p[i * 3 + k] += this.v[i * 3 + k] * dt; } const a = this.o.geometry.attributes; a.position.needsUpdate = a.vida.needsUpdate = true; }
  fin() { this.o.removeFromParent(); this.o.geometry.dispose(); this.o.material.dispose(); }
}
