/* Radiovs: guarda la app en el celu (no las radios). Primero pide lo nuevo; sin señal usa lo guardado.
   Solo borra lo suyo: otras apps comparten esta dirección. */
const C = 'radiovs-2', F = ['./', 'index.html', 'radio.css', 'app.css', 'manifest.webmanifest', 'icono-192.png', ...['base', 'radios-ar', 'am', 'radiogrilla', 'radio', 'pocket', 'arranque', 'hls.min'].map(x => 'js/' + x + '.js')];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('radiovs-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), mio = new URL('./', self.location).href;
  if (e.request.method !== 'GET' || !u.href.startsWith(mio)) return;   // el audio y los datos van directo
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch:true }).then(r => r || Response.error())));
});
