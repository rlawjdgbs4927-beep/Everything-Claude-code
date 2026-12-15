// Entry point: routing, header, tab bar. Screens live in ui/.

import { mount, showMessage } from '../../shared/dom.js';
import { todayKey } from '../../shared/store.js';
import { loadSettings, storedScore } from './data/repo.js';
import { formatKoreanDate } from './logic/dates.js';
import { renderBooks } from './ui/books.js';
import { renderCards } from './ui/cards.js';
import { renderCerts } from './ui/certs.js';
import { renderOnboarding } from './ui/onboarding.js';
import { renderReview } from './ui/review.js';
import { renderSettings } from './ui/settings.js';
import { renderStats } from './ui/stats.js';
import { stopTicker } from './ui/timer.js';
import { renderToday } from './ui/today.js';

const main = document.getElementById('main');
const headerDate = document.getElementById('header-date');
const headerScore = document.getElementById('header-score');
const tabbar = document.getElementById('tabbar');

const ROUTES = {
  today: renderToday,
  cards: renderCards,
  review: renderReview,
  books: renderBooks,
  certs: renderCerts,
  stats: renderStats,
  settings: renderSettings,
};
const TAB_FOR_ROUTE = { review: 'cards', certs: 'books' };

function routeName() {
  const [, name = 'today'] = window.location.hash.split('/');
  return ROUTES[name] ? name : 'today';
}

function updateChrome(today, activeTab, onboarding) {
  const score = storedScore(today);
  headerDate.textContent = formatKoreanDate(today);
  headerScore.textContent = `${score ?? 0}점`;
  headerScore.classList.toggle('none', score === null);
  tabbar.hidden = onboarding;
  tabbar.querySelectorAll('a').forEach((link) => {
    if (link.dataset.tab === activeTab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function render() {
  stopTicker();
  try {
    const today = todayKey();
    const settings = loadSettings();
    const ctx = { today, settings, refresh: render, navigate: (hash) => { window.location.hash = hash; } };
    const name = routeName();
    if (!settings.onboarded) renderOnboarding(main, ctx);
    else ROUTES[name](main, ctx);
    updateChrome(today, TAB_FOR_ROUTE[name] ?? name, !settings.onboarded);
  } catch (error) {
    console.error('[knowledge] render failed', error);
    mount(main);
    showMessage(`화면을 그리지 못했다: ${error.message}`, 'danger');
  }
}

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
// The day rolls over at midnight: re-render when the app comes back to the foreground.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') render();
});

render();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
    console.error('[knowledge] service worker registration failed', error);
  });
}
