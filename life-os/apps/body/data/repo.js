// Body data access. The only module that talks to shared/store.js.
// Every write re-writes the affected daily summaries for the hub (SPEC 6.1).

import {
  addItem, clearApp, exportData, importData, readDaily, readItems, readProfile, removeDaily, removeItem,
  todayKey, updateItem, writeDaily,
} from '../../../shared/store.js';
import { APP_ID, COLLECTIONS } from '../logic/constants.js';
import { migrateSettings } from '../logic/migrate.js';
import { plannedSessionFor } from '../logic/program.js';
import { detectPRs, recommendNext } from '../logic/progression.js';
import { buildDailySummary, coachLines, computeScore, proteinTarget } from '../logic/score.js';
import {
  sanitizeBodyComp, sanitizeFood, sanitizeProtein, sanitizeRecovery, sanitizeSet, sanitizeSettings,
  sanitizeWeight, validateBodyBackup,
} from '../logic/validate.js';
import { weightOn } from '../logic/weight.js';

const list = (collection) => readItems(APP_ID, collection);
const byDateAsc = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

function checked(outcome) {
  if (!outcome.ok) throw new Error(outcome.errors.join(', '));
  return outcome.value;
}

// ---------- Settings ----------

/** @returns {ReturnType<typeof migrateSettings>} */
export function loadSettings() {
  return migrateSettings(list(COLLECTIONS.settings)[0]);
}

/**
 * Saves settings and re-scores today (past days keep their score until edited).
 * @param {Record<string, unknown>} patch
 * @param {string} [today]
 * @returns {ReturnType<typeof migrateSettings>}
 */
export function saveSettings(patch, today = todayKey()) {
  const next = checked(sanitizeSettings({ ...loadSettings(), ...patch }));
  const [saved] = list(COLLECTIONS.settings);
  if (saved) updateItem(APP_ID, COLLECTIONS.settings, saved.id, next);
  else addItem(APP_ID, COLLECTIONS.settings, next);
  syncDates([today]);
  return loadSettings();
}

// ---------- Day assembly ----------

function snapshot() {
  return {
    settings: loadSettings(), profile: readProfile(),
    sets: list(COLLECTIONS.sets), protein: list(COLLECTIONS.protein),
    weights: list(COLLECTIONS.weights), recovery: list(COLLECTIONS.recovery),
  };
}

function buildDay(date, data) {
  const onDate = (records) => records.filter((r) => r.date === date);
  const sets = onDate(data.sets);
  const proteinLogs = onDate(data.protein);
  const weightRecord = onDate(data.weights)[0] ?? null;
  const recoveryItems = onDate(data.recovery)[0]?.items ?? [];
  const basisKg = weightOn(data.weights, date) ?? data.profile.startWeightKg;
  return {
    date, sets, proteinLogs, recoveryItems, weightRecord,
    plan: plannedSessionFor(date, data.settings),
    proteinG: proteinLogs.reduce((sum, p) => sum + p.grams, 0),
    proteinTargetG: proteinTarget(basisKg, data.settings.proteinPerKg),
    weightKg: weightRecord ? weightRecord.kg : null,
    bodyKg: basisKg,
    recoveryCount: recoveryItems.length,
    hasRecords: sets.length + proteinLogs.length + recoveryItems.length > 0 || weightRecord !== null,
  };
}

function writeSummary(date, data) {
  const day = buildDay(date, data);
  const summary = buildDailySummary({ ...day, prs: detectPRs(data.sets, date) });
  if (summary) writeDaily(APP_ID, date, summary);
  else removeDaily(APP_ID, date);
}

function syncDates(dates) {
  const data = snapshot();
  [...new Set(dates)].forEach((date) => writeSummary(date, data));
}

/** Re-scores `date` and every later date that has records (weights and PRs affect later days). */
function syncFrom(date) {
  const data = snapshot();
  const later = [...data.sets, ...data.protein, ...data.weights, ...data.recovery]
    .map((r) => r.date).filter((d) => d > date);
  [date, ...new Set(later)].forEach((d) => writeSummary(d, data));
}

/**
 * Everything a screen needs for one date.
 * @param {string} date
 * @returns {ReturnType<typeof buildDay> & {result: ReturnType<typeof computeScore>, coach: string[],
 *   prs: ReturnType<typeof detectPRs>, recommendations: Map<string, ReturnType<typeof recommendNext>>, allSets: any[]}}
 */
export function dayView(date) {
  const data = snapshot();
  const day = buildDay(date, data);
  const result = computeScore({ ...day, weightLogged: day.weightKg !== null });
  const recommendations = new Map(day.plan.exercises.map((e) => [e.exerciseId, recommendNext(e.exerciseId, data.sets, date, e)]));
  return {
    ...day, result, recommendations, allSets: data.sets,
    coach: coachLines(result, day), prs: detectPRs(data.sets, date),
  };
}

// ---------- Sets ----------

/** @returns {any[]} all sets, oldest first */
export function listSets() {
  return [...list(COLLECTIONS.sets)].sort(byDateAsc);
}

/**
 * @param {{exerciseId: string, kg: unknown, reps: unknown, date: string}} input
 * @returns {any[]}
 */
