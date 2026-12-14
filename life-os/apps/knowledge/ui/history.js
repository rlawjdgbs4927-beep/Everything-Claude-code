// Record lists for the 기록 screen: past study sessions and TILs, add for a past date, delete.

import { h, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { addSession, addTil, listSessions, listTil, removeSession, removeTil } from '../data/repo.js';
import { addDays, formatKoreanDate } from '../logic/dates.js';
import { confirmButton, field, safe, section } from './common.js';

const HISTORY_DAYS = 30;

function groupByDate(list) {
  return list.reduce((acc, item) => ({ ...acc, [item.date]: [...(acc[item.date] ?? []), item] }), {});
}

function pastSessionForm(ctx) {
  const date = field('past-date', '날짜', { type: 'date', max: ctx.today, value: addDays(ctx.today, -1), required: true });
  const minutes = field('past-minutes', '분', { type: 'number', inputmode: 'numeric', min: 1, max: 720, required: true });
  const subject = field('past-subject', '과목', { maxlength: 30 });
  const submit = safe((event) => {
    event.preventDefault();
    addSession({ date: date.input.value, minutes: minutes.input.value, subject: subject.input.value }, ctx.today);
    showMessage(`${date.input.value} 기록 추가. 그날 점수를 다시 계산했다`, 'success');
    ctx.refresh();
  });
  return h('details', { class: 'manual' }, h('summary', { text: '지난 날 공부 추가' }),
    h('form', { class: 'pair-form three', onsubmit: submit }, date.field, minutes.field, subject.field,
      h('button', { type: 'submit', class: 'primary', text: '추가' })));
}

function pastTilForm(ctx) {
  const date = field('past-til-date', '날짜', { type: 'date', max: ctx.today, value: addDays(ctx.today, -1), required: true });
  const text = field('past-til-text', '배운 것', { multiline: true, rows: 2, maxlength: 300, required: true });
  const submit = safe((event) => {
    event.preventDefault();
    addTil(text.input.value, date.input.value, ctx.today);
    showMessage('추가했다', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'manual' }, h('summary', { text: '지난 날 배운 것 추가' }),
    h('form', { class: 'editor', onsubmit: submit }, date.field, text.field, h('button', { type: 'submit', class: 'primary', text: '추가' })));
}

/**
 * @param {{today: string, refresh: () => void}} ctx
 * @returns {HTMLElement}
 */
export function sessionHistory(ctx) {
  const from = addDays(ctx.today, -(HISTORY_DAYS - 1));
  const recent = listSessions().filter((s) => s.date >= from);
  const groups = Object.entries(groupByDate(recent)).sort(([a], [b]) => b.localeCompare(a));
  return section(`공부 기록 · 최근 ${HISTORY_DAYS}일`,
    pastSessionForm(ctx),
    groups.length === 0 ? h('p', { class: 'hint', text: '기록이 없다.' }) : h('ul', { class: 'day-groups' }, groups.map(([date, list]) => h('li', {},
      h('p', { class: 'day-head' },
        h('span', { text: formatKoreanDate(date) }),
        h('strong', { class: 'num', text: formatMinutes(list.reduce((sum, s) => sum + s.minutes, 0)) })),
      h('ul', { class: 'card-list' }, list.map((s) => h('li', { class: 'card-row' },
        h('div', { class: 'card-row-text' },
          h('p', { class: 'card-front', text: s.subject }),
          h('p', { class: 'card-meta num', text: `${formatMinutes(s.minutes)}${s.pages ? ` · ${s.pages}쪽` : ''}` })),
        confirmButton('삭제', '정말?', () => { removeSession(s.id, ctx.today); ctx.refresh(); }))))))));
}

/**
 * @param {{today: string, refresh: () => void}} ctx
 * @returns {HTMLElement}
 */
export function tilHistory(ctx) {
  const from = addDays(ctx.today, -(HISTORY_DAYS - 1));
  const recent = listTil().filter((t) => t.date >= from).sort((a, b) => b.date.localeCompare(a.date));
  return section(`배운 것 · 최근 ${HISTORY_DAYS}일 ${recent.length}개`,
    pastTilForm(ctx),
    h('ul', { class: 'card-list' }, recent.map((t) => h('li', { class: 'card-row' },
      h('div', { class: 'card-row-text' },
        h('p', { class: 'card-front', text: t.text }),
        h('p', { class: 'card-meta', text: `${formatKoreanDate(t.date)}${t.cardId ? ' · 카드 있음' : ''}` })),
      confirmButton('삭제', '정말?', () => { removeTil(t.id, ctx.today); ctx.refresh(); })))));
}
