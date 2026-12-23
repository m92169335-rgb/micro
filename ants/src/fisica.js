// Superficie del mundo y movimiento de la hormiga (caminar, correr, saltar, trepar, seis patas)
import { Vector3, Quaternion } from 'three';
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const damp = (r, dt) => 1 - Math.exp(-r * dt);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const UP = V(0, 1, 0), Q = new Quaternion();
export const tangent = (v, n) => v.clone().addScaledVector(n, -v.dot(n));
export const norm = (v, f) => { const l = v.length(); return l > 1e-5 ? v.multiplyScalar(1 / l) : f.clone(); };
export const rot = (v, axis, a) => v.applyQuaternion(Q.setFromAxisAngle(axis, a));

export class Surface {
  constructor(parts) {
    let n = 0; for (const p of parts) n += p.idx.length / 3;
    const T = this.T = new Float32Array(n * 13), g = new Map(); let k = 0;
    this.seen = new Uint32Array(n); this.stamp = 0;
    for (const { pos, idx } of parts) for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, o = k * 13;
      for (let j = 0; j < 3; j++) { T[o + j] = pos[a + j]; T[o + 3 + j] = pos[b + j] - pos[a + j]; T[o + 6 + j] = pos[c + j] - pos[a + j]; }
      const x = T[o + 4] * T[o + 8] - T[o + 5] * T[o + 7], y = T[o + 5] * T[o + 6] - T[o + 3] * T[o + 8], z = T[o + 3] * T[o + 7] - T[o + 4] * T[o + 6], l = Math.hypot(x, y, z) || 1;
      T[o + 9] = x / l; T[o + 10] = y / l; T[o + 11] = z / l; T[o + 12] = l;
      const lo = [0, 0, 0], hi = [0, 0, 0];
      for (let j = 0; j < 3; j++) { lo[j] = Math.floor(Math.min(pos[a + j], pos[b + j], pos[c + j])); hi[j] = Math.floor(Math.max(pos[a + j], pos[b + j], pos[c + j])); }
      for (let X = lo[0]; X <= hi[0]; X++) for (let Y = lo[1]; Y <= hi[1]; Y++) for (let Z = lo[2]; Z <= hi[2]; Z++) {
        const key = ((X + 128) * 256 + Y + 128) * 256 + Z + 128; let L = g.get(key); if (!L) g.set(key, L = []); L.push(k);
      }
      k++;
    }
    this.g = g;
  }
  // Punto mas cercano y normal suavizada. Ignora caras vistas por detras (interior de otra pieza).
  query(p, R) {
    const { T, g, seen } = this, st = ++this.stamp, px = p.x, py = p.y, pz = p.z;
    let best = R, bx = 0, by = 0, bz = 0, sx = 0, sy = 0, sz = 0, ok = false;
    for (let X = Math.floor(px - R); X <= Math.floor(px + R); X++) for (let Y = Math.floor(py - R); Y <= Math.floor(py + R); Y++) for (let Z = Math.floor(pz - R); Z <= Math.floor(pz + R); Z++) {
      const L = g.get(((X + 128) * 256 + Y + 128) * 256 + Z + 128); if (!L) continue;
      for (let q = 0; q < L.length; q++) {
        const i = L[q]; if (seen[i] === st) continue; seen[i] = st; const o = i * 13;
        const ax = px - T[o], ay = py - T[o + 1], az = pz - T[o + 2], h = ax * T[o + 9] + ay * T[o + 10] + az * T[o + 11];
        if (h < 0 || h >= R) continue;
        const ux = T[o + 3], uy = T[o + 4], uz = T[o + 5], vx = T[o + 6], vy = T[o + 7], vz = T[o + 8];
        const d1 = ux * ax + uy * ay + uz * az, d2 = vx * ax + vy * ay + vz * az; let s = 0, t = 0;
        const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz;
        const d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
        if (d1 <= 0 && d2 <= 0) { } else if (d3 >= 0 && d4 <= d3) s = 1; else if (vc <= 0 && d1 >= 0 && d3 <= 0) s = d1 / (d1 - d3);
        else if (d6 >= 0 && d5 <= d6) t = 1; else if (vb <= 0 && d2 >= 0 && d6 <= 0) t = d2 / (d2 - d6);
        else if (va <= 0 && d4 >= d3 && d5 >= d6) { t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); s = 1 - t; } else { const m = 1 / (va + vb + vc); s = vb * m; t = vc * m; }
        const dx = ax - ux * s - vx * t, dy = ay - uy * s - vy * t, dz = az - uz * s - vz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= R) continue;
        let w = (R - d) / R; w = w * w * w * T[o + 12] / Math.max(d, 1e-4);
        sx += dx * w; sy += dy * w; sz += dz * w;
        if (d < best) { best = d; bx = px - dx; by = py - dy; bz = pz - dz; ok = true; }
      }
    }
    return ok ? { d: best, p: V(bx, by, bz), n: norm(V(sx, sy, sz), UP) } : null;
  }
  // Avanza en linea recta hasta tocar algo
  march(p, dir, max, r = .3) {
    const q = p.clone(); for (let s = 0; s < max; s += r * .6) { q.copy(p).addScaledVector(dir, s); const h = this.query(q, r); if (h) return h; } return null;
  }
}

