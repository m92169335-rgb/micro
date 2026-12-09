// Probador automático de Tecolote 24.
// Uso: node .claude/skills/probar-juego/probar.js [carpeta del juego] [carpeta de fotos]
// Juega solo, toma fotos y escribe un reporte con ✅ / ❌ por prueba.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(process.argv[2] || 'app/dist');
const OUT = path.resolve(process.argv[3] || 'pruebas');
fs.mkdirSync(OUT, { recursive: true });
const TIPOS = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.css': 'text/css' };

const res = [];
const ok = (nombre, pasa, detalle = '') => { res.push({ nombre, pasa: !!pasa, detalle }); console.log((pasa ? '✅' : '❌') + ' ' + nombre + (detalle ? ' — ' + detalle : '')); };

function servidor() {
  return new Promise(r => {
    const s = http.createServer((q, w) => {
      let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(ROOT)) { w.writeHead(403); return w.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { w.writeHead(404); return w.end(); }
      w.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(w);
    }).listen(0, '127.0.0.1', () => r(s));
  });
}

const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];

async function abrir(ctx, url, errs) {
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('ERROR JS: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/GL Driver|favicon|fonts\.g/.test(m.text())) errs.push('consola: ' + m.text().slice(0, 200)); });
  // Sin internet en el probador: las fuentes de Google se sustituyen por vacío.
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ body: '', contentType: 'text/css' }));
  const t0 = Date.now();
  await p.goto(url);
  await p.waitForFunction(() => document.getElementById('load') && document.getElementById('load').hidden, null, { timeout: 90000 });
  const ms = Date.now() - t0;
  // Toques para pasar la pantalla de título y llegar al menú.
  for (let i = 0; i < 3; i++) {
    if (await p.evaluate(() => !document.getElementById('menu').hidden)) break;
    await p.mouse.click(200, 150); await p.waitForTimeout(400);
  }
  await p.waitForFunction(() => !document.getElementById('menu').hidden, null, { timeout: 15000 });
  return { p, ms };
}

// Quita la misión activa para probar el mundo libre sin interrupciones.
const libre = p => p.evaluate(() => { try { if (__G.S.mis || __G.S.m !== undefined) __G.missionFail(); } catch (e) { } });
const auto = p => p.evaluate(() => { const V = __G.P.car; return V ? { tipo: V.type, vel: Math.hypot(V.vx || 0, V.vz || 0), y: V.y, hp: V.hp, fly: V.fly } : null; });

