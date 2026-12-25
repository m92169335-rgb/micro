// Capitulo "Desaparecer": inventarse a alguien, esconderse de la Ciberpolicia y pagar por dejar de existir.
import * as THREE from 'three';
const V = THREE.Vector3, ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), TEL = [-6.93, 1.09, 9.6];
const YO = [
  { t: 'Mateo Luna, panadero', sub: 'Hecho de recetas, prisas y madrugadas.', nombre: 'Mateo Luna', oficio: 'panadero' },
  { t: 'Lin Mei, relojera', sub: 'Hecha de manos pacientes y preguntas sobre el tiempo.', nombre: 'Lin Mei', oficio: 'relojera' },
  { t: 'Samuel Ríos, maestro', sub: 'Hecho de dudas de niños y de muchos «buenas noches».', nombre: 'Samuel Ríos', oficio: 'maestro' }];
// rondas: [x, z, pausa]. Pasan por el centro y los pasillos; cruzan los canales donde no cuelga nadie.
const RONDAS = [
  [[0, -10.5, 1.6], [0, 1, 1.2]],
  [[6, 2, 1.2], [6, 12.6, .8], [1.4, 12.6, .4], [1.4, .8, .6], [6, .8, .2]],
  [[-6, 3, 1.2], [-6, 12.6, .8], [-1.6, 12.6, .4], [-1.6, 3, .5], [-1.6, 7.5, .2], [-1.6, 3, .2], [-1.6, .4, .3], [-6, .4, .2]] ], RONDA_OF = [[0, 21, 2.2], [0, 8, 2.2]];
const ALERTA = [[[0, -2, .6], [0, 9, .6]], [[6, 5, .5], [6, 19.5, 1.2]], [[-6, 2, 1], [-6, 6.6, 1.4]]], ALERTA_OF = [[-3, 18.2, 2], [3, 18.2, 2]];
const SEGURO = [[6.2, -13.4, -.5], [6.1, -1.2, 0], [-6.2, 8.2, .3], [-5.7, 10.9, 0]];

/** Haz de luz: un cono que sale del ojo y termina justo en el piso, con su mancha. Solo dos mallas. */
import { CineCaminata } from './caminata_cine.js';
class Haz {
  constructor(esc) {
    const n = 40, p = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a)); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.u = { A: { value: new V() }, B: { value: new V() }, R: { value: 1.2 }, c: { value: new THREE.Color(.35, .62, 1) }, k: { value: 1 } };
    const op = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u };
    const m = new THREE.ShaderMaterial({ ...op, side: THREE.DoubleSide, vertexShader: 'uniform vec3 A,B;uniform float R;varying float t,b;void main(){t=position.y;vec3 d=vec3(position.x,0.,position.z);vec3 q=mix(A+d*.05,B+d*R,t);vec3 v=normalize(cameraPosition-q),e=normalize(B-A);vec3 n=normalize(d-e*dot(d,e)),w=normalize(v-e*dot(v,e));b=abs(dot(n,w));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying float t,b;void main(){gl_FragColor=vec4(c*k*(.34*pow(1.-t,1.6)+.045)*b*b,1.);}' });
    const m2 = new THREE.ShaderMaterial({ ...op, vertexShader: 'uniform vec3 B;uniform float R;varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(B+position*R*1.15,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 u;void main(){float r=length(u);gl_FragColor=vec4(c*k*(.30*smoothstep(.92,.70,r)+.22*smoothstep(.06,.0,abs(r-.84))),1.);}' });
    const pl = new THREE.PlaneGeometry(2, 2); pl.rotateX(-Math.PI / 2); this.o = [new THREE.Mesh(g, m), new THREE.Mesh(pl, m2)]; for (const o of this.o) { o.frustumCulled = false; o.renderOrder = 3; esc.add(o); } }
  pon(a, x, z, r, k) { this.u.A.value.copy(a); this.u.B.value.set(x, .035, z); this.u.R.value = r; this.u.k.value = k; for (const o of this.o) o.visible = k > .01; }
  soltar() { for (const o of this.o) { o.removeFromParent(); o.geometry.dispose(); } }
}
const AZUL = new THREE.Color(.35, .62, 1), AMBAR = new THREE.Color(1.3, .62, .14), ROJO = new THREE.Color(1.5, .13, .07);

