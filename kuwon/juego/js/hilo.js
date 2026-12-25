// El hilo de agua: gotas que salen del tanque de Claude y buscan el camino hacia donde sigue la historia.
import { Rumbo } from './rumbo.js';
import { InstancedMesh, SphereGeometry, ShaderMaterial, Matrix4, Quaternion, Vector3, CatmullRomCurve3, DynamicDrawUsage, TubeGeometry, Mesh } from 'three';
/** Segundos sin acercarte antes de que el agua salga sola. */
const ESPERA = 7;
const N = 130, VEL = 7.2, RITMO = 30, LARGO = 26, ARRIBA = new Vector3(0, 1, 0), M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), D = new Vector3(), E = new Vector3();
export class Hilo {
  constructor() {
    this.rumbo = new Rumbo();
    const g = new SphereGeometry(1, 8, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const k = 1 - y * .75; p.setXYZ(i, p.getX(i) * k, y * 1.7, p.getZ(i) * k); } }
    g.computeVertexNormals(); // agua: honda al centro, encendida en la orilla y con un punto de sol
    this.mat = new ShaderMaterial({ uniforms: { uE: { value: 1 } }, vertexShader: 'varying vec3 vN,vP;void main(){vec4 p=vec4(position,1.);vec3 n=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;n=mat3(instanceMatrix)*n;\n#endif\nvec4 v=modelViewMatrix*p;vN=normalMatrix*n;vP=v.xyz;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 vN,vP;uniform float uE;void main(){vec3 n=normalize(vN),v=normalize(-vP);float f=pow(1.-max(dot(n,v),0.),1.7),s=pow(max(dot(n,normalize(v+vec3(-.45,.85,.35))),0.),38.),b=.5+.5*n.y;vec3 c=mix(vec3(.004,.20,.46),vec3(.02,.55,1.),b*.6)+vec3(.22,1.05,1.35)*f+vec3(2.6)*s;gl_FragColor=vec4(c*uE,1.);}' }); this.m = new InstancedMesh(g, this.mat, N); this.m.instanceMatrix.setUsage(DynamicDrawUsage); this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; this.g = []; this.hebras = []; this.queda = 0; this.debe = 0; this.quieto = 0; this.v = 0;
    // las hebras no son copias, y para la tarjeta eso es otro material: esta muestra invisible lo deja listo en la pantalla de carga
    const muestra = new Mesh(new SphereGeometry(.001, 3, 2), this.mat); muestra.visible = false; this.m.add(muestra);
  }
  get vivo() { return this.queda > 0 || this.g.length > 0 || this.hebras.length > 0; }
  /** Suelta agua durante s segundos hacia d = [x, z]. */
  lanza(d, s = 4.5) { if (!d) return false; this.d = d; this.queda = s; this.camino = null; this.tc = 0; return true; }
  corta() { this.rumbo.olvida(); this.queda = 0; this.g.length = 0; for (const h of this.hebras) { h.m.removeFromParent(); h.m.geometry.dispose(); } this.hebras.length = 0; this.m.count = 0; this.m.visible = false; this.clave = null; }
  #pasa(w, x, z, y) { const h = w.altura(x, z, y + 1.3); if (Math.abs(h - y) > .75 || w.enAgua?.(x, z, y + 1)) return null; E.set(x, h + .95, z); return w.libre(E) ? h : null; }
  /** Busca por donde se puede caminar: primero derecho; si algo tapa, rodea. */
  #busca(w, p, d) {
    const L = Math.hypot(d[0] - p.x, d[1] - p.z), k = Math.min(1, LARGO / Math.max(L, .01)), tx = p.x + (d[0] - p.x) * k, tz = p.z + (d[1] - p.z) * k, n = Math.ceil(L * k / .7), R = []; let y = p.y, bien = true;
    for (let i = 1; i <= n; i++) { const x = p.x + (tx - p.x) * i / n, z = p.z + (tz - p.z) * i / n, h = this.#pasa(w, x, z, y); if (h === null) { bien = L * k - L * k * i / n < 1.6; break; } y = h; R.push([x, h, z]); } if (bien && R.length) return R;
    const C = 1, ab = [], ya = new Map(), cl = (i, j) => i * 4096 + j, me = (i, j) => Math.hypot(p.x + i * C - tx, p.z + j * C - tz), mete = q => { let i = ab.length; ab.push(q); while (i) { const a = (i - 1) >> 1; if (ab[a].f <= q.f) break; ab[i] = ab[a]; i = a; } ab[i] = q; }, saca = () => { const r = ab[0], q = ab.pop(); if (ab.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= ab.length) break; if (c + 1 < ab.length && ab[c + 1].f < ab[c].f) c++; if (ab[c].f >= q.f) break; ab[i] = ab[c]; i = c; } ab[i] = q; } return r; };
    let mejor = { i: 0, j: 0, y: p.y, g: 0, f: me(0, 0), h: me(0, 0), de: null }; mete(mejor); ya.set(0, 0); let v = 0;
    while (ab.length && v++ < 1100) { const q = saca(); if (q.h < mejor.h) mejor = q; if (q.h < 1.3) break; if (q.g > ya.get(cl(q.i, q.j))) continue;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const i = q.i + a, j = q.j + b, g = q.g + (a && b ? 1.42 : 1); if (Math.abs(i) > 34 || Math.abs(j) > 34 || g >= (ya.get(cl(i, j)) ?? 1e9)) continue; const h = this.#pasa(w, p.x + i * C, p.z + j * C, q.y); if (h === null) continue; const l = me(i, j); ya.set(cl(i, j), g); mete({ i, j, y: h, g, h: l, f: g + l * 1.2, de: q }); } }
    const S = []; for (let q = mejor; q.de; q = q.de) S.unshift([p.x + q.i * C, q.y, p.z + q.j * C]); return S.length ? S : R;
  }
  #traza(w, jug) {
    const p = jug.pos, g = jug.giro, s = Math.sin(g), c = Math.cos(g), K = this.#busca(w, p, this.rumbo.adelante(p) || this.d), pr = K[Math.min(3, K.length - 1)] || [this.d[0], 0, this.d[1]], lad = (pr[0] - p.x) * c - (pr[2] - p.z) * s > 0 ? -1 : 1, a = [new Vector3(p.x - s * .24, p.y + 1.25, p.z - c * .24), new Vector3(p.x - s * .30 - c * .40 * lad, p.y + 1.45, p.z - c * .30 + s * .40 * lad)];
    // junta los pasos de tres en tres: la curva sale redonda
    const n = K.length; let ay = 0; for (let i = Math.max(0, Math.min(2, n - 1)); i < n; i += 3) { let x = 0, y = 0, z = 0, m = 0; for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) { x += K[j][0]; y += K[j][1]; z += K[j][2]; m++; } const t = i / Math.max(1, n), q0 = K[Math.max(0, i - 1)], q1 = K[Math.min(n - 1, i + 1)], ux = q1[0] - q0[0], uz = q1[2] - q0[2], ul = Math.hypot(ux, uz) || 1, o = lad * (.62 * Math.exp(-ay * .35) + Math.sin(ay * 1.25) * .30); a.push(new Vector3(x / m + uz / ul * -o, y / m + 1.32 + Math.sin(++ay * .95) * .22 + t * t * .4, z / m + ux / ul * o)); }
    if (n) { const u = K[n - 1]; const l = a[a.length - 1]; if (Math.hypot(l.x - u[0], l.z - u[2]) > .8) a.push(new Vector3(u[0], u[1] + 1.5, u[2])); if (Math.hypot(this.d[0] - u[0], this.d[1] - u[2]) < 2.2) { a.push(new Vector3(this.d[0], u[1] + .25, this.d[1])); } } if (a.length < 3) a.push(new Vector3(this.d[0], p.y + 1.4, this.d[1])); const q = new CatmullRomCurve3(a, false, 'centripetal'); q.arcLengthDivisions = 90; q.L = q.getLength(); return q;
  }
  /** d = a donde ir; puede = se vale mostrarlo solo. */
  actualizar(dt, d, jug, mundo, esc, exp, puede) {
    // solo: cuando cambia la meta, o si pasa un rato sin acercarte
    const L = d ? Math.hypot(d[0] - jug.pos.x, d[1] - jug.pos.z) : 0, k = d ? Math.round(d[0] / 4) + ',' + Math.round(d[1] / 4) : null;
    if (k !== this.clave) { this.clave = k; this.cerca = L; this.quieto = k ? ESPERA - 1.2 : 0; this.tr = 0; if (k && jug.estado === 'suelo') this.rumbo.nueva(mundo, jug.pos, d); else this.rumbo.olvida(); }
    this.tr = (this.tr || 0) + dt; if (k && this.tr > 3 && !this.rumbo.busca && jug.estado === 'suelo' && (this.rumbo.d ? this.rumbo.fuera > 14 : true)) { this.tr = 0; this.rumbo.fuera = 0; this.rumbo.nueva(mundo, jug.pos, d); } if (this.rumbo.paso()) { this.tc = 0; this.ox = 1e9; }
    if (k && puede) { if (L < this.cerca - 3) { this.cerca = L; this.quieto = 0; } else if ((this.quieto += dt) > ESPERA && L > 4) { this.quieto = 0; this.cerca = L; this.lanza(d); } }
    if (!d || L < 2.4) this.queda = 0; else if (this.queda > 0) this.d = d; if (!this.vivo) { if (this.m.visible) this.m.visible = false; return; }
    if (this.m.parent !== esc) esc.add(this.m); this.m.visible = true; const e = 1 / Math.max(.05, exp); this.mat.uniforms.uE.value = e;
    if (this.queda > 0) { this.queda -= dt; if (!this.camino || (this.tc -= dt) <= 0 && Math.hypot(jug.pos.x - this.ox, jug.pos.z - this.oz) > 3) { this.camino = this.#traza(mundo, jug); this.tc = 1; this.ox = jug.pos.x; this.oz = jug.pos.z; const q = this.camino, M_ = new Mesh(new TubeGeometry(q, 110, .011, 5), this.mat); M_.frustumCulled = false; for (const h of this.hebras) h.fin = true; this.hebras.push({ m: M_, L: q.L, a: 0, b: 0 }); this.m.add(M_); } this.debe += dt * RITMO; while (this.debe > 1) { this.debe--; if (this.g.length < N) this.g.push({ c: this.camino, s: Math.random() * .2, a: Math.random() * 6.3, r: .5 + Math.random() * .75, v: VEL * (.9 + Math.random() * .2) }); } }
    // la hebra: crece desde el tanque y se va detras de la ultima gota
    this.hebras = this.hebras.filter(h => { h.b = Math.min(h.L, h.b + VEL * dt); if (h.fin || this.queda <= 0) h.a += VEL * dt; const I = 5 * 6, u = v => Math.round(Math.min(1, v / h.L) * 110) * I; h.m.geometry.setDrawRange(u(h.a), Math.max(0, u(h.b) - u(h.a))); if (h.a < h.L) return true; h.m.removeFromParent(); h.m.geometry.dispose(); return false; });
    this.v += dt; let n = 0; this.g = this.g.filter(q => (q.s += q.v * dt * Math.min(1, .35 + q.s * .5)) < q.c.L); for (const q of this.g) {
      const u = q.s / q.c.L; q.c.getPointAt(u, P); q.c.getTangentAt(u, D); const o = Math.min(1, q.s * .5) * .055; P.x += Math.sin(q.a + q.s * 1.3) * o; P.z += Math.cos(q.a + q.s * 1.3) * o; P.y += Math.sin(q.a * 2 + q.s * 1.7) * o; Q.setFromUnitVectors(ARRIBA, D.negate()); const r = .040 * q.r * Math.min(1, q.s * 2.2, (q.c.L - q.s) * .55); E.set(r, r * 1.35, r); M.compose(P, Q, E); this.m.setMatrixAt(n++, M); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true;
  }
}
