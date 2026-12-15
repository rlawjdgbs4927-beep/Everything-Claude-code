// Entry point: routing, header, tab bar. Screens live in ui/.

import { showMessage } from '../../shared/dom.js';
import { todayKey } from '../../shared/store.js';
import { loadSettings, scoreOf } from './data/repo.js';
import { formatKoreanDate, isDateKey } from './logic/dates.js';
import { inAppBrowserName } from './logic/env.js';
import { renderFood } from './ui/food.js';
import { renderOnboarding } from './ui/onboarding.js';
import { renderSettings } from './ui/settings.js';
import { renderStats } from './ui/stats.js';
import { renderToday } from './ui/today.js';
import { renderWorkout } from './ui/workout.js';

const main = document.getElementById('main');
const headerDate = document.getElementById('header-date');
const headerScore = document.getElementById('header-score');
const tabbar = document.getElementById('tabbar');

/** Past dates only; anything else opens today. */
const pickDate = (param, today) => (isDateKey(param) && param <= today ? param : today);

const ROUTES = {
  today: (ctx) => renderToday(main, ctx),
  workout: (ctx, param) => renderWorkout(main, ctx, pickDate(param, ctx.today)),
  food: (ctx, param) => renderFood(main, ctx, pickDate(param, ctx.today)),
  stats: (ctx) => renderStats(main, ctx),
  settings: (ctx) => renderSettings(main, ctx),
};

function parseHash() {
  const [, name = 'today', param] = window.location.hash.split('/');
  return ROUTES[name] ? { name, param } : { name: 'today', param: undefined };
}

function updateChrome(today, activeTab, onboarding) {
  const score = scoreOf(today);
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
    const ctx = { today, settings, refresh: render };
    const { name, param } = parseHash();
    updateChrome(today, name, !settings.onboarded);
    if (!settings.onboarded) renderOnboarding(main, ctx);
    else ROUTES[name](ctx, param);
    if (typeof focus === 'string') main.querySelector(focus)?.focus();
  } catch (error) {
    console.error('[body] render failed', error);
    showMessage(`화면을 그리지 못했다: ${error.message}`, 'danger');
  }
}

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
// Day rolls over at 00:00 (SPEC 6.3): re-render when the app comes back to the foreground.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && headerDate.textContent !== formatKoreanDate(todayKey())) render();
});

render();
warnInAppBrowser();
requestPersistentStorage();

/** In-app browsers keep separate storage and may wipe it: say so on every screen. */
function warnInAppBrowser() {
  const name = inAppBrowserName(navigator.userAgent);
  if (!name) return;
  const banner = document.getElementById('storage-warning');
  banner.textContent = `${name} 안에서 열려 있다. 여기 기록은 따로 저장되고 지워질 수 있다. 메뉴(⋯)에서 "다른 브라우저로 열기"로 사파리·크롬에서 써라.`;
  banner.hidden = false;
}

/** Ask the browser not to evict this origin's storage (no prompt in Chrome; Safari decides itself). */
function requestPersistentStorage() {
  if (!navigator.storage?.persist) return;
  navigator.storage.persisted()
    .then((already) => (already ? true : navigator.storage.persist()))
    .catch((error) => console.error('[body] storage.persist failed', error));
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
    console.error('[body] service worker registration failed', error);
  });
}
