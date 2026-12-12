// Read-only view of the career app's "this month" tasks (B3, SPEC 5.2).
// The career app is built by another session, so its collection name and fields
// are not fixed yet: try known candidates and accept only well-formed items.
import { monthKey } from './dates.js';

export const CAREER_COLLECTIONS = Object.freeze(['monthly-tasks', 'month-tasks', 'tasks']);
const MAX_ITEMS = 10;
const MAX_TITLE = 100;

function pickTitle(item) {
  const raw = [item.title, item.text, item.name].find((v) => typeof v === 'string' && v.trim());
  return raw ? raw.trim().slice(0, MAX_TITLE) : null;
}

function inMonth(item, month) {
  if (typeof item.month === 'string') return item.month === month;
  return typeof item.date === 'string' && item.date.startsWith(month);
}

/**
 * @param {(collection: string) => any[]} read reads a career collection
 * @param {string} today
 * @returns {{id: string, title: string, done: boolean}[]}
 */
export function monthlyCareerTasks(read, today) {
  const month = monthKey(today);
  for (const collection of CAREER_COLLECTIONS) {
    let items;
    try {
      items = read(collection);
    } catch {
      return [];
    }
    if (!Array.isArray(items) || items.length === 0) continue;
    return items
      .filter((it) => it && typeof it === 'object' && typeof it.id === 'string' && inMonth(it, month))
      .map((it) => ({ id: it.id, title: pickTitle(it), done: it.done === true }))
      .filter((it) => it.title)
      .slice(0, MAX_ITEMS);
  }
  return [];
}