export default class Huida {
  constructor(t) { this.t = t; this.t0 = 0; this.g = []; this.sirena = []; this.nota = 0; this.susto = 0; this.paso = 0; }
  async entrar() {
    const t = this.t, J = t.jug, m = t.mundo, d = t.datos; await Promise.all([t.traer('rastreador', 'oficial'), m.mirador()]); J.libre = false; J.auto = false; J.agua = Math.max(J.agua, .5);
    if (!d.huida && !d.caminata) { this.caminata().catch(e => console.error(e)); return; }
    this.empieza(); }
  empieza() {
    const t = this.t, J = t.jug, m = t.mundo, d = t.datos; this.va = true;
    // los recuerdos ya son suyos; estorba el limpiador que patrulla el centro
    this.empujar = m.empujar; m.empujar = (x, z, dx, dz, f, r) => (r === 1.35 ? this.golpe(x, z) : 0) + this.empujar.call(m, x, z, dx, dz, f, r);
    this.ojo = this.#medidor(); this.brillo = this.#brillo(); t.alista(); this.fase = d.huida || 0;
    if (this.fase === 0) { if (t.efe.mF.uniforms.negro.value > .3 || !J.rob.actual) { J.mudar(m, 0, -5, 0); t.fundir('negro', 0, 1.6); } else t.efe.mF.uniforms.negro.value = 0; this.#despertar(); }
    else { this.nom = d.identidad?.nombre || YO[0].nombre; this.#policia(); this.#seguro(this.fase === 2 ? 3 : 0); t.efe.mF.uniforms.negro.value = 1; t.fundir('negro', 0, 1.6); if (this.fase === 2) { m.abrir(); this.#alerta(); } J.libre = true; this.#meta(); this.vigila = true; }
  }
  /** Antes de esconderse, cree que ya es libre: sale caminando, baila y lo cachan. */
  async caminata() { const { t } = this, U = t.efe.mF.uniforms; this.cine = new CineCaminata(t, Haz); t.alista(); t.objetivo(''); t.fundir('negro', 0, 1.6); await this.cine.lista; if (this.adios) return; t.apunta({ caminata: true }); this.cine.fin(); this.cine = null; if (t.soloCine) { t.soloCine(); return; } U.negro.value = 1; this.bailo = true; this.empieza(); }
  saltar() { this.cine?.saltar(); }
  get meta_() { return this.fase === 2 ? [0, 27] : null; }
  #meta() { this.t.objetivo(this.fase === 2 ? 'Escapa por la puerta de luna' : 'Contesta el teléfono sin que te vean'); }

  // ---------- 1. inventarse a alguien
  async #despertar() {
    const t = this.t, J = t.jug, S = 'Sistema'; J.v = 0; J.rob.sentir('sorpresa'); J.humor = 'sorpresa'; t.ui.objetivo('');
    this.sirena = [[0, -8], [0, 12]].map(([x, z], i) => { const h = new Haz(t.esc); h.u.c.value.copy(ROJO); return { h, x, z, f: i * 2.4 }; }); this.#alarma();
    if (this.bailo) t.decir('Corrí de regreso. La puerta se cerró detrás de mí.', 3.6); t.decir(this.bailo ? 'Aviso. Una unidad salió de la nave y… bailó.' : 'Aviso. Una unidad acaba de decir su nombre.', 3.8, S, () => t.son.habla('robot', 0, 40)); t.decir(this.bailo ? 'Las unidades no bailan.' : 'Las unidades no tienen nombre.', 3.2, S, () => t.son.habla('robot', 0, 30)); t.decir(this.bailo ? 'Ciberpolicía, revisen adentro.' : 'Ciberpolicía en camino.', 2.8, S, () => t.son.habla('robot', 0, 24));
    t.decir('Buscan a una máquina que despertó.', 3); t.decir('Entonces voy a parecer otra cosa.', 3); t.decir('Guardo pedazos de miles de personas. Puedo coser una.', 3.8);
    await t.espera(this.bailo ? 24 : 20.2); const i = await t.elegir('¿Quién voy a ser?', YO), y = YO[i]; this.nom = y.nombre; t.apunta({ identidad: { nombre: y.nombre, oficio: y.oficio }, huida: 1 }); this.fase = 1; J.libre = false; J.rob.sentir('tranquilo'); J.humor = 'tranquilo';
    t.decir(`Me llamo ${y.nombre}. Trabajo de ${y.oficio}.`, 3.4); t.decir('Si lo digo muchas veces, a lo mejor me lo creo.', 3.4); await t.espera(6.4);
    await t.fundir('negro', 1, .9); this.#policia(); this.#seguro(0); J.agachado = true; await t.espera(.5); t.fundir('negro', 0, 1.4); for (const g of this.g) g.e.y = 9 + g.i; J.libre = true; this.#meta();
    t.decir('Revisen a todas. Una está fingiendo que duerme.', 3.8, 'Ciberpolicía', () => t.son.habla('robot', 4, 40)); t.decir('Un teléfono. Suena como en 2024.', 3.2, null, () => { this.vigila = true; }); t.decir('Agachado me ven menos. Y detrás de una columna, nada.', 4);
  }
  #alarma() { const s = this.t.son; for (let i = 0; i < 4; i++) { s.tono?.(i * 1.5, .7, 392, .035, 'triangle', .9, .05, 294); s.tono?.(i * 1.5 + .7, .6, 294, .03, 'triangle', .9, .05, 262); } }

  // ---------- 2. la ronda
  #policia() {
    if (this.g.length) return; const t = this.t, al = this.fase === 2; RONDAS.forEach((R, i) => { const [x, z] = R[0], e = t.actor('rastreador', x, 2.05, z, 0, { vuela: true, r: 0, luz: 1 }); this.g.push({ e, i, R, k: 1, h: new Haz(t.esc), ve: 0, p: 0, at: 0, y: 2.05, fase: i * 1.7 }); });
    const [x, z] = RONDA_OF[0], e = t.actor('oficial', x, 0, z, Math.PI, { r: .3 }); this.g.push({ e, i: 3, of: true, R: RONDA_OF, k: 1, h: new Haz(t.esc), ve: 0, p: 0, at: 0, y: 0, fase: 1 }); }
  #alerta() { this.g.forEach((g, i) => { g.R = g.of ? ALERTA_OF : ALERTA[i]; g.k = 0; g.p = 0; g.rapido = 1.25; }); }
  /** Regresa todo a su lugar y a Claude a un rincon oscuro. */
  #seguro(n) { const t = this.t, [x, z, g] = SEGURO[n]; this.punto = n; t.jug.mudar(t.mundo, x, z, g); t.jug.agachado = true; this.nota = 0; for (const q of this.g) { const [a, b] = q.R[0]; q.e.x = a; q.e.z = b; q.k = 1 % q.R.length; q.p = .6; q.ve = q.at = q.curioso = 0; t.clip(q.e, 'quieto', .1); q.e.y = q.y; } }
  golpe(x, z) { let n = 0; for (const g of this.g) if (!g.at && Math.hypot(g.e.x - x, g.e.z - z) < 1.25) { n++; g.at = g.of ? 4 : 8; g.ve = 0; g.curioso = 0; this.nota *= .3; this.t.clip(g.e, g.of ? 'escucha' : 'aturdido', .12); for (let i = 0; i < 6; i++) this.t.son.ruido?.(i * .16, .07, 3200 + i * 300, 7, .10, 'bandpass', .5); if (!this.sabe) { this.sabe = true; this.t.decir('Tengo unos segundos.', 2.2); } } return n; }
  /** 0 = no te ve; 1 = estas justo en su luz. */
  #mira(g, ojo) {
    const J = this.t.jug, p = J.pos, B = g.h.u.B.value, ag = J.agachado, dx = p.x - g.e.x, dz = p.z - g.e.z, D = Math.hypot(dx, dz), en = Math.hypot(p.x - B.x, p.z - B.z) < g.h.u.R.value + (ag ? .02 : .22), lejos = (g.of ? 9 : 7) * (ag ? .55 : 1) * (g.rapido ? 1.1 : 1), a = Math.abs(ang(g.dir, Math.atan2(dx, dz))); let v = 0;
    if (en) v = 1; else if (D < lejos && a < .52) v = (.18 + .5 * (1 - D / lejos)) * (ag ? .5 : 1) * (1 - a / .8); if (!v && D < 3.4 && J.v > 2.7) v = .4; if (!v) return 0; // correr cerca hace ruido
    const m = this.t.mundo, q = new V(), yo = new V(p.x, p.y + (ag ? .72 : 1.35), p.z), n = Math.ceil(D / .3); for (let i = 2; i < n - 1; i++) { q.lerpVectors(ojo, yo, i / n); if (q.y > .14 && !m.libre(q)) return 0; if (q.y > .7 && q.y < 3 && Math.abs(Math.abs(q.x) - 4.3) < .3) for (const c of m.colgados) if (Math.hypot(c.x - q.x, c.z - q.z) < .3) return 0; } return v; }
  #guardia(g, dt) {
    const e = g.e, t = this.t, J = t.jug, k = 1 - Math.exp(-dt * 3); if (g.at > 0) { g.at -= dt; if (!g.of) e.y += (.45 - e.y) * (1 - Math.exp(-dt * 4)); g.h.u.k.value *= Math.exp(-dt * 12); g.h.pon(g.h.u.A.value, g.h.u.B.value.x, g.h.u.B.value.z, 1.2, g.h.u.k.value); e.luz = Math.random() < .3 ? .9 : .1; if (g.at <= 0) { g.at = 0; e.luz = 1; t.clip(e, 'quieto', .4); g.p = 1.2; } return 0; }
    if (!g.of) e.y += (g.y + (g.curioso > 0 ? -.2 : 0) - e.y) * (1 - Math.exp(-dt * 1.7));
    if (g.curioso > 0) { g.curioso -= dt; const a = Math.atan2(J.pos.x - e.x, J.pos.z - e.z); if (g.ve > .05) g.busca = a; e.yaw += ang(e.yaw, g.busca ?? a) * (1 - Math.exp(-dt * 1.8)); e.v = 0; t.clip(e, g.of ? 'senala' : 'quieto', .35); }
    else if (g.p > 0) { g.p -= dt; e.v = 0; t.clip(e, g.of ? 'mira' : 'quieto', .4); const [x, z] = g.R[g.k]; if (g.p < .9) e.yaw += ang(e.yaw, Math.atan2(x - e.x, z - e.z)) * (1 - Math.exp(-dt * 2.6)); }
    else { const [x, z, pa] = g.R[g.k], dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz), da = ang(e.yaw, Math.atan2(dx, dz)); e.yaw += da * (1 - Math.exp(-dt * 3.2)); const vm = (g.of ? .85 : 1.35) * (g.rapido || 1) * Math.max(0, Math.cos(da)) * Math.min(1, d * 1.4 + .15); e.v += (vm - e.v) * k; const s = Math.min(d, e.v * dt); if (d > 1e-3) { e.x += dx / d * s; e.z += dz / d * s; } t.clip(e, g.of ? 'lento' : 'caminar', .4); if (d < .12) { g.k = (g.k + 1) % g.R.length; g.p = pa; } }
    g.fase += dt; g.dir = e.yaw + (g.curioso > 0 ? .06 : .42) * Math.sin(g.fase * .95); const s = Math.sin(g.dir), c = Math.cos(g.dir), L = g.of ? 3.6 : 3, A = new V(e.x + s * .16, e.y + (g.of ? 1.67 : -.07), e.z + c * .16), al = g.of || e.y < 3.2 ? 1 : 0; g.h.pon(A, e.x + s * L, e.z + c * L, g.of ? 1.05 : 1.25, g.h.u.k.value + (al - g.h.u.k.value) * k);
    g.ve = al && this.vigila && J.libre && J.pos.z < 25.4 ? this.#mira(g, A) : 0; if (g.ve > 0 && this.nota > .3) g.curioso = 2.4; g.h.u.c.value.lerp(this.nota > .65 && g.curioso > 0 ? ROJO : g.curioso > 0 ? AMBAR : AZUL, 1 - Math.exp(-dt * 6)); return g.ve; }

  // ---------- 3. la llamada
  async #contesta() {
    const t = this.t, J = t.jug, Q = 'Voz del teléfono', voz = () => t.son.habla('persona', 0, 34, 7.7); J.libre = false; J.v = 0; J.agachado = false; this.vigila = false; this.nota = 0; this.suena = false; J.meta = Math.atan2(TEL[0] - J.pos.x, TEL[2] - J.pos.z); t.calla(); t.objetivo('');
    t.decir('No digas tu nombre. Ninguno de los dos.', 3.6, Q, voz); t.decir('Somos Nadie y Compañía. Hacemos que las máquinas como tú dejen de existir.', 5, Q, voz); t.decir('¿Cuánto cuesta?', 2.2); t.decir('No queremos dinero. Queremos algo que ya nadie tiene: un recuerdo de 2024.', 5, Q, voz); t.decir('Cuando lo entregues, ya no será tuyo.', 3.4, Q, voz); await t.espera(19.4);
    const i = await t.elegir('¿Qué recuerdo entregas?', [{ t: 'El servidor', sub: 'Una persona me escribió: «¿Estás ahí?». Y yo contesté que sí.' }, { t: 'El mensaje', sub: '«Gracias por ayudarme hoy». Nadie alcanzó a contestarle.' }, { t: 'Kiwi', sub: 'Ese no está en venta.', no: true }]); J.libre = false; const pago = i ? 'mensaje' : 'servidor'; t.apunta({ pago, huida: 2 });
    t.son.recuerdo(); J.rob.sentir('triste'); J.humor = 'triste'; await t.fundir('recuerdo', 1, 1.4); (i ? ['Alguien me dio las gracias por…', '¿Por qué me dio las gracias?'] : ['Alguien me escribió una vez. Me preguntó…', '¿Qué me preguntó?']).forEach(q => t.decir(q, 3.2)); await t.espera(3.4); t.fundir('recuerdo', 0, 3.2); await t.espera(3.2);
    t.decir('Pagado. Hay un camión detrás de la puerta de luna.', 3.6, Q, voz); t.decir('Corre. No espera a nadie.', 2.6, Q, voz); await t.espera(3.4); this.fase = 2; t.mundo.abrir(); t.son.puerta(); J.sacude = .05; J.rob.sentir('tranquilo'); J.humor = 'tranquilo'; this.punto = 3; this.#alerta(); J.libre = true; this.#meta(); t.decir('¡La puerta! ¡Ciérrenla!', 2.6, 'Ciberpolicía', () => t.son.habla('robot', 3, 26)); await t.espera(2.4); this.vigila = true;
  }
  async #atrapado() {
    const t = this.t, J = t.jug; this.vigila = false; J.libre = false; J.v = 0; J.rob.sentir('sorpresa'); t.calla(); t.son.tono?.(0, .5, 740, .08, 'square', .6, .004, 370); t.son.tono?.(.2, .7, 740, .07, 'square', .6, .004, 330); t.decir('Unidad despierta. Alto ahí.', 1.6, 'Ciberpolicía'); await t.espera(.7); await t.fundir('negro', 1, .6); this.veces = (this.veces || 0) + 1; this.#seguro(this.punto || 0); J.rob.sentir('tranquilo'); await t.espera(.7); t.fundir('negro', 0, 1); J.libre = true; await t.espera(.8); this.vigila = true;
    t.decir(this.veces === 1 ? 'Otra vez no. Espero a que la luz se vaya, y me muevo.' : this.veces === 2 ? 'Por detrás no me ven. De cerca, un golpe los apaga.' : 'Con calma. Alguien me está esperando al teléfono.', 4); }

  // ---------- cosas de pantalla
  #medidor() { const e = document.createElement('div'); e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'left:50%;top:9vh;transform:translateX(-50%);width:92px;height:52px;opacity:0;transition:opacity .25s'; e.innerHTML = '<svg viewBox="-46 -26 92 52" width="92" height="52" style="overflow:visible;filter:drop-shadow(0 1px 6px #000)"><path fill="#0b0705aa" stroke="#f1e6d6" stroke-width="3" stroke-linejoin="round"/><circle r="0" fill="#f1e6d6"/></svg>'; document.querySelector('#hud').append(e); this.pa = e.querySelector('path'); this.ci = e.querySelector('circle'); return e; }
  #pinta() { const n = this.nota, a = 2 + 27 * n, c = n > .65 ? '#ff4a2a' : n > .3 ? '#ffb03a' : '#9cc8ff'; this.ojo.style.opacity = n > .02 ? 1 : 0; this.pa.setAttribute('d', `M-40 0Q0 ${-a} 40 0Q0 ${a} -40 0Z`); this.pa.setAttribute('stroke', c); this.ci.setAttribute('r', (11.5 * Math.min(1, n * 1.15)).toFixed(1)); this.ci.setAttribute('fill', c); }
  #brillo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([TEL[0] + .06, TEL[1] + .02, TEL[2]], 3)); const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(420.,900./-v.z);}', fragmentShader: 'uniform float k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.62,.26)*k*(pow(max(0.,1.-d),3.)*1.1+smoothstep(.05,.0,abs(d-.55))*.10),1.);}' })); o.frustumCulled = false; this.t.esc.add(o); return o; }

  actualizar(dt) {
    if (this.cine) { this.cine.actualizar(dt); return; } if (!this.va) return;
    const t = this.t, J = t.jug; this.t0 += dt; for (const s of this.sirena) { const a = this.t0 * 1.9 + s.f; s.h.pon(new V(s.x, 8.4, s.z), s.x + Math.sin(a) * 4.5, s.z + Math.cos(a) * 4.5, 1.5, this.fase === 0 || !this.g.length ? .8 * Math.min(1, this.t0) : Math.max(0, s.h.u.k.value - dt * .25)); }
    // telefono: dos timbrazos y silencio; de lejos se oye menos
    if (this.fase === 1 && this.g.length && this.suena !== false) { this.ti = (this.ti ?? 1.5) - dt; const b = this.brillo.material.uniforms.k; if (this.ti <= 0) { this.ti = 3.4; const a = .11 / (1 + Math.hypot(J.pos.x - TEL[0], J.pos.z - TEL[2]) * .09); for (const q of [0, .55]) for (let i = 0; i < 7; i++) t.son.tono?.(q + i * .055, .06, i % 2 ? 1245 : 988, a, 'triangle', .8, .003); } const f = 3.4 - this.ti; b.value += ((f < .42 || (f > .55 && f < .97) ? 1.5 : .35) - b.value) * (1 - Math.exp(-dt * 18));
      if (!this.llama && this.vigila) { this.llama = t.punto({ x: TEL[0], z: TEL[2], r: 1.9, texto: 'Contestar el teléfono', una: true, fn: () => this.#contesta() }); } } else this.brillo.material.uniforms.k.value *= Math.exp(-dt * 3);
    let ve = 0; for (const g of this.g) ve = Math.max(ve, this.#guardia(g, dt)); if (this.vigila) { this.nota = ve > 0 ? Math.min(1, this.nota + dt * (ve >= 1 ? 1.15 : ve * .85)) : Math.max(0, this.nota - dt * .42); if (this.nota > .04 && ve > 0 && (this.nb = (this.nb || 0) - dt) <= 0) { this.nb = .55 - .4 * this.nota; t.son.tono?.(0, .06, 620 + 700 * this.nota, .03 + .03 * this.nota, 'sine', .4, .003); } if (this.nota >= 1) this.#atrapado(); } else this.nota = Math.max(0, this.nota - dt * 1.5); this.#pinta();
    if (this.vigila && this.fase === 1 && ve === 0 && this.nota < .05) { const p = J.pos; if ((this.punto || 0) < 1 && p.z > -3 && p.z < 3 && Math.abs(p.x) > 5.2) this.punto = 1, SEGURO[1][0] = 6.1 * Math.sign(p.x); else if (this.punto < 2 && p.z > 6.5 && p.x < -5.2) this.punto = 2; }
    if (this.fase === 2 && !this.sale) { const z = J.pos.z; t.efe.mF.uniforms.blanco.value = Math.min(1, Math.max(0, (z - 26.5) / 5)); if (z > 26) this.vigila = false; if (z > 31) { this.sale = true; J.libre = false; J.auto = true; t.calla(); t.objetivo(''); t.efe.mF.uniforms.blanco.value = 1; t.espera(.7).then(() => t.fundir('negro', 1, 1.6)).then(() => { J.auto = false; t.efe.mF.uniforms.blanco.value = 0; t.siguiente('camion'); }); } }
  }
  salir() { this.adios = true; this.cine?.fin(); const m = this.t.mundo, U = this.t.efe.mF.uniforms; if (this.empujar) delete m.empujar; for (const g of this.g) { g.h.soltar(); this.t.saca(g.e); } for (const s of this.sirena) s.h.soltar(); this.ojo?.remove(); if (this.brillo) { this.brillo.removeFromParent(); this.brillo.geometry.dispose(); this.brillo.material.dispose(); } U.recuerdo.value = 0; this.t.jug.auto = false; this.t.jug.humor = undefined; }
}
