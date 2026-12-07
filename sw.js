// Naše kuchařka – offline podpora. Při změně souborů zvyšte číslo verze.
const VERZE = 'kucharka-v1';
const ZAKLAD = ['./', './index.html', './manifest.webmanifest', './icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERZE).then(c => c.addAll(ZAKLAD)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERZE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Samotná stránka: nejdřív internet (ať jsou vidět úpravy), bez signálu uložená kopie
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const kopie = res.clone(); caches.open(VERZE).then(c => c.put('./index.html', kopie)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Ikony a manifest, knihovna Firebase (pevná verze) a písma: z mezipaměti, jinak stáhnout
  const staticke =
    (url.origin === location.origin) ||
    (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) ||
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!staticke) return; // databáze a přihlášení jdou vždy přímo na internet

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const kopie = res.clone(); caches.open(VERZE).then(c => c.put(req, kopie)); }
      return res;
    }))
  );
});
