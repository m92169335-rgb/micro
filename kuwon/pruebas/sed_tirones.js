// La Sed no debe preparar materiales ni texturas a media escena. uso: node sed_tirones.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 200, height: 112 } });
  await p.goto('http://localhost:8123/?manual&juego&q=media');
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  await p.evaluate(async () => { kuwon.trama.soloCine = () => {}; await kuwon.capitulo('oceano'); });
  const l = [];
  for (const u of [-5, 3, 20, 45, 62, 72, 84, 92, 99, 106, 118, 130, 146, 152]) {
    l.push(await p.evaluate(u => {
      const K = kuwon, C = K.trama.escena.cine;
      if (u > C.u) { C.u = u; }
      const a = K.r.info.programs.length, t = K.r.info.memory.textures, g = K.r.info.memory.geometries;
      K.paso(0.01);
      return [u, K.r.info.programs.length - a, K.r.info.memory.textures - t, K.r.info.memory.geometries - g];
    }, u));
  }
  const mal = l.slice(1).filter(q => q[1] || q[2] > 0);
  console.log(mal.length ? 'FALLA' : 'OK   ', 'materiales nuevos por momento [segundo, programas, texturas, mallas]', JSON.stringify(l));
  await b.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 300)); process.exit(1); });
