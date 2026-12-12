// Recurring task rules (B2) management.
import { h, field } from './dom.js';
import { guard, notify } from './notify.js';
import * as repo from './repo.js';
import { validateRule, describeRule, RULE_TYPES, RULE_TYPE_LABEL } from '../logic/recurrence.js';
import { PRIORITIES, PRIORITY_LABEL } from '../logic/tasks.js';
import { DAY_NAMES } from '../logic/dates.js';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

function ruleRow(rule, ctx) {
  const toggle = () => guard(() => { repo.patchRule(rule.id, { active: !rule.active }); ctx.refresh(); });
  const remove = () => {
    if (!confirm(`'${rule.title}' 반복을 지운다. 이미 만든 할 일은 남는다.`)) return;
    guard(() => { repo.deleteRule(rule.id); ctx.refresh(); });
  };
  return h('li', { class: `close-row${rule.active ? '' : ' dim'}` },
    h('span', { class: 'close-title' }, rule.title, h('span', { class: 'task-meta', text: ` ${describeRule(rule)} · ${PRIORITY_LABEL[rule.priority]}${rule.active ? '' : ' · 멈춤'}` })),
    h('button', { type: 'button', class: 'btn sm ghost', text: rule.active ? '멈춤' : '재개', onclick: toggle }),
    h('button', { type: 'button', class: 'btn sm ghost', text: '삭제', 'aria-label': `${rule.title} 반복 삭제`, onclick: remove }));
}

function dayPicker() {
  const boxes = MONDAY_FIRST.map((d) => h('label', { class: 'day-pick' },
    h('input', { type: 'checkbox', value: d }), h('span', { text: DAY_NAMES[d] })));
  return { el: h('fieldset', { class: 'day-picker', hidden: true }, h('legend', { text: '요일' }), boxes), boxes };
}

function ruleForm(ctx) {
  const title = h('input', { type: 'text', maxlength: 100, required: true });
  const priority = h('select', {}, PRIORITIES.map((p) => h('option', { value: p, selected: p === 'mid', text: PRIORITY_LABEL[p] })));
  const picker = dayPicker();
  const type = h('select', { onchange: () => { picker.el.hidden = type.value !== 'weekly'; } },
    RULE_TYPES.map((t) => h('option', { value: t, text: RULE_TYPE_LABEL[t] })));
  const submit = (e) => {
    e.preventDefault();
    const days = picker.boxes.map((b) => b.querySelector('input')).filter((i) => i.checked).map((i) => Number(i.value));
    const res = validateRule({ title: title.value, priority: priority.value, type: type.value, days, startDate: ctx.today });
    if (!res.ok) return notify(res.error, 'danger');
    guard(() => { repo.addRule(res.value); ctx.materialize(); notify('반복 할 일을 만들었다.', 'success'); ctx.refresh(); });
  };
  return h('details', {}, h('summary', { text: '반복 할 일 추가' }),
    h('form', { class: 'stack', onsubmit: submit },
      field('할 일', title), h('div', { class: 'row' }, field('반복', type), field('우선순위', priority)),
      picker.el, h('button', { type: 'submit', class: 'btn', text: '반복 만들기' })));
}

/** @param {object} ctx @returns {HTMLElement} */
export function recurringSection(ctx) {
  const rules = repo.getRules();
  return h('section', { class: 'card' },
    h('h2', { class: 'card-title', text: '반복 할 일' }),
    h('p', { class: 'hint', text: '해당 요일이 되면 그날 할 일에 자동으로 들어간다.' }),
    rules.length ? h('ul', { class: 'close-list' }, rules.map((r) => ruleRow(r, ctx))) : null,
    ruleForm(ctx));
}
