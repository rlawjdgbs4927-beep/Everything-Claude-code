// Input + import validation (SPEC 9). Every sanitizer returns {ok, value, errors}.

import { COLLECTIONS, EXERCISES, GOALS, PROGRAMS, PROTEIN_PER_KG, RECOVERY_ITEMS } from './constants.js';
import { isDateKey } from './dates.js';

const LIMITS = Object.freeze({
  kg: { min: 0, max: 500 }, reps: { min: 1, max: 100 }, protein: { min: 1, max: 300 },
  bodyWeight: { min: 30, max: 250 }, bodyFatPct: { min: 2, max: 60 }, muscleKg: { min: 10, max: 100 },
  waistCm: { min: 40, max: 200 }, nameLength: 30,
});

const round1 = (n) => Math.round(n * 10) / 10;

/** '' / null / undefined -> NaN, otherwise Number(). */
function toNumber(raw) {
  if (raw === '' || raw === null || raw === undefined) return NaN;
  return typeof raw === 'number' ? raw : Number(String(raw).trim());
}

const inRange = (n, { min, max }) => Number.isFinite(n) && n >= min && n <= max;
const result = (errors, value) => ({ ok: errors.length === 0, value: errors.length ? null : value, errors });
/** today (optional): reject dates after it. */
function dateError(date, today) {
  if (!isDateKey(date)) return ['날짜 형식이 틀렸다'];
  return today && date > today ? ['미래 날짜는 기록 못 한다'] : [];
}

/**
 * @param {{exerciseId: unknown, kg: unknown, reps: unknown, date: unknown}} input
 * @param {string} [today] dates after it are rejected
 * @returns {{ok: boolean, value: {exerciseId: string, kg: number, reps: number, date: string}|null, errors: string[]}}
 */
export function sanitizeSet({ exerciseId, kg, reps, date }, today) {
  const kgNum = round1(toNumber(kg));
  const repsNum = toNumber(reps);
  const errors = [
    ...(typeof exerciseId === 'string' && EXERCISES[exerciseId] ? [] : ['모르는 운동이다']),
    ...(inRange(kgNum, LIMITS.kg) ? [] : ['무게는 0~500kg']),
    ...(Number.isInteger(repsNum) && inRange(repsNum, LIMITS.reps) ? [] : ['횟수는 1~100회 정수']),
    ...dateError(date, today),
  ];
  return result(errors, { exerciseId, kg: kgNum, reps: repsNum, date });
}

function sanitizeName(name, fallback) {
  const text = typeof name === 'string' ? name.trim() : '';
  return text || fallback;
}

/**
 * @param {{name?: unknown, grams: unknown, date: unknown}} input
 * @param {string} [today]
 * @returns {{ok: boolean, value: {name: string, grams: number, date: string}|null, errors: string[]}}
 */
export function sanitizeProtein({ name, grams, date }, today) {
  const text = sanitizeName(name, '직접 입력');
  const g = toNumber(grams);
  const errors = [
    ...(text.length <= LIMITS.nameLength ? [] : ['이름은 30자까지']),
    ...(Number.isInteger(g) && inRange(g, LIMITS.protein) ? [] : ['단백질은 1~300g 정수']),
    ...dateError(date, today),
  ];
  return result(errors, { name: text, grams: g, date });
}

/**
 * @param {{name: unknown, grams: unknown}} input
 * @returns {{ok: boolean, value: {name: string, grams: number}|null, errors: string[]}}
 */
export function sanitizeFood({ name, grams }) {
  const text = sanitizeName(name, '');
  const g = toNumber(grams);
  const errors = [
    ...(text && text.length <= LIMITS.nameLength ? [] : ['음식 이름은 1~30자']),
    ...(Number.isInteger(g) && inRange(g, LIMITS.protein) ? [] : ['단백질은 1~300g 정수']),
  ];
  return result(errors, { name: text, grams: g });
}

/**
 * @param {{kg: unknown, date: unknown}} input
 * @param {string} [today]
 * @returns {{ok: boolean, value: {kg: number, date: string}|null, errors: string[]}}
 */
export function sanitizeWeight({ kg, date }, today) {
  const n = round1(toNumber(kg));
  const errors = [...(inRange(n, LIMITS.bodyWeight) ? [] : ['체중은 30~250kg']), ...dateError(date, today)];
  return result(errors, { kg: n, date });
}

const COMP_FIELDS = [['bodyFatPct', '체지방률은 2~60%'], ['muscleKg', '골격근량은 10~100kg'], ['waistCm', '허리둘레는 40~200cm']];

/**
 * @param {{bodyFatPct?: unknown, muscleKg?: unknown, waistCm?: unknown, date: unknown}} input
 * @param {string} [today]
 * @returns {{ok: boolean, value: Record<string, number|string>|null, errors: string[]}}
 */
