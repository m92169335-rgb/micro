// Vencer un robot y patear cosas no debe preparar programas nuevos en la tarjeta (eso causa tirones). uso: node fisica_tirones.js [mundo]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  const er = new Set();
  p.on('console', m => /error|warning/.test(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && er.add(m.text().slice(0, 300)));
  await p.addInitScript(() => {
    globalThis.nuevos = 0;
    const L = WebGL2RenderingContext.prototype.linkProgram;
    WebGL2RenderingContext.prototype.linkProgram = function (q) {
      globalThis.nuevos++;
      return L.call(this, q);
    };
  });
  await p.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=baja');
  await p.waitForFunction(() => globalThis.kuwon?.nidos, null, { timeout: 60000 });
  const r = await p.evaluate(async zona => {
    const K = kuwon;
    await K.ir(zona);
    const { peligro: P, jug: J, mundo: W, fisica: F } = K;
    const gl = K.r.getContext();
    const paso = async n => {
      for (let i = 0; i < n; i++) {
        K.paso(1 / 30);
        await new Promise(f => setTimeout(f));
      }
    };
    await paso(4);
    const antes = nuevos;
    const [x, , z] = F.l.find(c => c.tipo === 'suelto').casa;
    J.pos.set(x, W.altura(x, z + 1, J.pos.y + 3), z + 1);
    await paso(3);
    W.empujar(x, z, 0, -1, 1.5, 1.35);
    const k = ['oficial', 'cachorro', 'garrapata'].find(q => K.vida.esp.has(q)) || (await K.vida.traer(['cachorro']), 'cachorro');
    const q = P.pon(k, x + 2, W.altura(x + 2, z, J.pos.y + 1), z, 0);
    await paso(3);
    P.dana(q, 0.05, 1, 0);
    await paso(3);
    P.dana(q, 9, 1, 0);
    await paso(14);
    let e;
    const fallas = [];
    while ((e = gl.getError())) fallas.push(e);
    return { nuevos: nuevos - antes, cae: q.cae, gl: fallas, total: nuevos };
  }, process.argv[2] || 'kirguistan');
  const mal = r.nuevos || r.gl.length || !r.cae || er.size;
  console.log(mal ? 'FALLA' : 'OK   ', JSON.stringify(r), [...er].join(' | '));
  await b.close();
  process.exit(mal ? 1 : 0);
})().catch(e => {
  console.log('FALLA', e.message.slice(0, 400));
  process.exit(1);
});
