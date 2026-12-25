// Cuanto cuesta pintar un cuadro, por pixel, en dos versiones (el trabajo de la tarjeta lo hace aqui el procesador: solo sirve para comparar).
// uso: node costo_pixel.js mundo hora x z yaw puertoViejo puertoNuevo
const { chromium } = require('playwright');
(async () => {
  const [mundo, hora, x, z, yaw, ...puertos] = process.argv.slice(2);
  const paginas = [];
  for (const P of puertos) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: 640, height: 360 } });
    paginas.push(p);
  }
  await Promise.all(paginas.map(async (p, i) => {
    await p.goto(`http://localhost:${puertos[i]}/?manual&juego&q=media`);
    await p.waitForFunction(() => globalThis.kuwon, null, { timeout: 60000 });
    await p.evaluate(async ([m, h, x, z, yaw]) => {
      const K = kuwon, D = K.efe.dibujar.bind(K.efe);
      K.efe.dibujar = () => {};
      await K.ir(m);
      if (h > 0) K.zona.cielo.hora = h;
      const J = K.jug;
      J.pos.set(x, K.zona.choca?.suelo?.(x, z, 50) ?? 0, z);
      J.yaw = yaw;
      for (let i = 0; i < 30; i++) K.paso(1 / 30);
      K.efe.dibujar = D;
      const g = K.r.getContext(), px = new Uint8Array(4);
      globalThis.mide = n => {
        const t = performance.now();
        for (let i = 0; i < n; i++) { K.paso(1 / 1000); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }
        return (performance.now() - t) / n;
      };
      mide(2);
    }, [mundo, +hora, +x, +z, +yaw]);
  }));
  const T = puertos.map(() => []);
  for (let v = 0; v < 5; v++) for (let i = 0; i < paginas.length; i++) T[i].push(await paginas[i].evaluate(() => mide(2)));
  const med = a => a.sort((p, q) => p - q)[a.length >> 1];
  const M = T.map(med);
  console.log(mundo, puertos.map((P, i) => `${P}: ${M[i].toFixed(0)} ms`).join('  '), `cambio ${((M[1] / M[0] - 1) * 100).toFixed(1)} %`);
  process.exit(0);
})().catch(e => { console.log('FALLA', e.message.slice(0, 300)); process.exit(1); });
