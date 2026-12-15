// Workout screen: the day's planned slots, extra exercises, home training rules.

import { h, mount } from '../../../shared/dom.js';
import { EXERCISES } from '../logic/constants.js';
import { isHomeExercise, sameSlot } from '../logic/exercises.js';
import { HOME_RULES } from '../logic/home.js';
import { dayView } from '../data/repo.js';
import { exerciseCard } from './exercise-card.js';
import { card, dateNav } from './parts.js';

/** Exercises added by hand for one date (in memory until a set is logged). */
let extra = { date: null, ids: [] };

function extraPicker(shownIds, ctx) {
  const home = ctx.settings.program === 'home';
  const options = Object.entries(EXERCISES)
    .filter(([id]) => isHomeExercise(id) === home && !shownIds.some((shown) => sameSlot(shown, id)));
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

function rulesCard() {
  return h('details', { class: 'card rules-card' },
    h('summary', { class: 'card-title', text: '홈트 규칙 (근거 기반)' }),
    h('ul', { class: 'rules' }, HOME_RULES.map((rule) => h('li', { text: rule }))),
    h('p', { class: 'hint', text: '가벼운 무게·맨몸도 실패 근처까지 하면 무거운 무게만큼 근육이 큰다 (Schoenfeld 2017). 근육마다 주 2회, 주 10세트 안팎 (Schoenfeld 2016).' }));
}

function hero(view) {
  const { doneSets, plannedSets } = view.result;
  return h('section', { class: 'hero compact' },
    h('p', { class: 'hero-kicker', text: view.plan.type === 'rest' ? '휴식일 (계획 없음)' : `${view.plan.name} 데이` }),
    view.plan.type === 'workout'
      ? h('p', { class: 'metric big-metric' }, h('strong', { class: 'num', text: `${doneSets}/${plannedSets}` }), ' 세트',
        h('span', { class: 'metric-note', text: doneSets >= plannedSets ? '오늘 세트 끝' : `${plannedSets - doneSets}세트 남았다` }))
      : h('p', { class: 'hint', text: '쉬는 날이다. 운동하면 아래에서 추가해 기록해라.' }));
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
  const inPlan = (id) => plannedIds.some((p) => sameSlot(p, id));
  const loggedExtra = [...new Set(view.sets.map((s) => s.exerciseId))].filter((id) => !inPlan(id));
  if (extra.date !== date) extra = { date, ids: [] };
  const extraShown = [...new Set([...loggedExtra, ...extra.ids])].filter((id) => !inPlan(id) && EXERCISES[id]);
  const doneOf = (id) => view.sets.filter((s) => sameSlot(id, s.exerciseId)).length;
  const currentId = view.plan.exercises.find((e) => doneOf(e.exerciseId) < e.sets)?.exerciseId ?? extraShown[extraShown.length - 1];
  mount(main,
    dateNav(date, ctx.today, 'workout'),
    hero(view),
    ctx.settings.program === 'home' ? rulesCard() : null,
    view.plan.exercises.map((e) => exerciseCard(e.exerciseId, e, view, local, e.exerciseId === currentId)),
    extraShown.map((id) => exerciseCard(id, null, view, local, id === currentId)),
    extraPicker([...plannedIds, ...extraShown], local));
}
