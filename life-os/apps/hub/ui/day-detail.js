// One day in full: total, lock state, and every app's score, metrics and note.

import { h } from '../../../shared/dom.js';
import { formatKoreanDate } from '../logic/dates.js';
import { describeMetrics, safeNote } from '../logic/metrics.js';
import { breakdown } from '../logic/score.js';
import { appHref, card, contributionBar, passTag } from './parts.js';

function lockLine(day) {
  if (!day.final) return '진행 중. 23:59에 마감된다.';
  if (!day.locked) return '마감됨. 다음에 허브를 열 때 확정된다.';
  return '마감 확정. 이 점수는 바뀌지 않는다.';
}

function appDetail(row, summary) {
  const lines = describeMetrics(row.id, summary?.metrics);
  const note = safeNote(summary?.note);
  return h('li', { class: 'detail-row' },
    h('div', { class: 'app-line' },
      h('span', { class: `dot c-${row.id}`, 'aria-hidden': 'true' }),
      h('a', { class: 'app-name-text', href: appHref(row.id), text: row.name }),
      h('span', { class: 'weight', text: `×${row.weight}` }),
      h('strong', { class: 'num app-score', text: `${row.score}` }),
      h('span', { class: 'num app-points', text: `+${Math.round(row.points * 10) / 10}` })),
    summary
      ? [lines.length ? h('p', { class: 'metric-line', text: lines.join(' · ') }) : null, note ? h('p', { class: 'app-note', text: note }) : null]
      : h('p', { class: 'app-note missing', text: '기록 없음 · 0점' }));
}

/**
 * @param {{date: string, total: number, pass: boolean, final: boolean, locked: boolean, changed: boolean,
 *   liveTotal: number, scores: Record<string, number>}} day
 * @param {Record<string, Record<string, any>>} dailies
 * @returns {HTMLElement}
 */
export function dayDetail(day, dailies) {
  return card(formatKoreanDate(day.date),
    h('div', { class: `hero-score small ${day.pass ? 'pass' : 'fail'}` },
      h('span', { class: 'mid num', text: String(day.total) }), h('span', { class: 'unit', text: '점' }), passTag(day)),
    contributionBar(day.scores, `${day.date} 앱별 기여도`),
    h('p', { class: 'hint', text: lockLine(day) }),
    day.changed
      ? h('p', { class: 'notice warn', text: `마감 뒤에 앱 기록이 바뀌었다. 지금 기준 ${day.liveTotal}점이지만 반영 안 한다.` })
      : null,
    h('ul', { class: 'detail-list' }, breakdown(day.scores).map((row) => appDetail(row, dailies[row.id]?.[day.date]))));
}
