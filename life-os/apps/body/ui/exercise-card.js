// One exercise slot on the workout screen: recommendation, variant (ladder) picker,
// logged sets and a one-tap set form. Bodyweight variants log added kg (usually 0).

import { guard, h, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID, EXERCISES } from '../logic/constants.js';
import { sameSlot, slotVariants, targetFor } from '../logic/exercises.js';
import { HOME_MAX_KG } from '../logic/home.js';
import { recommendNext } from '../logic/progression.js';
import { withRo } from '../logic/text.js';
import { addSet, dayView, removeSet } from '../data/repo.js';
import { numberField } from './parts.js';

/** Variant picked by hand per date + slot (in memory). */
const picked = new Map();

const nameOf = (id) => EXERCISES[id]?.name ?? id;
const isBodyweight = (id) => EXERCISES[id]?.type === 'bodyweight';
const isDumbbell = (id) => EXERCISES[id]?.type === 'dumbbell';

/**
 * @param {{exerciseId: string, kg: number, reps: number}} set
 * @returns {string} '맨몸 × 12', '+5kg × 8', '60.0kg × 5'
 */
export function describeSet(set) {
  if (isBodyweight(set.exerciseId)) return `${set.kg > 0 ? `+${set.kg}kg` : '맨몸'} × ${set.reps}`;
  return `${formatKg(set.kg)} × ${set.reps}`;
}

function recText(r, goal) {
  const bw = isBodyweight(r.exerciseId);
  const last = r.lastSummary ? `지난번 ${r.lastSummary} → ` : '';
  switch (r.reason) {
    case 'first':
      if (bw) return `첫 기록. ${goal.repMin}~${goal.repMax}회 안에서 2회 남기고 끝내라. 너무 쉬우면 단계를 올려라.`;
      if (isDumbbell(r.exerciseId)) return `${formatKg(HOME_MAX_KG)}로 시작. 2회 남기고 끝내라.`;
      return '첫 기록이다. 목표 횟수를 겨우 채울 무게로 시작해라.';
    case 'advance': return `${last}전 세트 ${goal.repMax}회 채웠다. ${withRo(nameOf(r.exerciseId))} 올라가라.`;
    case 'increase': return bw ? `${last}최고 단계 다 채웠다. 덤벨 ${formatKg(r.kg)} 들고 해라.` : `${last}다 채웠다. ${formatKg(r.kg)}로 올려라.`;
    case 'maxed': return `${last}가진 장비로 끝까지 왔다. 내릴 때 3~4초로 늦추고, 마지막 세트는 실패 직전까지 가라.`;
    case 'regress': return `${last}2번 연속 ${goal.repMin}회 미달. ${withRo(nameOf(r.exerciseId))} 한 단계 내려서 다시 쌓아라.`;
    case 'deload': return bw ? `${last}2번 연속 미달. 덤벨 빼고 맨몸으로 다시.` : `2번 연속 목표 미달 → 10% 내려 ${formatKg(r.kg)}부터 다시.`;
    default: return bw || isDumbbell(r.exerciseId) ? `${last}같은 단계 유지. 횟수부터 채워라.` : `${last}${formatKg(r.kg)} 유지. 횟수부터 채워라.`;
  }
}
const REC_TAG = { first: '첫 기록', increase: '증량', advance: '단계 업', maxed: '템포', hold: '유지', deload: '디로드', regress: '단계 다운' };

function variantFor(slotId, rec, done, date) {
  const chosen = picked.get(`${date}|${slotId}`);
  if (chosen) return chosen;
  return done.length ? done[done.length - 1].exerciseId : rec.exerciseId;
}

function prefill(variant, rec, goal, done) {
  const last = [...done].reverse().find((s) => s.exerciseId === variant);
  if (last) return { kg: last.kg, reps: last.reps };
  const kg = variant === rec.exerciseId ? rec.kg : (isDumbbell(variant) ? HOME_MAX_KG : 0);
  return { kg: kg ?? '', reps: rec.reason === 'hold' ? goal.repMax : goal.repMin };
}

function variantPicker(slotId, variant, ctx) {
  const ladder = slotVariants(slotId);
  if (ladder.length < 2) return null;
  const id = `variant-${slotId}`;
  const select = h('select', {
    id, class: 'select',
    onchange: (e) => { picked.set(`${ctx.date}|${slotId}`, e.target.value); ctx.refresh(`#${id}`); },
  }, ladder.map((v, i) => h('option', { value: v, text: `${i + 1}단계 · ${nameOf(v)}`, selected: v === variant })));
  return h('div', { class: 'field' }, h('label', { for: id, text: '단계' }), select);
}

