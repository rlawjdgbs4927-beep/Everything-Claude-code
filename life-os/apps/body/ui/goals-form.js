// Goal settings form, used by onboarding and settings.

import { h, mount } from '../../../shared/dom.js';
import { GOALS, PROGRAMS, PROTEIN_PER_KG, WEEKDAY_NAMES } from '../logic/constants.js';
import { weeklySchedule } from '../logic/program.js';
import { proteinTarget } from '../logic/score.js';
import { numberField, toggle } from './parts.js';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

function choiceGroup(legend, entries, current, onPick) {
  const rowClass = entries.length > 3 ? 'toggle-row two-up' : 'toggle-row';
  return h('fieldset', { class: 'field' },
    h('legend', { text: legend }),
    h('div', { class: rowClass, role: 'group', 'aria-label': legend },
      entries.map(([id, name]) => toggle(name, id === current, () => onPick(id), 'toggle', `choice-${id}`))));
}

function dayPicker(days, onToggle) {
  return h('fieldset', { class: 'field' },
    h('legend', { text: `운동 요일 (주 ${days.length}회)` }),
    h('div', { class: 'day-row', role: 'group', 'aria-label': '운동 요일' },
      MONDAY_FIRST.map((d) => toggle(WEEKDAY_NAMES[d], days.includes(d), () => onToggle(d), 'day-toggle', `day-${d}`))));
}

function schedulePreview(state) {
  return h('ol', { class: 'schedule', 'aria-label': '주간 루틴 미리보기' },
    weeklySchedule(state).map((d) => h('li', { class: d.name === '휴식' ? 'rest' : '' },
      h('span', { class: 'wd', text: d.label }), h('span', { text: d.name }))));
}

/**
 * Builds the form. The element re-renders itself on every choice; read() returns the current values.
 * @param {{goal: string, targetWeightKg: number, program: string, trainingDays: number[], proteinPerKg: number}} initial
 * @param {number} weightKg body weight used for the protein preview
 * @returns {{element: HTMLElement, read: () => Record<string, unknown>}}
 */
export function goalsForm(initial, weightKg) {
  let state = { ...initial, trainingDays: [...initial.trainingDays] };
  const element = h('div', { class: 'goals-form' });
  const target = numberField({ label: '목표 체중', value: initial.targetWeightKg, name: 'target-weight', unit: 'kg', min: 30, max: 250 });
  const protein = numberField({ label: `단백질 계수 (체중 1kg당 g, ${PROTEIN_PER_KG.min}~${PROTEIN_PER_KG.max})`, value: initial.proteinPerKg, name: 'protein-per-kg', unit: 'g/kg', min: PROTEIN_PER_KG.min, max: PROTEIN_PER_KG.max });
  const proteinHint = h('p', { class: 'hint' });
  const updateHint = () => {
    const perKg = Number(protein.input.value);
    proteinHint.textContent = Number.isFinite(perKg) && perKg > 0
      ? `지금 체중 기준 하루 ${proteinTarget(weightKg, perKg)}g` : '숫자를 넣어라';
  };
  protein.input.addEventListener('input', updateHint);
  updateHint();

  // Re-drawing replaces the buttons, so focus goes back to the one just pressed.
  const set = (patch, focusKey) => { state = { ...state, ...patch }; draw(); element.querySelector(`[data-key="${focusKey}"]`)?.focus(); };
  const toggleDay = (d) => set({
    trainingDays: state.trainingDays.includes(d) ? state.trainingDays.filter((x) => x !== d) : [...state.trainingDays, d],
  }, `day-${d}`);

  function draw() {
    mount(element,
      choiceGroup('목표 방향', Object.entries(GOALS).map(([id, g]) => [id, g.name]), state.goal, (goal) => set({ goal }, `choice-${goal}`)),
      target.wrap,
      choiceGroup('루틴', Object.entries(PROGRAMS).map(([id, p]) => [id, p.name]), state.program,
        (program) => set({ program, trainingDays: [...PROGRAMS[program].defaultDays] }, `choice-${program}`)),
      dayPicker(state.trainingDays, toggleDay),
      schedulePreview(state),
      protein.wrap, proteinHint);
  }
  draw();

  return {
    element,
    read: () => ({ ...state, targetWeightKg: target.input.value, proteinPerKg: protein.input.value }),
  };
}
