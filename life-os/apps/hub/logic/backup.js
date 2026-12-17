// Whole-Life-OS backup checks. importData() in shared/store.js checks the envelope;
// the hub also checks every key and value before showing the "import" button (SPEC 9).

import { APP_IDS } from '../../../shared/store.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const KB = 1024;
const KEY_PATTERN = /^lifeos:([a-z]+):[a-z][a-z0-9-]*$/;
const PROFILE_KEY = 'lifeos:profile';

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

const isKnownKey = (key) => key === PROFILE_KEY || APP_IDS.includes(KEY_PATTERN.exec(key)?.[1]);

function countKeys(data) {
  const apps = {};
  let hasProfile = false;
  for (const [key, value] of Object.entries(data)) {
    if (!isKnownKey(key)) continue;
    const app = KEY_PATTERN.exec(key)?.[1];
    if (value !== null && !isPlainObject(value)) return { error: `${key} 값이 깨져 있다.` };
    if (key === PROFILE_KEY) hasProfile = true;
    else apps[app] = (apps[app] ?? 0) + 1;
  }
  return { apps, hasProfile };
}

/**
 * @param {unknown} backup parsed JSON file
 * @returns {{ok: false, error: string} | {ok: true, exportedAt: string|null, keyCount: number,
 *   hasProfile: boolean, apps: Record<string, number>}}
 */
export function inspectBackup(backup) {
  if (!isPlainObject(backup) || backup.format !== 'lifeos-backup' || !isPlainObject(backup.data)) {
    return { ok: false, error: 'Life OS 백업 파일이 아니다.' };
  }
  const counted = countKeys(backup.data);
  if (counted.error) return { ok: false, error: counted.error };
  const keyCount = Object.values(counted.apps).reduce((a, b) => a + b, 0) + (counted.hasProfile ? 1 : 0);
  if (keyCount === 0) return { ok: false, error: '파일 안에 Life OS 데이터가 없다.' };
  const exportedAt = typeof backup.exportedAt === 'string' ? backup.exportedAt : null;
  return { ok: true, exportedAt, keyCount, hasProfile: counted.hasProfile, apps: counted.apps };
}

/**
 * A copy of the backup holding only known Life OS keys (unknown keys are never written).
 * Call after inspectBackup() said ok.
 * @param {{format: string, data: Record<string, unknown>}} backup
 * @returns {{format: string, schemaVersion: unknown, exportedAt: unknown, data: Record<string, unknown>}}
 */
export function cleanBackup(backup) {
  const data = Object.fromEntries(Object.entries(backup.data).filter(([key]) => isKnownKey(key)));
  return { format: backup.format, schemaVersion: backup.schemaVersion, exportedAt: backup.exportedAt, data };
}

/**
 * @param {string} today
 * @returns {string}
 */
export function backupFileName(today) {
  return `lifeos-backup-${today}.json`;
}

/**
 * @param {string|null} lastBackupAt ISO time of the last export
 * @param {Date} now
 * @returns {number|null} whole days since the last export, null if never / unreadable
 */
export function backupAgeDays(lastBackupAt, now) {
  const at = Date.parse(lastBackupAt ?? '');
  return Number.isNaN(at) ? null : Math.floor((now.getTime() - at) / DAY_MS);
}

/**
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (bytes < KB) return `${bytes}B`;
  if (bytes < KB * KB) return `${(bytes / KB).toFixed(1)}KB`;
  return `${(bytes / KB / KB).toFixed(2)}MB`;
}
