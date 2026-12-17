// Career data access: the only module (with projects-repo.js) that talks to shared/store.js.
// Every write re-scores the affected days for the hub (SPEC 6.1).

import {
  addItem, readItems, removeDaily, removeItem, todayKey, updateItem, writeDaily,
} from '../../../shared/store.js';
import { buildAlerts } from '../logic/alerts.js';
import { normalizeCerts } from '../logic/certs.js';
import { APP_ID, COLLECTIONS, COVERAGE_DAYS } from '../logic/constants.js';
import { addDays, monthKey } from '../logic/dates.js';
import { parentCandidates } from '../logic/goals.js';
import { migrateGoal, migrateSettings } from '../logic/migrate.js';
import { buildDailySummary, coachLines, computeScore, dayFacts, focusRule } from '../logic/score.js';
import { currentStreak } from '../logic/stats.js';
import { carriedTaskFields, carryCandidates, minutesByTask, monthProgress, tasksOfMonth } from '../logic/tasks.js';
import { sanitizeGoal, sanitizeLog, sanitizeSettings, sanitizeTask } from '../logic/validate.js';

/** @param {string} collection @returns {any[]} */
export const list = (collection) => readItems(APP_ID, collection);

/**
 * @param {{ok: boolean, value: any, errors: string[]}} outcome
 * @returns {any} the clean value, or throws the first error for the user to see
 */
export function checked(outcome) {
  if (!outcome.ok) throw new Error(outcome.errors[0]);
  return outcome.value;
}

/** @param {string} collection @param {string} id @param {string} what */
export function findOrThrow(collection, id, what) {
  const found = list(collection).find((r) => r.id === id);
  if (!found) throw new Error(`${what}을(를) 찾지 못했다`);
  return found;
}

/** Another app's data: read-only, never trusted, never fatal. */
function readOther(appId, collection) {
  try {
    return readItems(appId, collection);
  } catch (error) {
    console.error(`[${APP_ID}] cannot read ${appId}:${collection}`, error);
    return [];
  }
}

// ---------- Snapshot + daily summaries ----------

/** @returns {{settings: any, goals: any[], tasks: any[], logs: any[], projects: any[], reviews: any[], certs: any[], sessions: any[]}} */
export function snapshot() {
  return {
    settings: loadSettings(),
    goals: list(COLLECTIONS.goals).map(migrateGoal),
    tasks: list(COLLECTIONS.tasks),
    logs: list(COLLECTIONS.logs),
    projects: list(COLLECTIONS.projects),
    reviews: list(COLLECTIONS.reviews),
    certs: normalizeCerts(readOther('knowledge', 'certs')),
    sessions: readOther('knowledge', 'sessions'),
  };
}

/**
 * Re-writes (or removes) the hub summary of each date up to today.
 * @param {string[]} dates
 * @param {string} [today]
 */
export function syncDates(dates, today = todayKey()) {
  const data = snapshot();
  [...new Set(dates)].filter((d) => d <= today).forEach((date) => {
    const summary = buildDailySummary(date, data);
    if (summary) writeDaily(APP_ID, date, summary);
    else removeDaily(APP_ID, date);
  });
}

/** A log on `date` changes the focus rule of the following week too. */
function syncAround(date, today) {
  syncDates(Array.from({ length: COVERAGE_DAYS }, (_, i) => addDays(date, i)), today);
}

// ---------- Settings ----------

/** @returns {ReturnType<typeof migrateSettings>} */
export function loadSettings() {
  return migrateSettings(list(COLLECTIONS.settings)[0]);
}

/**
 * @param {Record<string, unknown>} patch
 * @param {string} [today]
 * @returns {ReturnType<typeof migrateSettings>}
 */
export function saveSettings(patch, today = todayKey()) {
  const next = checked(sanitizeSettings({ ...loadSettings(), ...patch }));
  const [saved] = list(COLLECTIONS.settings);
  if (saved) updateItem(APP_ID, COLLECTIONS.settings, saved.id, next);
  else addItem(APP_ID, COLLECTIONS.settings, next);
  syncDates([today], today);
  return loadSettings();
}

// ---------- Goals ----------

function checkParent(value, goals) {
  if (!value.parentId) return;
  if (!parentCandidates(goals, value.horizon).some((g) => g.id === value.parentId)) {
    throw new Error('상위 목표는 진행 중인 더 긴 목표만 고를 수 있다');
  }
}

/**
 * @param {Record<string, unknown>} input
 * @param {string} [today]
 * @returns {any} the saved goal
 */
export function addGoal(input, today = todayKey()) {
  const value = checked(sanitizeGoal({ ...input, status: 'active' }));
  checkParent(value, snapshot().goals);
  const saved = addItem(APP_ID, COLLECTIONS.goals, value).at(-1);
  syncDates([today], today);
  return saved;
}

/**
 * Edits title, why, parent, period, key results, cert links. Status is changed by closeGoal.
 * @param {string} id
 * @param {Record<string, unknown>} input
 * @param {string} [today]
 */
export function updateGoal(id, input, today = todayKey()) {
  const current = migrateGoal(findOrThrow(COLLECTIONS.goals, id, '목표'));
  const value = checked(sanitizeGoal({ ...current, ...input, horizon: current.horizon, status: current.status }));
  if (value.parentId === id) throw new Error('자기 자신을 상위 목표로 둘 수 없다');
  checkParent(value, snapshot().goals.filter((g) => g.id !== id));
  updateItem(APP_ID, COLLECTIONS.goals, id, value);
  syncAround(addDays(today, -(COVERAGE_DAYS - 1)), today);
}

/**
 * @param {string} id
 * @param {'active'|'done'|'dropped'|'carried'} status
 * @param {string} [today]
 */
