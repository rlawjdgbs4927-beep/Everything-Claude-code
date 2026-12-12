// Input and import validation for journal data.

import {
  APP_ID, LINES, MAX_LINE_LENGTH, MAX_TAGS, MIN_CHARS_LIMITS, MOOD_MAX, MOOD_MIN, MOOD_TAGS,
} from './constants.js';
import { isDateKey } from './dates.js';
import { noteErrors } from './notes.js';
import { normalizeLine } from './text.js';

const KEY_PREFIX = `lifeos:${APP_ID}:`;

function parseMood(raw, errors) {
  if (raw === null || raw === undefined || raw === '') return null;
  const mood = Number(raw);
  if (!Number.isInteger(mood) || mood < MOOD_MIN || mood > MOOD_MAX) {
    errors.push(`감정 점수는 ${MOOD_MIN}~${MOOD_MAX} 정수다`);
    return null;
  }
  return mood;
}

function parseTags(raw, errors) {
  const tags = [...new Set(Array.isArray(raw) ? raw : [])];
  if (tags.some((tag) => !MOOD_TAGS.includes(tag))) errors.push('모르는 태그가 있다');
  if (tags.length > MAX_TAGS) errors.push(`태그는 ${MAX_TAGS}개까지다`);
  return tags;
}

/**
 * @param {Record<string, unknown>} input raw form values
 * @param {string} today
 * @returns {{ok: true, value: object} | {ok: false, errors: string[]}}
 */
export function sanitizeEntryInput(input, today) {
  const errors = [];
  const date = input.date;
  if (!isDateKey(date)) errors.push('날짜 형식이 잘못됐다');
  else if (date > today) errors.push('미래 날짜엔 회고를 못 쓴다');
  const lines = Object.fromEntries(LINES.map(({ key, label }) => {
    const text = normalizeLine(input[key]);
    if ([...text].length > MAX_LINE_LENGTH) errors.push(`${label}은 ${MAX_LINE_LENGTH}자까지다`);
    return [key, text];
  }));
  const mood = parseMood(input.mood, errors);
  const tags = parseTags(input.tags, errors);
  const prevFixKept = typeof input.prevFixKept === 'boolean' ? input.prevFixKept : null;
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { date, ...lines, mood, tags, prevFixKept } };
}

/**
 * @param {Record<string, unknown>} input
 * @returns {{ok: true, value: {minChars: number}} | {ok: false, errors: string[]}}
 */
export function sanitizeSettings(input) {
  const minChars = Number(input.minChars);
  if (!Number.isInteger(minChars) || minChars < MIN_CHARS_LIMITS.min || minChars > MIN_CHARS_LIMITS.max) {
    return { ok: false, errors: [`한 줄 최소 글자 수는 ${MIN_CHARS_LIMITS.min}~${MIN_CHARS_LIMITS.max} 사이로 정해라`] };
  }
  return { ok: true, value: { minChars } };
}

/**
 * @param {unknown} text
 * @returns {{ok: true, value: string} | {ok: false, errors: string[]}}
 */
export function sanitizeWeeklyLine(text) {
  const value = normalizeLine(text);
  if ([...value].length > MAX_LINE_LENGTH) return { ok: false, errors: [`${MAX_LINE_LENGTH}자까지다`] };
  return { ok: true, value };
}

function entryErrors(item, index) {
  const at = `기록 ${index + 1}`;
  if (!item || typeof item !== 'object') return [`${at}: 형식 오류`];
  const errors = [];
  if (typeof item.id !== 'string' || !isDateKey(item.date)) errors.push(`${at}: id/날짜 오류`);
  if (LINES.some(({ key }) => item[key] !== undefined && typeof item[key] !== 'string')) errors.push(`${at}: 문장 형식 오류`);
  if (item.mood != null && !(Number.isInteger(item.mood) && item.mood >= MOOD_MIN && item.mood <= MOOD_MAX)) errors.push(`${at}: 감정 점수 오류`);
  if (item.tags !== undefined && !Array.isArray(item.tags)) errors.push(`${at}: 태그 형식 오류`);
  return errors;
}

function collectionErrors(collection, check, formatError) {
  if (collection === undefined) return [];
  if (!collection || !Array.isArray(collection.items)) return [formatError];
  return collection.items.flatMap(check);
}

/**
 * Checks a backup file before importing it into this app.
 * @param {unknown} backup
 * @returns {{ok: boolean, errors: string[]}}
 */
export function validateJournalBackup(backup) {
  if (!backup || backup.format !== 'lifeos-backup' || !backup.data || typeof backup.data !== 'object') {
    return { ok: false, errors: ['Life OS 백업 파일이 아니다'] };
  }
  const keys = Object.keys(backup.data);
  if (!keys.length) return { ok: false, errors: ['백업에 데이터가 없다'] };
  if (keys.some((key) => !key.startsWith(KEY_PREFIX))) {
    return { ok: false, errors: ['회고 앱 백업이 아니다 (다른 앱 데이터 포함)'] };
  }
  const errors = [
    ...collectionErrors(backup.data[`${KEY_PREFIX}entries`], entryErrors, '회고 기록 형식 오류'),
    ...collectionErrors(backup.data[`${KEY_PREFIX}notes`], noteErrors, '노트 형식 오류'),
  ];
  return { ok: errors.length === 0, errors };
}
