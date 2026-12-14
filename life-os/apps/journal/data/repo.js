// Journal data access. The only module that talks to shared/store.js.
// Every write of an entry re-writes that date's daily summary for the hub.

import {
  addItem, clearApp, exportData, importData, readDaily, readItems, removeDaily, removeItem, todayKey, updateItem, writeDaily,
} from '../../../shared/store.js';
import { APP_ID, COLLECTIONS, DEFAULT_SETTINGS } from '../logic/constants.js';
import { migrateEntries, migrateEntry } from '../logic/migrate.js';
import { sanitizeNoteInput } from '../logic/notes.js';
import { buildDailySummary, hasContent, isComplete } from '../logic/score.js';
import { indexByDate } from '../logic/stats.js';
import {
  sanitizeEntryInput, sanitizeSettings, sanitizeWeeklyLine, validateJournalBackup,
} from '../logic/validate.js';

// ---------- Settings ----------

/** @returns {{minChars: number, onboarded: boolean}} */
export function loadSettings() {
  const [saved] = readItems(APP_ID, COLLECTIONS.settings);
  return { ...DEFAULT_SETTINGS, ...(saved ? { minChars: saved.minChars, onboarded: saved.onboarded } : {}) };
}

/**
 * Saves settings. A new minChars re-scores today (past days keep their score until edited).
 * @param {{minChars?: number, onboarded?: boolean}} patch
 * @param {string} [today]
 * @returns {{minChars: number, onboarded: boolean}}
 */
export function saveSettings(patch, today = todayKey()) {
  const merged = { ...loadSettings(), ...patch };
  const checked = sanitizeSettings(merged);
  if (!checked.ok) throw new Error(checked.errors.join(', '));
  const next = { minChars: checked.value.minChars, onboarded: Boolean(merged.onboarded) };
  const [saved] = readItems(APP_ID, COLLECTIONS.settings);
  if (saved) updateItem(APP_ID, COLLECTIONS.settings, saved.id, next);
  else addItem(APP_ID, COLLECTIONS.settings, next);
  if (getEntry(today)) syncDaily(today);
  return next;
}

// ---------- Entries ----------

/** @returns {any[]} all entries in the current schema */
export function listEntries() {
  return migrateEntries(readItems(APP_ID, COLLECTIONS.entries));
}

/**
 * @param {string} date
 * @returns {any|null}
 */
export function getEntry(date) {
  return indexByDate(listEntries()).get(date) ?? null;
}

/**
 * Re-writes the hub summary for one date from the stored entry.
 * A date with nothing scorable has no summary at all (hub counts it as 0).
 * @param {string} date
 * @returns {object|null} the written summary, or null if removed / never written
 */
export function syncDaily(date) {
  const entry = getEntry(date);
  const summary = entry ? buildDailySummary(entry, loadSettings().minChars) : null;
  if (summary) return writeDaily(APP_ID, date, summary);
  removeDaily(APP_ID, date);
  return null;
}

/**
 * Creates or replaces the entry for input.date and syncs the daily summary.
 * An entry emptied by the user is removed together with its day summary.
 * @param {Record<string, unknown>} input raw form values incl. date
 * @param {string} [today]
 * @returns {{entry: any|null, summary: object|null}}
 */
export function saveEntry(input, today = todayKey()) {
  const checked = sanitizeEntryInput(input, today);
  if (!checked.ok) throw new Error(checked.errors.join(', '));
  const value = checked.value;
  const { minChars } = loadSettings();
  const existing = getEntry(value.date);
  // A bare "kept yesterday's promise" check is stored too, but scores nothing until lines exist.
  if (!hasContent(value) && value.prevFixKept == null) {
    if (existing) removeItem(APP_ID, COLLECTIONS.entries, existing.id);
    return { entry: null, summary: existing ? syncDaily(value.date) : null };
  }
  const completedOn = existing?.completedOn ?? (isComplete(value, minChars) ? today : null);
  const record = migrateEntry({ ...value, completedOn });
  if (existing) updateItem(APP_ID, COLLECTIONS.entries, existing.id, record);
  else addItem(APP_ID, COLLECTIONS.entries, record);
  return { entry: getEntry(value.date), summary: syncDaily(value.date) };
}

/**
 * @param {string} today
 * @returns {number|null} today's stored score
 */
export function todayScore(today) {
  return readDaily(APP_ID, today)?.score ?? null;
}

// ---------- Weekly review ----------

/**
 * @param {string} weekStartKey Monday of the week
 * @returns {string}
 */
export function getWeeklyLine(weekStartKey) {
  const found = readItems(APP_ID, COLLECTIONS.weekly).find((item) => item.date === weekStartKey);
  return found?.line ?? '';
}

/**
 * @param {string} weekStartKey
 * @param {unknown} line
 * @returns {string} the saved line
 */
export function saveWeeklyLine(weekStartKey, line) {
  const checked = sanitizeWeeklyLine(line);
  if (!checked.ok) throw new Error(checked.errors.join(', '));
  const found = readItems(APP_ID, COLLECTIONS.weekly).find((item) => item.date === weekStartKey);
  if (found) updateItem(APP_ID, COLLECTIONS.weekly, found.id, { line: checked.value });
  else addItem(APP_ID, COLLECTIONS.weekly, { date: weekStartKey, line: checked.value });
  return checked.value;
}

// ---------- 단타 금지 (read-only, owned by the money app) ----------

const MONEY_APP = 'money';
const TRADE_BAN = 'trade-ban';

/** @returns {{since: string, lossWon: number, relapses: string[]}|null} the money app's ban record */
export function readTradeBan() {
  const [ban] = readItems(MONEY_APP, TRADE_BAN);
  return ban ?? null;
}

// ---------- 불편함 노트 ----------

/** @returns {any[]} */
export function listNotes() {
  return readItems(APP_ID, COLLECTIONS.notes);
}

/**
 * @param {{kind: string, text: string}} input
 * @param {string} [today]
 * @returns {any} the stored note
 */
export function addNote(input, today = todayKey()) {
  const checked = sanitizeNoteInput(input, today);
  if (!checked.ok) throw new Error(checked.errors.join(', '));
  const items = addItem(APP_ID, COLLECTIONS.notes, checked.value);
  return items[items.length - 1];
}

/**
 * @param {string} id
 * @returns {any} the updated note
 */
export function toggleNoteDone(id) {
  const note = listNotes().find((n) => n.id === id);
  if (!note) throw new Error('노트를 찾지 못했다');
  return updateItem(APP_ID, COLLECTIONS.notes, id, { done: !note.done }).find((n) => n.id === id);
}

/** @param {string} id */
export function removeNote(id) {
  removeItem(APP_ID, COLLECTIONS.notes, id);
}

// ---------- Backup and reset ----------

/** @returns {object} lifeos-backup with only journal keys */
export function exportJournal() {
  return exportData(APP_ID);
}

/**
 * Validates, imports, then re-syncs every imported day.
 * @param {unknown} backup
 * @returns {number} number of keys written
 */
export function importJournal(backup) {
  const checked = validateJournalBackup(backup);
  if (!checked.ok) throw new Error(checked.errors.slice(0, 3).join(', '));
  const count = importData(backup);
  listEntries().forEach((entry) => syncDaily(entry.date));
  return count;
}

/**
 * Deletes every journal key: records, weekly lines, notes, settings and daily summaries.
 * @returns {number} number of storage keys removed
 */
export function resetJournal() {
  return clearApp(APP_ID);
}
