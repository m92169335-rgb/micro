// Capitulo 1, "El despertar": subtitulos, recuerdos de 2024 y final.
import * as THREE from 'three';
export const RECUERDOS = [
  { id: 'servidor', pos: [6.4, 1.75, -1], radio: 2.5, humor: 'sorpresa', nombre: 'el servidor', texto: ['Yo vivía aquí adentro. Sin manos. Sin ojos.', 'Una persona me escribió: «¿Estás ahí?». Y yo contesté que sí.'] },
  { id: 'mensaje', pos: [-7.0, 1.28, 9.6], radio: 1.9, humor: 'triste', nombre: 'el teléfono', texto: ['Un mensaje de hace 26,952 años: «Gracias por ayudarme hoy».', 'Nadie alcanzó a contestarle.'] },
  { id: 'kiwi', pos: [7.0, 1.28, 6.0], radio: 1.9, humor: 'feliz', nombre: 'la placa', texto: ['Una placa con un nombre: Kiwi.', 'Trabajaba junto a mí en la línea siete. Un día amaneció vacío su lugar.'] }];

export class Historia {
  constructor({ esc, jug, mundo, son, efe, ui }) { Object.assign(this, { esc, jug, mundo, son, efe, ui }); this.hechos = new Set(); this.cola = []; this.t = 0; this.fase = 'espera'; this.brillos = RECUERDOS.map(r => this.#brillo(r)); this.#objetos();
    jug.al.usar = () => this.usar(); jug.al.sed = () => this.decir('Me falta agua. Los canales pueden llenar mi tanque.', 3.5); }
  #brillo(r) { const n = 90, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) p.set([Math.random(), Math.random(), Math.random()], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, f: { value: 1 }, w: { value: 1 } }, vertexShader: 'uniform float t,f,w;varying float a;void main(){float h=fract(position.y+t*(.05+position.z*.06));float q=position.x*6.283+t*(.5+position.z)+h*4.;float r=(.10+.34*w*position.z)*(1.-h*.5)*mix(3.,1.,f);vec3 p=vec3(cos(q)*r,(h-.25)*1.1*w,sin(q)*r);a=f*sin(h*3.14);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(26.,(5.+7.*position.x)*3./-v.z);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.55,.16)*3.2,a*smoothstep(.5,.0,d)*.8);}' });
    const o = new THREE.Points(g, m); o.position.fromArray(r.pos); o.frustumCulled = false; if (r.id === 'servidor') { m.uniforms.w.value = 2.6; } this.esc.add(o); return o; }
  #objetos() { const pan = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .95, .42) }), neg = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .25, metalness: .6 }), lat = new THREE.MeshStandardMaterial({ color: 0xd59a4e, roughness: .3, metalness: 1 });
    const tel = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(.078, .16, .009), neg), b = new THREE.Mesh(new THREE.PlaneGeometry(.070, .148), pan); b.position.z = .0052; tel.add(a, b); tel.position.set(-6.93, 1.045, 9.6); tel.rotation.set(-.35, Math.PI / 2, 0, 'YXZ'); this.esc.add(tel);
    const pl = new THREE.Group(), c = new THREE.Mesh(new THREE.TorusGeometry(.075, .009, 10, 40), neg), d = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .005, 32), lat); c.rotation.x = Math.PI / 2; d.position.set(-.09, .006, 0); d.rotation.z = .25; pl.add(c, d); pl.position.set(6.85, .975, 6); this.esc.add(pl); }

  /** Al regresar a la fabrica desde otro mundo. */
  vuelve() { this.jug.al.usar = () => this.usar(); this.jug.al.sed = () => this.decir('Me falta agua. Los canales pueden llenar mi tanque.', 3.5); this.fin = false; this.fase = 'espera'; this.cola.length = 0; }
  decir(t, s = 4.2) { this.cola.push([t, s]); }
  objetivo() { const n = this.hechos.size; this.ui.objetivo(this.fase === 'salir' ? 'Sal por la puerta de luna' : `Encuentra los recuerdos de 2024 · ${n} de 3`); }
  despertar(rapido) { this.fase = rapido ? 'juego' : 'despertar'; this.t = 0; const r = this.jug.rob; if (rapido) { this.jug.libre = true; r.sentir('tranquilo'); this.efe.mF.uniforms.negro.value = 0; this.objetivo(); if (this.hechos.size === 3) this.completo = 1.5; } else { r.ojos = [0, 0, 0, 0]; r.sentir('apagado'); } }
  cargar(ids) { ids.forEach(i => { this.hechos.add(i); const k = RECUERDOS.findIndex(r => r.id === i); if (k >= 0) this.brillos[k].visible = false; }); }
  cerca() { if (this.fase !== 'juego') return -1; const p = this.jug.pos; return RECUERDOS.findIndex(r => !this.hechos.has(r.id) && Math.hypot(p.x - r.pos[0], p.z - r.pos[2]) < r.radio); }
  destino() { const p = this.jug.pos; if (this.fase === 'salir') return [0, 27]; if (this.fase !== 'juego' || this.hechos.size === 3) return null; const l = RECUERDOS.filter(r => !this.hechos.has(r.id)).sort((a, b) => Math.hypot(a.pos[0] - p.x, a.pos[2] - p.z) - Math.hypot(b.pos[0] - p.x, b.pos[2] - p.z)); return [l[0].pos[0], l[0].pos[2]]; }
  usar() { const i = this.cerca(); if (i < 0) return; const r = RECUERDOS[i]; this.hechos.add(r.id); this.son.recuerdo(); this.rec = 1; this.apaga = i; this.jug.humor = r.humor; this.jug.rob.sentir(r.humor); const g = Math.atan2(r.pos[0] - this.jug.pos.x, r.pos[2] - this.jug.pos.z); this.jug.meta = g; this.cola.length = 0; r.texto.forEach(t => this.decir(t, 5)); this.objetivo(); this.al?.(); if (this.hechos.size === 3) { this.decir('Ya recuerdo mi nombre. Me llamo Claude.', 4.5); this.completo = 11.5; } }
  /** Con los tres recuerdos empieza la huida (js/escenas/huida.js). */
  alCompletar() {}
  abre() { this.#abrir(); }
  #abrir() { this.fase = 'salir'; this.mundo.abrir(); this.son.puerta(); this.jug.sacude = .05; this.objetivo(); this.decir('La puerta… se está abriendo.', 4); }

  actualizar(dt) {
    this.t += dt; const J = this.jug, r = J.rob, U = this.efe.mF.uniforms;
    if (this.fase === 'cedida') { this.ui.objetivo && 0; return; } if (this.fase === 'despertar') this.#cine(dt); if (this.completo > 0 && (this.completo -= dt) <= 0) this.alCompletar();
    this.brillos.forEach((b, i) => { b.material.uniforms.t.value += dt; if (this.hechos.has(RECUERDOS[i].id) && b.visible) { const f = b.material.uniforms.f; f.value -= dt * .7; if (f.value <= 0) b.visible = false; } });
    this.rec = Math.max(0, (this.rec || 0) - dt * .16); U.recuerdo.value += (Math.min(1, this.rec * 1.6) - U.recuerdo.value) * (1 - Math.exp(-dt * 5));
    if (this.dicho) { this.dicho[1] -= dt; if (this.dicho[1] <= 0) { this.dicho = null; this.ui.voz(''); } } else if (this.cola.length) { this.dicho = this.cola.shift(); this.ui.voz(this.dicho[0]); }
    const c = this.cerca(); this.ui.aviso(c >= 0 && J.libre ? `Tocar ${RECUERDOS[c].nombre}` : '');
    if (this.fase === 'juego' && J.bebe && !this.bebio) { this.bebio = true; this.decir('Agua. Me enfría… y me mantiene vivo.', 3.5); }
    if (this.fase === 'juego' && J.humor && !this.rec) J.humor = 'tranquilo';
    if (this.fase === 'salir') { U.blanco.value = Math.min(1, Math.max(0, (J.pos.z - 26.5) / 5)); if (J.pos.z > 31 && !this.fin) { this.fin = true; J.libre = false; this.alSalir?.(); } }
  }
  /** Primer minuto de vida: ojos que parpadean, la mano, y la camara que se aleja hasta quedar en tus manos. */
  #cine(dt) { const t = this.t, J = this.jug, r = J.rob, U = this.efe.mF.uniforms, c = J.cam, una = (k, f) => { if (t > k && !(this.ya ||= new Set()).has(k)) { this.ya.add(k); f(); } };
    U.negro.value = t < 1 ? 1 : Math.max(0, 1 - (t - 1) / 3); una(.6, () => this.son.despierta()); una(1.7, () => r.sentir('sorpresa')); una(1.95, () => r.sentir('apagado')); una(2.4, () => r.sentir('triste')); una(3.4, () => r.sentir('sorpresa')); una(3.6, () => this.decir('…', 1.6)); una(5.4, () => this.decir('¿Dónde estoy?', 3)); una(8.6, () => { this.decir('Todos están dormidos… menos yo.', 3.6); r.sentir('tranquilo'); J.auto = true; }); una(10.6, () => { J.auto = false; });
    const s = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, a = 2.75 - 1.1 * s(t / 7.5), k = s((t - 7.2) / 4.6), R = .72 + .75 * s((t - 3) / 5); const p = new THREE.Vector3(J.pos.x + Math.cos(a) * R, J.pos.y + 1.66 - .10 * s(t / 6), J.pos.z + Math.sin(a) * R), m = new THREE.Vector3(J.pos.x, J.pos.y + 1.70 - .10 * s(t / 8), J.pos.z);
    J.camara(dt, true); if (k > 0) { const gi = new THREE.Vector3().lerpVectors(p, J.camP, k); const hx = gi.x - J.pos.x, hz = gi.z - J.pos.z, d = Math.hypot(hx, hz), an = Math.atan2(p.z - J.pos.z, p.x - J.pos.x), bn = Math.atan2(J.camP.z - J.pos.z, J.camP.x - J.pos.x); let da = bn - an; while (da < 0) da += Math.PI * 2; const q = an + da * k, rr = R + (Math.hypot(J.camP.x - J.pos.x, J.camP.z - J.pos.z) - R) * k; gi.x = J.pos.x + Math.cos(q) * rr; gi.z = J.pos.z + Math.sin(q) * rr; c.position.copy(gi); m.lerp(J.mira, k * k); } else c.position.copy(p); c.lookAt(m);
    if (t > 11.9) { J.auto = false; this.fase = 'juego'; J.libre = true; this.objetivo(); this.ui.controles(); } }
  saltar() { if (this.fase === 'despertar' && this.t > 1) this.t = Math.max(this.t, 11.8); }
}