export const H = .46, WALK = 2.7, RUN = 6;
export class Ant {
  constructor(world, start, face) {
    this.w = world; this.start = start; this.face = face; this.legs = []; this.time = 0; this.onStep = null; this.jumps = this.lands = 0;
    const D = [[.13, -.09, .31, .74, .92, .58, .62, 0], [.13, -.10, .05, .98, .02, .62, .66, 1], [.12, -.09, -.18, .84, -1.0, .76, .86, 0]];
    for (let i = 0; i < 6; i++) {
      const d = D[i >> 1], s = i % 2 ? -1 : 1;
      this.legs.push({ hip: V(d[0] * s, d[1], d[2]), rest: V(d[3] * s, -H, d[4]), f: d[5], t: d[6], g: (d[7] + i % 2) % 2, foot: V(), from: V(), n: V(0, 1, 0), k: 1, on: false, coxa: V(), knee: V(), ankle: V(), toe: V() });
    }
    this.reset();
  }
  reset(p = this.start, f = this.face) {
    this.pos = p.clone(); this.vel = V(); this.up = V(0, 1, 0); this.fwd = f.clone(); this.view = f.clone(); this.ground = false; this.air = 1;
    this.sq = this.sv = this.turn = this.bite = this.buf = this.coy = 0; this.legs.forEach(l => { l.foot.copy(this.world(l.rest)); l.k = 1; l.on = false; });
  }
  get right() { return V().crossVectors(this.up, this.fwd); }
  get body() { return this.pos.clone().addScaledVector(this.up, this.sq); }
  world(l) { return this.body.addScaledVector(this.right, l.x).addScaledVector(this.up, l.y).addScaledVector(this.fwd, l.z); }
  step(dt, move, run, jump, bite) {
    this.time += dt; this.buf = jump ? .13 : this.buf - dt; this.bite += ((bite ? 1 : 0) - this.bite) * damp(22, dt);
    const of = this.fwd.clone();
    this.ground ? this.walk(dt, move, run) : this.fly(dt, move);
    if (this.buf > 0 && (this.ground || this.coy > 0)) {
      const push = norm(this.up.clone().addScaledVector(UP, this.up.y > -.2 ? .45 : 0), this.up);
      this.vel = tangent(this.vel, this.up).addScaledVector(push, 7.4); this.ground = false; this.air = this.coy = this.buf = 0; this.sv = 1.2; this.jumps++;
    }
    this.view = norm(tangent(this.view, this.up), norm(tangent(this.fwd, this.up), V(0, 0, 1))); this.fwd = norm(tangent(this.fwd, this.up), this.view);
    const yaw = V().crossVectors(of, this.fwd).dot(this.up) / dt; this.turn += (clamp(yaw * .12, -.6, .6) - this.turn) * damp(9, dt);
    this.sv += (-this.sq * 260 - this.sv * 20) * dt; this.sq = clamp(this.sq + this.sv * dt, -.2, .14); this.feet(dt);
  }
  face_(dir, r, dt) { const a = Math.atan2(V().crossVectors(this.fwd, dir).dot(this.up), this.fwd.dot(dir)); rot(this.fwd, this.up, a * damp(r, dt)); }
  walk(dt, move, run) {
    const amt = Math.min(1, move.length()), dir = norm(tangent(move, this.up), V());
    this.vel.lerp(dir.clone().multiplyScalar(amt * (run ? RUN : WALK)), damp(amt > .01 ? 9 : 13, dt));
    if (amt > .05 && dir.lengthSq() > .5) this.face_(dir, run ? 8 : 10, dt);
    this.pos.addScaledVector(this.vel, dt); const h = this.w.query(this.pos, 1.15);
    if (!h || h.d > H + .5) { this.ground = false; this.air = 0; this.coy = .12; return; }
    this.up = norm(this.up.lerp(h.n, damp(13, dt)), h.n);
    this.pos.addScaledVector(norm(this.pos.clone().sub(h.p), h.n), Math.max(h.d + (H - h.d) * damp(24, dt), .28) - h.d);
    const s = this.vel.length(); this.vel = norm(tangent(this.vel, this.up), V()).multiplyScalar(s);
  }
  fly(dt, move) {
    this.air += dt; this.coy -= dt; this.vel.y -= 17 * dt; this.vel.addScaledVector(move, 7 * dt); this.vel.clampLength(0, 26); this.pos.addScaledVector(this.vel, dt);
    if (this.air > .12) this.up = norm(this.up.lerp(UP, damp(4, dt)), UP);
    const fl = tangent(move, this.up); if (fl.length() > .1) this.face_(fl.normalize(), 4, dt);
    const h = this.w.query(this.pos, 1.15); if (!h) return; const away = norm(this.pos.clone().sub(h.p), h.n), into = -this.vel.dot(away);
    if (this.air > .1 && h.d < H + .06 && into > 0) { this.ground = true; this.lands++; this.sv = -clamp(into * .32, 0, 3.6); this.vel = tangent(this.vel, away).clampLength(0, RUN); if (this.onStep) this.onStep(2, this.pos); }
    else if (h.d < .28) this.pos.addScaledVector(away, .28 - h.d);
  }
  feet(dt) {
    const sp = this.vel.length(), dur = clamp(.2 - sp * .022, .075, .2), reach = .1 + clamp(sp * .07, 0, .3), vd = norm(this.vel.clone(), V()), err = [0, 0]; let busy = false, go = -1;
    const rests = this.legs.map(l => this.world(l.rest));
    this.legs.forEach((l, i) => { if (l.k < 1) busy = true; err[l.g] = Math.max(err[l.g], l.on ? tangent(l.foot.clone().sub(rests[i]), this.up).length() : 9); });
    if (this.ground && !busy) { const w = err[0] >= err[1] ? 0 : 1; if (err[w] > reach) go = w; }
    this.legs.forEach((l, i) => {
      if (!this.ground) {
        const t = this.world(V(l.rest.x * .8, -.34 - .1 * clamp(-this.vel.y * .1, 0, 1), l.rest.z * .86));
        l.foot.addScaledVector(this.vel, dt).lerp(t, damp(16, dt)); l.n.copy(this.up); l.k = 1; l.on = false;
      } else {
        if (go === l.g) { l.from.copy(l.foot); l.k = 0; }
        if (l.k < 1) {
          l.k = Math.min(1, l.k + dt / dur);
          const aim = rests[i].clone().addScaledVector(vd, reach * .85).addScaledVector(this.vel, (1 - l.k) * dur), h = this.w.query(aim.clone().addScaledVector(this.up, .3), 1) || this.w.query(aim.clone().lerp(this.pos, .5), 1.1) || this.w.query(this.pos, 1.3);
          const q = h ? h.p : aim; l.n.copy(h ? h.n : this.up); const s = l.k * l.k * (3 - 2 * l.k);
          l.foot.lerpVectors(l.from, q, s).addScaledVector(this.up, Math.sin(l.k * Math.PI) * (.13 + sp * .018));
          if (l.k >= 1) { l.foot.copy(q); l.on = true; l.aire = !h; if (this.onStep && i < 2) this.onStep(sp > 3.5 ? 1 : .6, q); }
        }
      }
      this.ik(l);
    });
  }
  ik(l) {
    const { up } = this, hip = this.world(l.hip), out = norm(tangent(l.foot.clone().sub(hip), up), this.right), n = norm(up.clone().lerp(l.n, .5), up);
    l.toe.copy(l.foot).addScaledVector(n, .012); l.ankle.copy(l.foot).addScaledVector(out, -.2).addScaledVector(n, .1); l.coxa.copy(hip).addScaledVector(out, .1).addScaledVector(up, -.05);
    const d = l.ankle.clone().sub(l.coxa), max = (l.f + l.t) * .995; let len = d.length();
    if (len > max) { d.multiplyScalar(max / len); l.ankle.copy(l.coxa).add(d); l.toe.copy(l.ankle).addScaledVector(out, .2).addScaledVector(n, -.09); len = max; }
    len = Math.max(len, Math.abs(l.f - l.t) + .02); const u = norm(d, out), x = (l.f * l.f - l.t * l.t + len * len) / (2 * len), y = Math.sqrt(Math.max(0, l.f * l.f - x * x));
    l.knee.copy(l.coxa).addScaledVector(u, x).addScaledVector(norm(tangent(up.clone().addScaledVector(out, .25), u), up), y);
  }
}
