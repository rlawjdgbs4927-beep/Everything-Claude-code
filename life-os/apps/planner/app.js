// Entry point: wires storage, Google redirect, recurring tasks and screens together.
import { todayKey } from '../../shared/store.js';
import * as repo from './ui/repo.js';
import { guard, notify } from './ui/notify.js';
import { consumeRedirect } from './ui/gcal-client.js';
import { renderToday } from './ui/today.js';
import { renderWeek } from './ui/week.js';
import { renderStats } from './ui/stats.js';
import { renderSettings } from './ui/settings.js';
import { renderOnboarding } from './ui/onboarding.js';
import { dueRecurringTasks } from './logic/recurrence.js';
import { dayPlan, scoreFromPlan } from './logic/score.js';
import { formatDateLabel } from './logic/dates.js';

const SCREENS = { today: renderToday, week: renderWeek, stats: renderStats, settings: renderSettings };
const view = { tab: 'today', weekStart: null, statsRange: 7 };
let lastDay = null;

/** Creates today's recurring tasks once per day. */
function materialize() {
  const today = todayKey();
  const due = dueRecurringTasks(repo.getRules(), repo.getTasks(), today);
  if (due.length) repo.addTasks(due);
}

function renderHeader(today) {
  const score = scoreFromPlan(dayPlan(repo.getTasks(), today));
  document.getElementById('today-date').textContent = formatDateLabel(today);
  document.getElementById('today-score').textContent = String(score);
}

function renderTabs(onboarded) {
  const bar = document.getElementById('tabbar');
  bar.hidden = !onboarded;
  bar.querySelectorAll('button[data-tab]').forEach((btn) => {
    const active = btn.dataset.tab === view.tab;
    btn.setAttribute('aria-current', active ? 'page' : 'false');
  });
}

function render() {
  const today = todayKey();
  if (lastDay !== today) {
    lastDay = today;
    guard(materialize);
  }
  const settings = repo.getSettings();
  const ctx = {
    today, now: new Date(), settings, view,
    refresh: render,
    materialize: () => guard(materialize),
    go: (tab) => { view.tab = tab; render(); window.scrollTo(0, 0); },
  };
  const main = document.getElementById('main');
  guard(() => {
    renderHeader(today);
    renderTabs(settings.onboarded);
    (settings.onboarded ? SCREENS[view.tab] : renderOnboarding)(main, ctx);
  });
}

function handleGoogleRedirect() {
  const result = consumeRedirect();
  if (result.status === 'ok') notify('구글 캘린더 연결됐다.', 'success');
  if (result.status === 'error') notify(result.error, 'danger');
}

function boot() {
  document.getElementById('tabbar').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tab]');
    if (!btn) return;
    view.tab = btn.dataset.tab;
    render();
    window.scrollTo(0, 0);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') render();
  });
  guard(handleGoogleRedirect);
  guard(repo.migrateTasks);
  render();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .catch((error) => console.error('[planner] service worker', error));
  }
}

boot();
