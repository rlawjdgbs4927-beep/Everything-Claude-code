// Protein log: quick-add favorites, custom entry, list for the day.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { APP_ID, DEFAULT_FOODS } from '../logic/constants.js';
import { addFood, addProtein, dayView, listFoods, removeFood, removeProtein } from '../data/repo.js';
import { card, dateNav, numberField, textField } from './parts.js';

function quickAdd(foods, ctx) {
  const add = (food) => guard(APP_ID, () => {
    addProtein({ name: food.name, grams: food.grams, date: ctx.date });
    showMessage(`${food.name} +${food.grams}g`, 'success');
    ctx.refresh();
  });
  return card('한 번에 추가',
    h('div', { class: 'chip-row' }, foods.map((f) => h('button', {
      type: 'button', class: 'chip', onclick: add(f), 'aria-label': `${f.name} 단백질 ${f.grams}g 추가`,
    }, f.name, h('span', { class: 'chip-g num', text: `+${f.grams}g` })))));
}

function customForm(ctx) {
  const name = textField({ label: '음식 이름 (선택)', name: 'food-name', placeholder: '예: 참치캔' });
  const grams = numberField({ label: '단백질', name: 'food-grams', unit: 'g', integer: true, min: 1, max: 300 });
  const favId = 'food-fav';
  const fav = h('input', { id: favId, type: 'checkbox' });
  const save = guard(APP_ID, () => {
    addProtein({ name: name.input.value, grams: grams.input.value, date: ctx.date });
    if (fav.checked) addFood({ name: name.input.value, grams: grams.input.value });
    showMessage(`단백질 +${grams.input.value}g`, 'success');
    ctx.refresh();
  });
  return card('직접 입력',
    h('div', { class: 'two-col' }, name.wrap, grams.wrap),
    h('label', { class: 'check', for: favId }, fav, '즐겨찾기에도 추가'),
    h('button', { type: 'button', class: 'primary', text: '기록', onclick: save }));
}

function logList(view, ctx) {
  if (view.proteinLogs.length === 0) return card('이날 먹은 것', h('p', { class: 'hint', text: '아직 기록 없다.' }));
  return card('이날 먹은 것',
    h('ul', { class: 'log-list' }, view.proteinLogs.map((log) => h('li', {},
      h('span', { class: 'log-name', text: log.name }),
      h('span', { class: 'num', text: `${log.grams}g` }),
      h('button', {
        type: 'button', class: 'icon-btn', 'aria-label': `${log.name} 삭제`, text: '×',
        onclick: guard(APP_ID, () => { removeProtein(log.id); ctx.refresh(); }),
      })))));
}

function favorites(foods, ctx) {
  if (foods.length === 0) return null;
  return h('details', { class: 'card' },
    h('summary', { class: 'card-title', text: `내 즐겨찾기 ${foods.length}개` }),
    h('ul', { class: 'log-list' }, foods.map((f) => h('li', {},
      h('span', { class: 'log-name', text: f.name }), h('span', { class: 'num', text: `${f.grams}g` }),
      h('button', {
        type: 'button', class: 'icon-btn', 'aria-label': `즐겨찾기 ${f.name} 삭제`, text: '×',
        onclick: guard(APP_ID, () => { removeFood(f.id); ctx.refresh(); }),
      })))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 * @param {string} date
 */
export function renderFood(main, ctx, date) {
  const view = dayView(date);
  const local = { ...ctx, date };
  const custom = listFoods();
  const left = view.proteinTargetG - view.proteinG;
  mount(main,
    dateNav(date, ctx.today, 'food'),
    h('section', { class: 'hero compact' },
      h('p', { class: 'hero-kicker', text: `단백질 목표 ${view.proteinTargetG}g (체중 × ${ctx.settings.proteinPerKg})` }),
      h('p', { class: 'metric big-metric' }, h('strong', { class: 'num', text: view.proteinG }), h('span', { class: 'num', text: 'g' }),
        h('span', { class: left > 0 ? 'metric-note warn' : 'metric-note ok', text: left > 0 ? `${left}g 부족` : '목표 달성' })),
      progressBar(view.proteinTargetG ? view.proteinG / view.proteinTargetG : 1, '단백질 목표')),
    quickAdd([...custom, ...DEFAULT_FOODS], local),
    customForm(local),
    logList(view, local),
    favorites(custom, local));
}
