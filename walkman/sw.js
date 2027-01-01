/* Walkman: guarda la app en el celu (no la música). Primero pide lo nuevo; sin señal usa lo guardado.
   Solo borra lo suyo: otras apps comparten esta dirección. */
const C = 'walkman-1', F = ['./', 'manifest.webmanifest', 'icono-192.png', 'fuente-600.woff2', 'fuente-mano.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('walkman-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), mio = new URL('./', self.location).href;
  if (e.request.method !== 'GET' || !u.href.startsWith(mio)) return;
  const k = u.origin + u.pathname;   // sin lo que venga después del "?"
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(k, c)); } return r; })
    .catch(() => caches.match(k).then(r => r || Response.error())));
});
