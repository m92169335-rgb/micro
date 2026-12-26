'use strict';
const { app, BrowserWindow, ipcMain, protocol, shell, Menu } = require('electron');
const path = require('path'), fs = require('fs'), { execFile } = require('child_process');
const qrcode = require('qrcode-generator');
const { ControlServer, lanAddresses } = require('./server');

app.commandLine.appendSwitch('force_high_performance_gpu');            // usar la RTX y no la gráfica integrada
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.setName('Trece Meses');
if (!app.requestSingleInstanceLock()) app.quit();
protocol.registerSchemesAsPrivileged([{ scheme: 'juego', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const ROOTS = [path.join(__dirname, 'game'), path.join(__dirname, 'assets'), path.join(__dirname, 'phone')];
let win, server, pick = 0;
const send = (ch, v) => { if (win && !win.isDestroyed()) win.webContents.send(ch, v); };

function address() {
  const list = lanAddresses(), a = list[pick % (list.length || 1)];
  if (!a) return { url: null, count: 0 };
  const url = `http://${a.address}:${server.port}/#${server.code}`, q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), rows = []; for (let y = 0; y < n; y++) { let r = ''; for (let x = 0; x < n; x++) r += q.isDark(y, x) ? '1' : '0'; rows.push(r); }
  return { url, rows, name: a.name, ip: a.address, hotspot: a.hotspot, count: list.length };
}
// ¿Windows trata este Wi-Fi como red pública? Entonces el firewall no deja entrar al teléfono.
const network = () => new Promise(r => {
  if (process.platform !== 'win32') return r({ public: false });
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "(Get-NetConnectionProfile | Where-Object { $_.IPv4Connectivity -ne 'Disconnected' } | ForEach-Object { $_.InterfaceAlias + '=' + $_.NetworkCategory }) -join ';'"], { windowsHide: true, timeout: 9000 },
    (e, out) => { const a = address(), hit = String(out || '').trim().split(';').find(x => x.split('=')[0] === a.name); r({ public: !!hit && /public/i.test(hit) }); });
});

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  protocol.handle('juego', async req => {
    const p = decodeURIComponent(new URL(req.url).pathname);
    for (const root of ROOTS) { const f = path.join(root, p); if (!f.startsWith(root + path.sep)) continue; try { return new Response(await fs.promises.readFile(f), { headers: { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' } }); } catch {} }
    return new Response('', { status: 404 });
  });
  server = new ControlServer({ root: path.join(__dirname, 'phone') });
  for (const e of ['sticks', 'button', 'release', 'config', 'rtt', 'visit']) server.on(e, v => send('radio', [e, v]));
  server.on('state', v => send('radio', ['state', v]));
  try { await server.listen(); } catch (e) { server.failed = e.message; }
  win = new BrowserWindow({ width: 1280, height: 720, fullscreen: !process.argv.includes('--ventana'), backgroundColor: '#12140d', show: false, title: 'Trece Meses',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
  win.loadURL('juego://app/index.html');
  if (process.argv.includes('--prueba')) win.webContents.once('did-finish-load', () => require('./autoprueba')({ win, server, network, dir: app.getPath('userData') }).finally(() => app.quit()));
});
app.on('window-all-closed', () => { if (server) server.close(); app.quit(); });
app.on('second-instance', () => { if (win) { win.restore(); win.focus(); } });

ipcMain.handle('info', async () => ({ ...address(), state: server.state, failed: server.failed }));
ipcMain.handle('network', network);
ipcMain.handle('newCode', () => { server.newSession(); return address(); });
ipcMain.handle('nextAddress', () => { pick++; return address(); });
ipcMain.on('ui', (_, v) => server.setUi(v));
ipcMain.on('open', (_, k) => { const u = { wifi: 'ms-settings:network-wifi', hotspot: 'ms-settings:network-mobilehotspot', firewall: 'ms-settings:windowsdefender' }[k]; if (u) { win.setFullScreen(false); shell.openExternal(u); } });
ipcMain.on('latency', (_, v) => fs.promises.writeFile(path.join(app.getPath('userData'), 'latencia.json'), JSON.stringify(v, null, 1)).catch(() => {}));
ipcMain.on('quit', () => app.quit());
