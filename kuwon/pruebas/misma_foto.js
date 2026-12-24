// La misma foto, con el azar y el reloj fijos, para comparar dos versiones pixel por pixel.
// uso: node misma_foto.js carpeta mundo ...
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const [carpeta, ...mundos] = process.argv.slice(2);
  const navegador = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const mundo of mundos) {
    const pagina = await navegador.newPage({ viewport: { width: 640, height: 360 } });
    pagina.on('console', m => m.type() === 'error' && console.log('ERR', mundo, m.text().slice(0, 300)));
    await pagina.addInitScript(() => {
      let semilla = 7;
      let reloj = 0;
      globalThis.siembra = n => (semilla = n);
      Math.random = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
      performance.now = () => (reloj += 0.01);
    });
    await pagina.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=media');
    await pagina.waitForFunction(() => globalThis.kuwon, null, { timeout: 60000 });
    const foto = await pagina.evaluate(async mundo => {
      const k = kuwon;
      const dibujar = k.efe.dibujar;
      k.efe.dibujar = () => {};
      await k.ir(mundo);
      siembra(11);
      for (let i = 0; i < 45; i++) k.paso(1 / 30);
      k.efe.dibujar = dibujar;
      k.paso(1 / 60);
      return k.r.domElement.toDataURL('image/png');
    }, mundo);
    fs.writeFileSync(`${carpeta}/${mundo}.png`, Buffer.from(foto.split(',')[1], 'base64'));
    await pagina.close();
  }
  await navegador.close();
})().catch(e => {
  console.log('FALLA', e.message.slice(0, 300));
  process.exit(1);
});
