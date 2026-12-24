// Control de Claude: caminar, correr, sigilo, golpes, linterna, agua del tanque y camara en tercera persona.
import * as THREE from 'three';
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class Jugador {
  constructor(robot, mundo, cam, lienzo) {
    this.rob = robot; this.m = mundo; this.cam = cam; this.pos = robot.raiz.position; this.pos.set(0, .318, -5); this.giro = 0; this.v = 0; this.agua = .55; this.tecla = {}; this.yaw = 0; this.pit = -.08; this.dist = 3.3; this.vmax = 4.4; this.libre = false; this.agachado = false; this.accion = null; this.sens = 1; this.al = {}; this.paso = 0; this.camP = new THREE.Vector3(); this.mira = new THREE.Vector3(); this.sacude = 0;
    this.linterna = new THREE.SpotLight(0xffc98a, 0, 24, .42, .7, 2); this.linterna.target = new THREE.Object3D();
    addEventListener('keydown', e => { if (e.repeat) return; this.tecla[e.code] = true; if (!this.libre) return; if (e.code === 'KeyF') this.golpe('patada'); if (e.code === 'KeyC') this.agachado = !this.agachado; if (e.code === 'KeyE') this.al.usar?.(); if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => { this.tecla[e.code] = false; }); addEventListener('blur', () => { this.tecla = {}; });
    lienzo.addEventListener('mousedown', e => { if (!this.libre) return; if (e.button === 0) this.golpe('punetazo'); if (e.button === 2) this.apunta = true; }); addEventListener('mouseup', e => { if (e.button === 2) this.apunta = false; }); lienzo.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (!this.libre || !(document.pointerLockElement || this.arrastra || (e.buttons & 1))) return; this.mover(e.movementX, e.movementY); });
    addEventListener('wheel', e => { if (this.libre) this.dist = Math.min(5.5, Math.max(1.7, this.dist + e.deltaY * .0025)); }, { passive: true });
  }
  mover(dx, dy) { this.yaw -= dx * .0024 * this.sens; this.pit = Math.min(.75, Math.max(-.95, this.pit - dy * .0020 * this.sens)); }
  golpe(n) { if (this.accion || this.agachado || !this.libre) return; if (this.agua < .03) { this.al.sed?.(); return; } this.accion = { n, t: 0, dado: false }; this.agua -= .012; this.apunta = false; this.rob.hacer(n, { fundido: .1, alTerminar: () => { this.accion = null; } }); this.rob.sentir('enojo'); this.rob.manos('puno'); this.al.aire?.(n); }

  /** Aparece en otro mundo. */
  mudar(mundo, x, z, giro, y = 1e4) { this.m = mundo; mundo.pa = null; this.pos.set(x, mundo.altura(x, z, y), z); this.giro = this.meta = giro; this.yaw = giro; this.pit = -.06; this.v = 0; this.accion = null; this.apunta = false; this.agachado = false; this.dl = this.dr = undefined; this.vmax = mundo.z ? 6.6 : 4.4; }
  actualizar(dt) {
    const k = this.tecla, r = this.rob, m = this.m, l = this.libre; let x = l ? (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) : 0, z = l ? (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) : 0; const pa = l && this.palo; if (pa) { x = pa.x; z = pa.z; } if (this.auto) { x = 0; z = 1; } const hay = x || z; const enAgua = m.enAgua(this.pos.x, this.pos.z, this.pos.y);
    if (this.accion || this.apunta) x = z = 0; const corre = hay && (k.ShiftLeft || k.ShiftRight || (pa && Math.hypot(pa.x, pa.z) > .93)) && !this.agachado && this.agua > .04; let meta = x || z ? (this.agachado ? .85 : corre ? this.vmax : 1.55) : 0; if (enAgua) meta *= .6;
    this.v += (meta - this.v) * (1 - Math.exp(-dt * (meta > this.v ? 6 : 10))); if (this.v < .02) this.v = 0;
    if (x || z) this.meta = this.yaw + Math.atan2(-x, z); if (this.apunta) this.meta = this.yaw; if (this.meta !== undefined && !this.accion) this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * (corre ? 7 : 9)));
    const dx = Math.sin(this.giro), dz = Math.cos(this.giro), ax = this.pos.x, az = this.pos.z; this.pos.x += dx * this.v * dt; this.pos.z += dz * this.v * dt; m.resolver(this.pos, .30); const real = Math.hypot(this.pos.x - ax, this.pos.z - az) / Math.max(dt, 1e-4);
    const h = m.altura(this.pos.x, this.pos.z, this.pos.y); this.pos.y += (h - this.pos.y) * (1 - Math.exp(-dt * 13)); r.raiz.rotation.y = this.giro;
    if (!this.accion && (this.libre || this.auto)) { const mv = this.v > .12; let n = 'quieto'; if (this.agachado) n = mv ? 'sigilo' : 'agacharse'; else if (this.apunta) n = 'apuntar'; else if (mv) n = this.v > 2.7 ? 'correr' : 'caminar'; if (n !== r.actual) { r.hacer(n, { fundido: n === 'correr' || r.actual === 'correr' ? .22 : .26 }); r.manos(n === 'apuntar' ? 'arma' : n === 'correr' ? 'puno' : 'suelta', n === 'correr' ? 'puno' : 'suelta'); r.sentir(n === 'apuntar' ? 'enojo' : this.humor || 'tranquilo'); } }
    const c = r.clips[r.actual]; r.actualizar(dt, c.ciclo && c.vel ? Math.max(.35, Math.min(1.6, Math.max(real, this.v * .3) / c.vel)) : 1);
    if (c.ciclo && c.vel && this.v > .1) { const f = Math.floor((r.tc / c.dur % 1) * 2); if (f !== this.paso) { this.paso = f; this.al.paso?.(r.actual, enAgua, h > .2 && h < .4); } }
    if (this.accion) { const a = this.accion; a.t += dt; if (!a.dado && a.t > r.clips[a.n].impacto / 30) { a.dado = true; const d = a.n === 'patada' ? 1.05 : .85, g = m.empujar(this.pos.x + dx * d, this.pos.z + dz * d, dx, dz, a.n === 'patada' ? 1.5 : .9, 1.35); if (g) { this.sacude = a.n === 'patada' ? .05 : .03; this.al.pega?.(a.n, g); } } }
    if (this.v > .5) m.empujar(this.pos.x, this.pos.z, dx * dt * 2, dz * dt * 2, this.v * .5, .55);
    this.agua = enAgua ? Math.min(1, this.agua + dt * .16) : Math.max(0, this.agua - dt * (this.v > 2.7 ? .011 : .0016)); r.nivel = this.agua; this.bebe = enAgua && this.agua < 1;
    { const o = this.apunta && r.actual === 'apuntar' ? 60 : 0; this.linterna.intensity += (o - this.linterna.intensity) * (1 - Math.exp(-dt * 8)); const w = r.huesos.munecaD.getWorldPosition(new THREE.Vector3()); this.linterna.position.copy(w).addScaledVector(new THREE.Vector3(dx, 0, dz), .22); this.linterna.target.position.copy(w).add(this.dir(new THREE.Vector3()).multiplyScalar(6)); this.linterna.target.updateMatrixWorld(); }
  }
  dir(v) { const c = Math.cos(this.pit); return v.set(Math.sin(this.yaw) * c, Math.sin(this.pit), Math.cos(this.yaw) * c); }
  camara(dt, fijo) {
    const f = this.dir(new THREE.Vector3()), d = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), ap = this.apunta && this.libre, alto = this.agachado ? 1.12 : 1.5; this.alto = this.alto === undefined ? alto : this.alto + (alto - this.alto) * (1 - Math.exp(-dt * 8)); const D = ap ? 1.75 : this.dist; this.dr = this.dr === undefined ? D : this.dr + (D - this.dr) * (1 - Math.exp(-dt * 7));
    const o = new THREE.Vector3(this.pos.x, this.pos.y + this.alto, this.pos.z).addScaledVector(d, ap ? .48 : .32), p = new THREE.Vector3(); let L = this.dr; for (let s = .3; s <= this.dr; s += .12) { p.copy(o).addScaledVector(f, -s); if (!this.m.libre(p) || (!this.m.z && this.pos.z > -5.6 && p.z < -5.5 && Math.abs(p.x) < 1.9 && p.y < 3.6)) { L = Math.max(.55, s - .22); break; } } this.dl = this.dl === undefined || L < this.dl ? L : this.dl + (L - this.dl) * (1 - Math.exp(-dt * 4));
    this.camP.copy(o).addScaledVector(f, -this.dl); this.mira.copy(o).addScaledVector(f, 4); if (this.sacude > .001) { this.camP.x += (Math.random() - .5) * this.sacude; this.camP.y += (Math.random() - .5) * this.sacude; this.sacude *= Math.exp(-dt * 9); } if (!fijo) { this.cam.position.copy(this.camP); this.cam.lookAt(this.mira); }
  }
}
