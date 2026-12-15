// Body service worker. Scope: this folder only. Network first, cache fallback (offline).

const APP_PREFIX = 'lifeos-body-';
const CACHE = `${APP_PREFIX}v4`;

const ASSETS = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest', './icon.svg',
  './data/repo.js',
  './logic/constants.js', './logic/dates.js', './logic/env.js', './logic/exercises.js', './logic/home.js', './logic/migrate.js', './logic/program.js', './logic/progression.js',
  './logic/score.js', './logic/stats.js', './logic/text.js', './logic/validate.js', './logic/weight.js',
  './ui/backup.js', './ui/chart.js', './ui/exercise-card.js', './ui/food.js', './ui/goals-form.js', './ui/onboarding.js', './ui/parts.js',
  './ui/settings.js', './ui/stats-body.js', './ui/stats.js', './ui/today.js', './ui/workout.js',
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
  // no-cache: always revalidate with the server, so a new deploy never mixes with
  // modules the HTTP cache still holds from the previous version (GitHub Pages: max-age=600).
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
