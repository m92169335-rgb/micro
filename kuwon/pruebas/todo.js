// Corre todas las pruebas del juego armado (antes: juego/armar_juego.sh). Uso: node pruebas/todo.js
// Va de una en una para no llenar la memoria. Necesita Playwright. Las fotos quedan en pruebas/salida (no se guardan en git).
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const raiz = path.join(__dirname, '../juego/salida/kuwon'), tipos = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const pruebas = [['partida.mjs'], ['fabrica'], ['menu'], ['celular'], ['sin_lluvia'], ['mundos', 'kirguistan', 'prision', 'canones'], ['mundos', 'raices', 'superficie', 'celestial'], ['mundos', 'oceano', 'africa', 'archipielago', 'fabrica'], ['persecucion', 'todo'], ['persecucion', 'juega'], ['persecucion', 'fin'], ['granja', 'todo'], ['granja', '6'], ['captura', 'captura', 'logica', 'pelea'], ['captura', 'prision']];
const malo = /FALLA|ERR|^MAL|NO ABRIO|Error|NUNCA|NO LLEGO|BAJO TIERRA|no cargo|!!|^\d+s (con|fallo|[45]\d\d) /m;
fs.mkdirSync(path.join(__dirname, 'salida'), { recursive: true });
const s = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(raiz)) { r.writeHead(403).end(); return; } fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
s.listen(0, '127.0.0.1', async () => {
  const KUWON_URL = `http://localhost:${s.address().port}/`; let mal = 0; const cola = [...pruebas];
  const una = ([n, ...a]) => new Promise(fin => { let o = ''; const h = spawn(process.execPath, [path.join(__dirname, n.includes('.') ? n : n + '.js'), ...a], { env: { ...process.env, KUWON_URL }, timeout: 170000 }); h.stdout.on('data', d => o += d); h.stderr.on('data', d => o += d); h.on('close', c => { const ok = c === 0 && !malo.test(o); if (!ok) mal++; console.log(`${ok ? 'BIEN' : 'MAL '} ${[n, ...a].join(' ')}${ok ? '' : '\n' + o.slice(-1500)}`); fin(); }); });
  await Promise.all([0].map(async () => { while (cola.length) await una(cola.shift()); }));
  console.log(mal ? `${mal} con problemas` : 'Todo bien'); s.close(); process.exit(mal ? 1 : 0); });
