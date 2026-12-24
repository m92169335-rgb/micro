// Visor de Claude: probar cada movimiento en tiempo real.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { cargarRobot } from './robot.js';

const MOV = [['quieto', 'Quieto'], ['caminar', 'Caminar'], ['correr', 'Correr'], ['agacharse', 'Agacharse'], ['sigilo', 'Sigilo'], ['punetazo', 'Puñetazo'], ['patada', 'Patada'], ['apuntar', 'Apuntar']];
const CARA = [['tranquilo', 'Tranquilo'], ['feliz', 'Feliz'], ['enojo', 'Enojo'], ['sorpresa', 'Sorpresa'], ['triste', 'Triste']];
const $ = s => document.querySelector(s), param = new URLSearchParams(location.search);

const r = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: false, powerPreference: 'high-performance' });
r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60); esc.background = new THREE.Color(0x070504); esc.fog = new THREE.Fog(0x070504, 7, 17);

// luz de estudio: paneles que se reflejan en la ceramica
{ const e = new THREE.Scene(); e.background = new THREE.Color(.012, .010, .009);
  const panel = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); e.add(m); };
  panel(-4, 5, 5, 3, 3, 0xffe3c2, 9); panel(5, 2.5, 3, 2, 4, 0x9fc4ff, 2.2); panel(3.5, 4, -5, 2.5, 3, 0xff8a30, 11); panel(-4.5, 3, -4, 1.5, 4, 0xffa050, 7); panel(0, 8, 0, 3, 3, 0xfff0dd, 1.6); panel(0, -1.5, 0, 14, 14, 0x6b3a14, .22);
  const p = new THREE.PMREMGenerator(r); esc.environment = p.fromScene(e, .02).texture; esc.environmentIntensity = .55; }
const luz = (c, k, x, y, z, sombra) => { const l = new THREE.SpotLight(c, k, 0, .5, .8, 2); l.position.set(x, y, z); l.target.position.set(0, .95, 0); esc.add(l, l.target); if (sombra) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0002; l.shadow.normalBias = .012; l.shadow.radius = 5; l.shadow.camera.near = 2; l.shadow.camera.far = 11; } return l; };
luz(0xffe2c0, 135, -2.8, 4.4, 4.2, true); luz(0xff8a3c, 105, 2.6, 3.2, -3.6, true); luz(0xffa45c, 60, -3.2, 2.4, -3); luz(0x9cc2ff, 22, 4, 1.8, 2.6);

// piso de placas de fabrica, dibujado aqui mismo
const placa = (tipo) => { const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = tipo ? '#7a7a7a' : '#2b2723'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) { const v = az(), a = az() * .07; g.fillStyle = tipo ? `rgba(${v > .5 ? '210,210,210' : '20,20,20'},${a * 2})` : `rgba(${v > .55 ? '120,95,70' : '0,0,0'},${a})`; g.beginPath(); g.ellipse(az() * n, az() * n, 4 + az() * 70, 2 + az() * 30, az() * 6, 0, 7); g.fill(); }
  for (let i = 0; i < 240; i++) { g.strokeStyle = tipo ? `rgba(230,230,230,${az() * .25})` : `rgba(190,160,130,${az() * .10})`; g.lineWidth = .6 + az(); g.beginPath(); const x = az() * n, y = az() * n, q = az() * 6; g.moveTo(x, y); g.lineTo(x + Math.cos(q) * 90 * az(), y + Math.sin(q) * 90 * az()); g.stroke(); }
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { g.strokeStyle = tipo ? '#fff' : '#050403'; g.lineWidth = 7; g.strokeRect(x * n / 2 + 1, y * n / 2 + 1, n / 2 - 2, n / 2 - 2); if (!tipo) { g.strokeStyle = 'rgba(150,120,90,.22)'; g.lineWidth = 2; g.strokeRect(x * n / 2 + 6, y * n / 2 + 6, n / 2 - 12, n / 2 - 12); } for (const [a, b] of [[34, 34], [478, 34], [34, 478], [478, 478]]) { g.fillStyle = tipo ? '#555' : '#0b0907'; g.beginPath(); g.arc(x * n / 2 + a, y * n / 2 + b, 9, 0, 7); g.fill(); g.fillStyle = tipo ? '#444' : '#51463a'; g.beginPath(); g.arc(x * n / 2 + a, y * n / 2 + b, 6, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); t.anisotropy = 8; if (!tipo) t.colorSpace = THREE.SRGBColorSpace; return t; };
const pc = placa(0), pr = placa(1), piso = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: pc, roughnessMap: pr, bumpMap: pr, bumpScale: -1, roughness: .85, metalness: .35 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; esc.add(piso);

const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(esc, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .16, .45, 1.15); comp.addPass(bloom); comp.addPass(new OutputPass());
const orb = { a: param.has('a') ? +param.get('a') : -.55, e: .06, d: 5.2, y: .95, ta: null }; if (orb.ta === null) orb.ta = orb.a; let te = orb.e, td = orb.d;
function medida() { const w = innerWidth, h = innerHeight; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); comp.setPixelRatio(r.getPixelRatio()); comp.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 34 : 28; cam.updateProjectionMatrix(); }
addEventListener('resize', medida); medida();

