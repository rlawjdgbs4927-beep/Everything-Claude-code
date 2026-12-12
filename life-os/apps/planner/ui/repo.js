// Planner data access (repository). All storage goes through shared/store.js.
// Every task mutation re-writes the daily summary of each affected date (SPEC 6.1).
import {
  addItem, readItems, updateItem, removeItem, writeDaily, readDaily, importData,
} from '../../../shared/store.js';
import { dailySummary } from '../logic/score.js';
import { DEFAULT_SETTINGS, validateSettingsPatch } from '../logic/settings.js';
import { emptyPlannerBackup } from '../logic/backup.js';
import { taskMigrations } from '../logic/migrate.js';

export const APP = 'planner';
const C = Object.freeze({
  tasks: 'tasks', recurring: 'recurring', goals: 'week-goals', settings: 'settings', gcal: 'gcal-cache',
});
const GCAL_CACHE_WEEKS = 12; // a month grid needs up to 6 weeks, plus nearby weeks

// ---------- daily summary ----------

/** @param {string} date */
export function syncDaily(date) {
  const summary = dailySummary(getTasks(), date);
  if (summary) {
    writeDaily(APP, date, summary);
  } else if (readDaily(APP, date)) {
    // Every task of a scored day was deleted: the day is now empty, so 0 points.
    writeDaily(APP, date, { score: 0, metrics: { planned: 0, done: 0, completionPct: 0, mitTotal: 0, mitDone: 0, postponed: 0, dropped: 0 }, note: '할 일 없음' });
  }
}

/** @param {string} date @returns {object|null} */
export const getDaily = (date) => readDaily(APP, date);

// ---------- tasks ----------

/** @returns {object[]} */
export const getTasks = () => readItems(APP, C.tasks);

/** @param {object} fields validated task fields */
export function addTask(fields) {
  addItem(APP, C.tasks, fields);
  syncDaily(fields.date);
}

/** @param {object[]} list validated task fields (bulk, e.g. recurring) */
export function addTasks(list) {
  list.forEach((fields) => addItem(APP, C.tasks, fields));
  [...new Set(list.map((f) => f.date))].forEach(syncDaily);
}

/** @param {string} id @param {object} patch */
export function patchTask(id, patch) {
  const before = getTasks().find((t) => t.id === id);
  if (!before) throw new Error('할 일을 찾지 못했다.');
  updateItem(APP, C.tasks, id, patch);
  syncDaily(before.date);
  if (patch.date && patch.date !== before.date) syncDaily(patch.date);
}

/** @param {string} id */
export function deleteTask(id) {
  const before = getTasks().find((t) => t.id === id);
  if (!before) return;
  removeItem(APP, C.tasks, id);
  if (before.recurringId) skipRecurringDate(before.recurringId, before.originDate ?? before.date);
  syncDaily(before.date);
  (before.postponedFrom ?? []).forEach((p) => syncDaily(p.date));
}

export function migrateTasks() {
  taskMigrations(getTasks()).forEach(({ id, patch }) => updateItem(APP, C.tasks, id, patch));
}

// ---------- recurring rules ----------

export const getRules = () => readItems(APP, C.recurring);
/** @param {object} rule validated */
export const addRule = (rule) => addItem(APP, C.recurring, rule);
/** @param {string} id @param {object} patch */
export const patchRule = (id, patch) => updateItem(APP, C.recurring, id, patch);
/** @param {string} id */
export const deleteRule = (id) => removeItem(APP, C.recurring, id);

function skipRecurringDate(ruleId, date) {
  const rule = getRules().find((r) => r.id === ruleId);
  if (rule) patchRule(ruleId, { skipDates: [...(rule.skipDates ?? []), date] });
}

// ---------- weekly goals ----------

/** @param {string} weekStart */
export const getGoals = (weekStart) => readItems(APP, C.goals).filter((g) => g.weekStart === weekStart);
/** @param {string} weekStart @param {string} title */
export const addGoal = (weekStart, title) => addItem(APP, C.goals, { weekStart, title, done: false, date: weekStart });
/** @param {string} id @param {object} patch */
export const patchGoal = (id, patch) => updateItem(APP, C.goals, id, patch);
/** @param {string} id */
export const deleteGoal = (id) => removeItem(APP, C.goals, id);

// ---------- settings ----------

/** @returns {typeof DEFAULT_SETTINGS & {id?: string}} */
export function getSettings() {
  const [stored] = readItems(APP, C.settings);
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

/** @param {object} patch */
export function saveSettings(patch) {
  const res = validateSettingsPatch(patch);
  if (!res.ok) throw new Error(res.error);
  const [stored] = readItems(APP, C.settings);
  if (stored) updateItem(APP, C.settings, stored.id, res.value);
  else addItem(APP, C.settings, { ...DEFAULT_SETTINGS, ...res.value });
}

// ---------- Google Calendar cache (offline view of fetched weeks) ----------

/** @param {string} weekStart @returns {{events: object[], fetchedAt: string}|null} */
export function getCachedWeek(weekStart) {
  return readItems(APP, C.gcal).find((w) => w.weekStart === weekStart) ?? null;
}

/** @param {string} weekStart @param {object[]} events */
export function cacheWeek(weekStart, events) {
  const existing = getCachedWeek(weekStart);
  const fetchedAt = new Date().toISOString();
  if (existing) updateItem(APP, C.gcal, existing.id, { events, fetchedAt });
  else addItem(APP, C.gcal, { weekStart, events, fetchedAt, date: weekStart });
  const stale = [...readItems(APP, C.gcal)]
    .sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt))
    .slice(GCAL_CACHE_WEEKS);
  stale.forEach((w) => removeItem(APP, C.gcal, w.id));
}

// ---------- reset ----------

export function resetPlanner() {
  importData(emptyPlannerBackup(new Date().toISOString()));
}
