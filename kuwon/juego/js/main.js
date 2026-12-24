// KUWON · Capitulo 1: El despertar.
import * as THREE from 'three';
import { cargarRobot } from './robot.js';
import { cargarLuz, comun, iluminar, SombraSol } from './luz.js';
import { Mundo } from './mundo.js';
import { Efectos, CALIDAD } from './efectos.js';
import { Jugador } from './jugador.js';
import { Sonido } from './sonido.js';
import { Historia, RECUERDOS } from './historia.js';
import { Zona } from './zona.js';
import { aire, GLSL_EXT } from './cielo.js';
import { Lugares, NOMBRES } from './lugares.js';
import { Vida } from './vida.js';
import { Trama, CAPITULOS } from './trama.js';
import { Partida } from './partida.js';
import { Mando } from './mando.js';
import { Ritmo, tarjeta } from './ritmo.js';
import { MiMusica, panel } from './mimusica.js';
import { Entrada } from './entrada.js';
import { Peligro } from './peligro.js';
import { Nidos } from './nidos.js';
import { Recuerdos } from './recuerdos.js';
import { Guia } from './guia.js';
import { Encargos } from './encargos.js';
import { Locales } from './locales.js';
import { Vehiculos } from './vehiculos.js';
import { cargarObjetos } from './objetos.js';
import { Interfaz, retrato } from './interfaz.js';

const $ = s => document.querySelector(s);
const P = new URLSearchParams(location.search);
const B = 'modelos/';
const K = 'kuwon-cap1';
const partida = new Partida(K, {
  getItem: k => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
});
const guardado = () => partida.leer();
const guardar = d => partida.guardar(d);
const lienzo = $('canvas');
const r = new THREE.WebGLRenderer({
  canvas: lienzo,
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false,
});
r.toneMapping = THREE.NoToneMapping;
r.info.autoReset = false;
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
// de cerca a lejos: lo tapado casi no cuesta
r.setOpaqueSort(
  (a, b) =>
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    (a.object.userData.d ?? a.z) - (b.object.userData.d ?? b.z) ||
    a.id - b.id,
);
let esc = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(52, 1, 0.08, 90);
const son = new Sonido();
const mia = new MiMusica(son);
const mia2 = new MiMusica(son, 'caminata');
const ui = {
  logro(t) {
    const e = $('#logro');
    e.textContent = t;
    e.classList.remove('ver');
    void e.offsetWidth;
    e.classList.add('ver');
    clearTimeout(this.tl);
    this.tl = setTimeout(() => e.classList.remove('ver'), 2600);
  },
  voz: t => {
    const e = $('#voz');
    e.textContent = t;
    e.classList.toggle('ver', !!t);
  },
  aviso: t => {
    if (t !== ui.a) {
      ui.a = t;
      $('#aviso span').textContent = t;
      $('#aviso').classList.toggle('ver', !!t);
    }
  },
  objetivo: t => {
    const e = $('#meta');
    if (e.textContent !== t) {
      e.textContent = t;
      ui.muestraMeta();
    }
  },
  /** La meta sale un momento y se va; la tecla del agua la trae de vuelta. */
  muestraMeta() {
    const e = $('#meta');
    e.classList.toggle('ver', !!e.textContent);
    clearTimeout(this.tm);
    this.tm = setTimeout(() => e.classList.remove('ver'), 9000);
  },
  controles: () => {
    $('#teclas').classList.add('ver');
    setTimeout(() => $('#teclas').classList.remove('ver'), 14000);
  },
  fin: (h, p, b) => {
    if (h) {
      $('#final h2').textContent = h;
      $('#final p').textContent = p;
      $('#otra').textContent = b;
    }
    pausa = true;
    document.exitPointerLock?.();
    document.body.classList.add('fin');
    guardar({ terminado: true });
  },
};
const avance = v => {
  $('#barra i').style.width = Math.round(v * 100) + '%';
};
let peligro = null;
let enMano = {};
let entrada = null;
let efe;
let mundo;
let jug;
let his;
let sombra;
let rob;
let esconder = [];
let pausa = true;
let corriendo = false;

