// Fotos o prueba de "La Sed". uso: node sed.js "9,18,a5" [ancho]  (a5 = segundo 5 del amanecer) | node sed.js prueba [boton|kiwi|salta]
const { chromium } = require('playwright');
const [, , lista, modo = '560'] = process.argv;
const prueba = lista === 'prueba';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const W = prueba ? 320 : +modo;
  const p = await b.newPage({ viewport: { width: W, height: Math.round((W * 9) / 16) } });
  const er = new Set();
  p.on('pageerror', e => er.add(e.stack.slice(0, 500)));
  p.on('console', m => (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) && er.add(m.text().slice(0, 300)));
  await p.goto('http://localhost:8123/?manual&juego&q=' + (prueba ? 'baja' : 'media'));
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  await p.evaluate(async () => {
    const K = kuwon;
    K._r = K.r.render;
    K._d = K.efe.dibujar;
    K.r.render = K.efe.dibujar = () => {};
    K.trama.soloCine = () => { K.acabo = true; };
    await K.capitulo('oceano');
  });
  if (prueba) {
    const r = await p.evaluate(async modo => {
      const K = kuwon, T = K.trama, C = T.escena.cine, J = K.jug, V = [];
      let s = 0, suma = 0, n = 0, lento = 0, pidio = 0;
      while (!C.fuera && s < 240) {
        const t0 = performance.now();
        K.paso(1 / 30);
        suma += performance.now() - t0;
        n++;
        lento = Math.max(lento, s > 1 ? performance.now() - t0 : 0);
        s += 1 / 30;
        if (modo === 'salta' && s > 40) C.saltar();
        if (C.pide && !pidio) { pidio = s; if (modo === 'boton') J.golpe('patada'); }
        if (T.dicho && V.at(-1) !== T.dicho.t) V.push(T.dicho.t);
        if (!(Math.round(s * 30) % 30)) await new Promise(f => setTimeout(f));
      }
      for (let i = 0; i < 90; i++) { K.paso(1 / 30); await null; }
      await new Promise(f => setTimeout(f, 50));
      const dado = C.dado;
      T.soltar();
      return { dura: +s.toFixed(1), pidio: +pidio.toFixed(1), dado, acabo: !!K.acabo, voces: V, cpu: [+(suma / n).toFixed(1), +lento.toFixed(1)], gente: C.tropa.gente.length, lobos: C.tropa.lobos.length, cine: !!J.al.cine, clase: document.body.className, quedan: K.vida.l.filter(e => e.rol === 'actor').length };
    }, modo);
    r.errores = [...er];
    const ok = !er.size && r.acabo && !r.cine && !/cine/.test(r.clase) && !r.quedan && (modo === 'salta' || r.dado === (modo === 'boton' ? 'yo' : 'kiwi'));
    console.log(ok ? 'OK   ' : 'FALLA', 'sed', modo, JSON.stringify(r));
    await b.close();
    process.exit(ok ? 0 : 1);
  }
  for (const u of lista.split(',')) {
    const info = await p.evaluate(u => {
      const K = kuwon, C = K.trama.escena.cine, alba = u[0] === 'a', m = +u.replace('a', '');
      let i = 0;
      if (!alba && m - C.u > 4) { C.u = m - 2.5; K.paso(0.002); K.trama.calla(); } // todo sale del reloj: se puede brincar
      const va = () => (alba ? (C.alba ?? -1) : C.u);
      while (va() < m - 1e-3 && i++ < 9000) {
        if (alba && C.u < 150) C.u = 154;
        if (C.pide) K.jug.golpe('patada');
        K.paso(alba && C.alba === undefined ? 1 / 20 : Math.min(1 / 24, Math.max(0.002, m - va())));
      }
      K.efe.dibujar = K._d;
      K.r.render = K._r;
      let tri = 0;
      const inf = K.r.info;
      inf.autoReset = false;
      inf.reset();
      K.paso(1e-4);
      tri = inf.render.triangles;
      const ll = inf.render.calls;
      K.paso(1e-4);
      K.efe.dibujar = K.r.render = () => {};
      return `${u}: ${(tri / 1e6).toFixed(2)}M ${ll} llamadas`;
    }, u);
    console.log(info);
    await p.screenshot({ path: `salida/sed_${u}.jpg`, type: 'jpeg', quality: 84, timeout: 80000 });
  }
  if (er.size) console.log([...er]);
  await b.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 500)); process.exit(1); });
