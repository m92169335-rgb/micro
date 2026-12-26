'use strict';
// Servidor local del control: sirve la página del teléfono y recibe los controles.
// No depende de Electron, así que se puede probar solo (test/server.test.js).
const http = require('http');
const os = require('os');
const net = require('net');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EventEmitter } = require('events');
const { WebSocketServer } = require('ws');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const BUTTONS = new Set(['fire', 'context', 'pause']);
const LOST_MS = 1200;     // sin señal tanto tiempo => se pausa el juego
const RELEASE_MS = 450;   // sin señal tanto tiempo => se sueltan los controles
const VIRTUAL = /vethernet|virtualbox|vmware|hyper-v|wsl|tailscale|zerotier|docker|loopback|bluetooth|vpn/i;

function lanAddresses(ifaces = os.networkInterfaces()) {
  const out = [];
  for (const [name, list] of Object.entries(ifaces)) {
    if (VIRTUAL.test(name)) continue;
    for (const a of list || []) {
      if ((a.family !== 'IPv4' && a.family !== 4) || a.internal || a.address.startsWith('169.254.')) continue;
      const hotspot = a.address === '192.168.137.1';
      out.push({ name, address: a.address, hotspot, rank: hotspot ? 0 : /wi-?fi|wlan|inal/i.test(name) ? 1 : 2 });
    }
  }
  return out.sort((a, b) => a.rank - b.rank);
}

