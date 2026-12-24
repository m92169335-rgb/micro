// Lo que un edificio tapa no se dibuja: la tarjeta avisa si la caja de cada lote alcanza a verse.
import * as THREE from 'three';
const M = 1.2;   // margen en metros: el lote vuelve antes de asomarse
export class Tapados {
  constructor(r, grupo, lotes) {
    const gl = this.gl = r.getContext(); this.g = new THREE.Group(); this.g.visible = false; grupo.add(this.g); this.l = []; this.n = 0; this.fr = new THREE.Frustum(); this.mt = new THREE.Matrix4(); this.b = new THREE.Box3(); this.activo = true; this.rot = 0; this.dir = new THREE.Vector3(); this.d0 = new THREE.Vector3();
    const geo = this.geo = new THREE.BoxGeometry(1, 1, 1), mat = this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    for (const l of lotes) { if (l.tri < 700) continue; const o = new THREE.Mesh(geo, mat), c = l.caja; c.getCenter(o.position); c.getSize(o.scale).addScalar(M * 2); o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; o.frustumCulled = false; o.renderOrder = 2; o.visible = false; const q = { l, o, q: null, espera: false, t: 0, caja: new THREE.Box3().copy(c).expandByScalar(M) };
      o.onBeforeRender = () => { q.q ||= gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q.q); }; o.onAfterRender = () => { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); q.espera = true; q.ent = q.entera; q.rot = this.rot; }; this.g.add(o); this.l.push(q); }
  }
  /** Antes de la vista: lee respuestas y decide a quien volver a preguntar. */
  prepara(cam) {
    if (!this.activo) return; const gl = this.gl; this.n++; this.fr.setFromProjectionMatrix(this.mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let i = 0; cam.getWorldDirection(this.dir); this.rot += this.dir.distanceTo(this.d0); this.d0.copy(this.dir);
    // una caja completa en pantalla no cambia al girar; si esta cortada por la orilla, solo se confia con la camara casi quieta
    for (const q of this.l) { i++; const l = q.l; let oc = l.oc; if (q.espera && gl.getQueryParameter(q.q, gl.QUERY_RESULT_AVAILABLE)) { q.espera = false; oc = !gl.getQueryParameter(q.q, gl.QUERY_RESULT); q.fijo = q.ent; q.rv = q.rot; } if (oc && !q.fijo && this.rot - q.rv > .012) oc = false; q.entera = this.#entera(q.caja); const dentro = l.v >= 0 && this.fr.intersectsBox(q.caja), junto = q.caja.distanceToPoint(cam.position) < 2.5; if (!dentro || junto) oc = false; q.o.visible = dentro && !junto && !q.espera && (oc || (this.n + i) % 5 === 0);
      if (oc !== l.oc) { l.oc = oc; const N = l.niv[l.v]; if (N) for (const o of N) o.visible = !oc; } }
    this.g.visible = true;
  }
  #entera(c) { const P = this.fr.planes; for (let i = 0; i < 4; i++) { const n = P[i].normal, a = c.min, b = c.max; if (n.x * (n.x > 0 ? a.x : b.x) + n.y * (n.y > 0 ? a.y : b.y) + n.z * (n.z > 0 ? a.z : b.z) + P[i].constant < 0) return false; } return true; }
  cierra() { this.g.visible = false; }
  soltar() { for (const q of this.l) if (q.q) this.gl.deleteQuery(q.q); this.geo.dispose(); this.mat.dispose(); this.l = []; }
}
