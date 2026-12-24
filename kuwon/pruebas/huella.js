// Huella del juego: con el azar y el reloj fijos juega cada mundo y resume donde quedo todo.
// Dos versiones que hacen lo mismo dan la misma huella. uso: node huella.js salida.json mundo ...
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const [salida, ...mundos] = process.argv.slice(2);
  const navegador = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const huellas = {};
  for (const mundo of mundos) {
    const pagina = await navegador.newPage({ viewport: { width: 320, height: 180 } });
    pagina.on('pageerror', e => console.log('ERR', mundo, e.message.slice(0, 300)));
    await pagina.addInitScript(() => {
      let semilla = 7;
      globalThis.siembra = n => (semilla = n);
      Math.random = () => {
        semilla = (semilla * 16807) % 2147483647;
        return semilla / 2147483647;
      };
      let reloj = 0;
      performance.now = () => (reloj += 0.01);
    });
    await pagina.goto((process.env.KUWON_URL || 'http://localhost:8123/') + '?manual&juego&q=media');
    await pagina.waitForFunction(() => globalThis.kuwon, null, { timeout: 60000 });
    huellas[mundo] = await pagina.evaluate(async mundo => {
      const k = kuwon;
      k.efe.dibujar = () => {};
      await k.ir(mundo);
      const n = v => Math.round(v * 1000) / 1000;
      const tecla = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c }));
      const j = k.jug;
      const inicio = j.pos.clone();
      // el nacimiento de la gente depende de cuando llega cada archivo: se vuelve a sembrar todo ya cargado
      siembra(11);
      const toma = [];
      const anota = () =>
        toma.push({
          jug: [...j.pos.toArray(), j.giro, j.yaw, j.pit, j.agua, j.vida].map(n),
          estado: j.estado,
          clip: k.rob.actual,
          cam: [...k.cam.position.toArray(), ...k.cam.quaternion.toArray()].map(n),
          seres: k.vida.l.map(e => [e.s.k ?? '', n(e.x), n(e.y), n(e.z), n(e.yaw), e.clip?.n]),
          malos: k.peligro.l.map(q => [q.k, q.est, n(q.hp), n(q.e.x), n(q.e.z)]),
          cl: k.zona && [n(k.zona.cielo.hora), k.zona.cl?.f ?? 0],
          lotes: k.zona?.lotes.map(l => l.v).join(''),
          voz: document.querySelector('#voz').textContent,
        });
      const pasa = s => {
        for (let i = 0; i < s * 30; i++) k.paso(1 / 30);
        anota();
      };
      pasa(1);
      const guion = [
        [['KeyW'], 2],
        [['KeyW', 'ShiftLeft'], 2],
        [['KeyA'], 1],
        [['Space'], 0.1],
        [[], 1.2],
        [['KeyF'], 0.1],
        [[], 1],
        [['KeyC'], 0.1],
        [['KeyD'], 1.5],
        [['KeyC'], 0.1],
        [['KeyQ'], 0.1],
        [[], 1],
        [['KeyE'], 0.1],
        [[], 1],
        [['KeyR'], 0.1],
        [[], 2],
      ];
      const juega = () => {
        for (const [teclas, s] of guion) {
          teclas.forEach(c => tecla(c, true));
          pasa(s);
          teclas.forEach(c => tecla(c, false));
        }
      };
      juega();
      if (mundo !== 'fabrica') {
        j.pos.copy(inicio);
        k.peligro.nivel = 1;
        const tipos = ['rastreador', 'cachorro', 'oficial', 'celador', 'garrapata', 'madre', 'muro', 'libelula'];
        for (const [i, t] of tipos.entries()) {
          await k.vida.traer([t]).catch(() => 0);
          try {
            const q = k.peligro.pon(t, inicio.x + Math.sin(i) * 7, inicio.y, inicio.z + Math.cos(i) * 7, 0, {});
            if (q) q.est = 'persigue';
          } catch (e) {
            toma.push(['sin', t, e.message.slice(0, 60)]);
          }
        }
        siembra(5);
        k.peligro.alarma?.(inicio.x, inicio.z, 60);
        for (let v = 0; v < 3; v++) juega();
        j.arma = 'pistola';
        j.balas = 9;
        juega();
        k.peligro.limpia();
      }
      return toma;
    }, mundo);
    await pagina.close();
    console.log('huella', mundo, huellas[mundo].length);
  }
  fs.writeFileSync(salida, JSON.stringify(huellas));
  await navegador.close();
})().catch(e => {
  console.log('FALLA', e.message.slice(0, 500));
  process.exit(1);
});
