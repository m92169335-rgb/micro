// En que se va el procesador en un mundo: node perfil.js mundo
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 240, height: 136 } }), c = await p.context().newCDPSession(p);
  await p.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=media'); await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  await p.evaluate(async m => { const K = kuwon, gl = K.r.getContext(); if (m !== 'fabrica') await K.ir(m); K.paso(1 / 60); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'blitFramebuffer', 'generateMipmap', 'texSubImage3D', 'texSubImage2D']) gl[k] = () => {}; for (let i = 0; i < 60; i++) K.paso(1 / 60); }, process.argv[2]);
  await c.send('Profiler.enable'); await c.send('Profiler.start'); const ms = await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 200; i++) kuwon.paso(1 / 60); return (performance.now() - t) / 200; });
  const { profile: P } = await c.send('Profiler.stop'), N = new Map(P.nodes.map(n => [n.id, n])), T = {}; P.samples.forEach((s, i) => { const n = N.get(s), k = n.callFrame.functionName + ':' + n.callFrame.lineNumber; T[k] = (T[k] || 0) + P.timeDeltas[i] / 1000 / 200; });
  console.log(process.argv[2], ms.toFixed(2) + ' ms por cuadro\n' + Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([k, v]) => v.toFixed(2) + ' ' + k).join('\n')); await b.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 300)); process.exit(1); });
