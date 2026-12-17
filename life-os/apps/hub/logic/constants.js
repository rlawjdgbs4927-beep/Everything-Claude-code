// Hub constants. Weights and hardcore thresholds come from SPEC 6.2 / 6.3.

export const APP_ID = 'hub';
export const SCHEMA_VERSION = 1;

/** Apps the hub scores, in SPEC 2 order. weight sums to 100. */
export const SCORED_APPS = Object.freeze([
  Object.freeze({ id: 'body', name: '몸', weight: 25 }),
  Object.freeze({ id: 'knowledge', name: '지식', weight: 25 }),
  Object.freeze({ id: 'planner', name: '일정', weight: 15 }),
  Object.freeze({ id: 'money', name: '돈', weight: 10 }),
  Object.freeze({ id: 'condition', name: '컨디션·외모', weight: 15 }),
  Object.freeze({ id: 'journal', name: '회고', weight: 5 }),
  Object.freeze({ id: 'career', name: '진로', weight: 5 }),
]);

export const SCORED_APP_IDS = Object.freeze(SCORED_APPS.map((app) => app.id));

/** @param {string} id @returns {{id: string, name: string, weight: number}|undefined} */
export const appById = (id) => SCORED_APPS.find((app) => app.id === id);

export const PASS_SCORE = 70;
export const YELLOW_FAIL_DAYS = 2;
export const RED_FAIL_DAYS = 3;
export const XP_PER_LEVEL_UNIT = 500;
export const NOTIFY_HOUR = 21;
export const BACKUP_STALE_DAYS = 7;
export const INACTIVE_APP_DAYS = 30;
export const PERFECT_SCORE = 100;

export const COLLECTIONS = Object.freeze({
  settings: 'settings',
  ledger: 'ledger',
  titles: 'titles',
});

export const DEFAULT_SETTINGS = Object.freeze({
  onboarded: false,
  startDate: null,
  notify: false,
  lastNotifiedDate: null,
  lastBackupAt: null,
  featuredTitle: null,
});
