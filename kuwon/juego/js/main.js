// KUWON · Capitulo 1: El despertar.
import * as THREE from 'three';
import { cargarRobot } from './robot.js';
import { cargarLuz, comun, iluminar, SombraSol } from './luz.js';
import { Mundo } from './mundo.js';
import { Efectos, CALIDAD } from './efectos.js';
import { Jugador } from './jugador.js';
import { Sonido } from './sonido.js';
import { Historia } from './historia.js';
import { Zona } from './zona.js';
import { aire, GLSL_EXT } from './cielo.js';
import { Lugares, NOMBRES } from './lugares.js';
import { Vida } from './vida.js';
import { Trama, CAPITULOS } from './trama.js';
import { Mando } from './mando.js';
import { Ritmo, tarjeta } from './ritmo.js';

const $ = s => document.querySelector(s), P = new URLSearchParams(location.search), B = 'modelos/', K = 'kuwon-cap1';
const guardado = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } }, guardar = d => { try { localStorage.setItem(K, JSON.stringify({ ...guardado(), ...d })); } catch { /* sin permiso para guardar */ } };
const lienzo = $('canvas'), r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false }); r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
// de cerca a lejos: lo tapado casi no cuesta
r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.object.userData.d ?? a.z) - (b.object.userData.d ?? b.z) || a.id - b.id);
let esc = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(52, 1, .08, 90), son = new Sonido();
const ui = {
  voz: t => { const e = $('#voz'); e.textContent = t; e.classList.toggle('ver', !!t); }, aviso: t => { if (t !== ui.a) { ui.a = t; $('#aviso span').textContent = t; $('#aviso').classList.toggle('ver', !!t); } }, objetivo: t => { $('#meta').textContent = t; $('#meta').classList.add('ver'); },
  controles: () => { $('#teclas').classList.add('ver'); setTimeout(() => $('#teclas').classList.remove('ver'), 14000); }, fin: () => { pausa = true; document.exitPointerLock?.(); document.body.classList.add('fin'); guardar({ terminado: true }); } };
const avance = v => { $('#barra i').style.width = Math.round(v * 100) + '%'; };
let efe, mundo, jug, his, sombra, rob, esconder = [], pausa = true, corriendo = false;

