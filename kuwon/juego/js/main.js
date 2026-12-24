// KUWON · Capitulo 1: El despertar.
import * as THREE from 'three';
import { cargarRobot } from './robot.js';
import { cargarLuz, comun, iluminar, SombraSol } from './luz.js';
import { Mundo } from './mundo.js';
import { Efectos, CALIDAD } from './efectos.js';
import { Jugador } from './jugador.js';
import { Sonido } from './sonido.js';
import { Historia } from './historia.js';

const $ = s => document.querySelector(s), P = new URLSearchParams(location.search), B = 'modelos/', K = 'kuwon-cap1';
const guardado = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } }, guardar = d => { try { localStorage.setItem(K, JSON.stringify({ ...guardado(), ...d })); } catch { /* sin permiso para guardar */ } };
const lienzo = $('canvas'), r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false }); r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .08, 90), son = new Sonido(); esc.background = new THREE.Color(.02, .012, .007);
const ui = {
  voz: t => { const e = $('#voz'); e.textContent = t; e.classList.toggle('ver', !!t); }, aviso: t => { if (t !== ui.a) { ui.a = t; $('#aviso span').textContent = t; $('#aviso').classList.toggle('ver', !!t); } }, objetivo: t => { $('#meta').textContent = t; $('#meta').classList.add('ver'); },
  controles: () => { $('#teclas').classList.add('ver'); setTimeout(() => $('#teclas').classList.remove('ver'), 14000); }, fin: () => { document.exitPointerLock?.(); document.body.classList.add('fin'); guardar({ hechos: [], pos: null, terminado: true }); } };
const avance = v => { $('#barra i').style.width = Math.round(v * 100) + '%'; };
let efe, mundo, jug, his, sombra, rob, esconder = [], pausa = true, corriendo = false;

