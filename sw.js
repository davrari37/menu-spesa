// Tiene l'app sul telefono, così si apre anche senza rete. Non tocca mai i dati, che stanno in localStorage.
// A ogni pubblicazione va aumentato questo numero: è ciò che fa arrivare l'aggiornamento.
const VERSION = '1.3';
const PREFIX = 'menu-spesa-', CACHE = PREFIX + VERSION;
const FILES = ['./', 'stile.css', 'manifest.webmanifest', 'js/app.js', 'js/logica.js', 'js/tabelle.js', 'js/temi.js', 'js/cartolina.js', 'icone/icona-180.png', 'icone/icona-192.png', 'icone/icona-512.png'];

self.addEventListener('install', e => e.waitUntil(
  // "reload" salta la memoria del browser, che potrebbe avere ancora i file vecchi.
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('message', e => { if (e.data === 'aggiorna') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