const dedos = new Map(); let sep = 0; const cv = r.domElement;
cv.addEventListener('pointerdown', e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } sep = 0; });
cv.addEventListener('pointermove', e => { const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 1) { orb.ta -= dx * .008; te = Math.min(1.1, Math.max(-.12, te + dy * .005)); } else { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep) td = Math.min(8, Math.max(1.5, td * sep / s)); sep = s; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { dedos.delete(e.pointerId); sep = 0; });
cv.addEventListener('wheel', e => { e.preventDefault(); td = Math.min(8, Math.max(1.5, td * Math.exp(e.deltaY * .001))); }, { passive: false });

let rob, vel = 0; const PUNO = new Set(['punetazo', 'patada', 'correr']);
function hacer(n) {
  const c = rob.clips[n], una = !c.ciclo && !c.queda; rob.hacer(n, { fundido: una ? .1 : .28, alTerminar: una ? () => hacer('quieto') : null });
  rob.manos(n === 'apuntar' ? 'arma' : PUNO.has(n) ? 'puno' : 'suelta', n === 'apuntar' ? 'suelta' : PUNO.has(n) ? 'puno' : 'suelta');
  document.querySelectorAll('#mov button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n));
}
function sentir(n) { rob.sentir(n); document.querySelectorAll('#cara button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n)); }
const boton = ([v, t], i) => { const b = document.createElement('button'); b.dataset.v = v; b.textContent = t; b.setAttribute('aria-pressed', i === 0); return b; };
MOV.forEach((m, i) => { const b = boton(m, i); b.onclick = () => hacer(m[0]); $('#mov').append(b); }); CARA.forEach((m, i) => { const b = boton(m, i); b.onclick = () => sentir(m[0]); $('#cara').append(b); });
addEventListener('keydown', e => { const i = +e.key - 1; if (rob && MOV[i]) hacer(MOV[i][0]); });

function paso(dt) {
  rob.actualizar(dt); const c = rob.clips[rob.actual]; vel += ((c.vel || 0) - vel) * (1 - Math.exp(-dt * 9)); const o = (pc.offset.y + vel * dt / 3) % 1; pc.offset.y = pr.offset.y = o;
  const k = 1 - Math.exp(-dt * 10); orb.a += (orb.ta - orb.a) * k; orb.e += (te - orb.e) * k; orb.d += (td - orb.d) * k; const y = orb.d < 3.4 ? 1.46 - (orb.d - 1.5) * .347 : cam.aspect < .7 ? .62 : .80;
  cam.position.set(Math.sin(orb.a) * Math.cos(orb.e) * orb.d, y + Math.sin(orb.e) * orb.d + .12, Math.cos(orb.a) * Math.cos(orb.e) * orb.d); cam.position.y = Math.max(cam.position.y, .12); cam.lookAt(0, y, 0); r.info.reset(); comp.render(dt);
}
try {
  const emb = globalThis.KUWON_DATOS; rob = await cargarRobot(emb ? await emb() : { glb: 'modelos/robot.glb', mov: 'modelos/movimientos.json' }); esc.add(rob.raiz); hacer('quieto'); document.body.classList.add('listo');
  globalThis.kuwon = { rob, hacer, sentir, paso, orb, info: r.info, zoom: d => { td = orb.d = d; } };
  if (!param.has('manual')) { let ant = performance.now(); r.setAnimationLoop(t => { const dt = Math.min((t - ant) / 1000, .05); ant = t; paso(Math.max(dt, 0)); }); }
} catch (e) { $('#carga').textContent = 'No se pudo cargar el robot. Recarga la página.'; console.error(e); }
