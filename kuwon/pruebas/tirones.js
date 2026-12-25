// Busca lo que congela el juego: materiales nuevos o subidas grandes mientras ya estas jugando.
// uso: node tirones.js capitulo [segundos] [opciones: cine]   (KUWON_URL para probar otra version)
const { chromium } = require('playwright');
(async () => {
  const [cap, seg = 40] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 240, height: 136 } });
  const errores = new Set();
  p.on('pageerror', e => errores.add(e.message));
  await p.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=baja');
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const r = await p.evaluate(async ([cap, seg]) => {
    const K = kuwon, T = K.trama, gl = K.r.getContext(), nuevos = [], subidas = [];
    let jugando = false, s = 0;
    const link = gl.linkProgram.bind(gl), t2 = gl.texImage2D.bind(gl), dib = K.efe.dibujar.bind(K.efe), ren = K.r.render.bind(K.r), ss = gl.shaderSource.bind(gl);
    let ultimo = '';
    gl.shaderSource = (a, x) => { ultimo = (x.match(/#define SHADER_NAME (\S*)/) || [])[1] || x.length + ' ' + x.slice(-150).replace(/\s+/g, ' '); ss(a, x); };
    gl.linkProgram = q => { if (jugando) nuevos.push(ultimo + ' s' + s.toFixed(0)); link(q); };
    gl.texImage2D = (...a) => { if (jugando && a.length > 6 && a[3] * a[4] >= 262144 && a[8]) subidas.push(a[3] + 'x' + a[4] + ' s' + s.toFixed(0)); t2(...a); };
    if (cap === 'fabrica') { K.paso(1 / 60); K.jug.pos.z = 0; } else if (/^mundo:/.test(cap)) await K.ir(cap.slice(6)); else await K.capitulo(cap);
    await new Promise(f => setTimeout(f, 300)); K.paso(1 / 60); K.paso(1 / 60); const antes = K.r.info.programs.length; jugando = true;
    const fin = performance.now() + 62000; let n = 0;
    while (s < seg && performance.now() < fin) {
      const pinta = n % 45 === 0; K.efe.dibujar = pinta ? dib : () => {}; K.r.render = pinta ? ren : () => {};
      K.paso(1 / 30); s += 1 / 30; n++; if (T.menu) T.menu.ok(0);
      if (n % 5 === 0) await new Promise(f => setTimeout(f));
      if (/^mundo:/.test(cap) && n % 90 === 0) { const L = K.zona.z.lugares, l = L[(n / 90) % L.length]; K.jug.pos.x = l.p[0]; K.jug.pos.z = l.p[1] ?? l.p[2]; K.jug.pos.y = K.zona.altura(K.jug.pos.x, K.jug.pos.z, 1e4) + .1; }
    }
    return { segundos: +s.toFixed(0), programas: antes, nuevos, subidas, donde: T.cap };
  }, [cap, +seg]);
  const ok = !r.nuevos.length && !errores.size;
  console.log(ok ? 'OK   ' : 'FALLA', cap, JSON.stringify(r).slice(0, 900), [...errores].join(' | ').slice(0, 400));
  await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('FALLA', process.argv[2], e.message.slice(0, 300)); process.exit(1); });
