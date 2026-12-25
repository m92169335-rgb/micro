// La cara de alguien con el sol de lado y a contraluz, en dos versiones. uso: node piel.js especie salida hora puerto...
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [k, sal, hora, ...puertos] = process.argv.slice(2);
  await Promise.all(puertos.map(async P => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: 500, height: 500 } });
    p.on('console', m => m.type() === 'error' && console.log('ERR', m.text().slice(0, 400)));
    await p.goto(`http://localhost:${P}/?manual&juego&q=media`);
    await p.waitForFunction(() => globalThis.kuwon, null, { timeout: 60000 });
    const fotos = await p.evaluate(async ([k, hora]) => {
      const K = kuwon, D = K.efe.dibujar.bind(K.efe), F = [];
      K.efe.dibujar = () => {};
      await K.ir('superficie');
      K.zona.cielo.hora = +hora;
      const J = K.jug;
      J.pos.set(-3, 0.1, 290);
      for (let i = 0; i < 20; i++) K.paso(1 / 30);
      const e = K.vida.l.find(e => e.k === k);
      if (!e) return [];
      for (const da of [0.9, 2.7]) {
        K.efe.dibujar = (...q) => {
          const c = K.cam, d = K.aire?.dSol?.value || { x: 0.6, z: 0.4 };
          const az = Math.atan2(-d.x, -d.z), yaw = az + da, H = e.y + 1.6 * e.esc;
          c.near = 0.05; c.fov = 24; c.updateProjectionMatrix();
          c.position.set(e.x + Math.sin(yaw + 0.35) * 1.3, H + 0.02, e.z + Math.cos(yaw + 0.35) * 1.3);
          c.lookAt(e.x, H, e.z); c.updateMatrixWorld();
          return D(...q);
        };
        for (let i = 0; i < 6; i++) {
          const d = K.aire?.dSol?.value || { x: 0.6, z: 0.4 };
          e.x = -3; e.z = 286; e.y = 0; e.v = 0; e.yaw = Math.atan2(-d.x, -d.z) + da;
          K.paso(1 / 60);
        }
        F.push(K.r.domElement.toDataURL('image/png'));
      }
      return F;
    }, [k, hora]);
    fotos.forEach((f, i) => fs.writeFileSync(`${sal}_${P}_${i}.png`, Buffer.from(f.split(',')[1], 'base64')));
    await b.close();
  }));
  process.exit(0);
})().catch(e => { console.log('F', e.message.slice(0, 300)); process.exit(1); });
