// Today (SPEC 8.2): score, what is missing, warnings, this month's tasks, today's logs.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { addTask, carryOver, removeLog, todayView } from '../data/repo.js';
import { APP_ID, LIMITS, WEIGHTS } from '../logic/constants.js';
import { monthKey, monthLabel } from '../logic/dates.js';
import { certOptions, goalOptions, projectOptions } from './options.js';
import { card, percent, selectField, stat, textField } from './parts.js';
import { taskRow } from './task-row.js';

function focusLabel(focus) {
  if (focus.mode === 'deadline') return `${focus.cert.name} D-${focus.days}`;
  if (focus.noGoals) return '분기 목표 없음';
  return focus.met ? '분기 목표 전부 7일 내 진척' : `${focus.missing.length}개 목표 7일째 손 안 댐`;
}

function part(label, got, max, detail) {
  return h('div', { class: `part${got >= max ? ' ok' : ''}` },
    h('dt', { text: label }), h('dd', { class: 'num', text: `${got}/${max}` }), h('p', { class: 'part-detail', text: detail }));
}

function hero(view, ctx) {
  const { score, parts } = view.result;
  const target = ctx.settings.dailyTargetMin;
  return h('section', { class: 'hero', 'aria-label': '오늘 점수' },
    h('p', { class: 'hero-kicker', text: view.focus.mode === 'deadline' ? '마감 임박 모드' : '오늘 진로 점수' }),
    h('div', { class: `hero-score${score === 100 ? ' full' : ''}` },
      h('strong', { class: 'big num', text: String(score) }), h('span', { class: 'unit', text: '점' }),
      h('span', { class: 'pass-tag', text: score === 100 ? '만점' : `${100 - score}점 남음` })),
    h('dl', { class: 'parts' },
      part('진척', parts.progress, WEIGHTS.progress, `${view.facts.countable.length}건`),
      part('시간', parts.time, WEIGHTS.time, `${formatMinutes(view.facts.minutes)} / ${formatMinutes(target)}`),
      part('집중', parts.focus, WEIGHTS.focus, focusLabel(view.focus))),
    view.coach.length
      ? h('ul', { class: 'coach' }, view.coach.map((line) => h('li', { text: line })))
      : h('p', { class: 'coach-done', text: '오늘 진로 만점. 내일도 한 칸.' }));
}

function alertsList(alerts) {
  if (alerts.length === 0) return null;
  return h('ul', { class: 'alerts', 'aria-label': '경고' }, alerts.map((a) => h('li', { class: `alert ${a.level}` },
    h('span', { class: 'alert-tag', text: a.level === 'danger' ? '경고' : '주의' }),
    h('span', { class: 'alert-text', text: a.text }),
    a.action ? h('a', { class: 'alert-link', href: a.action.href, text: a.action.label }) : null)));
}

function addTaskForm(view, ctx) {
  const title = textField({ label: '할 일', name: 'task-title', maxlength: LIMITS.title, placeholder: '예: 기출 2회독, 이력서 초안' });
  const goal = selectField({ label: '어느 목표의 일인가', name: 'task-goal', options: goalOptions(view.data.goals, ctx.today, '목표 연결 없음 (비추천)') });
  if (goal.input.options.length > 1) goal.input.selectedIndex = 1;
  const cert = selectField({ label: '자격증', name: 'task-cert', options: certOptions(view.data.certs) });
  const project = selectField({ label: '포트폴리오 프로젝트', name: 'task-project', options: projectOptions(view.data.projects) });
  const save = guard(APP_ID, () => {
    addTask({ title: title.input.value, goalId: goal.input.value || null, certId: cert.input.value || null, projectId: project.input.value || null }, ctx.today);
    showMessage('이번 달 할 일 추가', 'success');
    ctx.refresh('#add-task[open] input[name="task-title"]');
  });
  return h('details', { class: 'sub-details', id: 'add-task', open: view.monthTasks.length === 0 },
    h('summary', { text: '+ 할 일 추가' }),
    title.wrap, goal.wrap, h('div', { class: 'two-col' }, cert.wrap, project.wrap),
    h('button', { type: 'button', class: 'primary', text: '추가', onclick: save }));
}

function monthCard(view, ctx) {
  const month = monthKey(ctx.today);
  const carry = guard(APP_ID, () => {
    const count = carryOver(month);
    showMessage(`지난달 미완료 ${count}개 가져옴`, 'success');
    ctx.refresh();
  });
  const { done, total, ratio } = view.progress;
  return card(`이번 달 할 일 · ${monthLabel(month)}`,
    total ? h('div', { class: 'month-progress' }, progressBar(ratio, '이번 달 할 일 완료율'),
      h('span', { class: 'num', text: `${done}/${total} 완료 · ${percent(ratio)}` })) : null,
    view.carry.length ? h('button', { type: 'button', class: 'carry', text: `지난달 미완료 ${view.carry.length}개 가져오기`, onclick: carry }) : null,
    total ? h('ul', { class: 'task-list' }, view.monthTasks.map((t) => taskRow(t, view, ctx))) : h('p', { class: 'hint', text: '할 일이 없으면 오늘 점수는 0점이다. 분기 목표를 쪼개서 이번 달 할 일 3~5개를 정해라.' }),
    addTaskForm(view, ctx));
}

function logsCard(view, ctx) {
  if (!view.hasLogs) return null;
  const taskById = new Map(view.data.tasks.map((t) => [t.id, t]));
  const remove = (id) => guard(APP_ID, () => {
    removeLog(id, ctx.today);
    showMessage('기록을 지웠다', 'success');
    ctx.refresh();
  });
  return card('오늘 진척',
    h('ul', { class: 'log-list' }, view.facts.logs.map((log) => h('li', {},
      h('span', { class: 'log-name' }, h('strong', { text: taskById.get(log.taskId)?.title ?? '지운 할 일' }),
        log.note ? h('span', { class: 'log-note', text: log.note }) : null),
      h('span', { class: 'num', text: `${formatMinutes(log.minutes)}${log.krDelta ? ` · KR +${log.krDelta}` : ''}` }),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': `${formatMinutes(log.minutes)} 기록 삭제`, text: '×', onclick: remove(log.id) })))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: (focus?: string) => void}} ctx
 */
export function renderToday(main, ctx) {
  const view = todayView(ctx.today);
  const monthMinutes = [...view.minutes.values()].reduce((a, b) => a + b, 0);
  mount(main,
    hero(view, ctx),
    alertsList(view.alerts),
    h('div', { class: 'stat-row' },
      stat('연속 진척', `${view.streak}일`, view.streak >= 7),
      stat('이번 달 시간', formatMinutes(monthMinutes)),
      stat('이번 달 완료', `${view.progress.done}개`)),
    monthCard(view, ctx),
    logsCard(view, ctx));
}
