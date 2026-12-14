// Today screen: big score, streak, the editor, and other apps' summaries (read-only).

import { readDaily } from '../../../shared/store.js';
import { todayScore } from '../data/repo.js';
import { collectToday, PASS_SCORE } from '../logic/context.js';
import { dayOfWeek, weekStart } from '../logic/dates.js';
import { indexByDate, writingStreak } from '../logic/stats.js';
import { scoreEntry } from '../logic/score.js';
import { h, section } from './dom.js';
import { renderTradeCard } from './daytrade.js';
import { renderEditor } from './editor.js';

const SUNDAY = 0;

function hero(entry, ctx) {
  const score = todayScore(ctx.today);
  const { breakdown } = entry ? scoreEntry(entry, ctx.settings.minChars) : { breakdown: null };
  const lines = breakdown ? breakdown.lines.filter((n) => n > 0).length : 0;
  const streak = writingStreak(ctx.entries, ctx.today, ctx.settings.minChars);
  const stat = (label, value, ok) => h('div', { class: `stat${ok ? ' ok' : ''}` },
    h('span', { class: 'stat-value num', text: value }), h('span', { class: 'stat-label', text: label }));
  return h('section', { class: 'hero', 'aria-label': '오늘 회고 점수' },
    h('div', { class: 'hero-score' },
      h('span', { class: 'big num', text: score ?? 0 }), h('span', { class: 'unit', text: '점' })),
    h('p', { class: 'hero-sub', text: score === null ? '오늘 회고 아직 0줄. 지금 한 줄부터.' : score === 100 ? '만점. 내일 다짐 지켜라.' : '남은 항목 채워라.' }),
    h('div', { class: 'stat-row' },
      stat('3줄', `${lines}/3`, lines === 3),
      stat('감정', entry?.mood != null ? `${entry.mood}` : '—', entry?.mood != null),
      stat('마감 23:59', breakdown?.onTime ? '지킴' : '대기', Boolean(breakdown?.onTime)),
      stat('연속', `${streak.current}일`, streak.current > 0)));
}

function sundayBanner(ctx) {
  if (dayOfWeek(ctx.today) !== SUNDAY) return null;
  return h('a', { class: 'banner', href: `#/week/${weekStart(ctx.today)}`, text: '일요일이다. 주간 회고 써라 →' });
}

function contextCard(ctx) {
  const { rows, projectedTotal, passing } = collectToday((appId) => readDaily(appId, ctx.today), todayScore(ctx.today));
  const list = h('ul', { class: 'app-rows' }, rows.map((row) => h('li', { class: 'app-row', 'data-app': row.appId },
    h('span', { class: 'app-name', text: row.name }),
    h('span', { class: 'app-note', text: row.note || (row.score === null ? '기록 없음' : '') }),
    h('span', { class: `app-score num${row.score === null ? ' none' : ''}`, text: row.score === null ? '—' : `${row.score}점` }))));
  const total = h('p', { class: `total ${passing ? 'ok' : 'bad'}` },
    h('span', { text: '예상 총점 ' }), h('strong', { class: 'num', text: `${projectedTotal}점` }),
    h('span', { text: passing ? ` · 통과선 ${PASS_SCORE} 넘었다` : ` · 통과선 ${PASS_SCORE}까지 ${PASS_SCORE - projectedTotal}점 부족` }));
  return section('오늘 다른 앱', h('p', { class: 'hint', text: '회고 쓸 거리다. 숫자 보고 솔직하게 써라.' }), list, total);
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, entries: any[], refresh: () => void}} ctx
 */
export function renderToday(main, ctx) {
  const entry = indexByDate(ctx.entries).get(ctx.today) ?? null;
  main.replaceChildren(
    renderTradeCard(ctx.today),
    hero(entry, ctx),
    sundayBanner(ctx) ?? '',
    renderEditor({ date: ctx.today, today: ctx.today, settings: ctx.settings, entries: ctx.entries, onSaved: ctx.refresh }),
    contextCard(ctx),
    h('div', { class: 'today-links' },
      h('a', { class: 'btn', href: '#/notes', text: '불편함 노트 적기' }),
      h('a', { class: 'btn', href: `#/week/${weekStart(ctx.today)}`, text: '이번 주 회고' })),
  );
}