let ext = false, zona = null, vida = null, idZona = 'portada', lugares = null; const crudos = new Map();
/** Los materiales del robot cambian de receta de luz segun el mundo. */
function vestir(e) { rob.raiz.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; const m = o.material; if (!crudos.has(m)) crudos.set(m, m.onBeforeCompile); m.onBeforeCompile = crudos.get(m); iluminar(m, e ? { clave: 'robE', glsl: GLSL_EXT, base: aire } : { clave: 'rob' }); m.needsUpdate = true; o.receiveShadow = true; }); }
async function armar() {
  avance(.04); rob = await cargarRobot({ glb: B + 'robot.glb', mov: B + 'movimientos.json' }); efe = new Efectos(r, esc, cam); efe.calidad(P.get('q') || guardado().calidad || 'media'); jug = new Jugador(rob, { altura: () => 0, resolver: p => p, libre: () => true, enAgua: () => false, empujar: () => 0 }, cam, lienzo); jug.al.paso = (...a) => son.paso(...a); jug.al.aire = n => son.aire(n); jug.al.pega = n => { son.pega(n); mando?.golpe(n === 'patada' ? 70 : 40); }; jug.sens = guardado().sens ?? 1; son.vol = guardado().volumen ?? .8;
  vida = new Vida({ base: B, ui, son }); lugares = new Lugares(ui, guardado, guardar, id => ir(id), id => modo === 'libre' || (guardado().abiertos || ['fabrica']).includes(id));
  trama = new Trama({ jug, efe, son, ui, vida, cam, leer: guardado, guardar, irCapitulo: id => capitulo(id), get mundo() { return mundo; }, get zona() { return zona; }, get esc() { return esc; } }); vida.tapa = () => !!trama.cerca; const g = guardado(); if (P.get('zona')) await mudar(P.get('zona')); else await mudar('fabrica'); if (g.cap) { $('#continuar').hidden = false; $('#nuevo').classList.add('b'); } paso(1 / 60); avance(1); document.body.classList.add('listo');
}
async function fabrica() {
  if (!nave) { const env = await cargarLuz(r, B); nave = { esc: new THREE.Scene(), esconder: [] }; const e = nave.esc; e.background = new THREE.Color(.02, .012, .007); e.environment = env; avance(.2); const mu = nave.mundo = new Mundo(e); await mu.cargar(B, rob.cuerpo.material, v => avance(.2 + v * .6));
    const f = new THREE.SpotLight(new THREE.Color(1, .90, .76), 430, 30, THREE.MathUtils.degToRad(7), .5, 2); f.position.set(.8, 14.6, -1.6); f.target.position.set(0, 1.4, -5); f.castShadow = true; f.shadow.radius = 0; f.shadow.mapSize.set(2048, 2048); f.shadow.camera.near = 8; f.shadow.camera.far = 18; f.shadow.bias = -.0006; f.shadow.normalBias = .02; e.add(f, f.target);
    { const n = 1400, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(Math.random() - .5) * 25, Math.random() * 11, -16 + Math.random() * 41], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { reloj: comun.reloj }, vertexShader: 'uniform float reloj;varying float a;void main(){vec3 p=position;p.x+=sin(reloj*.11+position.z*3.)*.7;p.y+=sin(reloj*.09+position.x*5.)*.5;p.z+=cos(reloj*.07+position.y*4.)*.7;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(9./-v.z,1.,5.);a=smoothstep(.4,1.4,-v.z)*(.35+.65*fract(position.x*7.));}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.74,.46)*.55,a*.34*smoothstep(.5,.1,length(gl_PointCoord-.5)));}' }); const o = new THREE.Points(g, m); o.frustumCulled = false; e.add(o); nave.esconder.push(o); }
    nave.esconder.push(...mu.lejos, ...mu.piso); nave.sombra = new SombraSol(r); nave.nuevo = true; }
  return nave;
}
let nave = null, mando = null, trama = null, modo = 'historia';
const usar = () => trama.usar() || (his?.cerca() >= 0 ? his.usar() : vida.usar() || his?.usar());
/** Cambia de mundo: suelta el anterior para cuidar la memoria de la tarjeta. */
async function mudar(id) {
  trama.soltar(); vida.muda = false;   vida.soltar(); if (zona) { zona.soltar(); zona = null; } rob.raiz.removeFromParent(); jug.linterna.removeFromParent(); jug.linterna.target.removeFromParent(); ext = id !== 'fabrica'; vestir(ext); idZona = id; his = null;
  if (!ext) { const n = await fabrica(); esc = n.esc; mundo = n.mundo; esconder = n.esconder.slice(); sombra = n.sombra; cam.far = 90; cam.near = .08; efe.haz.value.w = 430; } else { esc = new THREE.Scene(); esc.background = null; const n = new Zona(r, esc); await n.cargar(B, id, avance); zona = n; mundo = zona; esconder = []; zona.densidad(efe.q); cam.near = .15; cam.far = zona.z.verFin || 9000; }
  efe.zona = zona; ritmo.reinicia(); efe.din = 1; esc.add(rob.raiz, jug.linterna, jug.linterna.target); efe.modo(ext, esc); medida(); r.setRenderTarget(null);
  if (!ext) { const n = nave; jug.mudar(mundo, 0, -5, 0); if (n.nuevo) { n.nuevo = false; sombra.hornear(esc, [rob.raiz, ...esconder.filter(o => o.isPoints)]); } his = n.his ||= new Historia({ esc, jug, mundo, son, efe, ui }); his.vuelve(); esconder.push(...his.brillos); his.alCompletar = () => { if (trama.cap === 'fabrica') capitulo('huida'); else his.abre(); }; his.alSalir = () => { jug.pos.z = 24; jug.libre = true; efe.mF.uniforms.blanco.value = 0; his.fin = false; mapa(); }; his.al = () => guardar({ hechos: [...his.hechos], pos: [jug.pos.x, jug.pos.z] }); }
  else { const [x, y, g, alt] = zona.z.nacer; jug.mudar(zona, x, -y, g * Math.PI / 180, alt ?? zona.terreno(x, -y) + 1.5); jug.al.usar = usar; jug.al.sed = () => ui.voz('Me falta agua.'); zona.cielo.entorno(new THREE.Vector3(jug.pos.x, jug.pos.y + 3, jug.pos.z)); efe.nivel = zona.z.agua ?? zona.z.espejo ?? 0; efe.refleja = zona.z.agua !== undefined; }
  vida.densidad = { baja: .5, media: .85, alta: 1.15 }[efe.q]; vida.cercaHi = { baja: 7, media: 13, alta: 20 }[efe.q]; await vida.entrar(id, esc, mundo, jug, ext); if (!ext) { esconder.push(vida.g); jug.al.usar = usar; }
  lugares.entrar(id, zona, modo === 'historia' && yendo); son.ambiente?.(id, zona?.z);
}
let viajando = false, yendo = null;
/** Lleva a un capitulo de la historia. Si el mundo ya esta cargado no hay pantalla de viaje: la escena sigue de corrido. */
async function capitulo(id) {
  if (viajando) return; viajando = true; const c = CAPITULOS.find(q => q.id === id), U = efe.mF.uniforms, mismo = idZona === c.zona && trama.cap && c.zona !== 'fabrica'; modo = 'historia'; yendo = id; jug.libre = false; jug.auto = false; const B_ = document.body.classList; B_.remove('mapa', 'pausa', 'fin'); B_.add('jugando');
  try { if (!mismo && !(c.zona === 'fabrica' && idZona === 'fabrica' && his)) { U.negro.value = 1; $('#aNombre').textContent = ''; $('#aTexto').textContent = ''; B_.add('viaje'); await mudar(c.zona); U.blanco.value = U.recuerdo.value = 0; } if (id === 'fabrica') { trama.soltar(); trama.cap = id; } else { if (his) his.fase = 'cedida'; await trama.entrar(id); } }
  catch (e) { console.error(e); viajando = false; yendo = null; pausa = true; B_.remove('viaje'); modo = 'historia'; mapa(); return; }
  const ab = new Set(guardado().abiertos || ['fabrica']); ab.add(c.zona); guardar({ cap: id, abiertos: [...ab] }); paso(1 / 60); viajando = false; yendo = null; B_.remove('viaje'); if (!mismo) entrar(); }