async function armar() {
  avance(.04); const [ro, env] = await Promise.all([cargarRobot({ glb: B + 'robot.glb', mov: B + 'movimientos.json' }), cargarLuz(r, B)]); rob = ro; esc.environment = env; avance(.2);
  rob.raiz.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) iluminar(o.material, { clave: 'rob' }); if (o.isMesh) o.receiveShadow = o.material.isMeshStandardMaterial; });
  mundo = new Mundo(esc); await mundo.cargar(B, rob.cuerpo.material, v => avance(.2 + v * .6)); esc.add(rob.raiz);
  const f = new THREE.SpotLight(new THREE.Color(1, .90, .76), 430, 30, THREE.MathUtils.degToRad(7), .5, 2); f.position.set(.8, 14.6, -1.6); f.target.position.set(0, 1.4, -5); f.castShadow = true; f.shadow.radius = 0; f.shadow.mapSize.set(2048, 2048); f.shadow.camera.near = 8; f.shadow.camera.far = 18; f.shadow.bias = -.0006; f.shadow.normalBias = .02; esc.add(f, f.target);
  jug = new Jugador(rob, mundo, cam, lienzo); esc.add(jug.linterna, jug.linterna.target);
  { const n = 1400, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(Math.random() - .5) * 25, Math.random() * 11, -16 + Math.random() * 41], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { reloj: comun.reloj }, vertexShader: 'uniform float reloj;varying float a;void main(){vec3 p=position;p.x+=sin(reloj*.11+position.z*3.)*.7;p.y+=sin(reloj*.09+position.x*5.)*.5;p.z+=cos(reloj*.07+position.y*4.)*.7;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(9./-v.z,1.,5.);a=smoothstep(.4,1.4,-v.z)*(.35+.65*fract(position.x*7.));}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.74,.46)*.55,a*.34*smoothstep(.5,.1,length(gl_PointCoord-.5)));}' }); const o = new THREE.Points(g, m); o.frustumCulled = false; esc.add(o); esconder.push(o); }
  esconder.push(...mundo.lejos, ...mundo.piso); efe = new Efectos(r, esc, cam); efe.haz.value.w = 430; efe.calidad(P.get('q') || guardado().calidad || 'media'); sombra = new SombraSol(r); r.compile(esc, cam); medida(); avance(.92);
  sombra.hornear(esc, [rob.raiz, ...esconder.filter(o => o.isPoints)]);
  son.vol = guardado().volumen ?? .8; his = new Historia({ esc, jug, mundo, son, efe, ui }); esconder.push(...his.brillos); jug.al.paso = (...a) => son.paso(...a); jug.al.aire = n => son.aire(n); jug.al.pega = n => son.pega(n); his.al = () => guardar({ hechos: [...his.hechos], pos: [jug.pos.x, jug.pos.z] }); jug.sens = guardado().sens ?? 1;
  const g = guardado(); if (g.hechos?.length) { $('#continuar').hidden = false; } paso(1 / 60); avance(1); document.body.classList.add('listo');
}
function medida() { efe?.medida(innerWidth, innerHeight, devicePixelRatio); if (cam) { cam.fov = innerWidth < innerHeight ? 66 : 50; cam.updateProjectionMatrix(); } } addEventListener('resize', medida);
let reloj = 0; function paso(dt) { reloj += dt; r.info.reset(); jug.actualizar(dt); his.actualizar(dt); mundo.actualizar(dt, reloj); if (his.fase !== 'despertar') jug.camara(dt); if (his.fase === 'espera') portada(); $('#agua i').style.transform = `scaleY(${jug.agua.toFixed(3)})`; $('#agua').classList.toggle('poca', jug.agua < .15); sombra.seguir(esc, rob.raiz, [mundo.grupo, ...esconder.filter(o => o.isPoints)]); efe.dibujar(dt, esconder); }
function portada() { const t = reloj * .05; cam.position.set(-1.1 + Math.sin(t) * .5, 1.5, 9.2 + Math.cos(t) * .5); cam.lookAt(.2, 1.9, -5); efe.mF.uniforms.negro.value = .25; }
function empezar(seguir) { son.iniciar(); document.body.classList.add('jugando'); const g = guardado(); if (seguir && g.hechos) { his.cargar(g.hechos); if (g.pos) { jug.pos.x = g.pos[0]; jug.pos.z = g.pos[1]; } } else guardar({ hechos: [], pos: null }); his.despertar(seguir || P.has('rapido')); entrar(); }
function entrar() { pausa = false; document.body.classList.remove('pausa'); son.c?.resume(); try { const x = lienzo.requestPointerLock?.(); x?.catch?.(() => { jug.arrastra = true; }); } catch { jug.arrastra = true; } }
function pausar() { if (pausa || !corriendo || document.body.classList.contains('fin')) return; pausa = true; jug.tecla = {}; document.body.classList.add('pausa'); document.exitPointerLock?.(); son.c?.suspend(); }
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { corriendo = true; jug.arrastra = false; } else if (corriendo && !pausa) pausar(); });
addEventListener('keydown', e => { if (e.code === 'KeyP' || (e.code === 'Escape' && jug?.arrastra)) { corriendo = true; pausa ? entrar() : pausar(); } else if (document.body.classList.contains('jugando') && (e.code === 'Space' || e.code === 'Enter')) his.saltar(); }); lienzo.addEventListener('click', () => { if (!pausa && !document.pointerLockElement && !jug.arrastra && document.body.classList.contains('jugando')) entrar(); });
$('#nuevo').onclick = () => empezar(false); $('#continuar').onclick = () => empezar(true); $('#seguir').onclick = entrar; $('#otra').onclick = () => location.reload();
$('#calidad').onchange = e => { efe.calidad(e.target.value); medida(); guardar({ calidad: e.target.value }); }; $('#volumen').oninput = e => { son.volumen(+e.target.value); guardar({ volumen: +e.target.value }); }; $('#sens').oninput = e => { jug.sens = +e.target.value; guardar({ sens: +e.target.value }); };
// si la computadora sufre, el juego baja la calidad solo
let lento = 0, cuadros = 0; function vigilar(ms) { if (++cuadros < 90 || document.hidden) return; lento = lento * .97 + ms * .03; if (lento > 34 && cuadros > 240 && efe.q !== 'baja' && !guardado().calidad) { efe.calidad(efe.q === 'alta' ? 'media' : 'baja'); $('#calidad').value = efe.q; cuadros = 0; lento = 0; medida(); } }
armar().then(() => { $('#calidad').value = efe.q; $('#volumen').value = son.vol; $('#sens').value = jug.sens; globalThis.kuwon = { r, esc, cam, rob, mundo, jug, his, efe, paso, empezar, comun, son };
  if (!P.has('manual')) { let a = performance.now(); r.setAnimationLoop(t => { const ms = t - a; a = t; if (document.body.classList.contains('pausa')) return; vigilar(ms); paso(Math.min(.05, Math.max(0, ms / 1000))); }); } }).catch(e => { console.error(e); $('#carga').textContent = 'No se pudo cargar. Recarga la página.'; });
