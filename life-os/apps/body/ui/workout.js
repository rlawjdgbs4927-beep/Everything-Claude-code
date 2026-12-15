// Workout log: planned exercises with overload recommendation, one tap per set.

import { guard, h, mount, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID, EXERCISES } from '../logic/constants.js';
import { recommendNext } from '../logic/progression.js';
import { addSet, dayView, removeSet } from '../data/repo.js';
import { card, dateNav, numberField } from './parts.js';

/** Exercises added by hand for one date (in memory until a set is logged). */
let extra = { date: null, ids: [] };

const REC_TEXT = {
  first: () => '첫 기록이다. 목표 횟수를 겨우 채울 무게로 시작해라.',
  increase: (r) => `지난번 ${r.lastSummary} → 다 채웠다. ${formatKg(r.kg)}로 올려라.`,
  hold: (r) => `지난번 ${r.lastSummary} → ${formatKg(r.kg)} 유지. 횟수부터 채워라.`,
  deload: (r) => `2번 연속 목표 미달 → 10% 내려 ${formatKg(r.kg)}부터 다시.`,
};
const REC_TAG = { first: '첫 기록', increase: '증량', hold: '유지', deload: '디로드' };

function prefill(target, rec, done) {
  const last = done[done.length - 1];
  if (last) return { kg: last.kg, reps: last.reps };
  const reps = rec.reason === 'hold' ? target.repMax : target.repMin;
  return { kg: rec.kg ?? '', reps };
}

function setList(done, ctx) {
  if (done.length === 0) return null;
  return h('ol', { class: 'set-list' }, done.map((s, i) => h('li', {},
    h('span', { class: 'set-no num', text: `${i + 1}` }),
    h('span', { class: 'num', text: `${formatKg(s.kg)} × ${s.reps}` }),
    h('button', {
      type: 'button', class: 'icon-btn', 'aria-label': `${i + 1}세트 삭제`, text: '×',
      onclick: guard(APP_ID, () => { removeSet(s.id); ctx.refresh(); }),
    }))));
}

function logSet(exerciseId, kgInput, repsInput, ctx) {
  return guard(APP_ID, () => {
    const before = dayView(ctx.date).prs.find((p) => p.exerciseId === exerciseId);
    addSet({ exerciseId, kg: kgInput.value, reps: repsInput.value, date: ctx.date });
    const pr = dayView(ctx.date).prs.find((p) => p.exerciseId === exerciseId);
    const improved = pr && (!before || pr.kg > before.kg || pr.e1rm > before.e1rm);
    if (improved) {
      const parts = [pr.kinds.includes('weight') ? `최고 무게 ${formatKg(pr.kg)}` : null, pr.kinds.includes('e1rm') ? `추정 1RM ${formatKg(pr.e1rm)}` : null];
      showMessage(`${EXERCISES[exerciseId].name} PR! ${parts.filter(Boolean).join(' · ')}`, 'success');
    }
    ctx.refresh(`[data-exercise="${exerciseId}"] .log-set`);
  });
}

/**
 * @param {string} exerciseId
 * @param {{sets: number, repMin: number, repMax: number}|null} target null for off-plan exercises
 * @param {any} view
 * @param {any} ctx
 * @param {boolean} current the exercise to do next gets the filled button
 * @returns {HTMLElement}
 */
