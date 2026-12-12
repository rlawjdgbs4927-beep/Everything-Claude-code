// Planner settings and weekly goal rules.
import { validateClientId } from './gcal.js';
import { validateTitle } from './tasks.js';
import { ok, fail } from './result.js';

export const MIT_LIMIT_MIN = 1;
export const MIT_LIMIT_MAX = 3;
export const WEEK_GOALS_MIN = 3;
export const WEEK_GOALS_MAX = 5;

export const DEFAULT_SETTINGS = Object.freeze({
  onboarded: false,
  mitLimit: 3,
  gcalClientId: '',
});

const CHECKS = {
  onboarded: (v) => (typeof v === 'boolean' ? ok(v) : fail('onboarded 값이 잘못됐다.')),
  mitLimit: (v) => (Number.isInteger(v) && v >= MIT_LIMIT_MIN && v <= MIT_LIMIT_MAX
    ? ok(v) : fail(`MIT는 ${MIT_LIMIT_MIN}~${MIT_LIMIT_MAX}개다.`)),
  gcalClientId: (v) => (v === '' ? ok('') : validateClientId(v)),
};

/** @param {object} patch @returns {{ok: boolean, value?: object, error?: string}} */
export function validateSettingsPatch(patch) {
  const out = {};
  for (const [key, value] of Object.entries(patch ?? {})) {
    const check = CHECKS[key];
    if (!check) return fail(`모르는 설정이다 (${key}).`);
    const res = check(value);
    if (!res.ok) return res;
    out[key] = res.value;
  }
  return ok(out);
}

/** @param {unknown} raw @returns {{ok: boolean, value?: string, error?: string}} */
export function validateGoalTitle(raw) {
  return validateTitle(raw);
}
