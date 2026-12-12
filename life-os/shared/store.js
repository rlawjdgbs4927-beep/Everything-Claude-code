// Life OS shared storage helper. Copy-free: every app imports this file
// from /shared/store.js so all apps read and write data the same way.
//
// Key layout (all apps share one origin, so they share localStorage):
//   lifeos:profile                 -> shared user profile
//   lifeos:<appId>:<collection>    -> { schemaVersion, updatedAt, items: [] }
//   lifeos:<appId>:daily           -> { schemaVersion, updatedAt, days: { 'YYYY-MM-DD': DailySummary } }

export const APP_IDS = Object.freeze([
  'body', 'knowledge', 'planner', 'money', 'condition', 'journal', 'career', 'hub',
]);

const PREFIX = 'lifeos';
const SCHEMA_VERSION = 1;
const SCORE_MIN = 0;
const SCORE_MAX = 100;

const storage = () => globalThis.localStorage;

function assertAppId(appId) {
  if (!APP_IDS.includes(appId)) {
    throw new Error(`Unknown appId "${appId}". Allowed: ${APP_IDS.join(', ')}`);
  }
}

function assertName(name) {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) {
    throw new Error(`Invalid collection name "${name}". Use lowercase kebab-case.`);
  }
}

export function keyFor(appId, collection) {
  assertAppId(appId);
  assertName(collection);
  return `${PREFIX}:${appId}:${collection}`;
}

function readJson(key, fallback) {
  const raw = storage().getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error(`[lifeos] Corrupt data at ${key}`, error);
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    storage().setItem(key, JSON.stringify(value));
  } catch (error) {
    // Most likely QuotaExceededError. Surface it: never lose data silently.
    throw new Error(`저장 공간이 부족해 저장하지 못했습니다 (${key}). 백업 후 오래된 사진을 정리하세요.`, { cause: error });
  }
}

/** Local calendar date (Asia/Seoul on the user's phone). Never use toISOString() for dates. */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function newId() {
  return globalThis.crypto.randomUUID();
}

// ---------- Collections (lists of records) ----------

export function readItems(appId, collection) {
  const data = readJson(keyFor(appId, collection), null);
  return data && Array.isArray(data.items) ? data.items : [];
}

function saveItems(appId, collection, items) {
  writeJson(keyFor(appId, collection), {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    items,
  });
  return items;
}

/** Adds a record and returns the new list. Fills id/createdAt/updatedAt/date. */
export function addItem(appId, collection, fields) {
  const now = new Date().toISOString();
  const item = { date: todayKey(), ...fields, id: newId(), createdAt: now, updatedAt: now };
  return saveItems(appId, collection, [...readItems(appId, collection), item]);
}

/** Returns a new list with the record replaced by a patched copy. */
export function updateItem(appId, collection, id, patch) {
  const items = readItems(appId, collection);
  if (!items.some((item) => item.id === id)) {
    throw new Error(`Record ${id} not found in ${appId}:${collection}`);
  }
  const now = new Date().toISOString();
  const next = items.map((item) =>
    item.id === id ? { ...item, ...patch, id, createdAt: item.createdAt, updatedAt: now } : item,
  );
  return saveItems(appId, collection, next);
}

export function removeItem(appId, collection, id) {
  return saveItems(appId, collection, readItems(appId, collection).filter((item) => item.id !== id));
}

// ---------- Shared profile ----------

export const DEFAULT_PROFILE = Object.freeze({
  sex: 'male',
  birthYear: 2007,
  heightCm: 182,
  startWeightKg: 71.5,
  locale: 'ko-KR',
  timeZone: 'Asia/Seoul',
});

export function readProfile() {
  return { ...DEFAULT_PROFILE, ...readJson(`${PREFIX}:profile`, {}) };
}

export function updateProfile(patch) {
  const next = { ...readProfile(), ...patch, updatedAt: new Date().toISOString() };
  writeJson(`${PREFIX}:profile`, next);
  return next;
}

// ---------- Daily summary (read by the hub) ----------

function clampScore(score) {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    throw new Error('score must be a number between 0 and 100');
  }
  return Math.round(Math.min(SCORE_MAX, Math.max(SCORE_MIN, score)));
}

/**
 * Each app (except hub) calls this whenever today's data changes.
 * summary = { score: 0-100, metrics: { ...app specific numbers }, note?: string }
 */
export function writeDaily(appId, date, summary) {
  const key = keyFor(appId, 'daily');
  const current = readJson(key, { days: {} });
  const entry = { ...summary, score: clampScore(summary.score), updatedAt: new Date().toISOString() };
  writeJson(key, {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: entry.updatedAt,
    days: { ...current.days, [date]: entry },
  });
  return entry;
}

/** Deletes one day's summary (e.g. the user deleted that day's records). Returns true if it existed. */
export function removeDaily(appId, date) {
  const key = keyFor(appId, 'daily');
  const current = readJson(key, { days: {} });
  if (!current.days?.[date]) return false;
  const { [date]: _removed, ...rest } = current.days;
  writeJson(key, { schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString(), days: rest });
  return true;
}

export function readDaily(appId, date) {
  const data = readJson(keyFor(appId, 'daily'), { days: {} });
  return data.days?.[date] ?? null;
}

// ---------- Reset ----------

/** Removes every lifeos:<appId>:* key (all collections + daily summaries). Returns the number removed. */
export function clearApp(appId) {
  assertAppId(appId);
  const prefix = `${PREFIX}:${appId}:`;
  const keys = [];
  for (let i = 0; i < storage().length; i += 1) {
    const key = storage().key(i);
    if (key.startsWith(prefix)) keys.push(key);
  }
  keys.forEach((key) => storage().removeItem(key));
  return keys.length;
}

// ---------- Backup ----------

/** Exports every key of one app, or of all apps (appId = null). */
export function exportData(appId = null) {
  const prefix = appId ? `${PREFIX}:${appId}:` : `${PREFIX}:`;
  const out = {};
  for (let i = 0; i < storage().length; i += 1) {
    const key = storage().key(i);
    if (key.startsWith(prefix)) out[key] = readJson(key, null);
  }
  return { format: 'lifeos-backup', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: out };
}

export function importData(backup) {
  if (!backup || backup.format !== 'lifeos-backup' || typeof backup.data !== 'object') {
    throw new Error('Life OS 백업 파일이 아닙니다.');
  }
  const entries = Object.entries(backup.data).filter(([key]) => key.startsWith(`${PREFIX}:`));
  entries.forEach(([key, value]) => writeJson(key, value));
  return entries.length;
}