// Solo aparatos de la misma red: direcciones de casa o de la subred de algún adaptador de esta PC.
const isLocal = ip => {
  ip = String(ip).replace(/^::ffff:/, '');
  const near = new net.BlockList();
  for (const list of Object.values(os.networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && a.cidr) near.addSubnet(a.address, +a.cidr.split('/')[1]);
  if (net.isIPv4(ip) && near.check(ip)) return true;
  return ip === '127.0.0.1' || ip === '::1' || /^10\./.test(ip) || /^192\.168\./.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
};
const secret = n => crypto.randomBytes(n).toString('base64url');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const axis = v => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
const pair = v => Array.isArray(v) ? [axis(v[0]), axis(v[1])] : [0, 0];

class ControlServer extends EventEmitter {
  constructor({ root, port = 8137 }) {
    super();
    this.port = port;
    this.phone = null;
    this.state = 'waiting';          // waiting | connected | lost
    this.ui = {};
    this.files = new Map();
    for (const f of fs.readdirSync(root)) if (TYPES[path.extname(f)]) this.files.set('/' + f, path.join(root, f));
    this.files.set('/', path.join(root, 'index.html'));
    this.newSession();
  }

  newSession() {
    this.code = secret(12);
    this.token = null;
    this.lastButton = 0;
    if (this.phone) { this.send(this.phone, { t: 'no', why: 'replaced' }); this.phone.close(); this.phone = null; }
    this.release();
    this.setState('waiting');
    return this.code;
  }

  async listen() {
    for (let i = 0; ; i++) {
      try { await this.tryListen(this.port + i); this.port += i; break; }
      catch (e) { if (e.code !== 'EADDRINUSE' || i >= 10) throw e; }
    }
    this.watch = setInterval(() => this.checkAlive(), 60);
    return this.port;
  }

  tryListen(port) {
    return new Promise((resolve, reject) => {
      const server = http.createServer((q, r) => this.serve(q, r));
      server.once('error', reject);
      server.listen(port, '0.0.0.0', () => {
        this.http = server;
        this.wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048, perMessageDeflate: false,
          verifyClient: ({ req }) => isLocal(req.socket.remoteAddress) && this.sameOrigin(req) });
        this.wss.on('connection', ws => this.accept(ws));
        resolve();
      });
    });
  }

  sameOrigin(req) {
    try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
  }

  serve(req, res) {
    if (!isLocal(req.socket.remoteAddress)) { res.writeHead(403).end(); return; }
    this.emit('visit');
    const file = this.files.get(req.url.split('?')[0]);
    if (!file || req.method !== 'GET') { res.writeHead(404).end(); return; }
    const type = TYPES[path.extname(file)];
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer', 'Accept-Ranges': 'bytes' };
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(500).end(); return; }
      // Safari exige respuestas por rango para reproducir video.
      const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
      if (m && +m[1] < data.length) {
        const end = m[2] ? Math.min(+m[2], data.length - 1) : data.length - 1;
        if (end >= +m[1]) {
          res.writeHead(206, { ...headers, 'Content-Range': `bytes ${m[1]}-${end}/${data.length}`, 'Content-Length': end - m[1] + 1 });
          res.end(data.subarray(+m[1], end + 1)); return;
        }
      }
      res.writeHead(200, { ...headers, 'Content-Length': data.length }).end(data);
    });
  }

  accept(ws) {
    const timer = setTimeout(() => ws.close(), 4000);
    ws.on('error', () => {});
    ws.on('message', raw => {
      const now = Date.now();
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (ws !== this.phone) {
        if (m.t !== 'hola') return;
        clearTimeout(timer);
        this.login(ws, m);
        return;
      }
      this.handle(ws, m, now);
    });
    ws.on('close', () => {
      clearTimeout(timer);
      if (ws === this.phone) { this.phone = null; this.lose(); }
    });
  }

  login(ws, m) {
    if (this.token && same(m.token, this.token)) { /* el mismo teléfono regresa */ }
    else if (!this.token && same(m.code, this.code)) this.token = secret(24);   // el código sirve una sola vez
    else { this.send(ws, { t: 'no', why: this.token ? 'busy' : 'code' }); ws.close(); return; }
    const old = this.phone;
    this.phone = ws;
    if (old && old !== ws) old.close();
    this.lastSeen = Date.now();
    this.released = true;
    this.send(ws, { t: 'ok', token: this.token, last: this.lastButton });
    this.send(ws, { t: 'ui', ...this.ui });
    this.setState('connected');
  }

  handle(ws, m, now) {
    this.lastSeen = now;
    switch (m.t) {
      case 'p': this.send(ws, { t: 'q', a: m.a, b: now }); break;
      case 's':
        this.released = false;
        if (this.state !== 'connected') this.setState('connected');
        this.emit('sticks', { move: pair(m.m), look: pair(m.l), at: +m.at || 0, moved: !!m.c });
        break;
      case 'b':
        if (!Number.isSafeInteger(m.id) || !BUTTONS.has(m.b)) return;
        if (m.id > this.lastButton) {          // los repetidos no se aplican dos veces
          this.lastButton = m.id;
          if (m.d) this.released = false;
          this.emit('button', { button: m.b, down: !!m.d, at: +m.at || 0 });
        }
        this.send(ws, { t: 'a', id: m.id });
        break;
      case 'r': if (Number.isFinite(m.rtt)) this.emit('rtt', m.rtt); break;
      case 'c': this.emit('config', { sens: Math.max(.4, Math.min(2, +m.sens || 1)), inv: !!m.inv }); break;
      case 'adios': this.lose(); break;
    }
  }

  checkAlive() {
    if (this.state !== 'connected') return;
    const quiet = Date.now() - this.lastSeen;
    if (quiet > LOST_MS) this.lose(); else if (quiet > RELEASE_MS) this.release();
  }

  release() { if (!this.released) { this.released = true; this.emit('release'); } }
  lose() { this.release(); if (this.token) this.setState('lost'); }
  setState(s) { if (s !== this.state) { this.state = s; this.emit('state', s); } }
  send(ws, m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  setUi(ui) { Object.assign(this.ui, ui); this.send(this.phone, { t: 'ui', ...ui }); }
  effect(k) { this.send(this.phone, { t: 'fx', k }); }

  close() {
    clearInterval(this.watch);
    if (this.wss) for (const c of this.wss.clients) c.terminate();
    if (this.http) { this.http.closeAllConnections(); this.http.close(); }
  }
}
module.exports = { ControlServer, lanAddresses, isLocal };
