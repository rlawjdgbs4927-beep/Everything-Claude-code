// Input validation for the profile form, the start date and stored settings (SPEC 9).

import { isDateKey } from './dates.js';

const LIMITS = Object.freeze({
  birthYear: { min: 1900, label: '출생 연도' },
  heightCm: { min: 100, max: 250, label: '키' },
  startWeightKg: { min: 30, max: 300, label: '시작 체중' },
});

const round1 = (n) => Math.round(n * 10) / 10;
const toNumber = (raw) => (typeof raw === 'number' ? raw : Number(String(raw ?? '').trim() || NaN));

function checkRange(key, raw, max) {
  const value = toNumber(raw);
  const { min, label } = LIMITS[key];
  if (!Number.isFinite(value) || value < min || value > max) return { error: `${label}는 ${min}~${max} 사이로 넣어라.` };
  return { value };
}

/**
 * @param {Record<string, unknown>} input raw form values
 * @param {number} currentYear
 * @returns {{ok: true, value: {birthYear: number, heightCm: number, startWeightKg: number}} | {ok: false, errors: Record<string, string>}}
 */
export function validateProfile(input, currentYear) {
  const checks = {
    birthYear: checkRange('birthYear', input.birthYear, currentYear),
    heightCm: checkRange('heightCm', input.heightCm, LIMITS.heightCm.max),
    startWeightKg: checkRange('startWeightKg', input.startWeightKg, LIMITS.startWeightKg.max),
  };
  if (checks.birthYear.value !== undefined && !Number.isInteger(checks.birthYear.value)) {
    checks.birthYear = { error: '출생 연도는 정수로 넣어라.' };
  }
  const errors = Object.fromEntries(Object.entries(checks).filter(([, c]) => c.error).map(([k, c]) => [k, c.error]));
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { birthYear: checks.birthYear.value, heightCm: round1(checks.heightCm.value), startWeightKg: round1(checks.startWeightKg.value) },
  };
}

/**
 * @param {unknown} date
 * @param {string} today
 * @returns {string|null} error message, null when fine
 */
export function validateStartDate(date, today) {
  if (!isDateKey(date)) return '날짜를 골라라.';
  if (date > today) return '시작일은 미래로 못 잡는다.';
  return null;
}

/**
 * @param {number} birthYear
 * @param {number} currentYear
 * @returns {number} age this year (SPEC 1: computed, never stored)
 */
export function ageFrom(birthYear, currentYear) {
  return currentYear - birthYear;
}

/**
 * @param {number} kg
 * @param {number} cm
 * @returns {number|null} BMI with one decimal
 */
export function bmi(kg, cm) {
  if (!(kg > 0) || !(cm > 0)) return null;
  return round1(kg / (cm / 100) ** 2);
}

const isIsoTime = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v)) && /^\d{4}-\d{2}-\d{2}T/.test(v);
const nullable = (check) => (v) => (v === null ? null : check(v));

/** Per-field checks for stored settings: return the value, or undefined when invalid. */
export const SETTINGS_FIELDS = Object.freeze({
  onboarded: (v) => (typeof v === 'boolean' ? v : undefined),
  startDate: nullable((v) => (isDateKey(v) ? v : undefined)),
  notify: (v) => (typeof v === 'boolean' ? v : undefined),
  lastNotifiedDate: nullable((v) => (isDateKey(v) ? v : undefined)),
  lastBackupAt: nullable((v) => (isIsoTime(v) ? v : undefined)),
  featuredTitle: nullable((v) => (typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : undefined)),
});