export function addSet(input) {
  const value = checked(sanitizeSet(input, todayKey()));
  const items = addItem(APP_ID, COLLECTIONS.sets, value);
  syncFrom(value.date);
  return items.slice(-1);
}

/** @param {string} id */
export function removeSet(id) {
  removeAndSync(COLLECTIONS.sets, id, syncFrom);
}

function removeAndSync(collection, id, sync) {
  const record = list(collection).find((r) => r.id === id);
  if (!record) throw new Error('이미 지워진 기록이다');
  removeItem(APP_ID, collection, id);
  sync(record.date);
}

// ---------- Protein ----------

/** @returns {any[]} */
export function listProtein() {
  return list(COLLECTIONS.protein);
}

/**
 * @param {{name?: string, grams: unknown, date: string}} input
 * @returns {any[]} the new record in a one-item list
 */
export function addProtein(input) {
  const value = checked(sanitizeProtein(input, todayKey()));
  const items = addItem(APP_ID, COLLECTIONS.protein, value);
  syncDates([value.date]);
  return items.slice(-1);
}

/** @param {string} id */
export function removeProtein(id) {
  removeAndSync(COLLECTIONS.protein, id, (date) => syncDates([date]));
}

// ---------- Foods (quick-add favorites) ----------

/** @returns {any[]} */
export function listFoods() {
  return list(COLLECTIONS.foods);
}

/** @param {{name: string, grams: unknown}} input */
export function addFood(input) {
  addItem(APP_ID, COLLECTIONS.foods, checked(sanitizeFood(input)));
}

/** @param {string} id */
export function removeFood(id) {
  removeItem(APP_ID, COLLECTIONS.foods, id);
}

// ---------- Weight + body composition (one record per date) ----------

function upsertByDate(collection, value) {
  const existing = list(collection).find((r) => r.date === value.date);
  if (existing) updateItem(APP_ID, collection, existing.id, value);
  else addItem(APP_ID, collection, value);
}

/** @returns {any[]} oldest first */
export function listWeights() {
  return [...list(COLLECTIONS.weights)].sort(byDateAsc);
}

/** @param {{kg: unknown, date: string}} input */
export function saveWeight(input) {
  const value = checked(sanitizeWeight(input, todayKey()));
  upsertByDate(COLLECTIONS.weights, value);
  syncFrom(value.date);
}

/** @param {string} id */
export function removeWeight(id) {
  removeAndSync(COLLECTIONS.weights, id, syncFrom);
}

/** @returns {any[]} oldest first */
export function listBodyComp() {
  return [...list(COLLECTIONS.bodyComp)].sort(byDateAsc);
}

/** Body composition does not affect the score, so no re-sync. */
export function saveBodyComp(input) {
  const value = checked(sanitizeBodyComp(input, todayKey()));
  const existing = list(COLLECTIONS.bodyComp).find((r) => r.date === value.date);
  if (existing) removeItem(APP_ID, COLLECTIONS.bodyComp, existing.id); // replace, so cleared fields disappear
  addItem(APP_ID, COLLECTIONS.bodyComp, value);
}

/** @param {string} id */
export function removeBodyComp(id) {
  removeItem(APP_ID, COLLECTIONS.bodyComp, id);
}

// ---------- Recovery (rest days) ----------

/**
 * @param {string} date
 * @param {string} itemId
 */
export function toggleRecovery(date, itemId) {
  const existing = list(COLLECTIONS.recovery).find((r) => r.date === date);
  const current = existing?.items ?? [];
  const items = current.includes(itemId) ? current.filter((id) => id !== itemId) : [...current, itemId];
  const value = checked(sanitizeRecovery({ items, date }, todayKey()));
  if (existing && value.items.length === 0) removeItem(APP_ID, COLLECTIONS.recovery, existing.id);
  else if (existing) updateItem(APP_ID, COLLECTIONS.recovery, existing.id, value);
  else addItem(APP_ID, COLLECTIONS.recovery, value);
  syncDates([date]);
}

// ---------- Scores ----------

/**
 * @param {string} date
 * @returns {number|null} the score written for the hub, null when the day has none
 */
export function scoreOf(date) {
  return readDaily(APP_ID, date)?.score ?? null;
}

/**
 * @param {string[]} keys
 * @returns {Array<{date: string, value: number|null}>}
 */
export function scoreSeries(keys) {
  return keys.map((date) => ({ date, value: scoreOf(date) }));
}

// ---------- Backup ----------

/** @returns {ReturnType<typeof exportData>} */
export function exportBody() {
  return exportData(APP_ID);
}

/**
 * Validates, imports body keys only, then re-scores every date from the records
 * so the hub never shows a summary that the records do not back up.
 * @param {unknown} backup parsed JSON
 * @returns {number} keys written
 */
export function importBody(backup) {
  const clean = checked(validateBodyBackup(backup));
  const count = importData(clean);
  const importedDays = Object.keys(clean.data[`lifeos:${APP_ID}:daily`]?.days ?? {});
  const data = snapshot();
  const recordDays = [...data.sets, ...data.protein, ...data.weights, ...data.recovery].map((r) => r.date);
  syncDates([...importedDays, ...recordDays]);
  return count;
}

/** Deletes every body key (records + daily summaries). Profile and other apps stay. */
export function resetAll() {
  return clearApp(APP_ID);
}
