// Se enchufa a cualquier prueba: NODE_OPTIONS="--require ./audita.js" node viaje_final.js canones 0 70000
// Avisa cada mision que sale y cada rato en que el jugador puede moverse pero nada le dice a donde ir.
const pw = require('playwright'), lanza = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async o => {
  const b = await lanza(o), nueva = b.newPage.bind(b);
  b.newPage = async q => {
    const p = await nueva(q);
    p.on('console', m => m.text().startsWith('@@') && process.stderr.write(m.text() + '\n'));
    await p.addInitScript(() => {
      let ok = false;
      const pega = () => {
        const K = globalThis.kuwon; if (!K?.paso || !K.trama || ok) return; ok = true;
        const paso = K.paso; let s = 0, obj, hueco = 0, sin = 0, dicho = {};
        K.paso = dt => {
          const r = paso(dt), T = K.trama, J = K.jug; s += dt;
          if (!T.cap) return r;
          const o = document.querySelector('#meta')?.dataset.t ?? document.querySelector('#meta')?.textContent ?? '';
          if (o !== obj) { obj = o; console.log('@@ ' + T.cap + ' ' + s.toFixed(0) + 's MISION ' + o); }
          const R = K.inter?.hilo?.rumbo;
          if (R?.via && R.via !== R.visto_) { R.visto_ = R.via; const u = R.via.at(-1); if (!R.llego || R.n > 6000) console.log('@@ ' + T.cap + ' ' + s.toFixed(0) + 's RUTA ' + (R.llego ? 'larga' : 'NO LLEGA') + ' «' + o + '» de ' + R.o.map(Math.round) + ' a ' + R.d.map(Math.round) + ' acaba ' + u.map(Math.round) + ' n ' + R.n); else console.log('@@ ' + T.cap + ' RUTA bien ' + R.n); }
          const puede = J.libre && !T.menu && !T.dicho && !T.escena?.cine && !K.encargos?.act && !T.cola.length;
          const d = T.cap === 'fabrica' ? K.his?.destino() : T.destino(), f = T.escena?.fase ?? T.escena?.f ?? T.escena?.paso ?? '';
          hueco = puede && !d ? hueco + dt : 0; sin = puede && !o ? sin + dt : 0;
          for (const [n, v] of [['SIN DESTINO', hueco], ['SIN TEXTO', sin]]) { const k = n + T.cap + o + f; if (v > 2.5 && !dicho[k]) { dicho[k] = 1; console.log('@@ ' + T.cap + ' ' + s.toFixed(0) + 's ' + n + ' fase ' + f + ' «' + o + '» en ' + J.pos.toArray().map(q => q.toFixed(0))); } }
          return r;
        };
      };
      setInterval(pega, 20);
    });
    return p;
  };
  return b;
};
