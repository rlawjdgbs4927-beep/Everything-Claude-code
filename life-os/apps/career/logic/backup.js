// Checks a backup file before anything is written (SPEC 9). Only lifeos:career:* keys,
// known collections, and records that pass the same sanitizers as user input.

import { COLLECTIONS } from './constants.js';
import { isDateKey } from './dates.js';
import { sanitizeGoal, sanitizeLog, sanitizeProject, sanitizeReview, sanitizeSettings, sanitizeTask } from './validate.js';

const PREFIX = 'lifeos:career:';
const FAR_FUTURE = '9999-12-31';

const CHECKS = Object.freeze({
  [COLLECTIONS.settings]: (r) => sanitizeSettings(r),
  [COLLECTIONS.goals]: (r) => sanitizeGoal(r),
  [COLLECTIONS.tasks]: (r) => sanitizeTask(r),
  [COLLECTIONS.logs]: (r) => sanitizeLog(r, FAR_FUTURE),
  [COLLECTIONS.projects]: (r) => sanitizeProject(r),
  [COLLECTIONS.reviews]: (r) => sanitizeReview(r),
});

function checkCollection(name, value) {
  if (!value || !Array.isArray(value.items)) return [`${name}: 목록 형식이 아니다`];
  return value.items.flatMap((item, i) => {
    if (!item || typeof item.id !== 'string' || !isDateKey(item.date)) return [`${name} ${i + 1}번: id·날짜가 없다`];
    const result = CHECKS[name](item);
    return result.ok ? [] : [`${name} ${i + 1}번: ${result.errors[0]}`];
  });
}

function checkDaily(value) {
  if (!value || typeof value.days !== 'object' || value.days === null) return ['daily: 형식이 아니다'];
  return Object.entries(value.days).flatMap(([date, day]) => (
    isDateKey(date) && day && typeof day.score === 'number' ? [] : [`daily ${date}: 형식이 아니다`]));
}

/**
 * @param {unknown} backup parsed JSON
 * @returns {{ok: boolean, errors: string[], count: number}}
 */
export function validateCareerBackup(backup) {
  if (!backup || backup.format !== 'lifeos-backup' || typeof backup.data !== 'object' || backup.data === null) {
    return { ok: false, errors: ['Life OS 백업 파일이 아니다'], count: 0 };
  }
  const entries = Object.entries(backup.data);
  const errors = entries.flatMap(([key, value]) => {
    if (!key.startsWith(PREFIX)) return [`진로 앱 데이터가 아니다: ${key}`];
    const name = key.slice(PREFIX.length);
    if (name === 'daily') return checkDaily(value);
    return CHECKS[name] ? checkCollection(name, value) : [`모르는 항목: ${name}`];
  });
  if (entries.length === 0) errors.push('진로 데이터가 비어 있다');
  return { ok: errors.length === 0, errors: errors.slice(0, 5), count: entries.length };
}
