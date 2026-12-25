// Cuanto trabajo pide cada mundo: node peso.js calidad mundo ... -> dibujos, triangulos, programas, ms de codigo por cuadro
const { chromium } = require('playwright');
(async () => {
  const [q, ...mundos] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const mundo of mundos) {
    const p = await b.newPage({ viewport: { width: 480, height: 270 } });
    await p.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=' + q);
    await p.waitForFunction(() => globalThis.kuwon, null, { timeout: 60000 });
    const r = await p.evaluate(async mundo => {
      const K = kuwon, gl = K.r.getContext(), o = {};
      if (mundo !== 'fabrica') await K.ir(mundo);
      for (let i = 0; i < 3; i++) K.paso(1 / 30);
      const pasos = [], r0 = K.r.render.bind(K.r);
      K.r.render = (e, c) => { const a = K.r.info.render, d = a.calls, t = a.triangles; r0(e, c); pasos.push([e.children.length > 3 ? 'escena' : 'pase', a.calls - d, Math.round((a.triangles - t) / 1000)]); };
      K.paso(1 / 30); const uno = pasos.splice(0).filter(x => x[1] > 1); K.paso(1 / 30); const dos = pasos.splice(0).filter(x => x[1] > 1); K.r.render = r0;
      const P = {}; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'blitFramebuffer', 'generateMipmap', 'texSubImage3D', 'texSubImage2D']) { P[k] = gl[k]; gl[k] = () => {}; }
      const t = performance.now(); for (let i = 0; i < 60; i++) K.paso(1 / 60); const ms = (performance.now() - t) / 60; const d = K.efe.dibujar; K.efe.dibujar = () => {}; const t2 = performance.now(); for (let i = 0; i < 60; i++) K.paso(1 / 60); const ms2 = (performance.now() - t2) / 60; for (const k in P) gl[k] = P[k];
      return { uno, dos, programas: K.r.info.programs.length, codigoYllamadas: +ms.toFixed(1), soloCodigo: +ms2.toFixed(1), geos: K.r.info.memory.geometries, tex: K.r.info.memory.textures };
    }, mundo);
    console.log(mundo, JSON.stringify(r)); await p.close();
  }
  await b.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 300)); process.exit(1); });
