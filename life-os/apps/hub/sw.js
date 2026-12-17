// Hub service worker. Scope: this folder only (SPEC 4). Network first, cache fallback (offline).

const APP_PREFIX = 'lifeos-hub-';
const CACHE = `${APP_PREFIX}v2`;

const ASSETS = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest', './icon.svg',
  './data/model.js', './data/repo.js',
  './logic/backup.js', './logic/certs.js', './logic/coach.js', './logic/constants.js', './logic/dates.js', './logic/env.js',
  './logic/history.js', './logic/level.js', './logic/metrics.js', './logic/migrate.js', './logic/report.js',
  './logic/score.js', './logic/streak.js', './logic/titles.js', './logic/validate.js',
  './ui/backup.js', './ui/chart.js', './ui/day-detail.js', './ui/history.js', './ui/notify.js', './ui/onboarding.js',
  './ui/parts.js', './ui/report.js', './ui/settings.js', './ui/titles.js', './ui/today.js',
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
  // no-cache: always revalidate, so a new deploy never mixes with stale modules from the HTTP cache.
  event.respondWith(
    fetch(request, { cache: 'no-cache' })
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

// 21:00 alert tapped: focus the hub if it is open, otherwise open it.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const hub = windows.find((w) => new URL(w.url).pathname.startsWith(new URL(self.registration.scope).pathname));
      return hub ? hub.focus() : self.clients.openWindow('./');
    }),
  );
});
