import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTE_KINDS, sanitizeNoteInput, filterNotes, countByKind, noteErrors } from './notes.js';

const today = '2026-12-12';

test('NOTE_KINDS covers mine, others and wish', () => {
  assert.deepEqual(NOTE_KINDS.map((k) => k.key), ['mine', 'others', 'wish']);
});

test('sanitizeNoteInput normalizes a valid note', () => {
  const result = sanitizeNoteInput({ kind: 'others', text: '  배달앱 쿠폰   찾기 어렵다 ' }, today);
  assert.deepEqual(result, { ok: true, value: { kind: 'others', text: '배달앱 쿠폰 찾기 어렵다', date: today, done: false } });
});

test('sanitizeNoteInput rejects unknown kind, empty or too long text', () => {
  assert.equal(sanitizeNoteInput({ kind: 'x', text: '내용' }, today).ok, false);
  assert.equal(sanitizeNoteInput({ kind: 'mine', text: '   ' }, today).ok, false);
  assert.equal(sanitizeNoteInput({ kind: 'wish', text: 'x'.repeat(501) }, today).ok, false);
});

const notes = [
  { id: '1', kind: 'mine', text: 'a', date: '2026-12-10', createdAt: '2026-12-10T01:00:00Z', done: false },
  { id: '2', kind: 'wish', text: 'b', date: '2026-12-11', createdAt: '2026-12-11T01:00:00Z', done: true },
  { id: '3', kind: 'mine', text: 'c', date: '2026-12-12', createdAt: '2026-12-12T01:00:00Z', done: false },
];

test('filterNotes filters by kind and sorts newest first', () => {
  assert.deepEqual(filterNotes(notes, 'all').map((n) => n.id), ['3', '2', '1']);
  assert.deepEqual(filterNotes(notes, 'mine').map((n) => n.id), ['3', '1']);
});

test('filterNotes can hide done notes', () => {
  assert.deepEqual(filterNotes(notes, 'all', { hideDone: true }).map((n) => n.id), ['3', '1']);
});

test('countByKind counts open notes per kind', () => {
  assert.deepEqual(countByKind(notes), { all: 2, mine: 2, others: 0, wish: 0 });
});

test('noteErrors validates stored notes for import', () => {
  assert.deepEqual(noteErrors(notes[0], 0), []);
  assert.equal(noteErrors({ id: 1, kind: 'x', text: 3, date: 'bad' }, 0).length, 1);
  assert.equal(noteErrors(null, 0).length, 1);
});
