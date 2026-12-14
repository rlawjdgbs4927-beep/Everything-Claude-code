// Study timer card. The running state lives in storage (startedAt), so closing the app keeps it going.

import { h, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { cancelTimer, getTimer, startTimer, stopTimer } from '../data/repo.js';
import { TIMER_WARN_MIN } from '../logic/constants.js';
import { confirmButton, safe } from './common.js';

let ticker = null;

/** Stops the 1-second display update (call before every re-render). */
export function stopTicker() {
  clearInterval(ticker);
  ticker = null;
}

const pad = (n) => String(n).padStart(2, '0');

function clock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

function runningView(timer, ctx) {
  const started = new Date(timer.startedAt);
  const display = h('p', { class: 'timer-clock num', 'aria-live': 'off', text: clock(Date.now() - started.getTime()) });
  ticker = setInterval(() => { display.textContent = clock(Date.now() - started.getTime()); }, 1000);
  const longRun = (Date.now() - started.getTime()) / 60_000 > TIMER_WARN_MIN;
  const stop = safe(() => {
    const result = stopTimer();
    showMessage(result.saved ? `${formatMinutes(result.minutes)} 기록했다` : '1분 미만이라 기록하지 않았다', result.saved ? 'success' : 'info');
    ctx.refresh();
  });
  return h('div', { class: 'timer running' },
    h('p', { class: 'timer-subject', text: `${timer.subject} 공부 중` }),
    display,
    longRun ? h('p', { class: 'notice warning', text: `${TIMER_WARN_MIN / 60}시간 넘게 돌았다. 끄는 걸 잊었으면 취소하고 직접 입력해라.` }) : null,
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'primary grow', onclick: stop, text: '정지 · 기록' }),
      confirmButton('취소', '기록 없이 취소?', () => { cancelTimer(); ctx.refresh(); })));
}

function idleView(ctx, subjects) {
  const input = h('input', {
    id: 'timer-subject', list: 'subject-list', maxlength: 30, placeholder: '과목 (예: 영어)', autocomplete: 'off',
    value: subjects[0] ?? '',
  });
  const start = safe(() => {
    startTimer(input.value);
    ctx.refresh();
  });
  return h('div', { class: 'timer' },
    h('label', { for: 'timer-subject', class: 'visually-hidden', text: '타이머 과목' }),
    h('div', { class: 'inline-form' }, input, h('button', { type: 'button', class: 'primary', onclick: start, text: '타이머 시작' })),
    h('datalist', { id: 'subject-list' }, subjects.map((s) => h('option', { value: s }))));
}

/**
 * @param {{refresh: () => void}} ctx
 * @param {string[]} subjects recent subjects for suggestions
 * @returns {HTMLElement}
 */
export function timerCard(ctx, subjects) {
  const timer = getTimer();
  return timer ? runningView(timer, ctx) : idleView(ctx, subjects);
}
