// Schema migrations (SPEC 5.4). Never drops user data: unknown or broken
// fields fall back to defaults one by one, valid fields are kept.

import { DEFAULT_SETTINGS, SCHEMA_VERSION } from './constants.js';
import { SETTINGS_FIELDS } from './validate.js';

/**
 * @param {Record<string, unknown>|undefined} saved stored settings record (may be from an older version)
 * @returns {{onboarded: boolean, vision: string, dailyTargetMin: number, schemaVersion: number}}
 */
export function migrateSettings(saved) {
  const source = saved ?? {};
  const fields = Object.fromEntries(Object.entries(SETTINGS_FIELDS).map(([key, check]) => {
    const value = key in source ? check(source[key]) : undefined;
    return [key, value === undefined ? DEFAULT_SETTINGS[key] : value];
  }));
  return { ...fields, schemaVersion: SCHEMA_VERSION };
}

/**
 * Fills fields added after v1 so older goal records keep working.
 * @param {Record<string, any>} goal
 * @returns {Record<string, any>}
 */
export function migrateGoal(goal) {
  return {
    why: '', keyResults: [], certIds: [], closedDate: null, carriedFrom: null,
    ...goal,
    keyResults: Array.isArray(goal.keyResults) ? goal.keyResults : [],
    certIds: Array.isArray(goal.certIds) ? goal.certIds : [],
  };
}
