// One monthly task: done toggle, one-tap +30분, and an expandable detailed log form.

import { confirmButton, guard, h, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { addLog, removeTask, setTaskDone } from '../data/repo.js';
import { certBadge } from '../logic/certs.js';
import { APP_ID, LIMITS, QUICK_LOG_MIN, QUICK_MINUTES } from '../logic/constants.js';
import { krCurrent } from '../logic/goals.js';
import { badge, checkField, numberField, selectField, textField } from './parts.js';

/** Task whose detail form is open; survives re-renders. */
let openTaskId = null;

function minutesPicker(initial) {
  const custom = numberField({ label: '직접 입력', name: 'min', value: initial, unit: '분', min: LIMITS.logMin[0], max: LIMITS.logMin[1] });
  const buttons = QUICK_MINUTES.map((min) => h('button', {
    type: 'button', class: 'toggle', 'aria-pressed': String(min === initial), text: `${min}분`,
    onclick: (event) => {
      custom.input.value = String(min);
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
    },
  }));
  custom.input.addEventListener('input', () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === `${custom.input.value}분`))));
  return {
    element: h('fieldset', { class: 'field' }, h('legend', { text: '얼마나 했나' }), h('div', { class: 'toggle-row' }, buttons), custom.wrap),
    read: () => custom.input.value,
  };
}

function krFields(goal, logs) {
  if (!goal || goal.keyResults.length === 0) return null;
  const select = selectField({
    label: '핵심 결과에 반영 (선택)', name: 'kr',
    options: [['', '반영 안 함'], ...goal.keyResults.map((kr) => [kr.id, `${kr.title} (${krCurrent(kr.id, logs)}/${kr.target}${kr.unit})`])],
  });
  const delta = numberField({ label: '더할 수치', name: 'delta', value: 1, step: 'any' });
  return { element: h('div', { class: 'two-col' }, select.wrap, delta.wrap), read: () => ({ krId: select.input.value || null, krDelta: delta.input.value }) };
}

function logForm(task, view, ctx) {
  const goal = view.data.goals.find((g) => g.id === task.goalId);
  const minutes = minutesPicker(QUICK_LOG_MIN);
  const note = textField({ label: '무엇을 했나 (선택)', name: 'note', maxlength: LIMITS.note, placeholder: '예: 2023년 1회 기출, 오답 12개' });
  const kr = krFields(goal, view.data.logs);
  const done = checkField({ label: '이걸로 이 할 일 끝', name: 'done' });
  const save = guard(APP_ID, () => {
    addLog({ taskId: task.id, minutes: minutes.read(), note: note.input.value, ...(kr ? kr.read() : {}), markDone: done.input.checked }, ctx.today);
    openTaskId = null;
    showMessage(`${task.title} ${formatMinutes(Number(minutes.read()))} 기록`, 'success');
    ctx.refresh(`[data-task="${task.id}"] .quick-log, [data-task="${task.id}"] .task-check`);
  });
  const logged = view.data.logs.some((l) => l.taskId === task.id);
  return h('div', { class: 'log-form' }, minutes.element, note.wrap, kr?.element, done.wrap,
    h('button', { type: 'button', class: 'primary', text: '진척 저장', onclick: save }),
    logged ? null : confirmButton('할 일 삭제', '한 번 더 누르면 지운다', () => {
      removeTask(task.id);
      showMessage('할 일을 지웠다', 'success');
      ctx.refresh();
    }, { appId: APP_ID }));
}

function meta(task, view, ctx) {
  const goal = view.data.goals.find((g) => g.id === task.goalId);
  const cert = view.data.certs.find((c) => c.id === task.certId);
  const project = view.data.projects.find((p) => p.id === task.projectId);
  const minutes = view.minutes.get(task.id) ?? 0;
  return h('span', { class: 'task-meta' },
    goal ? h('span', { text: goal.title }) : h('span', { class: 'warn-text', text: '목표 연결 없음' }),
    cert ? badge(`${cert.name} ${certBadge(cert, ctx.today)}`, 'accent') : null,
    project ? badge(project.title) : null,
    minutes ? h('span', { class: 'num', text: formatMinutes(minutes) }) : null);
}

/**
 * @param {any} task
 * @param {ReturnType<typeof import('../data/repo.js').todayView>} view
 * @param {{today: string, refresh: (focus?: string) => void}} ctx
 * @returns {HTMLElement}
 */
export function taskRow(task, view, ctx) {
  const toggleDone = guard(APP_ID, () => {
    setTaskDone(task.id, !task.done, ctx.today);
    ctx.refresh(`[data-task="${task.id}"] .task-check`);
  });
  const quick = guard(APP_ID, () => {
    addLog({ taskId: task.id, minutes: QUICK_LOG_MIN }, ctx.today);
    showMessage(`${task.title} +${QUICK_LOG_MIN}분`, 'success');
    ctx.refresh(`[data-task="${task.id}"] .quick-log`);
  });
  const toggleForm = () => {
    openTaskId = openTaskId === task.id ? null : task.id;
    ctx.refresh(`[data-task="${task.id}"] .open-log`);
  };
  const open = openTaskId === task.id && !task.done;
  return h('li', { class: `task${task.done ? ' done' : ''}`, 'data-task': task.id },
    h('div', { class: 'task-line' },
      h('button', {
        type: 'button', class: 'task-check', 'aria-pressed': String(task.done),
        'aria-label': `${task.title} ${task.done ? '완료 취소' : '완료 표시'}`, text: task.done ? '✓' : '',
        onclick: toggleDone,
      }),
      h('div', { class: 'task-main' }, h('span', { class: 'task-title', text: task.title }), meta(task, view, ctx)),
      task.done ? null : h('div', { class: 'task-actions' },
        h('button', { type: 'button', class: 'quick-log', 'aria-label': `${task.title} ${QUICK_LOG_MIN}분 진척 기록`, text: `+${QUICK_LOG_MIN}분`, onclick: quick }),
        h('button', { type: 'button', class: 'open-log icon-btn', 'aria-expanded': String(open), 'aria-label': `${task.title} 자세히 기록`, text: '⋯', onclick: toggleForm }))),
    open ? logForm(task, view, ctx) : null);
}