async function fps(p, seg = 3) {
  return p.evaluate(s => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < s * 1000) requestAnimationFrame(f); else r(n / s); }; requestAnimationFrame(f); }), seg);
}

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.log('❌ No encuentro ' + ROOT + '/index.html. ¿Corriste el build?'); process.exit(2); }
  const srv = await servidor();
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ args: GL });
  const foto = async (p, n) => { const f = path.join(OUT, n + '.png'); await p.screenshot({ path: f }); return f; };

  // ---------- COMPUTADORA ----------
  const errsPC = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 640, height: 360 } });
    const { p, ms } = await abrir(ctx, url, errsPC);
    ok('Carga el juego', true, (ms / 1000).toFixed(1) + ' s');
    await foto(p, '1_menu');

    await p.evaluate(() => { __G.OPT.perf = true; dispatchEvent(new Event('resize')); });
    await p.click('#play'); await p.waitForTimeout(8000);
    ok('Empieza la partida', await p.evaluate(() => __G.S.mode !== 'menu' && document.getElementById('menu').hidden));
    await libre(p); await p.waitForTimeout(500);

    // Caminar
    const a = await p.evaluate(() => [__G.P.x, __G.P.z]);
    await p.keyboard.down('KeyW'); await p.waitForTimeout(3000); await p.keyboard.up('KeyW');
    const d = await p.evaluate(([x, z]) => Math.hypot(__G.P.x - x, __G.P.z - z), a);
    ok('El personaje camina', d > 1.5, d.toFixed(1) + ' m en 3 s');
    await foto(p, '2_a_pie');

    // Manejar
    await p.evaluate(() => { const G = __G; const V = G.newVeh('zorro', G.P.x + 3, G.P.z, 0, { parked: true }); G.P.x = V.x + 2; G.P.z = V.z; G.enterExit(); });
    await p.waitForTimeout(800);
    let c = await auto(p);
    ok('Se sube al coche', c && !c.fly, c ? c.tipo : 'no se subió');
    await p.keyboard.down('KeyW'); await p.waitForTimeout(4000);
    c = await auto(p);
    ok('El coche acelera', c && c.vel > 6, c ? (c.vel * 3.6).toFixed(0) + ' km/h' : '');
    await foto(p, '3_manejando');
    const v0 = c ? c.vel : 0;
    await p.keyboard.up('KeyW'); await p.keyboard.down('KeyS'); await p.waitForTimeout(2500); await p.keyboard.up('KeyS');
    c = await auto(p);
    ok('El coche frena', c && c.vel < v0 * 0.8, c ? (v0 * 3.6).toFixed(0) + ' → ' + (c.vel * 3.6).toFixed(0) + ' km/h' : '');
    const f1 = await fps(p);
    console.log('ℹ️  Fluidez en el probador: ' + f1.toFixed(0) + ' fps (sin tarjeta de video; en un celular real es mucho más alto)');
    await p.keyboard.press('KeyF'); await p.waitForTimeout(600);

    // Volar
    await p.evaluate(() => __G.teleport(3200, -690)); await p.waitForTimeout(5000);
    const jet = await p.evaluate(() => { const P = __G.P; const V = __G.VEH.find(v => v.type === 'halcon' || v.type === 'dorado'); if (!V) return null; V.x = 2560; V.z = -410; V.yaw = -Math.PI / 2; P.x = 2560; P.z = -407; return V.type; });
    if (jet) {
      await p.waitForTimeout(300); await p.keyboard.press('KeyF'); await p.waitForTimeout(600);
      await p.keyboard.down('KeyW');
      // Espera hasta 90 s reales: el probador es lento, el juego avanza menos tiempo por segundo.
      try { await p.waitForFunction(() => __G.P.car && __G.P.car.y > 15, null, { timeout: 90000, polling: 500 }); } catch (e) { }
      c = await auto(p);
      ok('El avión despega', c && c.y > 15, c ? 'altura ' + c.y.toFixed(0) + ' m' : 'no se subió');
      await foto(p, '4_volando');
      await p.keyboard.up('KeyW');
    } else ok('El avión despega', false, 'no encontré aviones en el aeropuerto');

    // Mapa y pausa
    await p.keyboard.press('KeyM'); await p.waitForTimeout(600); await foto(p, '5_mapa'); await p.keyboard.press('KeyM');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    ok('Abre el menú de pausa', await p.evaluate(() => !document.getElementById('pause').hidden));
    await ctx.close();
  } catch (e) { ok('Prueba en computadora sin trabarse', false, e.message.split('\n')[0]); }
  ok('Sin errores de código (computadora)', errsPC.length === 0, errsPC.slice(0, 3).join(' | '));

  // ---------- CELULAR (iPhone acostado) ----------
  const errsCel = [];
  try {
    const ctx = await b.newContext({ ...devices['iPhone 13 landscape'] });
    const { p } = await abrir(ctx, url, errsCel);
    await p.tap('#play'); await p.waitForTimeout(6000); await libre(p);
    ok('Botones táctiles visibles en celular', await p.evaluate(() => !document.getElementById('touch').hidden));
    // Ningún botón se sale de la pantalla
    const fuera = await p.evaluate(() => { const W = innerWidth, H = innerHeight; return [...document.querySelectorAll('#touch [id]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.top < 0 || r.right > W + 1 || r.bottom > H + 1); }).map(e => e.id); });
    ok('Ningún botón se sale de la pantalla', fuera.length === 0, fuera.join(', '));
    // Simula el letrero de Netlify (abajo a la derecha, ~60 px) y revisa que no tape botones
    await p.evaluate(() => document.body.classList.add('lift')); await p.waitForTimeout(300);
    const tapados = await p.evaluate(() => { const W = innerWidth, H = innerHeight; return [...document.querySelectorAll('#touch [id]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > H - 56 && r.right > W - 220; }).map(e => e.id); });
    ok('El letrero de Netlify no tapa botones', tapados.length === 0, tapados.join(', '));
    await foto(p, '6_celular');
    // Joystick: arrastrar hacia arriba para caminar
    const a = await p.evaluate(() => [__G.P.x, __G.P.z]);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 300, id: 1 }] });
    for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120, y: 300 - k * 10, id: 1 }] }); await p.waitForTimeout(50); }
    await p.waitForTimeout(2000);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const d = await p.evaluate(([x, z]) => Math.hypot(__G.P.x - x, __G.P.z - z), a);
    ok('El joystick táctil mueve al personaje', d > 1, d.toFixed(1) + ' m');
    await ctx.close();
  } catch (e) { ok('Prueba en celular sin trabarse', false, e.message.split('\n')[0]); }
  ok('Sin errores de código (celular)', errsCel.length === 0, errsCel.slice(0, 3).join(' | '));

  await b.close(); srv.close();
  const mal = res.filter(r => !r.pasa);
  const txt = ['REPORTE TECOLOTE 24 — ' + new Date().toLocaleString('es-MX'), '', ...res.map(r => (r.pasa ? '✅ ' : '❌ ') + r.nombre + (r.detalle ? ' — ' + r.detalle : '')), '', mal.length ? '❌ ' + mal.length + ' prueba(s) fallaron' : '✅ TODO BIEN (' + res.length + ' pruebas)', 'Fotos en: ' + OUT].join('\n');
  fs.writeFileSync(path.join(OUT, 'reporte.txt'), txt);
  console.log('\n' + (mal.length ? '❌ FALLARON ' + mal.length + ' de ' + res.length : '✅ TODO BIEN: ' + res.length + ' de ' + res.length));
  process.exit(mal.length ? 1 : 0);
})();
