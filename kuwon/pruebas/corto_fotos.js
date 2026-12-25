// Fotos del corto. uso: node corto_fotos.js acto "toma:seg,toma:seg,..." [ancho]   (sin lista: la mitad de cada toma)
const { chromium } = require('playwright');
const [, , id, lista = '', w = 480] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: Math.round(w * 9 / 16) } });
  p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 500)));
  p.on('console', m => m.type() === 'error' && console.log('ERR', m.text().slice(0, 300)));
  await p.goto('http://localhost:8123/?manual&juego&q=media');
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const n = await p.evaluate(async id => { const K = kuwon; K._r = K.r.render; K._d = K.efe.dibujar; K.r.render = K.efe.dibujar = () => {}; await K.acto(id); return K.trama.escena.def.tomas.map((q, i) => q.letra ? 0 : `${i}:${(q.d * .55).toFixed(1)}`).filter(Boolean); }, id);
  await p.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}canvas{visibility:visible!important}' });
  for (const q of lista ? lista.split(',') : n) {
    const [i, u] = q.split(':').map(Number);
    await p.evaluate(async ([i, u]) => { const K = kuwon, A = K.trama.escena; A.fuera = false; A.ve(i); for (let k = 0; k < u * 24; k++) { K.paso(1 / 24); if (k % 40 === 0) await new Promise(f => setTimeout(f)); } K.efe.dibujar = K._d; K.r.render = K._r; K.paso(1e-4); }, [i, u]);
    await p.screenshot({ path: `salida/c/K_${id}_${String(i).padStart(2, '0')}_${u}.png` });
    await p.evaluate(() => { kuwon.r.render = kuwon.efe.dibujar = () => {}; });
  }
  console.log(id, 'fotos', (lista ? lista.split(',') : n).length);
  process.exit(0);
})().catch(e => { console.log('FALLA', id, e.message.slice(0, 400)); process.exit(1); });