function setList(done, showName, ctx) {
  if (done.length === 0) return null;
  return h('ol', { class: 'set-list' }, done.map((s, i) => h('li', {},
    h('span', { class: 'set-no num', text: `${i + 1}` }),
    h('span', { class: 'num' }, describeSet(s), showName ? h('span', { class: 'set-variant', text: ` ${nameOf(s.exerciseId)}` }) : null),
    h('button', {
      type: 'button', class: 'icon-btn', 'aria-label': `${i + 1}세트 삭제`, text: '×',
      onclick: guard(APP_ID, () => { removeSet(s.id); ctx.refresh(); }),
    }))));
}

function prMessage(pr) {
  const parts = [
    pr.kinds.includes('weight') ? (isBodyweight(pr.exerciseId) ? `최고 추가 중량 ${formatKg(pr.kg)}` : `최고 무게 ${formatKg(pr.kg)}`) : null,
    pr.kinds.includes('e1rm') ? `추정 1RM ${formatKg(pr.e1rm)}` : null,
    pr.kinds.includes('reps') ? `최고 ${pr.reps}회` : null,
  ];
  return `${nameOf(pr.exerciseId)} PR! ${parts.filter(Boolean).join(' · ')}`;
}

function logSet(slotId, variant, kgInput, repsInput, ctx) {
  return guard(APP_ID, () => {
    const find = (view) => view.prs.find((p) => p.exerciseId === variant);
    const before = find(dayView(ctx.date));
    addSet({ exerciseId: variant, kg: kgInput.value, reps: repsInput.value, date: ctx.date });
    const pr = find(dayView(ctx.date));
    const improved = pr && (!before || pr.kg > before.kg || pr.e1rm > before.e1rm || pr.reps > before.reps);
    if (improved) showMessage(prMessage(pr), 'success');
    ctx.refresh(`[data-exercise="${slotId}"] .log-set`);
  });
}

function loadField(variant, value) {
  if (isBodyweight(variant)) return numberField({ label: '추가 중량', value, name: `${variant}-kg`, unit: 'kg', min: 0, max: 500 });
  if (isDumbbell(variant)) return numberField({ label: '덤벨', value, name: `${variant}-kg`, unit: 'kg', min: 0, max: 500 });
  return numberField({ label: '무게', value, name: `${variant}-kg`, unit: 'kg', min: 0, max: 500 });
}

/**
 * @param {string} slotId planned (entry) exercise id, or an off-plan exercise id
 * @param {{exerciseId: string, sets: number, repMin?: number, repMax?: number}|null} planEntry null off-plan
 * @param {any} view dayView() result
 * @param {{date: string, refresh: (focus?: string) => void}} ctx
 * @param {boolean} current the slot to do next gets the filled button
 * @returns {HTMLElement}
 */
export function exerciseCard(slotId, planEntry, view, ctx, current) {
  const entry = planEntry ?? { exerciseId: slotId, sets: 0 };
  const done = view.sets.filter((s) => sameSlot(slotId, s.exerciseId));
  const rec = view.recommendations.get(slotId) ?? recommendNext(slotId, view.allSets, ctx.date, entry);
  const variant = variantFor(slotId, rec, done, ctx.date);
  const goal = targetFor(entry, variant);
  const values = prefill(variant, rec, goal, done);
  const kg = loadField(variant, values.kg);
  const reps = numberField({ label: EXERCISES[variant]?.perSide ? '횟수 (한쪽)' : '횟수', value: values.reps, name: `${variant}-reps`, unit: '회', integer: true, min: 1, max: 100 });
  const complete = planEntry && done.length >= planEntry.sets;
  const isPr = view.prs.some((p) => sameSlot(slotId, p.exerciseId));
  return h('section', { class: `card exercise${complete ? ' complete' : ''}`, 'data-exercise': slotId },
    h('div', { class: 'exercise-head' },
      h('h2', { class: 'exercise-name', text: nameOf(variant) }),
      isPr ? h('span', { class: 'badge pr', text: 'PR' }) : null,
      h('span', { class: `badge ${complete ? 'done' : ''}`, text: complete ? '완료' : planEntry ? `${done.length}/${planEntry.sets}` : '추가' })),
    planEntry ? h('p', { class: 'target num', text: `${goal.sets}세트 × ${goal.repMin}~${goal.repMax}회${EXERCISES[variant]?.perSide ? ' (한쪽)' : ''}` }) : null,
    h('p', { class: `rec rec-${rec.reason}` }, h('span', { class: 'rec-tag', text: REC_TAG[rec.reason] ?? '유지' }), recText(rec, targetFor(entry, rec.exerciseId))),
    variantPicker(slotId, variant, ctx),
    setList(done, slotVariants(slotId).length > 1, ctx),
    h('div', { class: 'set-form' }, kg.wrap, reps.wrap,
      h('button', {
        type: 'button', class: current ? 'primary log-set' : 'log-set', text: '세트 기록',
        onclick: logSet(slotId, variant, kg.input, reps.input, ctx), 'aria-label': `${nameOf(variant)} 세트 기록`,
      })));
}
