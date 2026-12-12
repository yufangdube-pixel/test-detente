// Service worker minimal : met en cache l'application (sans l'audio) pour qu'elle s'ouvre hors connexion.
const CACHE = 'detente-v18';
const FILES = ['./', 'index.html', 'style.css', 'theme.js', 'filtres.js', 'sounds.js', 'app.js', 'dm-sans.woff', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// skipWaiting + claim : une nouvelle version prend la place de l'ancienne dès que possible, sans attendre que tous les onglets soient fermés.
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
