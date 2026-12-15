// 기록 tab, body half: weight trend + body composition.

import { guard, h, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID, GOALS } from '../logic/constants.js';
import { dateRange, formatKoreanDate } from '../logic/dates.js';
import { dailySeries } from '../logic/stats.js';
import { movingAverageSeries, rateAdvice, weeklyRate } from '../logic/weight.js';
import { listBodyComp, listWeights, removeBodyComp, removeWeight, saveBodyComp, saveWeight } from '../data/repo.js';
import { lineChart, rangeOf } from './chart.js';
import { card, dateField, numberField, stat } from './parts.js';

const RECENT = 10;
const signed = (n, unit) => `${n > 0 ? '+' : ''}${n.toFixed(1)}${unit}`;

function weightForm(ctx) {
  const date = dateField({ label: '날짜', value: ctx.today, max: ctx.today });
  const kg = numberField({ label: '체중', name: 'stats-weight', unit: 'kg', min: 30, max: 250 });
  const save = guard(APP_ID, () => {
    saveWeight({ kg: kg.input.value, date: date.input.value });
    showMessage(`${formatKoreanDate(date.input.value)} 체중 기록`, 'success');
    ctx.refresh();
  });
  return h('div', { class: 'two-col with-button' }, date.wrap, kg.wrap, h('button', { type: 'button', class: 'primary', text: '기록', onclick: save }));
}

function recentList(records, label, describe, remove, ctx) {
  if (records.length === 0) return null;
  return h('details', { class: 'sub-details' },
    h('summary', { text: `${label} ${records.length}개` }),
    h('ul', { class: 'log-list' }, [...records].reverse().slice(0, RECENT).map((r) => h('li', {},
      h('span', { class: 'log-name', text: formatKoreanDate(r.date) }), h('span', { class: 'num', text: describe(r) }),
      h('button', {
        type: 'button', class: 'icon-btn', 'aria-label': `${formatKoreanDate(r.date)} ${label} 삭제`, text: '×',
        onclick: guard(APP_ID, () => { remove(r.id); ctx.refresh(); }),
      })))));
}

/**
 * @param {{today: string, settings: any, refresh: () => void, profile: any}} ctx
 * @param {number} days chart range
 * @returns {HTMLElement}
 */
export function weightSection(ctx, days) {
  const weights = listWeights();
  const keys = dateRange(ctx.today, days);
  const raw = dailySeries(keys, new Map(weights.map((w) => [w.date, w.kg])));
  const avg = movingAverageSeries(weights, keys);
  const values = [...raw, ...avg].map((p) => p.value).filter((v) => v !== null);
  const known = avg.filter((p) => p.value !== null);
  const latest = weights[weights.length - 1];
  const advice = rateAdvice(ctx.settings.goal, weeklyRate(weights, ctx.today));
  const toGoal = latest ? ctx.settings.targetWeightKg - latest.kg : null;
  return card(`체중 · ${GOALS[ctx.settings.goal].name}`,
    h('div', { class: 'stat-row' },
      stat('최근', latest ? formatKg(latest.kg) : '—'),
      stat('7일 평균', avg[avg.length - 1].value !== null ? formatKg(avg[avg.length - 1].value) : '—'),
      stat('시작 대비', latest ? signed(latest.kg - ctx.profile.startWeightKg, 'kg') : '—'),
      stat('목표까지', toGoal !== null ? signed(toGoal, 'kg') : '—')),
    values.length
      ? lineChart([{ points: raw, className: 'raw', line: false }, { points: avg, className: 'avg', dots: known.length < 2 }],
        { ...rangeOf(values), label: `최근 ${days}일 체중과 7일 평균`, format: (v) => v.toFixed(0) })
      : h('p', { class: 'hint', text: '체중 기록이 없다. 아침 화장실 다녀와서 재라.' }),
    h('p', { class: 'legend' }, h('span', { class: 'key raw', text: '그날 체중' }), h('span', { class: 'key avg', text: '7일 평균' })),
    h('p', { class: `notice ${advice.status}`, text: advice.text }),
    weightForm(ctx),
    recentList(weights, '체중 기록', (r) => formatKg(r.kg), removeWeight, ctx));
}

const COMP = [['bodyFatPct', '체지방률', '%'], ['muscleKg', '골격근량', 'kg'], ['waistCm', '허리둘레', 'cm']];

function compForm(ctx) {
  const date = dateField({ label: '날짜', value: ctx.today, max: ctx.today });
  const fields = COMP.map(([key, label, unit]) => [key, numberField({ label, name: key, unit })]);
  const save = guard(APP_ID, () => {
    saveBodyComp({ date: date.input.value, ...Object.fromEntries(fields.map(([key, f]) => [key, f.input.value])) });
    showMessage('체성분 기록', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'sub-details' },
    h('summary', { text: '체성분 입력 (인바디·줄자)' }),
    h('div', { class: 'two-col' }, date.wrap, ...fields.map(([, f]) => f.wrap)),
    h('button', { type: 'button', class: 'primary', text: '체성분 기록', onclick: save }));
}

/**
 * @param {{today: string, refresh: () => void}} ctx
 * @returns {HTMLElement}
 */
export function bodyCompSection(ctx) {
  const records = listBodyComp();
  const first = records[0];
  const last = records[records.length - 1];
  const stats = COMP.map(([key, label, unit]) => {
    const history = records.filter((r) => r[key] !== undefined);
    if (history.length === 0) return stat(label, '—');
    const now = history[history.length - 1][key];
    const delta = history.length > 1 ? ` (${signed(now - history[0][key], '')})` : '';
    return stat(label, `${now}${unit}${delta}`);
  });
  const fat = records.filter((r) => r.bodyFatPct !== undefined).map((r) => ({ date: r.date, value: r.bodyFatPct }));
  return card('체성분',
    h('div', { class: 'stat-row' }, stats),
    fat.length > 1
      ? lineChart([{ points: fat, className: 'avg' }], { ...rangeOf(fat.map((p) => p.value), { pad: 1 }), label: '체지방률 추이', format: (v) => `${v}` })
      : null,
    first && last && first !== last ? h('p', { class: 'hint', text: `${formatKoreanDate(first.date)} → ${formatKoreanDate(last.date)}` }) : null,
    compForm(ctx),
    recentList(records, '체성분 기록', (r) => COMP.filter(([k]) => r[k] !== undefined).map(([k, , u]) => `${r[k]}${u}`).join(' · '), removeBodyComp, ctx));
}
