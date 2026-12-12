// 불편함 노트: my own pain points, things people complain about, and "있으면 좋겠다" wishes.
// Not part of the daily score.

import { MAX_LINE_LENGTH } from './constants.js';
import { isDateKey } from './dates.js';
import { normalizeLine } from './text.js';

export const NOTE_KINDS = Object.freeze([
  Object.freeze({ key: 'mine', label: '내 불편', placeholder: '오늘 불편했던 것' }),
  Object.freeze({ key: 'others', label: '남들 불평', placeholder: '누가 뭘 불평했나' }),
  Object.freeze({ key: 'wish', label: '있으면 좋겠다', placeholder: '이런 게 있으면 좋겠다' }),
]);

const KIND_KEYS = NOTE_KINDS.map((k) => k.key);

/**
 * @param {{kind?: unknown, text?: unknown}} input
 * @param {string} today
 * @returns {{ok: true, value: {kind: string, text: string, date: string, done: boolean}} | {ok: false, errors: string[]}}
 */
export function sanitizeNoteInput(input, today) {
  const errors = [];
  const text = normalizeLine(input.text);
  if (!KIND_KEYS.includes(input.kind)) errors.push('노트 종류를 골라라');
  if (!text) errors.push('내용을 적어라');
  if ([...text].length > MAX_LINE_LENGTH) errors.push(`노트는 ${MAX_LINE_LENGTH}자까지다`);
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { kind: input.kind, text, date: today, done: false } };
}

/**
 * @param {any[]} notes
 * @param {'all'|string} kind
 * @param {{hideDone?: boolean}} [options]
 * @returns {any[]} newest first
 */
export function filterNotes(notes, kind, options = {}) {
  return notes
    .filter((n) => kind === 'all' || n.kind === kind)
    .filter((n) => !(options.hideDone && n.done))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

/**
 * @param {any[]} notes
 * @returns {Record<string, number>} open (not done) notes per kind, plus `all`
 */
export function countByKind(notes) {
  const open = notes.filter((n) => !n.done);
  return {
    all: open.length,
    ...Object.fromEntries(KIND_KEYS.map((key) => [key, open.filter((n) => n.kind === key).length])),
  };
}

/**
 * @param {unknown} item stored note from a backup
 * @param {number} index
 * @returns {string[]}
 */
export function noteErrors(item, index) {
  const ok = item && typeof item === 'object'
    && typeof item.id === 'string' && KIND_KEYS.includes(item.kind)
    && typeof item.text === 'string' && isDateKey(item.date);
  return ok ? [] : [`노트 ${index + 1}: 형식 오류`];
}
