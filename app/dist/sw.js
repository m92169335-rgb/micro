// Guarda el juego en el teléfono para que abra rápido y sin internet.
const C = 'tecolote24-30100913';
const LOCAL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'three.module.min.js'];
const EXT = ["https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(LOCAL).then(() =>
    Promise.all(EXT.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})))
  )).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  // El juego: primero internet (para tener la versión nueva), si no hay, la guardada.
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put('index.html', cp)); return res; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // Lo demás (three.js, letras, íconos): primero lo guardado.
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok && (r.url.startsWith(self.location.origin) || /jsdelivr|fonts\.(googleapis|gstatic)/.test(r.url))) {
      const cp = res.clone(); caches.open(C).then(c => c.put(r, cp));
    }
    return res;
  })));
});