export function setGoalStatus(id, status, today = todayKey()) {
  findOrThrow(COLLECTIONS.goals, id, '목표');
  updateItem(APP_ID, COLLECTIONS.goals, id, { status, closedDate: status === 'active' ? null : today });
  syncDates([today], today);
}

/** Deletes a goal nothing depends on. Goals with sub-goals or tasks are closed instead. @param {string} id */
export function removeGoal(id) {
  findOrThrow(COLLECTIONS.goals, id, '목표');
  if (list(COLLECTIONS.goals).some((g) => g.parentId === id)) throw new Error('하위 목표가 있다. 먼저 옮기거나 지워라');
  if (list(COLLECTIONS.tasks).some((t) => t.goalId === id)) throw new Error('연결된 할 일이 있다. 지우지 말고 포기로 닫아라');
  removeItem(APP_ID, COLLECTIONS.goals, id);
}

// ---------- Monthly tasks ----------

function checkRefs(value) {
  if (value.goalId) findOrThrow(COLLECTIONS.goals, value.goalId, '연결할 목표');
  if (value.projectId) findOrThrow(COLLECTIONS.projects, value.projectId, '연결할 프로젝트');
}

/**
 * @param {Record<string, unknown>} input month defaults to today's month
 * @param {string} [today]
 * @returns {any} the saved task
 */
export function addTask(input, today = todayKey()) {
  const value = checked(sanitizeTask({ month: monthKey(today), ...input, done: false }));
  checkRefs(value);
  return addItem(APP_ID, COLLECTIONS.tasks, value).at(-1);
}

/**
 * @param {string} id
 * @param {Record<string, unknown>} patch title / goalId / certId / projectId
 * @param {string} [today]
 */
export function updateTask(id, patch, today = todayKey()) {
  const current = findOrThrow(COLLECTIONS.tasks, id, '할 일');
  const value = checked(sanitizeTask({ ...current, ...patch, month: current.month, done: current.done, doneDate: current.doneDate }));
  checkRefs(value);
  updateItem(APP_ID, COLLECTIONS.tasks, id, value);
  syncAround(addDays(today, -(COVERAGE_DAYS - 1)), today);
}

/**
 * @param {string} id
 * @param {boolean} done
 * @param {string} [today]
 */
export function setTaskDone(id, done, today = todayKey()) {
  const task = findOrThrow(COLLECTIONS.tasks, id, '할 일');
  updateItem(APP_ID, COLLECTIONS.tasks, id, { done, doneDate: done ? today : null });
  syncDates([today, task.doneDate].filter(Boolean), today);
}

/** @param {string} id */
export function removeTask(id) {
  findOrThrow(COLLECTIONS.tasks, id, '할 일');
  if (list(COLLECTIONS.logs).some((l) => l.taskId === id)) throw new Error('진척 기록이 있는 할 일은 지울 수 없다. 완료로 닫아라');
  removeItem(APP_ID, COLLECTIONS.tasks, id);
}

/**
 * Copies last month's unfinished tasks into `month`.
 * @param {string} month
 * @returns {number} how many were carried
 */
export function carryOver(month) {
  const candidates = carryCandidates(list(COLLECTIONS.tasks), month);
  candidates.forEach((task) => addItem(APP_ID, COLLECTIONS.tasks, carriedTaskFields(task, month)));
  return candidates.length;
}

// ---------- Progress logs ----------

/**
 * @param {Record<string, unknown> & {markDone?: boolean}} input
 * @param {string} [today]
 * @returns {any} the saved log
 */
export function addLog(input, today = todayKey()) {
  const value = checked(sanitizeLog({ date: today, ...input }, today));
  const task = findOrThrow(COLLECTIONS.tasks, value.taskId, '할 일');
  if (monthKey(value.date) !== task.month) throw new Error('진척은 그 할 일의 달 안에서만 기록한다');
  if (value.krId) {
    const goal = list(COLLECTIONS.goals).map(migrateGoal).find((g) => g.id === task.goalId);
    if (!goal?.keyResults.some((kr) => kr.id === value.krId)) throw new Error('이 할 일의 목표에 없는 핵심 결과다');
  }
  const saved = addItem(APP_ID, COLLECTIONS.logs, value).at(-1);
  if (input.markDone === true && !task.done) updateItem(APP_ID, COLLECTIONS.tasks, task.id, { done: true, doneDate: value.date });
  syncAround(value.date, today);
  return saved;
}

/**
 * @param {string} id
 * @param {string} [today]
 */
export function removeLog(id, today = todayKey()) {
  const log = findOrThrow(COLLECTIONS.logs, id, '진척 기록');
  removeItem(APP_ID, COLLECTIONS.logs, id);
  syncAround(log.date, today);
}

// ---------- Screen views ----------

/**
 * Everything the today screen needs.
 * @param {string} today
 */
export function todayView(today) {
  const data = snapshot();
  const month = monthKey(today);
  const facts = dayFacts(today, data);
  const focus = focusRule(today, data);
  const result = computeScore({
    progressCount: facts.countable.length, minutes: facts.minutes,
    targetMin: data.settings.dailyTargetMin, focusMet: focus.met,
  });
  const monthTasks = tasksOfMonth(data.tasks, month);
  return {
    data, facts, focus, result, monthTasks,
    coach: coachLines({ progressCount: facts.countable.length, minutes: facts.minutes, targetMin: data.settings.dailyTargetMin }, focus),
    alerts: buildAlerts(data, today),
    progress: monthProgress(monthTasks),
    minutes: minutesByTask(data.logs.filter((l) => monthKey(l.date) === month)),
    carry: carryCandidates(data.tasks, month),
    streak: currentStreak(data.logs, today),
    hasLogs: facts.logs.length > 0,
  };
}