async function ir(id) { if (viajando) return; viajando = true; document.body.classList.remove('mapa', 'pausa', 'fin'); document.body.classList.add('viaje', 'jugando'); $('#aNombre').textContent = NOMBRES[id].nombre; $('#aTexto').textContent = NOMBRES[id].texto; await new Promise(f => setTimeout(f, 700)); jug.libre = false; try { await mudar(id); trama.cap = null; } catch (e) { console.error(e); $('#aTexto').textContent = 'No se pudo cargar este lugar. Abre el mapa y prueba otra vez.'; viajando = false; pausa = true; mapa(); document.body.classList.remove('viaje'); return; } if (ext) { jug.libre = true; efe.mF.uniforms.negro.value = 0; efe.mF.uniforms.blanco.value = 0; efe.mF.uniforms.recuerdo.value = 0; rob.sentir('tranquilo'); } else his.despertar(true); paso(1 / 60); viajando = false; document.body.classList.remove('viaje'); lugares.titulo(id); entrar(); }
function medida() { efe?.medida(innerWidth, innerHeight, devicePixelRatio); if (cam) { cam.fov = innerWidth < innerHeight ? 66 : 50; cam.updateProjectionMatrix(); } } addEventListener('resize', medida); addEventListener('pointerdown', () => { if (!pausa) son.c?.resume(); });
let reloj = 0; const dirC = new THREE.Vector3();
function paso(dt) {
  reloj += dt; r.info.reset(); jug.actualizar(dt); his?.actualizar(dt); trama?.actualizar(dt); mundo.actualizar(dt, reloj, cam); if (trama?.camara) { jug.camara(dt, true); trama.camara(cam, dt); } else if (his?.fase !== 'despertar') jug.camara(dt); cam.updateMatrixWorld(); vida.actualizar(dt, cam, zona?.cielo.hora); if (his?.fase === 'espera') portada(); $('#agua i').style.transform = `scaleY(${jug.agua.toFixed(3)})`; $('#agua').classList.toggle('poca', jug.agua < .15);
  if (!ext) { sombra.seguir(esc, rob.raiz, [mundo.grupo, vida.g, ...esconder.filter(o => o.isPoints)].filter(Boolean)); efe.dibujar(dt, esconder); return; }
  const c = zona.cielo; c.actualizar(dt); c.entorno(jug.pos); cam.updateMatrixWorld(); cam.getWorldDirection(dirC); const nada = [c.domo, zona.agua, zona.past, zona.gotas, zona.telon, vida.g, ...zona.sueltos].filter(Boolean); c.sombras(jug.pos, dirC, nada); efe.mF.uniforms.toneMappingExposure.value = c.exp * 1.18; efe.bloom.threshold = 5 / c.exp; if (!vida.hablando && !trama?.escena) lugares.actualizar(dt, jug, c.hora); efe.refleja = zona.aguaVista(cam); efe.dibujar(dt, [zona.agua, zona.past, zona.gotas, vida.g].filter(Boolean));
}
function portada() { const t = reloj * .05; cam.position.set(-1.1 + Math.sin(t) * .5, 1.5, 9.2 + Math.cos(t) * .5); cam.lookAt(.2, 1.9, -5); efe.mF.uniforms.negro.value = .25; }
async function empezar(seguir) {
  son.iniciar(); const g = guardado(); if (seguir && g.cap && g.cap !== 'fabrica') return capitulo(g.cap); if (idZona !== 'fabrica') { modo = 'historia'; await capitulo('fabrica'); }
  modo = 'historia'; trama.cap = 'fabrica'; document.body.classList.add('jugando'); if (seguir && g.hechos) { his.cargar(g.hechos); if (g.pos) { jug.pos.x = g.pos[0]; jug.pos.z = g.pos[1]; } } else guardar({ hechos: [], pos: null, cap: 'fabrica', trama: {} }); his.despertar(seguir || P.has('rapido')); entrar(); }
