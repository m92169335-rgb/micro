// Pasa el corto de corrido, sin dibujar, y mide cuanto dura cada parte. uso: node corto.js [salta]   (salta: Espacio en cada acto)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  const er = new Set();
  p.on('pageerror', e => er.add(e.stack.slice(0, 400)));
  p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU|GL Driver|swiftshader/i.test(m.text()) && er.add(m.text().slice(0, 300)));
  await p.goto('http://localhost:8123/?manual&juego&q=baja');
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const antes = await p.evaluate(() => JSON.stringify(localStorage));
  const r = await p.evaluate(async salta => {
    const K = kuwon, T = K.trama, ruta = [], letras = [], musicas = [];
    K.r.render = K.efe.dibujar = () => {};
    let fin = false, s = 0, ult = null, ini = 0;
    const real = performance.now();
    K.verCorto().then(() => { fin = true; });
    const pasa = () => new Promise(f => setTimeout(f));
    while (!K.funcion) await pasa();
    const e = document.querySelector('#letrero p');
    while (!fin && performance.now() - real < (salta ? 90000 : 400000)) {
      const E = T.escena, C = E?.cine;
      if (e.textContent !== letras.at(-1)) letras.push(e.textContent);
      if (K.funcion?.musica.suena && K.funcion.musica.suena !== musicas.at(-1)) musicas.push(K.funcion.musica.suena);
      if (C && !C.fuera && !document.body.classList.contains('viaje') && !(C === E && E.i < 0)) {
        if (C !== ult) { if (ult) ruta.at(-1)[1] = +(s - ini).toFixed(1); ult = C; ini = s; ruta.push([T.cap || E.def?.tomas.length + ' tomas', 0]); }
        if (C.pide) K.jug.golpe('patada');
        for (let i = 0; i < 6 && !C.fuera; i++) { K.paso(1 / 20); s += 1 / 20; }
        if (salta && s - ini > 2) E.saltar();
        if (C !== E) await pasa(); else await null;
      } else { if (C?.fuera) K.paso(1 / 20); await pasa(); }
    }
    if (ruta.length) ruta.at(-1)[1] = +(s - ini).toFixed(1);
    return { fin, total: +(s / 60).toFixed(1), real: Math.round((performance.now() - real) / 1000), ruta, musicas, letras: letras.length, quedo: !!document.querySelector('#letrero'), clase: document.body.className, funcion: !!K.funcion };
  }, process.argv[2] === 'salta');
  r.guardadoIgual = antes === await p.evaluate(() => JSON.stringify(localStorage));
  r.errores = [...er];
  console.log(r.fin && !r.quedo && !r.funcion && r.ruta.length === 13 && r.guardadoIgual && !er.size ? 'OK   ' : 'FALLA', 'corto', JSON.stringify(r));
  process.exit(0);
})().catch(e => { console.log('FALLA', e.message.slice(0, 400)); process.exit(1); });
