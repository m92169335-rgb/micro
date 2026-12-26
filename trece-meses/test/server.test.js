const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const WebSocket = require('ws');
const { ControlServer, lanAddresses, isLocal } = require('../server');
let s, log;
const wait = ms => new Promise(r => setTimeout(r, ms));
beforeEach(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-'));
  fs.writeFileSync(path.join(root, 'index.html'), 'hola');
  s = new ControlServer({ root, port: 18137 }); await s.listen(); const mine = log = [];
  for (const e of ['sticks', 'button', 'release', 'state']) s.on(e, v => mine.push([e, v]));
});
afterEach(() => s.close());
async function phone(hello, origin) {
  const host = `127.0.0.1:${s.port}`;
  const ws = new WebSocket(`ws://${host}/ws`, { origin: origin || `http://${host}` });
  ws.got = []; ws.on('message', d => ws.got.push(JSON.parse(d)));
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  ws.tx = m => ws.send(JSON.stringify(m)); ws.tx({ t: 'hola', ...hello }); await wait(40);
  return ws;
}
const buttons = () => log.filter(l => l[0] === 'button').map(l => l[1]);

test('código bueno conecta; el mismo código no sirve para otro teléfono', async () => {
  const code = s.code, a = await phone({ code });
  assert.equal(a.got[0].t, 'ok'); assert.equal(s.state, 'connected');
  const b = await phone({ code });
  assert.deepEqual(b.got[0], { t: 'no', why: 'busy' }); assert.equal(s.state, 'connected');
});
test('código malo se rechaza y no puede mover nada', async () => {
  const a = await phone({ code: 'x' }); a.tx({ t: 's', m: [1, 0], l: [0, 0] }); await wait(30);
  assert.equal(a.got[0].t, 'no'); assert.equal(log.length, 0);
});
test('otra página web no puede abrir la conexión', async () => {
  await assert.rejects(phone({ code: s.code }, 'http://malo.example'));
});
test('solo se entregan archivos de la carpeta del control', async () => {
  const get = p => new Promise(r => require('http').get({ port: s.port, path: p }, x => { x.resume(); r(x.statusCode); }));
  assert.equal(await get('/'), 200); assert.equal(await get('/../server.js'), 404); assert.equal(await get('/%2e%2e/server.js'), 404);
});
test('botón repetido se confirma dos veces pero se aplica una', async () => {
  const a = await phone({ code: s.code }), m = { t: 'b', id: 5, b: 'fire', d: 1 };
  a.tx(m); a.tx(m); await wait(30);
  assert.equal(buttons().length, 1); assert.equal(a.got.filter(x => x.t === 'a').length, 2);
});
test('corte: suelta controles, y al volver no se pierde ni se duplica un botón', async () => {
  const a = await phone({ code: s.code }), token = a.got[0].token;
  a.tx({ t: 's', m: [1, 0], l: [0, 0] }); a.tx({ t: 'b', id: 1, b: 'fire', d: 1 }); await wait(20);
  a.terminate(); await wait(40);
  assert.equal(s.state, 'lost'); assert.ok(log.some(l => l[0] === 'release'));
  const b = await phone({ token }); assert.equal(s.state, 'connected');
  b.tx({ t: 'b', id: 1, b: 'fire', d: 1 }); b.tx({ t: 'b', id: 2, b: 'fire', d: 0 }); await wait(30);
  assert.deepEqual(buttons().map(x => x.down), [true, false]);
});
test('silencio sin cerrar la conexión: suelta, luego marca perdido, y vuelve solo', async () => {
  const a = await phone({ code: s.code }); a.tx({ t: 's', m: [1, 0], l: [0, 0] });
  await wait(650); assert.ok(log.some(l => l[0] === 'release')); assert.equal(s.state, 'connected');
  await wait(800); assert.equal(s.state, 'lost');
  a.tx({ t: 's', m: [0, 0], l: [0, 0] }); await wait(30); assert.equal(s.state, 'connected');
});
test('valores fuera de rango se limitan', async () => {
  const a = await phone({ code: s.code }); a.tx({ t: 's', m: [99, 'x'], l: null }); a.send('basura'); a.send('null'); await wait(30);
  const v = log.find(l => l[0] === 'sticks')[1]; assert.deepEqual([v.move, v.look], [[1, 0], [0, 0]]);
});
test('sesión nueva expulsa al teléfono anterior', async () => {
  const a = await phone({ code: s.code }), token = a.got[0].token; s.newSession(); await wait(30);
  assert.equal(s.state, 'waiting'); assert.equal((await phone({ token })).got[0].t, 'no');
});
test('elige la IP del Wi-Fi e ignora adaptadores inútiles', () => {
  const v4 = address => [{ family: 'IPv4', internal: false, address }];
  const l = lanAddresses({ Ethernet: v4('169.254.202.14'), 'vEthernet (WSL)': v4('172.20.0.1'), 'Ethernet 2': v4('10.0.0.4'), 'Wi-Fi': v4('192.168.1.7') });
  assert.deepEqual(l.map(x => x.address), ['192.168.1.7', '10.0.0.4']);
  assert.ok(isLocal('::ffff:192.168.1.2') && !isLocal('8.8.8.8'));
});
