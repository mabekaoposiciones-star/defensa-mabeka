// Defensa MABEKA · funciona sin conexión después de la primera visita.
const V = 'defensa-mabeka-v2';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/data.js', 'js/analisis.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const grande = u.pathname.includes('/vendor/') || u.hostname === 'storage.googleapis.com' || u.hostname.includes('fonts.g');
  if (grande) { // primero la caché: librería, modelos y fuentes no cambian
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; })));
    return;
  }
  if (u.origin !== location.origin) return;
  // la app: primero la red, para recibir las actualizaciones
  e.respondWith(fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