let ext = false;
let zona = null;
let vida = null;
let idZona = 'portada';
let lugares = null;
const crudos = new Map();
/** Los materiales del robot cambian de receta de luz segun el mundo. */
function vestir(e) {
  rob.raiz.traverse(o => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial) {
      return;
    }
    const m = o.material;
    if (!crudos.has(m)) {
      crudos.set(m, m.onBeforeCompile);
    }
    m.onBeforeCompile = crudos.get(m);
    iluminar(m, e ? { clave: 'robE', glsl: GLSL_EXT, base: aire } : { clave: 'rob' });
    m.needsUpdate = true;
    o.receiveShadow = true;
  });
}
async function armar() {
  avance(0.04);
  rob = await cargarRobot({ glb: B + 'robot.glb', mov: B + 'movimientos.json' });
  efe = new Efectos(r, esc, cam);
  efe.calidad(P.get('q') || guardado().calidad || 'media');
  jug = new Jugador(
    rob,
    { altura: () => 0, resolver: p => p, libre: () => true, enAgua: () => false, empujar: () => 0 },
    cam,
  );
  entrada = new Entrada(
    jug,
    lienzo,
    { orden: n => orden(n), pantalla: a => botonMenu(a) },
    guardado().teclas,
  );
  jug.al.paso = (...a) => son.paso(...a);
  jug.al.aire = n => son.aire(n);
  jug.al.pega = n => {
    son.pega(n);
    mando?.golpe(n === 'patada' ? 70 : 40);
  };
  for (const [a, n] of Object.entries({
    salta: 'salta',
    rueda: 'rueda',
    trepa: 'trepa',
    chapuzon: 'agua',
    brazada: 'brazada',
    peldano: 'peldano',
    repara: 'repara',
    bloqueo: 'bloqueo',
    justo: 'justo',
    vacia: 'vacia',
    quema: 'quema',
    pasa: 'arma',
  })) {
    jug.al[a] = () => son.cuerpo(n);
  }
  jug.al.arma = (a, callado) => {
    for (const k in enMano) {
      enMano[k].visible = k === a;
    }
    if (!callado) {
      son.cuerpo('arma');
      ui.logro({ manos: 'Manos', cuchilla: 'Cuchilla', pistola: 'Pistola' }[a]);
    }
  };
  jug.al.singrapas = () => ui.voz('No tengo grapas para repararme.');
  jug.al.aterriza = h => son.cuerpo('cae', h);
  jug.al.herida = () => {
    son.cuerpo('herida');
    mando?.golpe(120);
    entrada.vibra(180, 0.9);
  };
  jug.sens = guardado().sens ?? 1;
  son.vol = guardado().volumen ?? 0.8;
  vida = new Vida({ base: B, ui, son });
  vida.trama = () => trama;
  lugares = new Lugares(
    ui,
    guardado,
    guardar,
    id => ir(id),
    id => modo === 'libre' || (guardado().abiertos || ['fabrica']).includes(id),
  );
  peligro = new Peligro({
    jug,
    vida,
    son,
    efe,
    ui,
    cam,
    get mundo() {
      return mundo;
    },
    get esc() {
      return esc;
    },
  });
  peligro.toma = n => bolsa(n);
  jug.grapas = guardado().grapas ?? 1;
  for (const k of guardado().armas || []) {
    jug.armas[k] = true;
  }
  jug.balas = guardado().balas ?? 0;
  cargarObjetos(B, rob)
    .then(o => {
      enMano = o;
      o.recuerdo.removeFromParent();
      recs = new Recuerdos({
        jug,
        son,
        ui,
        peligro,
        leer: guardado,
        guardar,
        trama: () => trama,
        modelo: o.recuerdo,
        sitio: (w, x, z) => nidos.sitio(w, x, z),
      });
      if (ext && zona) {
        recs.entrar(idZona, zona, esc);
      }
      jug.al.arma?.(jug.arma, true);
    })
    .catch(e => console.error(e));
  locales = new Locales({
    jug,
    vida,
    son,
    ui,
    rob,
    efe,
    leer: guardado,
    guardar,
    trama: () => trama,
    hora: h => {
      if (zona) {
        zona.cielo.hora = h;
      }
    },
  });
  nidos = new Nidos({
    jug,
    vida,
    peligro,
    leer: guardado,
    guardar,
    trama: () => trama,
    locales: () => locales,
  });
  encargos = new Encargos({
    jug,
    vida,
    son,
    ui,
    cam,
    peligro,
    leer: guardado,
    guardar,
    trama: () => trama,
    vehic: () => vehic,
    locales: () => locales,
  });
  vehic = new Vehiculos({ jug, vida, son, ui, trama: () => trama });
  trama = new Trama({
    peligro,
    bolsa,
    jug,
    efe,
    son,
    ui,
    vida,
    cam,
    leer: guardado,
    guardar,
    irCapitulo: id => capitulo(id),
    get mundo() {
      return mundo;
    },
    get zona() {
      return zona;
    },
    get esc() {
      return esc;
    },
    get vehic() {
      return vehic;
    },
    get nidos() {
      return nidos;
    },
    get encargos() {
      return encargos;
    },
    mia,
    mia2,
  });
  inter = new Interfaz({ jug, vida, trama: () => trama, cerca: loCerca });
  vida.tapa = () =>
    !!vehic?.act ||
    !!trama.cerca ||
    !!locales?.cerca ||
    !!locales?.ocupado ||
    !!encargos?.cerca ||
    !!encargos?.ocupado ||
    (!!trama.escena && !!(trama.dicho || trama.menu));
  const g = guardado();
  if (P.get('zona')) {
    await mudar(P.get('zona'));
  } else {
    await mudar('fabrica');
  }
  if (g.cap) {
    $('#continuar').hidden = false;
    $('#nuevo').classList.add('b');
  }
  paso(1 / 60);
  avance(1);
  document.body.classList.add('listo');
}
async function fabrica() {
  if (!nave) {
    const env = await cargarLuz(r, B);
    nave = { esc: new THREE.Scene(), esconder: [] };
    const e = nave.esc;
    e.background = new THREE.Color(0.02, 0.012, 0.007);
    e.environment = env;
    avance(0.2);
    const mu = (nave.mundo = new Mundo(e));
    await mu.cargar(B, rob.cuerpo.material, v => avance(0.2 + v * 0.6));
    const f = new THREE.SpotLight(
      new THREE.Color(1, 0.9, 0.76),
      430,
      30,
      THREE.MathUtils.degToRad(7),
      0.5,
      2,
    );
    f.position.set(0.8, 14.6, -1.6);
    f.target.position.set(0, 1.4, -5);
    f.castShadow = true;
    f.shadow.radius = 0;
    f.shadow.mapSize.set(2048, 2048);
    f.shadow.camera.near = 8;
    f.shadow.camera.far = 18;
    f.shadow.bias = -0.0006;
    f.shadow.normalBias = 0.02;
    e.add(f, f.target);
    {
      const n = 1400;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        a.set([(Math.random() - 0.5) * 25, Math.random() * 11, -16 + Math.random() * 41], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { reloj: comun.reloj },
        vertexShader:
          'uniform float reloj;varying float a;void main(){vec3 p=position;p.x+=sin(reloj*.11+position.z*3.)*.7;p.y+=sin(reloj*.09+position.x*5.)*.5;p.z+=cos(reloj*.07+position.y*4.)*.7;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(9./-v.z,1.,5.);a=smoothstep(.4,1.4,-v.z)*(.35+.65*fract(position.x*7.));}',
        fragmentShader:
          'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.74,.46)*.55,a*.34*smoothstep(.5,.1,length(gl_PointCoord-.5)));}',
      });
      const o = new THREE.Points(g, m);
      o.frustumCulled = false;
      e.add(o);
      nave.esconder.push(o);
    }
    nave.esconder.push(...mu.lejos, ...mu.piso);
    nave.sombra = new SombraSol(r);
    nave.nuevo = true;
  }
  return nave;
}
const NADO = new Set(['kirguistan', 'canones', 'africa', 'archipielago']);
let vehic = null;
let locales = null;
let encargos = null;
let nidos = null;
let recs = null;
let nave = null;
let mando = null;
let trama = null;
let modo = 'historia';
const usar = () =>
  (vehic?.act && vehic.usar()) ||
  trama.usar() ||
  recs?.usar() ||
  locales?.usar() ||
  encargos?.usar() ||
  (his?.cerca() >= 0 ? his.usar() : vehic?.usar() || vida.usar() || his?.usar());
