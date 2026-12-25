// Los nidos que estan sobre la ruta no salen durante la historia, pero si en el paseo libre.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  await p.goto('http://localhost:8123/?manual&juego&q=baja');
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const r = await p.evaluate(async () => {
    const K = kuwon, J = K.jug, T = K.trama, o = {};
    K.r.render = K.efe.dibujar = () => {};
    await K.capitulo('canones');
    const prueba = (nombre, historia) => {
      if (historia) { Object.defineProperty(T.escena, 'abierta', { value: true, configurable: true }); T.escena.paz = false; T.escena.actualizar = null; T.cola = []; T.dicho = null; T.menu = null; } else { T.escena = null; }
      for (const q of [...K.peligro.l]) K.peligro.quita(q);
      for (const n of K.nidos.l) { K.nidos.act = null; J.vehiculo = null; J.libre = true; J.estado = 'suelo'; J.pos.set(n.p[0] + 20, n.p[1] + 1, n.p[2]); K.nidos.actualizar(); o[nombre + ' ' + n.n.id] = K.peligro.l.length; for (const q of [...K.peligro.l]) K.peligro.quita(q); }
    };
    prueba('historia', true); prueba('libre', false);
    return o;
  });
  const ok = Object.keys(r).length === 6 && Object.entries(r).every(([k, v]) => k.startsWith('historia') ? v === 0 : v > 0);
  console.log(ok ? 'OK   ' : 'FALLA', 'nidos en el camino', JSON.stringify(r)); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('FALLA', e.message.slice(0, 300)); process.exit(1); });
