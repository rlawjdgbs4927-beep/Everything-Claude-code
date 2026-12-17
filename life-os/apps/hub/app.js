// Entry point: routing, header, warning mode, title unlocks, 21:00 check. Screens live in ui/.

import { showMessage } from '../../shared/dom.js';
import { buildModel } from './data/model.js';
import { saveSettings } from './data/repo.js';
import { headline, shouldNotify } from './logic/coach.js';
import { PASS_SCORE } from './logic/constants.js';
import { formatKoreanDate } from './logic/dates.js';
import { inAppBrowserName } from './logic/env.js';
import { renderHistory } from './ui/history.js';
import { scheduleNotifyCheck, showSystemNotification } from './ui/notify.js';
import { renderOnboarding } from './ui/onboarding.js';
import { renderReport } from './ui/report.js';
import { renderSettings } from './ui/settings.js';
import { renderTitles } from './ui/titles.js';
import { renderToday } from './ui/today.js';

const main = document.getElementById('main');
const headerDate = document.getElementById('header-date');
const headerScore = document.getElementById('header-score');
const tabbar = document.getElementById('tabbar');

const ROUTES = {
  today: (model) => renderToday(main, model),
  history: (model, param) => renderHistory(main, model, param, render),
  report: (model, param) => renderReport(main, model, param),
  titles: (model) => renderTitles(main, model, render),
  settings: (model) => renderSettings(main, model, render),
};

function parseHash() {
  const [, name = 'today', param] = window.location.hash.split('/');
  return ROUTES[name] ? { name, param } : { name: 'today', param: undefined };
}

function updateChrome(model, activeTab) {
  const onboarding = !model.settings.onboarded;
  const total = model.todayDay?.total ?? 0;
  headerDate.textContent = formatKoreanDate(model.today);
  headerScore.textContent = `${total}점`;
  headerScore.classList.toggle('pass', !onboarding && total >= PASS_SCORE);
  document.body.dataset.alert = onboarding ? 'none' : model.warning;
  tabbar.hidden = onboarding;
  tabbar.querySelectorAll('a').forEach((link) => {
    if (link.dataset.tab === activeTab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function announceTitles(model) {
  if (model.freshTitles.length === 0) return;
  const names = model.freshTitles.map((t) => t.name).join(', ');
  showMessage(`칭호 획득: ${names}`, 'success');
}

/** @param {any} [current] model already built by render(); the 21:00 timer builds a fresh one */
function checkNotify(current) {
  try {
    const model = current ?? buildModel();
    if (!model.settings.onboarded || !model.todayDay) return;
    const { settings, today, todayDay, now } = model;
    if (!shouldNotify({ now, today, total: todayDay.total, settings })) return;
    saveSettings({ lastNotifiedDate: today });
    showSystemNotification(`오늘 ${todayDay.total}점. 아직 미달이다`, headline(todayDay.total, model.minutesLeft))
      .catch((error) => console.error('[hub] notify failed', error));
  } catch (error) {
    console.error('[hub] 21:00 check failed', error);
  }
}

/**
 * Re-draws the current screen from storage.
 */
function render() {
  try {
    const model = buildModel();
    const { name, param } = parseHash();
    updateChrome(model, name);
    if (!model.settings.onboarded) renderOnboarding(main, model, render);
    else ROUTES[name](model, param);
    announceTitles(model);
    scheduleNotifyCheck(() => checkNotify());
    checkNotify(model);
  } catch (error) {
    console.error('[hub] render failed', error);
    showMessage(`화면을 그리지 못했다: ${error.message}`, 'danger');
  }
}

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
// Other apps write while the hub sits in the background: redraw when it comes back,
// and when another tab of the same origin changes storage.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') render();
});
window.addEventListener('storage', (event) => {
  if (event.key?.startsWith('lifeos:') && !event.key.startsWith('lifeos:hub:')) render();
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

/** Ask the browser not to evict this origin's storage. */
function requestPersistentStorage() {
  if (!navigator.storage?.persist) return;
  navigator.storage.persisted()
    .then((already) => (already ? true : navigator.storage.persist()))
    .catch((error) => console.error('[hub] storage.persist failed', error));
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
    console.error('[hub] service worker registration failed', error);
  });
}
