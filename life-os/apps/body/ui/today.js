// Today (SPEC 8.2): score, what is left, one-tap records.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID, DEFAULT_FOODS, EXERCISES, RECOVERY_ITEMS, SCORE_PARTS } from '../logic/constants.js';
import { weekdayOf } from '../logic/dates.js';
import { sameSlot } from '../logic/exercises.js';
import { weeklySchedule } from '../logic/program.js';
import { rateAdvice, weeklyRate, weightOn } from '../logic/weight.js';
import { addProtein, dayView, listFoods, listWeights, saveWeight, toggleRecovery } from '../data/repo.js';
import { card, coachList, numberField, toggle } from './parts.js';

const PASS = 70;
const QUICK_FOODS = 4;

function hero(view) {
  const { score, parts } = view.result;
  const label = view.plan.type === 'rest' ? '휴식일' : `${view.plan.name} 데이`;
  return h('section', { class: 'hero', 'aria-label': '오늘 점수' },
    h('p', { class: 'hero-kicker', text: label }),
    h('p', { class: `hero-score ${score >= PASS ? 'pass' : 'fail'}` },
      h('span', { class: 'big num', text: score }), h('span', { class: 'unit', text: '점' }),
      h('span', { class: 'pass-tag', text: score >= PASS ? '통과' : `통과까지 ${PASS - score}점` })),
    h('dl', { class: 'parts' },
      [['운동', parts.training, SCORE_PARTS.training], ['단백질', parts.protein, SCORE_PARTS.protein], ['체중', parts.weight, SCORE_PARTS.weight]]
        .map(([name, got, max]) => h('div', { class: got === max ? 'part ok' : 'part' },
          h('dt', { text: name }), h('dd', { class: 'num', text: `${got}/${max}` })))));
}

function workoutCard(view) {
  const { doneSets, plannedSets } = view.result;
  const rows = view.plan.exercises.map((e) => {
    const done = view.sets.filter((s) => sameSlot(e.exerciseId, s.exerciseId)).length;
    const variant = view.recommendations.get(e.exerciseId)?.exerciseId ?? e.exerciseId;
    return h('li', { class: done >= e.sets ? 'done' : '' },
      h('span', { text: EXERCISES[variant].name }),
      h('span', { class: 'num', text: `${Math.min(done, e.sets)}/${e.sets}` }));
  });
  return card(`오늘 루틴 · ${view.plan.name}`,
    h('p', { class: 'metric' }, h('strong', { class: 'num', text: `${doneSets}/${plannedSets}` }), ' 세트'),
    progressBar(plannedSets ? doneSets / plannedSets : 0, '세트 진행'),
    h('ul', { class: 'mini-list' }, rows),
    h('a', { class: 'btn primary', href: '#/workout', text: doneSets ? '이어서 기록' : '운동 시작' }));
}

function recoveryCard(view, ctx) {
  return card('휴식일 회복 · 2개 하면 만점',
    h('div', { class: 'chip-row', role: 'group', 'aria-label': '회복 항목' },
      RECOVERY_ITEMS.map((item) => toggle(item.name, view.recoveryItems.includes(item.id),
        guard(APP_ID, () => { toggleRecovery(ctx.today, item.id); ctx.refresh(`[data-key="recovery-${item.id}"]`); }),
        'chip', `recovery-${item.id}`))),
    h('a', { class: 'btn', href: '#/workout', text: '그래도 운동하면 기록' }));
}

function proteinCard(view, ctx) {
  const left = view.proteinTargetG - view.proteinG;
  const foods = [...listFoods(), ...DEFAULT_FOODS].slice(0, QUICK_FOODS);
  const add = (food) => guard(APP_ID, () => {
    addProtein({ name: food.name, grams: food.grams, date: ctx.today });
    showMessage(`${food.name} +${food.grams}g`, 'success');
    ctx.refresh();
  });
  return card('단백질',
    h('p', { class: 'metric' },
      h('strong', { class: 'num', text: view.proteinG }), h('span', { class: 'num', text: ` / ${view.proteinTargetG}g` }),
      h('span', { class: left > 0 ? 'metric-note warn' : 'metric-note ok', text: left > 0 ? `${left}g 남았다` : '목표 달성' })),
    progressBar(view.proteinTargetG ? view.proteinG / view.proteinTargetG : 1, '단백질 목표'),
    h('div', { class: 'chip-row' }, foods.map((f) => h('button', {
      type: 'button', class: 'chip', onclick: add(f), 'aria-label': `${f.name} 단백질 ${f.grams}g 추가`,
    }, f.name, h('span', { class: 'chip-g num', text: `+${f.grams}g` })))),
    h('a', { class: 'text-link', href: '#/food', text: '직접 입력 · 즐겨찾기' }));
}

function weightCard(view, ctx) {
  const weights = listWeights();
  const last = weightOn(weights, ctx.today);
  const field = numberField({ label: '오늘 체중', value: view.weightKg ?? last ?? '', name: 'weight', unit: 'kg', min: 30, max: 250 });
  const save = guard(APP_ID, () => {
    saveWeight({ kg: field.input.value, date: ctx.today });
    showMessage(`체중 ${formatKg(Number(field.input.value))} 기록`, 'success');
    ctx.refresh();
  });
  const advice = rateAdvice(ctx.settings.goal, weeklyRate(weights, ctx.today));
  return card('체중',
    view.weightKg !== null ? h('p', { class: 'done-line', text: `오늘 ${formatKg(view.weightKg)} 기록함` }) : null,
    h('div', { class: 'inline-form' }, field.wrap,
      h('button', { type: 'button', class: 'primary', text: view.weightKg !== null ? '수정' : '기록', onclick: save })),
    h('p', { class: `notice ${advice.status}`, text: advice.text }));
}

function weekStrip(ctx) {
  const todayIdx = weekdayOf(ctx.today);
  return h('ol', { class: 'week-plan', 'aria-label': '이번 주 루틴' },
    weeklySchedule(ctx.settings).map((d) => h('li', {
      class: `${d.name === '휴식' ? 'rest' : ''} ${d.weekday === todayIdx ? 'now' : ''}`.trim(),
      'aria-current': d.weekday === todayIdx ? 'date' : null,
    }, h('span', { class: 'wd', text: d.label }), h('span', { class: 'wd-name', text: d.name }))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: (focus?: string) => void}} ctx
 */
export function renderToday(main, ctx) {
  const view = dayView(ctx.today);
  mount(main,
    hero(view),
    coachList(view.coach),
    view.plan.type === 'workout' ? workoutCard(view) : recoveryCard(view, ctx),
    proteinCard(view, ctx),
    weightCard(view, ctx),
    weekStrip(ctx));
}
