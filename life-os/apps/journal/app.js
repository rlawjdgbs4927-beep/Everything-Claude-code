// Entry point: routing, header, tab bar. Screens live in ui/.

import { todayKey } from '../../shared/store.js';
import { listEntries, loadSettings, todayScore } from './data/repo.js';
import { formatKoreanDate, isDateKey } from './logic/dates.js';
import { showMessage } from './ui/dom.js';
import { renderEdit, renderHistory } from './ui/history.js';
import { renderNotes } from './ui/notes.js';
import { renderOnboarding } from './ui/onboarding.js';
import { renderSettings } from './ui/settings.js';
import { renderStats } from './ui/stats.js';
import { renderToday } from './ui/today.js';
import { renderWeekly } from './ui/weekly.js';

const main = document.getElementById('main');
const headerDate = document.getElementById('header-date');
const headerScore = document.getElementById('header-score');
const tabbar = document.getElementById('tabbar');

const ROUTES = {
  today: (ctx) => renderToday(main, ctx),
  history: (ctx) => renderHistory(main, ctx),
  edit: (ctx, param) => (isDateKey(param) && param <= ctx.today ? renderEdit(main, ctx, param) : renderHistory(main, ctx)),
  week: (ctx, param) => renderWeekly(main, ctx, isDateKey(param) ? param : undefined),
  notes: (ctx) => renderNotes(main, ctx),
  stats: (ctx) => renderStats(main, ctx),
  settings: (ctx) => renderSettings(main, ctx),
};
const TAB_FOR_ROUTE = { edit: 'history', week: 'history' };

function parseHash() {
  const [, name = 'today', param] = window.location.hash.split('/');
  return ROUTES[name] ? { name, param } : { name: 'today', param: undefined };
}

function updateChrome(today, activeTab, onboarding) {
  const score = todayScore(today);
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
  try {
    const today = todayKey();
    const settings = loadSettings();
    const ctx = { today, settings, entries: listEntries(), refresh: render, navigate: (hash) => { window.location.hash = hash; } };
    const { name, param } = parseHash();
    updateChrome(today, TAB_FOR_ROUTE[name] ?? name, !settings.onboarded);
    if (!settings.onboarded) renderOnboarding(main, ctx);
    else ROUTES[name](ctx, param);
  } catch (error) {
    console.error('[journal] render failed', error);
    showMessage(`화면을 그리지 못했다: ${error.message}`, 'danger');
  }
}

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
// Day rolls over at midnight: re-render when the app comes back to the foreground.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && headerDate.textContent !== formatKoreanDate(todayKey())) render();
});

render();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
    console.error('[journal] service worker registration failed', error);
  });
}
