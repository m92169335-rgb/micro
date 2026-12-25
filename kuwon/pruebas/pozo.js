// El pozo de la granja: llegar caminando con casi nada de agua, desde varios lados, y llenar el tanque con la tecla E de verdad.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 240, height: 136 } }); const er = new Set(); p.on('pageerror', e => er.add(e.message));
  await p.goto('http://localhost:8123/?manual&juego&q=baja'); await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const K = kuwon, T = K.trama, J = K.jug, o = [], esp = () => new Promise(f => setTimeout(f)); K.r.render = K.efe.dibujar = () => {};
    const E = () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })); K.paso(1 / 30); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', bubbles: true })); };
    const prueba = async (caso, agua, desde, corre) => {
      for (let i = 0; i < 60; i++) K.paso(1 / 30); J.libre = true; J.pos.set(desde[0], K.mundo.altura(desde[0], desde[1], 99), desde[1]); J.agua = agua; T.calla(); let s = 0;
      while (s < 25 && Math.hypot(J.pos.x + 9, J.pos.z + 3) > 1.45) { const x = J.pos.x, z = J.pos.z, a = Math.atan2(-9 - x, -3 - z); J.yaw = a; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); K.paso(1 / 30); s += 1 / 30; if (Math.round(s * 30) % 20 === 0) await esp(); if (s > 4 && Math.hypot(J.pos.x - x, J.pos.z - z) < .001) break; }
      dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); for (let i = 0; i < 12; i++) K.paso(1 / 30);
      const d = +Math.hypot(J.pos.x + 9, J.pos.z + 3).toFixed(2), guia = T.cap === 'granja' && G.seca() ? T.destino()?.join() === '-9,-3' : true, av = document.querySelector('#aviso span').textContent, antes = J.agua, est = [J.libre, J.accion, J.estado, J.calor.toFixed(2), J.vida.toFixed(2)].join(); E(); for (let i = 0; i < 110; i++) K.paso(1 / 30);
      o.push({ caso, d, guia, av, est, antes: +antes.toFixed(2), queda: +J.agua.toFixed(2), libre: J.libre });
    };
    await K.capitulo('granja'); for (let i = 0; i < 90; i++) K.paso(1 / 30); const G = T.escena; G.nombrado = true; if (!T.vida.k) G.nacePerro(2, 2);
    for (const paso of ['regar', 'regar2', 'pelota']) { G.va(paso); await prueba(paso + ' .10', .10, [0, 8]); await prueba(paso + ' 0', 0, [-9, 6]); await prueba(paso + ' oeste', .05, [-16, -3]); }
    await K.ir('kirguistan'); await prueba('paseo', .10, [0, 6]); return o;
  });
  let mal = 0; for (const q of r) { const ok = q.queda > .9 && q.libre && q.guia && q.av === 'Llenar tu tanque'; mal += !ok; console.log(ok ? 'OK   ' : 'FALLA', JSON.stringify(q)); } if (er.size) console.log([...er]); await b.close(); process.exit(mal || er.size ? 1 : 0);
})().catch(e => { console.log('FALLA', e.message.slice(0, 400)); process.exit(1); });