export function sanitizeBodyComp(input, today) {
  const present = COMP_FIELDS.filter(([key]) => !Number.isNaN(toNumber(input[key])));
  const errors = [
    ...(present.length ? [] : ['체성분 값을 하나 이상 넣어라']),
    ...present.filter(([key]) => !inRange(round1(toNumber(input[key])), LIMITS[key])).map(([, msg]) => msg),
    ...dateError(input.date, today),
  ];
  const value = Object.fromEntries([...present.map(([key]) => [key, round1(toNumber(input[key]))]), ['date', input.date]]);
  return result(errors, value);
}

/**
 * @param {{items: unknown, date: unknown}} input
 * @param {string} [today]
 * @returns {{ok: boolean, value: {items: string[], date: string}|null, errors: string[]}}
 */
export function sanitizeRecovery({ items, date }, today) {
  if (!Array.isArray(items)) return result(['회복 항목 형식이 틀렸다'], null);
  const known = new Set(RECOVERY_ITEMS.map((i) => i.id));
  return result(dateError(date, today), { items: [...new Set(items)].filter((id) => known.has(id)), date });
}

/** Field validators shared by sanitizeSettings and migrateSettings. */
export const SETTINGS_FIELDS = Object.freeze({
  goal: (v) => (typeof v === 'string' && GOALS[v] ? v : undefined),
  targetWeightKg: (v) => { const n = round1(toNumber(v)); return inRange(n, LIMITS.bodyWeight) ? n : undefined; },
  program: (v) => (typeof v === 'string' && PROGRAMS[v] ? v : undefined),
  trainingDays: (v) => {
    if (!Array.isArray(v)) return undefined;
    const days = [...new Set(v.map(Number))].sort((a, b) => a - b);
    return days.length && days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) ? days : undefined;
  },
  proteinPerKg: (v) => { const n = round1(toNumber(v)); return inRange(n, PROTEIN_PER_KG) ? n : undefined; },
  onboarded: (v) => Boolean(v),
});

const SETTINGS_ERRORS = {
  goal: '목표 방향을 골라라', targetWeightKg: '목표 체중은 30~250kg', program: '루틴을 골라라',
  trainingDays: '운동 요일을 하루 이상 골라라', proteinPerKg: '단백질 계수는 1.6~2.2',
};

/**
 * @param {Record<string, unknown>} input
 * @returns {{ok: boolean, value: Record<string, unknown>|null, errors: string[]}}
 */
export function sanitizeSettings(input) {
  const value = Object.fromEntries(Object.entries(SETTINGS_FIELDS).map(([key, check]) => [key, check(input[key])]));
  const errors = Object.keys(SETTINGS_ERRORS).filter((key) => value[key] === undefined).map((key) => SETTINGS_ERRORS[key]);
  return result(errors, value);
}

const RECORD_CHECKS = {
  [COLLECTIONS.settings]: sanitizeSettings,
  [COLLECTIONS.sets]: sanitizeSet,
  [COLLECTIONS.protein]: sanitizeProtein,
  [COLLECTIONS.weights]: sanitizeWeight,
  [COLLECTIONS.bodyComp]: sanitizeBodyComp,
  [COLLECTIONS.foods]: sanitizeFood,
  [COLLECTIONS.recovery]: sanitizeRecovery,
};

/** Returns the collection with every item replaced by its sanitized values, or null if any is invalid. */
function cleanCollection(collection, value) {
  if (collection === 'daily') {
    const days = value?.days;
    if (!days || typeof days !== 'object') return null;
    return Object.entries(days).every(([d, s]) => isDateKey(d) && typeof s?.score === 'number') ? value : null;
  }
  const check = RECORD_CHECKS[collection];
  if (!check || !Array.isArray(value?.items)) return null;
  const checks = value.items.map((item) => (typeof item?.id === 'string' ? check(item) : { ok: false }));
  if (!checks.every((c) => c.ok)) return null;
  return { ...value, items: value.items.map((item, i) => ({ ...item, ...checks[i].value })) };
}

/**
 * Validates a backup file for this app before importData() (SPEC 9).
 * Keeps only lifeos:body:* keys with sanitized (type-normalized) values;
 * rejects the file if any of them is malformed.
 * @param {unknown} backup
 * @returns {{ok: boolean, value: {format: string, schemaVersion: number, data: Record<string, unknown>}|null, errors: string[]}}
 */
export function validateBodyBackup(backup) {
  if (!backup || backup.format !== 'lifeos-backup' || typeof backup.data !== 'object' || backup.data === null) {
    return result(['Life OS 백업 파일이 아니다'], null);
  }
  const entries = Object.entries(backup.data).filter(([key]) => key.startsWith('lifeos:body:'));
  if (entries.length === 0) return result(['몸 앱 데이터가 없다'], null);
  const cleaned = entries.map(([key, value]) => [key, cleanCollection(key.slice('lifeos:body:'.length), value)]);
  const errors = cleaned.filter(([, value]) => value === null).map(([key]) => `${key} 형식이 틀렸다`);
  return result(errors, { ...backup, data: Object.fromEntries(cleaned) });
}
