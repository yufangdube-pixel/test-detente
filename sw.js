// Service worker : garde l'application ET ses sons dans le téléphone, pour qu'elle s'ouvre et joue sans réseau.
importScripts('sounds.js'); // la liste des sons intégrés (SOUNDS)
// Les noms des caches gardent « detente », l'ancien nom de l'appli : les changer ferait tout retélécharger aux téléphones.
const CACHE = 'detente-v27';
// Les sons sont gardés à part : ils ne sont pas retéléchargés à chaque mise à jour de l'appli.
// Change ce nom SEULEMENT quand un fichier son change (detente-sons-v2 devient detente-sons-v3).
const SOUNDS_CACHE = 'detente-sons-v2';
const FILES = ['./', 'index.html', 'style.css', 'theme.js', 'filtres.js', 'sounds.js', 'app.js', 'dm-sans.woff', 'manifest.webmanifest', 'favicon-32.png', 'icon-192.png'];

// skipWaiting + claim : une nouvelle version prend la place de l'ancienne dès que possible, sans attendre que tous les onglets soient fermés.
self.addEventListener('install', (e) => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(FILES);
  // Les sons (environ 3,5 Mo) : un échec, par exemple un réseau coupé, n'empêche pas l'installation.
  // Un son qui manque sera gardé la première fois qu'il joue avec le réseau (voir « fetch » plus bas).
  try {
    const s = await caches.open(SOUNDS_CACHE);
    await Promise.all(SOUNDS.map(async (x) => { if (!(await s.match(x.file))) await s.add(x.file); }));
  } catch {}
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== SOUNDS_CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
    // Un son joué avec le réseau est gardé pour la prochaine fois (réponse complète seulement, pas un morceau).
    if (res.status === 200 && /\.wav$/i.test(new URL(e.request.url).pathname)) {
      const copy = res.clone();
      caches.open(SOUNDS_CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    }
    return res;
  })));
});
