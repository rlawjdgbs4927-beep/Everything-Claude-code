// Journal service worker. Scope: this folder only. Network first, cache fallback (offline).

const APP_PREFIX = 'lifeos-journal-';
const CACHE = `${APP_PREFIX}v2`;

const ASSETS = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest', './icon.svg',
  './data/repo.js',
  './logic/constants.js', './logic/context.js', './logic/dates.js', './logic/daytrade.js', './logic/migrate.js', './logic/notes.js', './logic/patterns.js',
  './logic/score.js', './logic/stats.js', './logic/text.js', './logic/validate.js', './logic/weekly.js',
  './ui/chart.js', './ui/daytrade.js', './ui/dom.js', './ui/editor.js', './ui/history.js', './ui/notes.js', './ui/onboarding.js',
  './ui/settings.js', './ui/stats.js', './ui/today.js', './ui/weekly.js',
  '../../shared/store.js', '../../shared/format.js', '../../shared/tokens.css',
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