/** Cambia de mundo: suelta el anterior para cuidar la memoria de la tarjeta. */
async function mudar(id) {
  recs?.soltar();
  nidos.soltar();
  encargos.soltar();
  locales.soltar();
  vehic.soltar();
  trama.soltar();
  peligro.limpia();
  vida.muda = false;
  vida.soltar();
  if (zona) {
    zona.soltar();
    zona = null;
  }
  rob.raiz.removeFromParent();
  jug.linterna.removeFromParent();
  jug.linterna.target.removeFromParent();
  ext = id !== 'fabrica';
  vestir(ext);
  idZona = id;
  his = null;
  if (!ext) {
    const n = await fabrica();
    esc = n.esc;
    mundo = n.mundo;
    esconder = n.esconder.slice();
    sombra = n.sombra;
    cam.far = 90;
    cam.near = 0.08;
    efe.haz.value.w = 430;
  } else {
    esc = new THREE.Scene();
    esc.background = null;
    const n = new Zona(r, esc);
    await n.cargar(B, id, avance);
    zona = n;
    n.z.nado = NADO.has(id);
    mundo = zona;
    esconder = [];
    zona.densidad(efe.q);
    cam.near = 0.15;
    cam.far = zona.z.verFin || 9000;
  }
  efe.zona = zona;
  ritmo.reinicia();
  efe.din = 1;
  esc.add(rob.raiz, jug.linterna, jug.linterna.target);
  efe.modo(ext, esc);
  medida();
  r.setRenderTarget(null);
  if (!ext) {
    const n = nave;
    jug.mudar(mundo, 0, -5, 0);
    if (n.nuevo) {
      n.nuevo = false;
      sombra.hornear(esc, [rob.raiz, ...esconder.filter(o => o.isPoints)]);
    }
    his = n.his ||= new Historia({ esc, jug, mundo, son, efe, ui });
    his.vuelve();
    esconder.push(...his.brillos);
    his.alCompletar = () => {
      const g = guardado();
      if (trama.cap === 'fabrica' || (!g.terminado && (!g.cap || g.cap === 'fabrica'))) {
        capitulo('huida');
      } else {
        his.abre();
      }
    };
    his.alSalir = () => {
      jug.pos.z = 24;
      jug.libre = true;
      efe.mF.uniforms.blanco.value = 0;
      his.fin = false;
      const g = guardado();
      if (!g.terminado && g.cap && g.cap !== 'fabrica') {
        capitulo(g.cap);
      } else {
        mapa();
      }
    };
    his.al = () => guardar({ hechos: [...his.hechos], pos: [jug.pos.x, jug.pos.z] });
  } else {
    const [x, y, g, alt] = zona.z.nacer;
    jug.mudar(zona, x, -y, (g * Math.PI) / 180, alt ?? zona.terreno(x, -y) + 1.5);
    jug.al.usar = usar;
    jug.al.sed = () => ui.voz('Me falta agua.');
    zona.cielo.entorno(new THREE.Vector3(jug.pos.x, jug.pos.y + 3, jug.pos.z));
    efe.nivel = zona.z.agua ?? zona.z.espejo ?? 0;
    efe.refleja = zona.z.agua !== undefined;
  }
  vida.densidad = { baja: 0.5, media: 0.85, alta: 1.15 }[efe.q];
  vida.cercaHi = { baja: 7, media: 13, alta: 20 }[efe.q];
  await vida.entrar(id, esc, mundo, jug, ext);
  await vehic.entrar(id, mundo, ext);
  await locales.entrar(id, zona, esc);
  await encargos.entrar(id, zona, esc);
  await nidos.entrar(id, zona);
  recs?.entrar(id, zona, esc);
  if (!ext) {
    esconder.push(vida.g);
    jug.al.usar = usar;
  }
  lugares.entrar(id, zona, modo === 'historia' && yendo);
  son.ambiente?.(id, zona?.z);
  inter?.hilo.corta();
  if (inter) {
    esc.add(inter.hilo.m);
    inter.hilo.m.visible = true;
  }
  await calienta();
  if (zona) {
    jug.camara?.(1 / 60, true);
    zona.tl = 0;
  }
}
/** Todo se prepara detras de la pantalla de carga: asi no hay tirones la primera vez que ves algo. */
async function calienta() {
  const T = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
  const v = [];
  const mira = o => {
    if (o === zona?.tapados.g) {
      return;
    }
    if (o.isMesh || o.isPoints || o.isLine) {
      v.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    }
    o.children.forEach(mira);
  };
  try {
    cam.updateMatrixWorld();
    r.setRenderTarget(T);
    const listo = r.extensions.has('KHR_parallel_shader_compile')
      ? r.compileAsync(esc, cam)
      : r.compile(esc, cam);
    r.setRenderTarget(null);
    await Promise.race([listo, new Promise(f => setTimeout(f, 9000))]);
    mira(esc);
    r.setRenderTarget(T);
    r.render(esc, cam);
  } catch (e) {
    console.warn('calentar', e);
  } finally {
    for (const [o, a, b] of v) {
      o.visible = a;
      o.frustumCulled = b;
    }
    r.setRenderTarget(null);
    T.dispose();
  }
}
let viajando = false;
let yendo = null;
/** Lleva a un capitulo de la historia. Si el mundo ya esta cargado no hay pantalla de viaje: la escena sigue de corrido. */
async function capitulo(id) {
  if (viajando) {
    return;
  }
  viajando = true;
  const c = CAPITULOS.find(q => q.id === id);
  const U = efe.mF.uniforms;
  const mismo = idZona === c.zona && trama.cap && c.zona !== 'fabrica';
  modo = 'historia';
  yendo = id;
  jug.libre = false;
  jug.auto = false;
  const B_ = document.body.classList;
  B_.remove('mapa', 'pausa', 'fin');
  B_.add('jugando');
  try {
    if (!mismo && !(c.zona === 'fabrica' && idZona === 'fabrica' && his)) {
      U.negro.value = 1;
      const N = trama.datos.humano?.nombre || 'Mi amigo';
      $('#aNombre').textContent = c.titulo;
      $('#aTexto').textContent = (c.puente || '').replaceAll('{N}', N);
      $('#aCap').textContent = `Capítulo ${CAPITULOS.indexOf(c) + 1} de ${CAPITULOS.length}`;
      B_.add('viaje');
      const lee =
        P.has('manual') || !c.puente ? null : new Promise(f => setTimeout(f, 1800 + c.puente.length * 45));
      await mudar(c.zona);
      await lee;
      U.blanco.value = U.recuerdo.value = 0;
    }
    if (id === 'fabrica') {
      trama.soltar();
      trama.cap = id;
    } else {
      if (his) {
        his.fase = 'cedida';
      }
      await trama.entrar(id);
    }
  } catch (e) {
    console.error(e);
    viajando = false;
    yendo = null;
    pausa = true;
    B_.remove('viaje');
    modo = 'historia';
    mapa();
    return;
  }
  const ab = new Set(guardado().abiertos || ['fabrica']);
  ab.add(c.zona);
  guardar({ cap: id, abiertos: [...ab] });
  paso(1 / 60);
  viajando = false;
  yendo = null;
  B_.remove('viaje');
  if (!mismo) {
    entrar();
  }
}
async function ir(id) {
  if (viajando) {
    return;
  }
  viajando = true;
  document.body.classList.remove('mapa', 'pausa', 'fin');
  document.body.classList.add('viaje', 'jugando');
  $('#aCap').textContent = '';
  $('#aNombre').textContent = NOMBRES[id].nombre;
  $('#aTexto').textContent = NOMBRES[id].texto;
  await new Promise(f => setTimeout(f, 700));
  jug.libre = false;
  try {
    await mudar(id);
    trama.cap = null;
  } catch (e) {
    console.error(e);
    $('#aTexto').textContent = 'No se pudo cargar este lugar. Abre el mapa y prueba otra vez.';
    viajando = false;
    pausa = true;
    mapa();
    document.body.classList.remove('viaje');
    return;
  }
  if (ext) {
    jug.libre = true;
    efe.mF.uniforms.negro.value = 0;
    efe.mF.uniforms.blanco.value = 0;
    efe.mF.uniforms.recuerdo.value = 0;
    rob.sentir('tranquilo');
  } else {
    his.despertar(true);
  }
  paso(1 / 60);
  viajando = false;
  document.body.classList.remove('viaje');
  lugares.titulo(id);
  entrar();
}
function medida() {
  efe?.medida(innerWidth, innerHeight, devicePixelRatio);
  if (cam) {
    cam.fov = innerWidth < innerHeight ? 66 : 50;
    cam.updateProjectionMatrix();
  }
}
addEventListener('resize', medida);
addEventListener('pointerdown', () => {
  if (!pausa) {
    son.c?.resume();
  }
});
/** Lo que recoges. */
const COSAS = {
  grapas: ['Grapas de cobre', () => (jug.grapas = (jug.grapas || 0) + 1)],
  agua: ['Agua', () => (jug.agua = Math.min(1, jug.agua + 0.3))],
  chatarra: ['Chatarra', () => guardar({ chatarra: (guardado().chatarra || 0) + 1 })],
  cuchilla: ['Cuchilla de corte', () => (jug.armas.cuchilla = true)],
  pistola: [
    'Pistola de pulso',
    () => {
      jug.armas.pistola = true;
      jug.balas += 12;
    },
  ],
  pulsos: ['Pulsos', () => (jug.balas += 8)],
};
function bolsa(n) {
  const c = COSAS[n];
  if (!c) {
    return;
  }
  c[1]();
  son.cuerpo('justo');
  ui.logro(c[0]);
  guardar({
    grapas: jug.grapas,
    balas: jug.balas,
    armas: Object.keys(jug.armas).filter(k => k !== 'manos' && jug.armas[k]),
  });
}
/** Lo que se puede tocar ahora, con su lugar en el mundo: ahi flota la placa. */
function loCerca() {
  const t = trama?.cerca;
  const v = vida?.cerca;
  const e = encargos?.cerca;
  const l = locales?.cerca;
  const q = vehic?.cerca;
  const c = recs?.cerca;
  const h = his?.cerca?.() ?? -1;
  const y = jug.pos.y;
  if (t) {
    return { x: t.x, y: t.y ?? y, z: t.z, alto: 1.25 };
  }
  if (v) {
    return { x: v.x, y: v.y, z: v.z, alto: Math.min(2.3, (v.s?.alto || 1.7) * (v.esc || 1) * 0.82) };
  }
  if (e) {
    return { x: e.x, y: e.y, z: e.z, alto: 1.45 };
  }
  if (q) {
    return { x: q.e.x, y: q.e.y, z: q.e.z, alto: 1.5 };
  }
  const p = c?.m?.position;
  if (p) {
    return { x: p.x, y: p.y, z: p.z, alto: 0.3 };
  }
  if (l && isFinite(l.x) && isFinite(l.z)) {
    return { x: l.x, y: l.y ?? y, z: l.z, alto: 1.2 };
  }
  if (h >= 0) {
    return { ...punto3(RECUERDOS[h].pos), alto: 0.35 };
  }
  return null;
}
const punto3 = p => ({ x: p[0], y: p[1], z: p[2] });
const clic = q => {
  const e = $(q);
  if (e && !e.hidden) {
    e.click();
  }
};
/** Boton del control en los menus. true = ya se uso. */
function botonMenu(a) {
  const c = document.body.classList;
  if (viajando) {
    return true;
  }
  if (trama?.menu && !pausa) {
    if (a === 'saltar' || a === 'usar') {
      trama.menu.ok(trama.menu.i);
    } else if (a === 'armaAnt' || a === 'hilo') {
      trama.menu.mueve(-1);
    } else if (a === 'armaSig' || a === 'reparar') {
      trama.menu.mueve(1);
    }
    return true;
  }
  const zonaM = c.contains('mapa')
    ? '#mapa'
    : c.contains('pausa')
      ? '#pausa'
      : c.contains('fin')
        ? '#final'
        : c.contains('jugando')
          ? null
          : '#inicio';
  if (!zonaM) {
    if (!jug.libre && a === 'saltar') {
      ordenes.saltar();
      return true;
    }
    return false;
  }
  const L = [...document.querySelectorAll(`${zonaM} button, ${zonaM} select, ${zonaM} input`)].filter(
    e => e.offsetParent !== null && !e.disabled,
  );
  const i = L.indexOf(document.activeElement);
  const e = L[i];
  if (a === 'saltar') {
    if (e) {
      e.click();
    } else {
      L[0]?.focus();
    }
  } else if (['hilo', 'reparar'].includes(a)) {
    L[(i + (a === 'reparar' ? 1 : -1) + L.length) % L.length]?.focus();
  } else if (['armaAnt', 'armaSig'].includes(a)) {
    if (e?.type === 'range') {
      a === 'armaSig' ? e.stepUp() : e.stepDown();
      e.dispatchEvent(new Event('input'));
    } else {
      L[(i + (a === 'armaSig' ? 1 : -1) + L.length) % L.length]?.focus();
    }
  } else if (a === 'pausa' || a === 'rodar') {
    if (c.contains('mapa')) {
      clic('#cerrarMapa');
    } else if (c.contains('pausa')) {
      entrar();
    }
  }
  return true;
}
const guia = new Guia($('#guia'));
let reloj = 0;
let meta = null;
let inter = null;
const dirC = new THREE.Vector3();
function paso(dt) {
  reloj += dt;
  r.info.reset();
  entrada?.leer(dt);
  const dl = dt * (trama?.lento ?? 1);
  jug.actualizar(dl);
  his?.actualizar(dt);
  trama?.actualizar(dt);
  peligro?.actualizar(dl);
  mundo.actualizar(dt, reloj, cam);
  if (trama?.camara) {
    jug.camara(dt, true);
    trama.camara(cam, dt);
  } else if (his?.fase !== 'despertar' && trama?.foco && (jug.camara(dt, true), trama.plano(cam, dt))) {
  } else if (his?.fase !== 'despertar') {
    jug.camara(dt);
  }
  cam.updateMatrixWorld();
  vida.actualizar(dl, cam, zona?.cielo.hora);
  locales?.actualizar(dt);
  encargos?.actualizar(dt);
  nidos?.actualizar();
  recs?.actualizar(dt);
  meta =
    ext || his ? (his && his.fase !== 'cedida' ? his.destino() : trama?.cap ? trama.destino() : null) : null;
  if (ext || his) {
    guia.actualizar(meta, jug, mundo, cam);
  }
  vehic?.actualizar(dt);
  if (!trama?.escena?.cine) {
    const v = !!vehic?.act;
    if (v && !enRadio) {
      enRadio = mia.hay ? mia : mia2.hay ? mia2 : null;
    }
    enRadio?.radio(v);
    if (!v) {
      enRadio = null;
    }
  }
  if (his?.fase === 'espera') {
    portada();
  }
  inter.actualizar(dt, {
    cam,
    mundo,
    esc,
    exp: ext ? zona.cielo.exp : 0.8,
    destino: meta,
    encima: !!trama?.camara || !!trama?.pl,
  });
  dibuja(dt);
}
/** Pinta el cuadro como esta el mundo ahora (la pausa lo usa con el tiempo quieto). */
function dibuja(dt) {
  if (!ext) {
    sombra.seguir(
      esc,
      rob.raiz,
      [mundo.grupo, vida.g, ...esconder.filter(o => o.isPoints), inter.hilo.m].filter(Boolean),
    );
    efe.dibujar(dt, [...esconder, inter.hilo.m]);
    return;
  }
  const c = zona.cielo;
  c.actualizar(dt);
  c.entorno(jug.pos);
  cam.updateMatrixWorld();
  cam.getWorldDirection(dirC);
  const nada = [
    c.domo,
    zona.agua,
    zona.past,
    zona.gotas,
    zona.telon,
    vida.g,
    inter.hilo.m,
    ...zona.sueltos,
  ].filter(Boolean);
  c.vivo = vida.grandes || !!trama?.escena || !!vehic?.act;
  c.sombras(jug.pos, dirC, nada);
  efe.mF.uniforms.toneMappingExposure.value = c.exp * 1.18;
  efe.bloom.threshold = 5 / c.exp;
  if (!vida.hablando && !trama?.escena) {
    lugares.actualizar(dt, jug, c.hora);
  }
  efe.refleja = zona.aguaVista(cam);
  efe.dibujar(dt, [zona.agua, zona.past, zona.gotas, vida.g, inter.hilo.m].filter(Boolean));
}
/** Mira la cinematica del escape sin jugar hasta ahi. No toca tu avance. */
let enRadio = null;
async function verCine(cual = 'escape') {
  if (viajando) {
    return;
  }
  son.iniciar();
  const h = guardado().trama?.humano || {};
  partida.presta({
    trama: {
      ...guardado().trama,
      huida: 0,
      caminata: false,
      humano: { ruta: 'silencio', palabras: ['agua'], confianza: 0.5, ...h, nombre: h.nombre || 'Eco' },
    },
  });
  const fin = new Promise(f => {
    trama.soloCine = f;
  });
  trama.soltar();
  trama.cap = null;
  await capitulo(cual);
  if (!trama.escena?.cine) {
    trama.soloCine = null;
    partida.devuelve();
    return;
  }
  await fin;
  trama.soloCine = null;
  await alInicio(() => partida.devuelve());
}
/** Vuelve a la portada. El avance ya esta guardado. */
async function alInicio(al) {
  viajando = true;
  document.body.classList.remove('pausa', 'mapa', 'ajusta');
  document.body.classList.add('viaje');
  $('#aNombre').textContent = 'KUWON';
  $('#aTexto').textContent = $('#aCap').textContent = '';
  trama.soltar();
  trama.cap = null;
  inter.hilo.corta();
  await mudar('fabrica');
  al?.();
  $('#continuar').hidden = !guardado().cap;
  $('#nuevo').classList.toggle('b', !!guardado().cap);
  for (const k of ['negro', 'blanco', 'recuerdo']) {
    efe.mF.uniforms[k].value = 0;
  }
  document.exitPointerLock?.();
  corriendo = false;
  pausa = false;
  jug.libre = false;
  viajando = false;
  document.body.classList.remove('viaje', 'jugando', 'pausa');
}
function portada() {
  const t = reloj * 0.05;
  cam.position.set(-1.1 + Math.sin(t) * 0.5, 1.5, 9.2 + Math.cos(t) * 0.5);
  cam.lookAt(0.2, 1.9, -5);
  efe.mF.uniforms.negro.value = 0.25;
}
async function empezar(seguir) {
  son.iniciar();
  const g = guardado();
  if (seguir && g.cap && g.cap !== 'fabrica') {
    return capitulo(g.cap);
  }
  if (idZona !== 'fabrica') {
    modo = 'historia';
    await capitulo('fabrica');
  }
  modo = 'historia';
  trama.cap = 'fabrica';
  document.body.classList.add('jugando');
  if (seguir && g.hechos) {
    his.cargar(g.hechos);
    if (g.pos) {
      jug.pos.x = g.pos[0];
      jug.pos.z = g.pos[1];
    }
  } else {
    guardar({ hechos: [], pos: null, cap: 'fabrica', trama: {} });
  }
  his.despertar(seguir || P.has('rapido'));
  entrar();
}
function entrar() {
  pausa = false;
  document.body.classList.remove('pausa');
  son.c?.resume();
  try {
    const x = lienzo.requestPointerLock?.();
    x?.catch?.(() => {
      jug.arrastra = true;
    });
  } catch {
    jug.arrastra = true;
  }
}
function pausar() {
  if (pausa || !corriendo || document.body.classList.contains('fin')) {
    return;
  }
  pausa = true;
  jug.tecla = {};
  document.body.classList.remove('ajusta');
  document.body.classList.add('pausa');
  document.exitPointerLock?.();
  son.c?.suspend();
  posa();
}
/** En pausa la camara busca la cara de Claude y sus recuerdos flotan alrededor. */
function posa() {
  const g = guardado();
  const ve =
    !jug.vehiculo &&
    !trama.camara &&
    !trama.escena?.cine &&
    !trama.menu &&
    !jug.bajoTecho &&
    ['suelo', 'nada'].includes(jug.estado) &&
    retrato(jug, cam, mundo);
  $('#pausa').classList.toggle('sin', !ve);
  inter.mente(
    trama.datos,
    modo === 'historia' ? trama.cap : null,
    CAPITULOS.map(c => c.id),
    [...new Set([...lugares.vistos].map(k => k.split('.')[0]))],
  );
  if (ve) {
    zona && (zona.tl = 0);
    for (let i = 0; i < 2; i++) {
      dibuja(1e-4);
    }
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) {
    corriendo = true;
    jug.arrastra = false;
  } else if (corriendo && !pausa) {
    pausar();
  }
});
addEventListener('keydown', e => {
  if (viajando) {
    return;
  }
  if (!pausa && trama?.tecla(e.code)) {
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyM' && document.body.classList.contains('jugando') && his?.fase !== 'despertar') {
    if (document.body.classList.contains('mapa')) {
      $('#cerrarMapa').click();
    } else {
      mapa();
    }
    return;
  }
  if (document.body.classList.contains('mapa')) {
    return;
  }
  if (e.code === 'KeyP' || (e.code === 'Escape' && jug?.arrastra)) {
    corriendo = true;
    pausa ? entrar() : pausar();
  } else if (
    document.body.classList.contains('jugando') &&
    (e.code === 'Enter' || (e.code === 'Space' && !jug.libre))
  ) {
    his?.saltar();
    trama?.escena?.saltar?.();
  }
});
lienzo.addEventListener('click', () => {
  if (
    !pausa &&
    !document.pointerLockElement &&
    !jug.arrastra &&
    document.body.classList.contains('jugando')
  ) {
    entrar();
  }
});
for (const e of document.querySelectorAll('.verCine')) {
  e.onclick = () => verCine(e.dataset.cine);
}
$('#verCines').onclick = e => {
  const v = $('#cines').hidden;
  $('#cines').hidden = !v;
  e.currentTarget.setAttribute('aria-expanded', v);
};
$('#nuevo').onclick = () => empezar(false);
$('#continuar').onclick = () => empezar(true);
$('#seguir').onclick = entrar;
$('#salir').onclick = () => {
  if (!viajando) {
    son.c?.resume();
    alInicio();
  }
};
$('#verAjustes').onclick = e => {
  const v = document.body.classList.toggle('ajusta');
  e.currentTarget.setAttribute('aria-expanded', v);
};
$('#otra').onclick = () => {
  guardar({ abiertos: Object.keys(NOMBRES) });
  ir('superficie');
};
$('#verMapa').onclick = () => {
  son.iniciar();
  modo = 'libre';
  mapa();
};
$('#verMapa2').onclick = () => mapa();
$('#cerrarMapa').onclick = () => {
  document.body.classList.remove('mapa');
  if (document.body.classList.contains('jugando')) {
    entrar();
  }
};
$('#volver').onclick = () => {
  document.body.classList.remove('mapa');
  capitulo(guardado().cap);
};
function mapa() {
  $('#volver').hidden = !(
    guardado().cap &&
    !guardado().terminado &&
    document.body.classList.contains('jugando') &&
    !trama.cap
  );
  pausa = true;
  jug.tecla = {};
  lugares.pintar(idZona);
  document.body.classList.remove('pausa');
  document.body.classList.add('mapa');
  document.exitPointerLock?.();
}
panel(mia, $);
panel(mia2, $, 'C', 'la caminata y cuando manejas');
$('#calidad').onchange = e => {
  ritmo.reinicia();
  efe.din = 1;
  aplicaCalidad(e.target.value);
  guardar({ calidad: e.target.value });
};
$('#cuadros').onchange = e => {
  ritmo.fija(e.target.value);
  guardar({ cuadros: e.target.value });
};
$('#volumen').oninput = e => {
  son.volumen(+e.target.value);
  guardar({ volumen: +e.target.value });
};
$('#dificultad').onchange = e => {
  peligro.nivel = +e.target.value;
  guardar({ dificultad: +e.target.value });
};
for (const k of ['musica', 'efectos', 'voces']) {
  $('#v' + k).oninput = e => {
    son.mezcla(k, +e.target.value);
    guardar({ mezcla: { ...son.vs } });
  };
}
$('#sens').oninput = e => {
  jug.sens = +e.target.value;
  guardar({ sens: +e.target.value });
};
// la fluidez manda: primero ajusta la resolucion, luego lo lejano y al final la calidad
const aplicaCalidad = q => {
  efe.calidad(q);
  $('#calidad').value = q;
  if (vida) {
    vida.densidad = { baja: 0.5, media: 0.85, alta: 1.15 }[q];
    vida.cercaHi = { baja: 7, media: 13, alta: 20 }[q];
  }
  zona?.densidad(q);
  medida();
};
const ritmo = new Ritmo({
  escala: k => {
    efe.din = k;
    medida();
  },
  detalle: d => zona?.densidad(efe.q, d),
  bajar: () => {
    if (guardado().calidad || efe.q === 'baja') {
      return false;
    }
    aplicaCalidad(efe.q === 'alta' ? 'media' : 'baja');
    return true;
  },
});
const gpu = tarjeta(r);
$('#gpu').textContent =
  /intel|uhd|iris|basic|swift/i.test(gpu) && !/arc/i.test(gpu)
    ? `El juego está usando la tarjeta ${gpu}. Si tu computadora tiene otra más potente, elige Alto rendimiento para tu navegador en Windows: Configuración, Pantalla, Gráficos.`
    : `Tarjeta en uso: ${gpu}`;
