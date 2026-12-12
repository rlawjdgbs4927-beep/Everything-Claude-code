// Schema migration for journal entries. Never drops user data: unknown fields are kept,
// missing or broken fields get safe defaults.

export const ENTRY_VERSION = 1;

const str = (v) => (typeof v === 'string' ? v : '');

/**
 * @param {Record<string, unknown>} raw stored record
 * @returns {Record<string, unknown>} new record in the current shape
 */
export function migrateEntry(raw) {
  return {
    ...raw,
    good: str(raw.good),
    bad: str(raw.bad),
    fix: str(raw.fix),
    mood: Number.isInteger(raw.mood) ? raw.mood : null,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === 'string') : [],
    prevFixKept: typeof raw.prevFixKept === 'boolean' ? raw.prevFixKept : null,
    completedOn: typeof raw.completedOn === 'string' ? raw.completedOn : null,
    v: ENTRY_VERSION,
  };
}

/**
 * @param {Array<Record<string, unknown>>} list
 * @returns {Array<Record<string, unknown>>}
 */
export function migrateEntries(list) {
  return list.map(migrateEntry);
}