function exerciseCard(exerciseId, target, view, ctx, current) {
  const done = view.sets.filter((s) => s.exerciseId === exerciseId);
  const goal = target ?? { sets: 0, repMin: 8, repMax: 12 };
  const rec = view.recommendations.get(exerciseId) ?? recommendNext(exerciseId, view.allSets, ctx.date, goal);
  const values = prefill(goal, rec, done);
  const kg = numberField({ label: '무게', value: values.kg, name: `${exerciseId}-kg`, unit: 'kg', min: 0, max: 500 });
  const reps = numberField({ label: '횟수', value: values.reps, name: `${exerciseId}-reps`, unit: '회', integer: true, min: 1, max: 100 });
  const complete = target && done.length >= target.sets;
  const isPr = view.prs.some((p) => p.exerciseId === exerciseId);
  return h('section', { class: `card exercise${complete ? ' complete' : ''}`, 'data-exercise': exerciseId },
    h('div', { class: 'exercise-head' },
      h('h2', { class: 'exercise-name', text: EXERCISES[exerciseId].name }),
      isPr ? h('span', { class: 'badge pr', text: 'PR' }) : null,
      h('span', { class: `badge ${complete ? 'done' : ''}`, text: complete ? '완료' : target ? `${done.length}/${target.sets}` : '추가' })),
    target ? h('p', { class: 'target num', text: `${target.sets}세트 × ${target.repMin}~${target.repMax}회` }) : null,
    h('p', { class: `rec rec-${rec.reason}` }, h('span', { class: 'rec-tag', text: REC_TAG[rec.reason] }), REC_TEXT[rec.reason](rec)),
    setList(done, ctx),
    h('div', { class: 'set-form' }, kg.wrap, reps.wrap,
      h('button', {
        type: 'button', class: current ? 'primary log-set' : 'log-set', text: '세트 기록', onclick: logSet(exerciseId, kg.input, reps.input, ctx),
        'aria-label': `${EXERCISES[exerciseId].name} 세트 기록`,
      })));
}

function extraPicker(shownIds, ctx) {
  const options = Object.entries(EXERCISES).filter(([id]) => !shownIds.includes(id));
  const select = h('select', { id: 'extra-exercise', class: 'select' },
    options.map(([id, e]) => h('option', { value: id, text: e.name })));
  const add = () => {
    if (!select.value) return;
    extra = { date: ctx.date, ids: [...extra.ids, select.value] };
    ctx.refresh(`[data-exercise="${select.value}"] input`);
  };
  return card('다른 운동 추가',
    h('div', { class: 'inline-form' },
      h('label', { for: 'extra-exercise', class: 'visually-hidden', text: '추가할 운동' }), select,
      h('button', { type: 'button', text: '추가', onclick: add })));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: (focus?: string) => void}} ctx
 * @param {string} date
 */
export function renderWorkout(main, ctx, date) {
  const view = dayView(date);
  const local = { ...ctx, date };
  const plannedIds = view.plan.exercises.map((e) => e.exerciseId);
  const loggedExtra = [...new Set(view.sets.map((s) => s.exerciseId))].filter((id) => !plannedIds.includes(id));
  if (extra.date !== date) extra = { date, ids: [] };
  const extraShown = [...new Set([...loggedExtra, ...extra.ids])].filter((id) => !plannedIds.includes(id) && EXERCISES[id]);
  const { doneSets, plannedSets } = view.result;
  const doneOf = (id) => view.sets.filter((s) => s.exerciseId === id).length;
  const currentId = view.plan.exercises.find((e) => doneOf(e.exerciseId) < e.sets)?.exerciseId ?? extraShown[extraShown.length - 1];
  mount(main,
    dateNav(date, ctx.today, 'workout'),
    h('section', { class: 'hero compact' },
      h('p', { class: 'hero-kicker', text: view.plan.type === 'rest' ? '휴식일 (계획 없음)' : `${view.plan.name} 데이` }),
      view.plan.type === 'workout'
        ? h('p', { class: 'metric big-metric' }, h('strong', { class: 'num', text: `${doneSets}/${plannedSets}` }), ' 세트',
          h('span', { class: 'metric-note', text: doneSets >= plannedSets ? '오늘 세트 끝' : `${plannedSets - doneSets}세트 남았다` }))
        : h('p', { class: 'hint', text: '쉬는 날이다. 운동하면 아래에서 추가해 기록해라.' })),
    view.plan.exercises.map((e) => exerciseCard(e.exerciseId, e, view, local, e.exerciseId === currentId)),
    extraShown.map((id) => exerciseCard(id, null, view, local, id === currentId)),
    extraPicker([...plannedIds, ...extraShown], local));
}