let verFps = guardado().fps ?? true;
let fc = 0;
let ft = 0;
const ponFps = v => {
  verFps = v;
  $('#fps').hidden = !v;
  $('#verFps').checked = v;
};
ponFps(verFps);
$('#verFps').onchange = e => {
  ponFps(e.target.checked);
  guardar({ fps: verFps });
};
function contar(ms) {
  fc++;
  ft += ms;
  if (ft < 500) {
    return;
  }
  if (verFps) {
    $('#fps').textContent = `${Math.round((fc * 1000) / ft)} FPS · imagen ${Math.round(efe.din * 100)} %`;
  }
  fc = ft = 0;
}
// lo que el celular puede pedir: lo mismo que los botones de la pantalla
const ordenes = {
  continuar: () => $('#continuar').click(),
  nuevo: () => $('#nuevo').click(),
  seguir: () => entrar(),
  cerrar: () => $('#cerrarMapa').click(),
  volver: () => {
    if (!$('#volver').hidden) {
      $('#volver').click();
    }
  },
  saltar: () => {
    his?.saltar();
    trama?.escena?.saltar?.();
  },
  pausa: () => {
    corriendo = true;
    pausar();
  },
  hilo: () => {
    if (!jug.libre) {
      return;
    }
    ui.muestraMeta();
    if (inter.hilo.lanza(meta)) {
      son.cuerpo('brazada');
    } else if (!$('#voz').classList.contains('ver')) {
      ui.logro('Aquí mandas tú: explora');
    }
  },
  mapa: () => {
    son.iniciar();
    if (!document.body.classList.contains('jugando')) {
      modo = 'libre';
    }
    mapa();
  },
};
const cuando = { continuar: 'inicio', nuevo: 'inicio', seguir: 'pausa', cerrar: 'mapa' };
const orden = n => {
  const c = document.body.classList;
  if (
    viajando ||
    !c.contains('listo') ||
    c.contains('fin') ||
    (cuando[n] === 'inicio' && c.contains('jugando')) ||
    (cuando[n] === 'inicio' && c.contains('mapa')) ||
    (['pausa', 'mapa'].includes(cuando[n]) && !c.contains(cuando[n])) ||
    (n === 'mapa' && (c.contains('mapa') || his?.fase === 'despertar'))
  ) {
    return;
  }
  ordenes[n]?.();
};
armar()
  .then(() => {
    mando = new Mando({
      jug,
      orden,
      ir: id => {
        if (lugares.abierto(id)) {
          ir(id);
        }
      },
      abierto: id => lugares.abierto(id),
      trama: () => trama,
      haySeguir: () => !$('#continuar').hidden,
      aviso: v => {
        const e = $('#celAviso');
        e.textContent = v ? 'Celular conectado' : 'El celular se desconectó';
        e.hidden = false;
        clearTimeout(mando.ta);
        mando.ta = setTimeout(() => {
          e.hidden = true;
        }, 3500);
      },
    });
    $('#calidad').value = efe.q;
    if (guardado().cuadros) {
      ritmo.fija(guardado().cuadros);
    }
    $('#cuadros').value = ritmo.modo;
    $('#volumen').value = son.vol;
    for (const [k, v] of Object.entries({ ...son.vs, ...(guardado().mezcla || {}) })) {
      son.mezcla(k, v);
      $('#v' + k).value = v;
    }
    peligro.nivel = guardado().dificultad || 1;
    $('#dificultad').value = String(peligro.nivel);
    $('#sens').value = jug.sens;
    globalThis.kuwon = {
      mia,
      mia2,
      inter,
      pausar: () => {
        corriendo = true;
        pausa = false;
        pausar();
      },
      alInicio,
      get vehic() {
        return vehic;
      },
      get locales() {
        return locales;
      },
      get encargos() {
        return encargos;
      },
      get recs() {
        return recs;
      },
      get nidos() {
        return nidos;
      },
      get peligro() {
        return peligro;
      },
      get enMano() {
        return enMano;
      },
      entrada,
      r,
      cam,
      rob,
      jug,
      efe,
      paso,
      empezar,
      ir,
      comun,
      aire,
      son,
      lugares,
      vida,
      ritmo,
      gpu,
      mando,
      trama,
      capitulo,
      get modo() {
        return modo;
      },
      get esc() {
        return esc;
      },
      get mundo() {
        return mundo;
      },
      get his() {
        return his;
      },
      get zona() {
        return zona;
      },
    };
    if (!P.has('manual')) {
      let a = performance.now();
      r.setAnimationLoop(t => {
        const ms = t - a;
        if (ms < ritmo.tope) {
          return;
        }
        a = t;
        if (
          document.body.classList.contains('pausa') ||
          document.body.classList.contains('mapa') ||
          viajando
        ) {
          ritmo.salta = 30;
          return;
        }
        contar(ms);
        if (!document.hidden) {
          ritmo.mide(ms);
        }
        paso(Math.min(0.05, Math.max(0, ms / 1000)));
      });
    }
  })
  .catch(e => {
    console.error(e);
    $('#carga').textContent = 'No se pudo cargar. Recarga la página.';
  });
