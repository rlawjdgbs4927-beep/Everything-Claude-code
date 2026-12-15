// 기록 tab (SPEC 8.3): 7/30-day trends + per-exercise progress.

import { h, mount } from '../../../shared/dom.js';
import { readProfile } from '../../../shared/store.js';
import { formatKg } from '../../../shared/format.js';
import { EXERCISES } from '../logic/constants.js';
import { dateRange } from '../logic/dates.js';
import { loadOf } from '../logic/exercises.js';
import { bestRepsSeries, dailySeries, e1rmSeries, exercisesWithHistory, sumBy } from '../logic/stats.js';
import { weightOn } from '../logic/weight.js';
import { dayView, listProtein, listSets, listWeights, scoreSeries } from '../data/repo.js';
import { barChart, lineChart, rangeOf } from './chart.js';
import { card, stat, toggle } from './parts.js';
import { bodyCompSection, weightSection } from './stats-body.js';

const RANGES = [7, 30];
const PASS = 70;
let rangeDays = 7;
let pickedExercise = null;

const known = (points) => points.filter((p) => p.value !== null);

function rangeToggle(ctx) {
  return h('div', { class: 'toggle-row range', role: 'group', 'aria-label': '기간' },
    RANGES.map((d) => toggle(`${d}일`, d === rangeDays, () => { rangeDays = d; ctx.refresh(`[data-key="range-${d}"]`); }, 'toggle', `range-${d}`)));
}

function volumeSection(keys, bodyOn) {
  const sets = listSets();
  const points = dailySeries(keys, sumBy(sets, (s) => loadOf(s, bodyOn(s.date)) * s.reps));
  const total = known(points).reduce((sum, p) => sum + p.value, 0);
  const max = Math.max(1000, ...known(points).map((p) => p.value));
  return card('운동량 (무게 × 횟수, 맨몸은 체중 비율 환산)',
    h('div', { class: 'stat-row' },
      stat('합계', `${Math.round(total).toLocaleString('ko-KR')}kg`), stat('운동한 날', `${known(points).length}일`)),
    barChart(points, { max: Math.ceil(max / 1000) * 1000, label: `최근 ${keys.length}일 운동량`, format: (v) => `${(v / 1000).toFixed(1)}t` }));
}

function proteinSection(keys, targetG) {
  const points = dailySeries(keys, sumBy(listProtein(), (p) => p.grams));
  const hit = known(points).filter((p) => p.value >= targetG).length;
  const max = Math.max(targetG * 1.25, ...known(points).map((p) => p.value));
  return card('단백질',
    h('div', { class: 'stat-row' },
      stat('목표 달성', `${hit}/${keys.length}일`, hit === keys.length ? 'ok' : ''),
      stat('평균', known(points).length ? `${Math.round(known(points).reduce((s, p) => s + p.value, 0) / known(points).length)}g` : '—')),
    barChart(points, { max: Math.ceil(max / 10) * 10, goal: targetG, label: `최근 ${keys.length}일 단백질, 목표 ${targetG}g` }),
    h('p', { class: 'legend' }, h('span', { class: 'key goal', text: `목표선 ${targetG}g` })));
}

function scoreSection(keys) {
  const points = scoreSeries(keys);
  const scored = known(points);
  const avg = scored.length ? Math.round(scored.reduce((s, p) => s + p.value, 0) / scored.length) : null;
  return card('몸 점수',
    h('div', { class: 'stat-row' },
      stat('평균', avg !== null ? `${avg}점` : '—'), stat('70점 이상', `${scored.filter((p) => p.value >= PASS).length}일`)),
    barChart(points, { max: 100, goal: PASS, label: `최근 ${keys.length}일 몸 점수` }));
}

function exerciseSection(ctx) {
  const sets = listSets();
  const ids = exercisesWithHistory(sets);
  if (ids.length === 0) return card('종목별 진척', h('p', { class: 'hint', text: '세트를 기록하면 종목별 추정 1RM 그래프가 나온다.' }));
  const current = ids.includes(pickedExercise) ? pickedExercise : ids[0];
  const byReps = EXERCISES[current]?.type === 'bodyweight';
  const series = byReps ? bestRepsSeries(sets, current) : e1rmSeries(sets, current);
  const best = Math.max(...series.map((p) => p.value));
  const unit = (v) => (byReps ? `${v}회` : formatKg(v));
  const select = h('select', { id: 'progress-exercise', class: 'select', onchange: (e) => { pickedExercise = e.target.value; ctx.refresh('#progress-exercise'); } },
    ids.map((id) => h('option', { value: id, text: EXERCISES[id]?.name ?? id, selected: id === current })));
  return card(byReps ? '종목별 진척 · 세트 최고 반복' : '종목별 진척 · 추정 1RM',
    h('label', { for: 'progress-exercise', class: 'visually-hidden', text: '종목' }), select,
    h('div', { class: 'stat-row' },
      stat('최고', unit(best)), stat('처음 대비', series.length > 1 ? `${series[series.length - 1].value - series[0].value >= 0 ? '+' : ''}${byReps ? series[series.length - 1].value - series[0].value : (series[series.length - 1].value - series[0].value).toFixed(1)}${byReps ? '회' : 'kg'}` : '—'),
      stat('세션', `${series.length}회`)),
    lineChart([{ points: series, className: 'avg' }], { ...rangeOf(series.map((p) => p.value), { pad: 2 }), label: `${EXERCISES[current]?.name} 세션별 ${byReps ? '최고 반복' : '추정 1RM'}` }),
    h('p', { class: 'hint', text: byReps ? '맨몸 운동은 세트 최고 반복으로 본다. 단계를 올리면 새 종목으로 따로 쌓인다.' : '추정 1RM = 무게 × (1 + 횟수/30). 세션마다 가장 좋은 세트.' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: (focus?: string) => void}} ctx
 */
export function renderStats(main, ctx) {
  const keys = dateRange(ctx.today, rangeDays);
  const local = { ...ctx, profile: readProfile() };
  const weights = listWeights();
  const bodyOn = (date) => weightOn(weights, date) ?? local.profile.startWeightKg;
  mount(main,
    rangeToggle(ctx),
    weightSection(local, rangeDays),
    scoreSection(keys),
    volumeSection(keys, bodyOn),
    proteinSection(keys, dayView(ctx.today).proteinTargetG),
    exerciseSection(ctx),
    bodyCompSection(local));
}
