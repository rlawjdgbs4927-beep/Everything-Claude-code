// History: last 30 days with status, plus a picker to write a missed day (late).

import { DEADLINE } from '../logic/constants.js';
import { formatKoreanDate, lastNDays } from '../logic/dates.js';
import { isComplete, isOnTime, scoreEntry } from '../logic/score.js';
import { indexByDate } from '../logic/stats.js';
import { guard, h, section, showMessage } from './dom.js';
import { renderEditor } from './editor.js';

const HISTORY_DAYS = 30;

/**
 * Switch between daily history and the weekly review (both live under the 기록 tab).
 * @param {'daily'|'weekly'} active
 * @returns {HTMLElement}
 */
export function historySubnav(active) {
  const link = (key, href, label) => h('a', { class: 'btn', href, 'aria-current': key === active ? 'page' : null, text: label });
  return h('nav', { class: 'subnav', 'aria-label': '기록 보기' }, link('daily', '#/history', '일별'), link('weekly', '#/week', '주간 회고'));
}

function status(entry, minChars) {
  if (!entry) return { text: '없음', cls: 'none' };
  if (!isComplete(entry, minChars)) return { text: '미완', cls: 'partial' };
  return isOnTime(entry) ? { text: '완료', cls: 'done' } : { text: '지각', cls: 'late' };
}

function dayRow(date, entry, minChars) {
  const st = status(entry, minChars);
  const score = entry ? scoreEntry(entry, minChars).score : 0;
  return h('li', {},
    h('a', { class: 'day-row', href: `#/edit/${date}` },
      h('span', { class: 'day-date', text: formatKoreanDate(date) }),
      h('span', { class: `badge ${st.cls}`, text: st.text }),
      h('span', { class: 'day-mood num', text: entry?.mood != null ? `감정 ${entry.mood}` : '' }),
      h('span', { class: 'day-score num', text: `${score}점` })));
}

function picker(ctx) {
  const input = h('input', { id: 'pick-date', type: 'date', max: ctx.today, value: ctx.today, required: true });
  const go = guard((event) => {
    event.preventDefault();
    if (!input.value || input.value > ctx.today) {
      showMessage('오늘이나 지난 날짜만 고를 수 있다', 'danger');
      return;
    }
    ctx.navigate(`#/edit/${input.value}`);
  });
  return h('form', { class: 'inline-form', onsubmit: go },
    h('label', { for: 'pick-date', text: '날짜 골라서 쓰기' }), input, h('button', { type: 'submit', text: '열기' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, entries: any[], navigate: (hash: string) => void}} ctx
 */
export function renderHistory(main, ctx) {
  const byDate = indexByDate(ctx.entries);
  const days = lastNDays(ctx.today, HISTORY_DAYS).reverse();
  const written = days.filter((d) => byDate.get(d) && isComplete(byDate.get(d), ctx.settings.minChars)).length;
  main.replaceChildren(
    historySubnav('daily'),
    h('p', { class: 'summary-line' },
      h('strong', { class: 'num', text: `${written}/${HISTORY_DAYS}` }), h('span', { text: '일 3줄 완료 (최근 30일)' })),
    section('지난 회고', picker(ctx), h('p', { class: 'hint', text: `빼먹은 날도 채워라. 단 마감(${DEADLINE}) 지난 기록은 마감 점수가 없다.` })),
    h('ul', { class: 'day-list' }, days.map((date) => dayRow(date, byDate.get(date), ctx.settings.minChars))),
  );
}

/**
 * Editor for one past (or today's) date.
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, entries: any[], refresh: () => void, navigate: (hash: string) => void}} ctx
 * @param {string} date
 */
export function renderEdit(main, ctx, date) {
  main.replaceChildren(
    h('div', { class: 'edit-head' },
      h('a', { class: 'back', href: '#/history', text: '← 기록' }),
      h('h2', { class: 'edit-title', text: `${formatKoreanDate(date)} 회고` })),
    renderEditor({ date, today: ctx.today, settings: ctx.settings, entries: ctx.entries, onSaved: ctx.refresh }),
  );
}
