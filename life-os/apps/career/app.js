// Entry point: routing, header, tab bar. Screens live in ui/.

import { showMessage } from '../../shared/dom.js';
import { readDaily, todayKey } from '../../shared/store.js';
import { loadSettings, syncDates } from './data/repo.js';
import { APP_ID } from './logic/constants.js';
import { formatKoreanDate } from './logic/dates.js';
import { renderGoalForm } from './ui/goal-form.js';
import { renderGoals } from './ui/goals.js';
import { renderOnboarding } from './ui/onboarding.js';
import { renderPortfolio } from './ui/portfolio.js';
import { renderProjectForm } from './ui/project-form.js';
import { renderReview } from './ui/review.js';
import { renderSettings } from './ui/settings.js';
import { renderStats } from './ui/stats.js';
import { renderToday } from './ui/today.js';

const main = document.getElementById('main');
const headerDate = document.getElementById('header-date');
const headerScore = document.getElementById('header-score');
const tabbar = document.getElementById('tabbar');

/** #/<tab>/<sub>/<arg1>/<arg2> -> renderer. */
const ROUTES = {
  today: (ctx) => renderToday(main, ctx),
  goals: (ctx, [sub, a, b]) => {
    if (sub === 'new' || sub === 'edit') renderGoalForm(main, ctx, { mode: sub, horizon: sub === 'new' ? a : null, parentId: sub === 'new' ? b : null, id: sub === 'edit' ? a : null });
    else if (sub === 'review') renderReview(main, ctx, a);
    else renderGoals(main, ctx);
  },
  portfolio: (ctx, [sub, a]) => {
    if (sub === 'new' || sub === 'edit') renderProjectForm(main, ctx, sub === 'edit' ? a : null);
    else renderPortfolio(main, ctx);
  },
  stats: (ctx) => renderStats(main, ctx),
  settings: (ctx) => renderSettings(main, ctx),
};

function parseHash() {
  const [, name = 'today', ...rest] = window.location.hash.split('/').map(decodeURIComponent);
  return ROUTES[name] ? { name, rest } : { name: 'today', rest: [] };
}

function updateChrome(today, activeTab, onboarding) {
  const score = readDaily(APP_ID, today)?.score ?? null;
  headerDate.textContent = formatKoreanDate(today);
  headerScore.textContent = `${score ?? 0}점`;
  headerScore.classList.toggle('none', score === null);
  tabbar.hidden = onboarding;
  tabbar.querySelectorAll('a').forEach((link) => {
    if (link.dataset.tab === activeTab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

/**
 * Re-draws the current screen. `focus` is a selector to focus afterwards,
 * so one-tap logging keeps the keyboard/screen-reader position.
 * @param {string} [focus]
 */
function render(focus) {
  try {
    const today = todayKey();
    const settings = loadSettings();
    const ctx = { today, settings, refresh: render, go: (hash) => { window.location.hash = hash; } };
    const { name, rest } = parseHash();
    if (!settings.onboarded) renderOnboarding(main, ctx);
    else ROUTES[name](ctx, rest);
    updateChrome(today, name, !settings.onboarded);
    if (typeof focus === 'string') main.querySelector(focus)?.focus();
  } catch (error) {
    console.error(`[${APP_ID}] render failed`, error);
    showMessage(`화면을 그리지 못했다: ${error.message}`, 'danger');
  }
}

/** Knowledge certs may have changed while away: re-score today if it has logs. */
function resyncToday() {
  try {
    syncDates([todayKey()]);
  } catch (error) {
    console.error(`[${APP_ID}] resync failed`, error);
    showMessage(error.message, 'danger');
  }
}

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
// Day rolls over at 00:00 (SPEC 6.3): re-check when the app comes back to the foreground.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  resyncToday();
  render();
});

resyncToday();
render();

if (navigator.storage?.persist) {
  navigator.storage.persisted()
    .then((already) => (already ? true : navigator.storage.persist()))
    .catch((error) => console.error(`[${APP_ID}] storage.persist failed`, error));
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
    console.error(`[${APP_ID}] service worker registration failed`, error);
  });
}
