const V = 'fmfragotimes-celu-3', F = ['./', 'index.html', 'style.css', 'app.js', 'worklets.js', 'enc-worker.js', 'lamejs.iife.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/barlow-semi-condensed-latin-400-normal.woff2', 'fonts/barlow-semi-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/yellowtail-latin-400-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Solo borra versiones viejas de esta app: las otras apps del mismo sitio tienen las suyas
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fmfragotimes-celu-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/compartir')) { e.respondWith((async () => { try { const f = await e.request.formData(), c = await caches.open('fmfragotimes-llega'), t = Date.now(); let i = 0; for (const a of f.getAll('audio')) if (a && a.size) await c.put(`./llega/${t}-${i++}`, new Response(a, { headers: { 'content-type': a.type || 'audio/ogg', 'x-nombre': encodeURIComponent(a.name || 'audio') } })); const s = ['url', 'text', 'title'].map(k => f.get(k) || '').join('\n').trim(); if (s) await c.put(`./llega/${t}-texto`, new Response(s, { headers: { 'x-texto': '1' } })); if (await c.match('./grabando')) { const L = await self.clients.matchAll({ type: 'window' }); if (L.length) { L.forEach(x => x.postMessage('llega')); return new Response(null, { status: 204 }); } } } catch {} return Response.redirect('./?llega=1', 303); })()); return; }
  if (e.request.method !== 'GET') return;
  // Primero lo nuevo; sin señal, lo guardado
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !u.search) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
