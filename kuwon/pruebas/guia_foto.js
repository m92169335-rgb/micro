// Foto del panel de misiones, el hilo y el faro. uso: node guia_foto.js capitulo segundos salida [pausa]
const { chromium } = require('playwright'); const [, , cap, seg, sal, pausa] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1120, height: 630 } }); const er = [];
  p.on('pageerror', e => er.push(e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && er.push(m.text().slice(0, 300)));
  await p.goto('http://localhost:8123/?manual&juego&q=baja'); await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const r = await p.evaluate(async ([cap, seg]) => {
    const K = kuwon, D = K.efe.dibujar, RR = K.r.render; K.r.render = K.efe.dibujar = () => {}; await K.capitulo(cap); let peor = 0;
    for (let i = 0; i < seg * 30; i++) { const q = performance.now(); K.paso(1 / 30); if (i > 60) peor = Math.max(peor, performance.now() - q); if (i % 4 === 0) await null; if (K.trama.menu) K.trama.menu.ok(0); }
    const T = K.trama, h = K.inter.hilo; if (!h.vivo) { h.lanza(T.destino()); } for (let i = 0; i < 60; i++) { K.paso(1 / 30); await null; }
    const d = T.destino(); if (d) K.jug.yaw = Math.atan2(d[0] - K.jug.pos.x, d[1] - K.jug.pos.z); for (let i = 0; i < 20; i++) K.paso(1 / 30); K.efe.dibujar = D; K.r.render = RR; if (K.zona) K.zona.tl = 0; K.paso(1 / 60); K.paso(1 / 60); { const g = K.r.getContext(); g.finish(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }
    return { d, pos: K.jug.pos.toArray().map(Math.round), llego: h.rumbo.llego, n: h.rumbo.n, via: h.rumbo.via?.length, faro: K.inter.faro.g.position.toArray().map(q => +q.toFixed(1)), ve: K.inter.faro.g.visible, peor: Math.round(peor), txt: document.querySelector('#meta').innerText };
  }, [cap, +seg]);
  console.log(cap, JSON.stringify(r), er.join('|'));
  if (pausa) await p.evaluate(() => { kuwon.pausar(); document.querySelector('#verMisiones').click(); });
  await p.waitForTimeout(600); await p.screenshot({ path: __dirname + '/salida/' + sal + '.jpg', type: 'jpeg', quality: 85, timeout: 70000 }); console.log(cap, JSON.stringify(r), er.join('|')); process.exit(0);
})().catch(e => { console.log('FALLA', e.message.slice(0, 500)); process.exit(1); });
