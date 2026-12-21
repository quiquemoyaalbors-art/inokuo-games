// Inokuo Games: primero red, y si no hay conexión, la copia guardada.
const C = 'inokuo-games-v4';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
	if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return; // Supabase (contenido protegido) nunca se guarda
	e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(C).then((k) => k.put(e.request, c)); return r; })
		.catch(() => caches.match(e.request, {ignoreSearch: true})));
});
