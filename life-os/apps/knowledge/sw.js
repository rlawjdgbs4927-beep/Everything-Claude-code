// Knowledge service worker. Scope: this folder only. Network first, cache fallback (offline).

const APP_PREFIX = 'lifeos-knowledge-';
const CACHE = `${APP_PREFIX}v2`;

const ASSETS = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest', './icon.svg',
  './data/repo.js', './data/certs-repo.js', './logic/certs.js', './ui/certs.js',
  './logic/constants.js', './logic/dates.js', './logic/migrate.js', './logic/score.js', './logic/srs.js',
  './logic/stats.js', './logic/validate.js',
  './ui/books.js', './ui/cards.js', './ui/chart.js', './ui/common.js', './ui/history.js', './ui/onboarding.js',
  './ui/review.js', './ui/settings.js', './ui/stats.js', './ui/timer.js', './ui/today.js',
  '../../shared/store.js', '../../shared/dom.js', '../../shared/format.js', '../../shared/tokens.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(APP_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })
        .then((hit) => hit ?? (request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))),
  );
});
