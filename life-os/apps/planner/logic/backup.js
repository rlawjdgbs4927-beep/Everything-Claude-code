// Planner backup validation (SPEC 9: check app data types before import).
import { isValidKey } from './dates.js';
import { ok, fail } from './result.js';

export const PLANNER_COLLECTIONS = Object.freeze(['tasks', 'recurring', 'week-goals', 'settings', 'gcal-cache']);
const PREFIX = 'lifeos:planner:';
const DAILY_KEY = `${PREFIX}daily`;

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const validRecord = (it) => isObj(it) && typeof it.id === 'string';
const validTask = (it) => validRecord(it) && typeof it.title === 'string' && isValidKey(it.date);

function checkEntry(key, value) {
  if (!key.startsWith(PREFIX)) return `일정 앱 데이터가 아닌 항목이 있다 (${key}).`;
  const name = key.slice(PREFIX.length);
  if (name === 'daily') {
    return isObj(value) && isObj(value.days) ? null : '일일 점수 형식이 잘못됐다.';
  }
  if (!PLANNER_COLLECTIONS.includes(name)) return `모르는 항목이다 (${name}).`;
  if (!isObj(value) || !Array.isArray(value.items)) return `${name} 형식이 잘못됐다.`;
  const check = name === 'tasks' ? validTask : validRecord;
  return value.items.every(check) ? null : `${name}에 잘못된 기록이 있다.`;
}

/** @param {any} backup parsed JSON @returns {{ok: boolean, value?: object, error?: string}} */
export function validatePlannerBackup(backup) {
  if (!isObj(backup) || backup.format !== 'lifeos-backup' || !isObj(backup.data)) {
    return fail('Life OS 백업 파일이 아니다.');
  }
  const entries = Object.entries(backup.data);
  if (entries.length === 0) return fail('백업에 일정 데이터가 없다.');
  for (const [key, value] of entries) {
    const error = checkEntry(key, value);
    if (error) return fail(error);
  }
  return ok(backup);
}

/** Backup that overwrites every planner key with empty data (used for reset). @param {string} nowIso */
export function emptyPlannerBackup(nowIso) {
  const data = Object.fromEntries(PLANNER_COLLECTIONS.map((c) => [
    `${PREFIX}${c}`, { schemaVersion: 1, updatedAt: nowIso, items: [] },
  ]));
  return { format: 'lifeos-backup', schemaVersion: 1, data: { ...data, [DAILY_KEY]: { schemaVersion: 1, updatedAt: nowIso, days: {} } } };
}
