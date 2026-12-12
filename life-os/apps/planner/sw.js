// Offline cache for the planner app shell. Scope: this folder only (SPEC 4).
// Bump the version on every deploy. Only same-origin GETs are cached:
// Google API calls always go to the network.
const VERSION = 4;
const CACHE = `lifeos-planner-v${VERSION}`;
const ASSETS = [
  './', './index.html', './app.js', './style.css', './manifest.webmanifest', './icon.svg',
  './logic/backup.js', './logic/career.js', './logic/coach.js', './logic/dates.js', './logic/gcal.js',
  './logic/migrate.js', './logic/month.js', './logic/recurrence.js', './logic/result.js', './logic/score.js',
  './logic/settings.js', './logic/stats.js', './logic/tasks.js',
  './ui/calendar-data.js', './ui/calendar-panel.js', './ui/career-panel.js', './ui/chart.js',
  './ui/day-card.js', './ui/day-close.js', './ui/month.js', './ui/dom.js', './ui/gcal-client.js', './ui/notify.js', './ui/onboarding.js',
  './ui/recurring.js', './ui/repo.js', './ui/settings.js', './ui/stats.js', './ui/task-list.js',
  './ui/today.js', './ui/week.js',
  '../../shared/store.js', '../../shared/tokens.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => key.startsWith('lifeos-planner-') && key !== CACHE)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true })
    .then((hit) => hit ?? fetch(event.request)));
});
