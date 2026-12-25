// Vence muchos robots seguidos: la memoria de Jolt y los renglones de huesos deben regresar. uso: node fisica_memoria.js [cuantos]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 300)));
  await p.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=baja');
  await p.waitForFunction(() => globalThis.kuwon?.nidos, null, { timeout: 60000 });
  const r = await p.evaluate(async n => {
    const K = kuwon;
    K.r.render = K.efe.dibujar = () => {};
    await K.ir('kirguistan');
    await K.vida.traer(['cachorro']);
    K.nidos.l = [];
    const { peligro: P, jug: J, mundo: W, fisica: F } = K;
    const [x, z] = [-20, 150];
    J.pos.set(x, W.altura(x, z - 3, 1e4), z - 3);
    const libre = () => F.J.JoltInterface.prototype.sGetFreeMemory();
    const mide = [];
    for (let i = 0; i < n; i++) {
      const q = P.pon('cachorro', x + (i % 5), W.altura(x, z, 1e4), z, 0);
      P.dana(q, 9, 0, 1);
      P.dana(q, 9, 0, -1);
      for (let k = 0; k < 12; k++) K.paso(1 / 30);
      P.limpia();
      for (const e of K.vida.l.filter(e => e.k === 'trozos')) K.vida.saca(e);
      K.paso(1 / 30);
      if (i % 10 === 9) {
        mide.push(Math.round(libre() / 1024));
        await new Promise(f => setTimeout(f));
      }
    }
    return { mide, libres: [K.vida.esp.get('cachorro').libres.length, K.vida.esp.get('trozos').libres.length], cuerpos: F.sis.GetNumBodies(), losetas: F.losetas.size };
  }, +process.argv[2] || 80);
  const pierde = r.mide[1] - r.mide.at(-1);
  const mal = pierde > 300 || r.libres.some(v => v !== 6);
  console.log(mal ? 'FALLA' : 'OK   ', JSON.stringify(r), 'pierde KB', pierde);
  await b.close();
  process.exit(mal ? 1 : 0);
})().catch(e => {
  console.log('FALLA', e.message.slice(0, 500));
  process.exit(1);
});
