// Fisica (Jolt) y efectos (Effekseer): vence robots, patea cosas y revisa que todo caiga, pare y se limpie.
// uso: node fisica.js [mundo] [fotos|no] [robots,separados]
const { chromium } = require('playwright');
(async () => {
  const zona = process.argv[2] || 'kirguistan';
  const fotos = process.argv[3] === 'fotos';
  const quienes = process.argv[4]?.split(',') || ['oficial', 'cachorro', 'muro', 'rastreador', 'garrapata', 'garza', 'yunque', 'madre', 'regulador'];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: fotos ? { width: 640, height: 360 } : { width: 320, height: 180 } });
  const er = new Set();
  p.on('pageerror', e => er.add((e.stack || e.message).slice(0, 500)));
  p.on('console', m => /error|warning/.test(m.type()) && !/swiftshader|GPU stall/i.test(m.text()) && er.add(m.text().slice(0, 400)));
  await p.exposeFunction('guarda', (n, d) => require('fs').writeFileSync(`${__dirname}/salida/fi_${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')));
  await p.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=media');
  await p.waitForFunction(() => globalThis.kuwon?.nidos, null, { timeout: 90000 });
  const r = await p.evaluate(
    async ([zona, fotos, T]) => {
      const K = kuwon;
      const dibujar = K.efe.dibujar;
      K.efe.dibujar = () => {};
      await K.ir(zona);
      const { fisica: F, fuegos: G, peligro: P, jug: J, mundo: W } = K;
      const sale = { jolt: F.listo, efk: G.listo, sueltos: F.l.length, donde: F.l.filter((_, i) => i % 3 === 0).map(c => c.casa.map(Math.round)) };
      const pasa = async (n, dt = 1 / 30) => {
        for (let i = 0; i < n; i++) {
          K.paso(dt);
          if (i % 20 === 0) await new Promise(f => setTimeout(f));
        }
      };
      const foto = async (n, x, y, z, d, alto = 1.2, g = 0.6) => {
        if (!fotos) return;
        K.efe.dibujar = dibujar;
        const c = K.trama.camara;
        K.trama.camara = cam => {
          cam.position.set(x + Math.sin(g) * d, y + alto, z + Math.cos(g) * d);
          cam.lookAt(x, y + 0.5, z);
        };
        K.paso(1 / 240);
        await globalThis.guarda(n, K.r.domElement.toDataURL('image/jpeg', 0.9));
        K.trama.camara = c;
        K.efe.dibujar = () => {};
      };
      K.nidos.l = [];
      await pasa(3);
      // lo suelto
      const s = F.l.find(c => c.tipo === 'suelto');
      if (s && T[0] !== 'cachorro') {
        const [x, , z] = s.casa;
        J.pos.set(x, W.altura(x, z + 1, s.casa[1] + 1), z + 1);
        J.giro = J.meta = Math.PI;
        const grupo = F.l.slice(0, 3);
        await pasa(20);
        sale.reposo = grupo.map(c => [c.k, +(c.p.y - c.casa[1]).toFixed(2), +Math.hypot(c.p.x - c.casa[0], c.p.z - c.casa[2]).toFixed(2)]);
        await foto('sueltos', x, s.casa[1] - 0.4, z, 3.4, 1.4, 2.6);
        const v = W.empujar(J.pos.x, J.pos.z - 0.6, 0, -1, 1.5, 1.35);
        await pasa(9);
        await foto('patada', x, s.casa[1] - 0.4, z - 1, 4, 1.4, 2.2);
        await pasa(150);
        sale.pateo = [v, ...grupo.map(c => [c.k, +(c.p.y - c.casa[1]).toFixed(2), +Math.hypot(c.p.x - c.casa[0], c.p.z - c.casa[2]).toFixed(2)])];
      }
      // robots vencidos
      await K.vida.traer([...T, 'oficial']);
      const [cx, cz] = zona === 'kirguistan' ? [-20, 150] : [J.pos.x, J.pos.z + 6];
      sale.robots = [];
      for (const k of T) {
        P.limpia();
        await pasa(2);
        J.vida = 1;
        J.pos.set(cx, W.altura(cx, cz, 1e4), cz - 3);
        const q = P.pon(k, cx, W.altura(cx, cz, 1e4), cz, Math.PI);
        await pasa(4);
        q.hp = 0.01;
        q.est = 'aturdido';
        P.dana(q, 0.4, 0, 1);
        const y0 = W.altura(cx, cz, 1e4);
        await pasa(4);
        await foto(k + '1', q.e.x, y0, q.e.z, 3.6 + q.e.s.alto * 0.5, 1.5, 2.3);
        await pasa(10);
        const cuerpo = F.l.find(c => c.e === q.e);
        const f = { k, cae: q.cae };
        const t0 = performance.now();
        await pasa(110);
        f.ms = +((performance.now() - t0) / 110).toFixed(2);
        if (cuerpo) {
          const ys = cuerpo.partes.map(a => a.b.GetPosition()).map(w => [w.GetX(), w.GetY(), w.GetZ()]);
          const alt = cuerpo.partes.map(a => {
            const w = a.b.GetPosition();
            const [X, Y, Z] = [w.GetX(), w.GetY(), w.GetZ()];
            return Y - W.altura(X, Z, Y + 0.6);
          });
          f.alto = [Math.min(...alt), Math.max(...alt)].map(v => +v.toFixed(2));
          f.lejos = +Math.hypot(q.e.x - cx, q.e.z - cz).toFixed(1);
          f.quieto = !cuerpo.partes.some(a => a.b.IsActive());
          f.ok = f.alto[0] > -0.25 && f.alto[1] < 1.1 && f.lejos < 9 && ys.flat().every(Number.isFinite);
        }
        await foto(k + '2', q.e.x, y0, q.e.z, 3.2 + q.e.s.alto * 0.4, 1.7, 2.3);
        sale.robots.push(f);
      }
      if (fotos) return sale;
      // se limpia solo
      await pasa(560);
      sale.quedan = [F.l.filter(c => c.tipo !== 'suelto').length, F.losetas.size, G.vivos.length];
      const libres = K.vida.esp.get('oficial').libres.length;
      sale.libres = libres;
      return sale;
    },
    [zona, fotos, quienes],
  );
  const mal = !r.jolt || !r.efk || r.robots.some(q => !q.ok) || r.quedan?.[0] || er.size;
  for (const q of r.robots) console.log(q.ok ? 'OK   ' : 'FALLA', JSON.stringify(q));
  delete r.robots;
  console.log(mal ? 'FALLA' : 'OK   ', zona, JSON.stringify(r));
  if (er.size) console.log('ERR', [...er].join('\n'));
  await b.close();
  process.exit(mal ? 1 : 0);
})().catch(e => {
  console.log('FALLA', e.message.slice(0, 900));
  process.exit(1);
});
