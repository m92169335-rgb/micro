// Calcula las versiones ligeras de la fabrica y del robot. Los vertices no cambian: cada version es otra lista de triangulos.
// uso: NODE_PATH=carpeta_con_meshoptimizer/node_modules node aligera.cjs   (con el juego servido en localhost:8123)
const fs = require('fs');
const path = require('path');
const ERRORES = [0.0025, 0.008, 0.025]; // metros que se puede desviar cada version
(async () => {
  const { MeshoptSimplifier: S } = await import(require.resolve('meshoptimizer').replace(/index[^/]*$/, 'meshopt_simplifier.js')).catch(() => import(path.join(process.env.NODE_PATH, 'meshoptimizer/meshopt_simplifier.js')));
  await S.ready;
  const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
  const navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pagina = await navegador.newPage();
  await pagina.goto('http://localhost:8123/?manual&juego&q=baja');
  await pagina.waitForFunction(() => globalThis.kuwon, null, { timeout: 60000 });
  const mallas = await pagina.evaluate(() => {
    const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    const plano = (a, n) => { const o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) o[i * n + c] = a.getComponent(i, c); return o; };
    return [...kuwon.mundo.geos, ['robot', kuwon.rob.cuerpo.geometry]].map(([clave, g]) => ({ clave, p: b64(plano(g.attributes.position, 3)), n: b64(plano(g.attributes.normal, 3)), i: b64(Uint32Array.from(g.index ? g.index.array : [...Array(g.attributes.position.count).keys()])), hay: !!g.index }));
  });
  await navegador.close();
  const de = (t, T) => { const b = Buffer.from(t, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const lista = {}, trozos = []; let desde = 0, antes = 0; const cuenta = [0, 0, 0];
  for (const m of mallas) {
    const P = de(m.p, Float32Array), N = de(m.n, Float32Array), I = de(m.i, Uint32Array); if (I.length < 180) continue;
    const escala = S.getScale(P, 3), ancho = P.length / 3 > 65535 ? 4 : 2, n = []; antes += I.length / 3; let previo = I.length;
    ERRORES.forEach((e, k) => {
      const err = m.clave === 'robot' ? [0.0012, 0.004, 0.012][k] : e;
      const [J, hecho] = S.simplifyWithAttributes(I, P, 3, N, 3, [0.35, 0.35, 0.35], null, 36, err / escala, ['Prune']);
      cuenta[k] += J.length / 3; const T = ancho === 4 ? Uint32Array.from(J) : Uint16Array.from(J); const b = Buffer.from(T.buffer); if (!J.length || J.length > previo * 0.92) { if (k < 2) n.push(n.at(-1) || null); else n.push(n.at(-1) || null); return; }
      previo = J.length; n.push([+Math.max(hecho * escala, err * 0.25).toFixed(5), desde, J.length]); trozos.push(b); desde += b.length; if (desde % 4) { trozos.push(Buffer.alloc(4 - (desde % 4))); desde += 4 - (desde % 4); }
    });
    const buenos = n.filter(Boolean); if (buenos.length) lista[m.clave] = { ancho, n: [...n].map(q => q || [0, ...entero(m)]) };
    function entero() { const T = ancho === 4 ? I : Uint16Array.from(I), b = Buffer.from(T.buffer), r = [desde, I.length]; trozos.push(b); desde += b.length; if (desde % 4) { trozos.push(Buffer.alloc(4 - (desde % 4))); desde += 4 - (desde % 4); } return r; }
  }
  let cab = Buffer.from(JSON.stringify(lista)); cab = Buffer.concat([cab, Buffer.alloc((4 - (cab.length % 4)) % 4, 32)]); const L = Buffer.alloc(4); L.writeUInt32LE(cab.length);
  const F = path.join(__dirname, '../juego/modelos/fabrica_niveles.bin'); fs.writeFileSync(F, Buffer.concat([L, cab, ...trozos]));
  console.log('mallas', mallas.length, 'con versiones', Object.keys(lista).length, 'triangulos de pieza', antes, '->', cuenta, Math.round(fs.statSync(F).size / 1024) + ' KB', 'robot', JSON.stringify(lista.robot?.n.map(q => [q[0], q[2] / 3])), 'dormido#0', JSON.stringify(lista['dormido#0']?.n.map(q => [q[0], q[2] / 3])));
})().catch(e => { console.error('FALLA', e.message.slice(0, 500)); process.exit(1); });