function entrar() { pausa = false; document.body.classList.remove('pausa'); son.c?.resume(); try { const x = lienzo.requestPointerLock?.(); x?.catch?.(() => { jug.arrastra = true; }); } catch { jug.arrastra = true; } }
function pausar() { if (pausa || !corriendo || document.body.classList.contains('fin')) return; pausa = true; jug.tecla = {}; document.body.classList.add('pausa'); document.exitPointerLock?.(); son.c?.suspend(); }
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { corriendo = true; jug.arrastra = false; } else if (corriendo && !pausa) pausar(); });
addEventListener('keydown', e => { if (viajando) return; if (!pausa && trama?.tecla(e.code)) { e.preventDefault(); return; } if (e.code === 'KeyM' && document.body.classList.contains('jugando') && his?.fase !== 'despertar') { if (document.body.classList.contains('mapa')) $('#cerrarMapa').click(); else mapa(); return; } if (document.body.classList.contains('mapa')) return; if (e.code === 'KeyP' || (e.code === 'Escape' && jug?.arrastra)) { corriendo = true; pausa ? entrar() : pausar(); } else if (document.body.classList.contains('jugando') && (e.code === 'Space' || e.code === 'Enter')) { his?.saltar(); trama?.escena?.saltar?.(); } }); lienzo.addEventListener('click', () => { if (!pausa && !document.pointerLockElement && !jug.arrastra && document.body.classList.contains('jugando')) entrar(); });
$('#nuevo').onclick = () => empezar(false); $('#continuar').onclick = () => empezar(true); $('#seguir').onclick = entrar; $('#otra').onclick = () => ir('prision'); $('#verMapa').onclick = () => { son.iniciar(); modo = 'libre'; mapa(); }; $('#verMapa2').onclick = () => mapa(); $('#cerrarMapa').onclick = () => { document.body.classList.remove('mapa'); if (document.body.classList.contains('jugando')) entrar(); };
$('#volver').onclick = () => { document.body.classList.remove('mapa'); capitulo(guardado().cap); };
function mapa() { $('#volver').hidden = !(guardado().cap && !guardado().terminado && document.body.classList.contains('jugando') && !trama.cap);  pausa = true; jug.tecla = {}; lugares.pintar(idZona); document.body.classList.remove('pausa'); document.body.classList.add('mapa'); document.exitPointerLock?.(); }
$('#calidad').onchange = e => { ritmo.reinicia(); efe.din = 1; aplicaCalidad(e.target.value); guardar({ calidad: e.target.value }); }; $('#volumen').oninput = e => { son.volumen(+e.target.value); guardar({ volumen: +e.target.value }); }; $('#sens').oninput = e => { jug.sens = +e.target.value; guardar({ sens: +e.target.value }); };
// la fluidez manda: primero ajusta la resolucion, luego lo lejano y al final la calidad
const aplicaCalidad = q => { efe.calidad(q); $('#calidad').value = q; if (vida) { vida.densidad = { baja: .5, media: .85, alta: 1.15 }[q]; vida.cercaHi = { baja: 7, media: 13, alta: 20 }[q]; } zona?.densidad(q); medida(); };
const ritmo = new Ritmo({ escala: k => { efe.din = k; medida(); }, detalle: d => zona?.densidad(efe.q, d), bajar: () => { if (guardado().calidad || efe.q === 'baja') return false; aplicaCalidad(efe.q === 'alta' ? 'media' : 'baja'); return true; } });
const gpu = tarjeta(r); $('#gpu').textContent = /intel|uhd|iris|basic|swift/i.test(gpu) && !/arc/i.test(gpu) ? `El juego está usando la tarjeta ${gpu}. Si tu computadora tiene otra más potente, elige Alto rendimiento para tu navegador en Windows: Configuración, Pantalla, Gráficos.` : `Tarjeta en uso: ${gpu}`;
let verFps = guardado().fps ?? true, fc = 0, ft = 0; const ponFps = v => { verFps = v; $('#fps').hidden = !v; $('#verFps').checked = v; }; ponFps(verFps); $('#verFps').onchange = e => { ponFps(e.target.checked); guardar({ fps: verFps }); };
function contar(ms) { fc++; ft += ms; if (ft < 500) return; if (verFps) $('#fps').textContent = `${Math.round(fc * 1000 / ft)} FPS · imagen ${Math.round(efe.din * 100)} %`; fc = ft = 0; }
// lo que el celular puede pedir: lo mismo que los botones de la pantalla
const ordenes = { continuar: () => $('#continuar').click(), nuevo: () => $('#nuevo').click(), seguir: () => entrar(), cerrar: () => $('#cerrarMapa').click(), volver: () => { if (!$('#volver').hidden) $('#volver').click(); }, saltar: () => { his?.saltar(); trama?.escena?.saltar?.(); }, pausa: () => { corriendo = true; pausar(); }, mapa: () => { son.iniciar(); if (!document.body.classList.contains('jugando')) modo = 'libre'; mapa(); } }, cuando = { continuar: 'inicio', nuevo: 'inicio', seguir: 'pausa', cerrar: 'mapa' };
const orden = n => { const c = document.body.classList; if (viajando || !c.contains('listo') || c.contains('fin') || (cuando[n] === 'inicio' && c.contains('jugando')) || (cuando[n] === 'inicio' && c.contains('mapa')) || (['pausa', 'mapa'].includes(cuando[n]) && !c.contains(cuando[n])) || (n === 'mapa' && (c.contains('mapa') || his?.fase === 'despertar'))) return; ordenes[n]?.(); };
armar().then(() => { mando = new Mando({ jug, orden, ir: id => { if (lugares.abierto(id)) ir(id); }, abierto: id => lugares.abierto(id), trama: () => trama, haySeguir: () => !$('#continuar').hidden, aviso: v => { const e = $('#celAviso'); e.textContent = v ? 'Celular conectado' : 'El celular se desconectó'; e.hidden = false; clearTimeout(mando.ta); mando.ta = setTimeout(() => { e.hidden = true; }, 3500); } }); $('#calidad').value = efe.q; $('#volumen').value = son.vol; $('#sens').value = jug.sens; globalThis.kuwon = { r, cam, rob, jug, efe, paso, empezar, ir, comun, aire, son, lugares, vida, ritmo, gpu, mando, trama, capitulo, get modo() { return modo; },  get esc() { return esc; }, get mundo() { return mundo; }, get his() { return his; }, get zona() { return zona; } };
  if (!P.has('manual')) { let a = performance.now(); r.setAnimationLoop(t => { const ms = t - a; a = t; if (document.body.classList.contains('pausa') || document.body.classList.contains('mapa') || viajando) { ritmo.salta = 30; return; } contar(ms); if (!document.hidden) ritmo.mide(ms); paso(Math.min(.05, Math.max(0, ms / 1000))); }); } }).catch(e => { console.error(e); $('#carga').textContent = 'No se pudo cargar. Recarga la página.'; });
