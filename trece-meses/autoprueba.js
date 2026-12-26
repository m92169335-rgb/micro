'use strict';
// TreceMeses.exe --prueba: simula un teléfono dentro de la misma PC, mide y guarda el resultado en %APPDATA%/Trece Meses.
const fs = require('fs'), path = require('path'), WebSocket = require('ws'); const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = async ({ win, server, network, dir }) => {
  const js = c => win.webContents.executeJavaScript(c), res = { fecha: new Date().toISOString() };
  try {
    for (let i = 0; i < 160 && !await js("document.querySelector('#cargando').classList.contains('ya')"); i++) await wait(250);
    res.tarjeta = await js("(()=>{const g=document.createElement('canvas').getContext('webgl2'),x=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(x.UNMASKED_RENDERER_WEBGL)})()");
    res.redPublica = (await network()).public; await wait(1200); await shot('prueba_portada.png');
    const host = `127.0.0.1:${server.port}`, ws = new WebSocket(`ws://${host}/ws`, { origin: `http://${host}` }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); ws.send(JSON.stringify({ t: 'hola', code: server.code })); await wait(2500);
    const run = async s => { await js('prueba.input.samples.length=0'); const end = Date.now() + s * 1000; let i = 0; while (Date.now() < end) { const a = i++ / 60; ws.send(JSON.stringify({ t: 's', m: [Math.sin(a) * .7, Math.cos(a * .7) * .5], l: [Math.cos(a) * .4, 0], at: Date.now(), c: 1 })); await wait(8); } };
    res.alta = {}; for (const [k, q] of [['alta', 2], ['media', 1]]) { await js(`(()=>{const s=document.querySelector('#calidad');s.value=${q};s.onchange({target:s})})()`); await wait(1200); await run(5); const i = await js('prueba.info()'); res[k] = { cuadros: Math.round(i.fps), retraso: i.lat }; if (q === 2) await shot('prueba_juego.png'); }
    await js("(()=>{const s=document.querySelector('#calidad');s.value=2;s.onchange({target:s})})()"); res.ventana = win.getContentSize(); ws.close();
  } catch (e) { res.error = String(e.message || e); }
  fs.writeFileSync(path.join(dir, 'prueba.json'), JSON.stringify(res, null, 1));
  async function shot(n) { fs.writeFileSync(path.join(dir, n), (await win.webContents.capturePage()).toPNG()); }
};
