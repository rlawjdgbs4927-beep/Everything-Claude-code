// Hub storage. Reads every app (read-only, SPEC 5.2) and writes only lifeos:hub:*.
// All access goes through shared/store.js; no direct localStorage.

import {
  APP_IDS, addItem, clearApp, exportData, importData, readItems, readProfile, removeItem,
  todayKey, updateItem, updateProfile,
} from '../../../shared/store.js';
import { cleanBackup, inspectBackup } from '../logic/backup.js';
import { APP_ID, COLLECTIONS, SCORED_APP_IDS } from '../logic/constants.js';
import { datesToLock, lockEntry, sanitizeLedger } from '../logic/history.js';
import { migrateSettings } from '../logic/migrate.js';

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

// ---------- Reading other apps ----------

/**
 * One pass over everything Life OS stores (exportData reads each key once),
 * instead of parsing every app's daily map again for each day.
 * @returns {{dailies: Record<string, Record<string, any>>, chars: number}}
 */
export function loadSnapshot() {
  const { data } = exportData();
  const dailies = Object.fromEntries(SCORED_APP_IDS.map((id) => {
    const days = data[`lifeos:${id}:daily`]?.days;
    return [id, isPlainObject(days) ? days : {}];
  }));
  return { dailies, chars: JSON.stringify(data).length };
}

/** @returns {object[]} certificates owned by the knowledge app (SPEC 2), read-only */
export function loadCerts() {
  return readItems('knowledge', 'certs');
}

// ---------- Settings ----------

/** @returns {ReturnType<typeof migrateSettings>} */
export function loadSettings() {
  return migrateSettings(readItems(APP_ID, COLLECTIONS.settings)[0]);
}

/**
 * @param {Partial<ReturnType<typeof migrateSettings>>} patch
 * @returns {ReturnType<typeof migrateSettings>}
 */
export function saveSettings(patch) {
  const next = migrateSettings({ ...loadSettings(), ...patch });
  const [saved] = readItems(APP_ID, COLLECTIONS.settings);
  if (saved) updateItem(APP_ID, COLLECTIONS.settings, saved.id, next);
  else addItem(APP_ID, COLLECTIONS.settings, next);
  return loadSettings();
}

// ---------- Ledger (day lock-in) ----------

/** @returns {ReturnType<typeof sanitizeLedger>} */
export function loadLedger() {
  return sanitizeLedger(readItems(APP_ID, COLLECTIONS.ledger));
}

/**
 * Locks every finished day since the start date that is not locked yet.
 * @param {string|null} startDate
 * @param {Record<string, Record<string, any>>} dailies
 * @param {string} [today]
 * @returns {number} days locked now
 */
export function lockFinishedDays(startDate, dailies, today = todayKey()) {
  const locked = new Set(readItems(APP_ID, COLLECTIONS.ledger).map((row) => row.date));
  const pending = datesToLock(startDate, today, locked);
  const lockedAt = new Date().toISOString();
  pending.forEach((date) => {
    const { scores } = lockEntry(date, dailies);
    addItem(APP_ID, COLLECTIONS.ledger, { date, scores, lockedAt });
  });
  return pending.length;
}

/**
 * Escape hatch after a real data fix or an import: re-locks every finished day from current data.
 * @param {string|null} startDate
 * @param {Record<string, Record<string, any>>} dailies
 * @param {string} [today]
 * @returns {number}
 */
export function relockAll(startDate, dailies, today = todayKey()) {
  readItems(APP_ID, COLLECTIONS.ledger).forEach((row) => removeItem(APP_ID, COLLECTIONS.ledger, row.id));
  return lockFinishedDays(startDate, dailies, today);
}

// ---------- Titles ----------

/** @returns {{titleId: string, date: string}[]} */
export function loadEarnedTitles() {
  return readItems(APP_ID, COLLECTIONS.titles)
    .filter((row) => typeof row.titleId === 'string' && typeof row.date === 'string')
    .map(({ titleId, date }) => ({ titleId, date }));
}

/**
 * @param {string[]} titleIds
 * @param {string} date day the titles were earned on
 */
export function recordTitles(titleIds, date) {
  titleIds.forEach((titleId) => addItem(APP_ID, COLLECTIONS.titles, { titleId, date }));
}

// ---------- Profile ----------

export { readProfile };

/**
 * @param {{birthYear: number, heightCm: number, startWeightKg: number}} patch validated values
 * @returns {ReturnType<typeof readProfile>}
 */
export function saveProfile(patch) {
  return updateProfile(patch);
}

// ---------- Backup / reset ----------

/** @returns {ReturnType<typeof exportData>} every Life OS key (photos are not in JSON, SPEC 5.3) */
export function exportAll() {
  const backup = exportData();
  saveSettings({ lastBackupAt: backup.exportedAt });
  return backup;
}

/**
 * @param {unknown} backup parsed file
 * @returns {number} keys written
 */
export function importAll(backup) {
  const check = inspectBackup(backup);
  if (!check.ok) throw new Error(check.error);
  return importData(cleanBackup(/** @type {any} */ (backup)));
}

/** Deletes every app's data (SPEC 5.1 clearApp). The shared profile stays. @returns {number} */
export function resetAll() {
  return APP_IDS.reduce((sum, appId) => sum + clearApp(appId), 0);
}
