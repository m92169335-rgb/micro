// Lo que Claude lleva en la mano. Las piezas se modelaron en Blender (arte/objetos.py).
import * as THREE from 'three';
export async function cargarObjetos(base, rob) {
  const d = await (await fetch(base + 'objetos.json')).json(), o = {}, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .25 }), l = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const k in d) { const g = new THREE.Group(), q = d[k]; for (const luz of [0, 1]) { const P = [], N = [], C = []; q.e.forEach((e, i) => { if ((e > 0) !== !!luz) return; const j = i * 3; P.push(q.p[j], q.p[j + 1], q.p[j + 2]); N.push(q.n[j], q.n[j + 1], q.n[j + 2]); const f = luz ? e * .8 : 1; C.push(q.c[j] * f, q.c[j + 1] * f, q.c[j + 2] * f); }); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const e = new THREE.Mesh(b, luz ? l : m); e.frustumCulled = false; e.castShadow = !luz; g.add(e); }
    g.visible = false; g.position.set(-.012, -.085, .015); g.rotation.set(k === 'pistola' ? Math.PI / 2 : 1.35, 0, 0); rob.huesos.munecaD.add(g); o[k] = g; }
  return o;
}
