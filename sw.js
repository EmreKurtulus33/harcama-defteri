// Çevrimdışı çalışma: uygulama dosyaları ve okuma motoru ilk açılışta telefona kaydedilir.
const VERSION = '5e5aa3ae6f';
const CACHE = 'harcama-' + VERSION;
const FILES = [
  "./",
  "app.js",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "index.html",
  "manifest.webmanifest",
  "maskable-512.png",
  "tesseract.min.js",
  "tur.traineddata.gz",
  "worker.min.js"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('harcama-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Sayfa: önce ağ (güncelleme için), olmazsa kayıtlı kopya
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./', { ignoreSearch: true }).then((r) => r || caches.match('index.html'))),
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (r) =>
        r ||
        fetch(req).then((res) => {
          // Okuma motoru çekirdeği ilk kullanımda saklanır
          if (res.ok && /tesseract-core-/.test(new URL(req.url).pathname)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
