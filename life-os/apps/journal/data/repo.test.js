import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(i) { return [...this.#map.keys()][i] ?? null; }
  getItem(k) { return this.#map.has(k) ? this.#map.get(k) : null; }
  setItem(k, v) { this.#map.set(k, String(v)); }
  removeItem(k) { this.#map.delete(k); }
  clear() { this.#map.clear(); }
}

globalThis.localStorage = new MemoryStorage();
const repo = await import('./repo.js');
const store = await import('../../../shared/store.js');

beforeEach(() => globalThis.localStorage.clear());

const LONG = '열 글자 이상 채운 문장이다';
const full = { good: LONG, bad: LONG, fix: LONG, mood: 7, tags: ['뿌듯'] };

test('settings default, then persist', () => {
  assert.deepEqual(repo.loadSettings(), { minChars: 10, onboarded: false });
  repo.saveSettings({ minChars: 15, onboarded: true });
  assert.deepEqual(repo.loadSettings(), { minChars: 15, onboarded: true });
  repo.saveSettings({ minChars: 20 });
  assert.deepEqual(repo.loadSettings(), { minChars: 20, onboarded: true });
});

test('changing minChars re-scores today only', () => {
  repo.saveEntry({ date: '2026-12-11', ...full }, '2026-12-11');
  repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  repo.saveSettings({ minChars: 30 }, '2026-12-12');
  assert.equal(store.readDaily('journal', '2026-12-12').score, 15);
  assert.equal(store.readDaily('journal', '2026-12-11').score, 100);
});

test('saveSettings rejects invalid values', () => {
  assert.throws(() => repo.saveSettings({ minChars: 0 }), /최소 글자/);
});

test('saveEntry on the same day stamps completedOn and writes the daily summary', () => {
  const { entry, summary } = repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  assert.equal(entry.completedOn, '2026-12-12');
  assert.equal(summary.score, 100);
  assert.equal(store.readDaily('journal', '2026-12-12').score, 100);
});

test('saveEntry updates the existing record for a date instead of adding one', () => {
  repo.saveEntry({ date: '2026-12-12', good: '짧음' }, '2026-12-12');
  repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  assert.equal(repo.listEntries().length, 1);
  assert.equal(repo.getEntry('2026-12-12').good, LONG);
});

test('a late entry for a past date loses the on-time points', () => {
  const { summary } = repo.saveEntry({ date: '2026-12-10', ...full }, '2026-12-12');
  assert.equal(summary.score, 90);
  assert.equal(store.readDaily('journal', '2026-12-10').score, 90);
});

test('completedOn is kept once set', () => {
  repo.saveEntry({ date: '2026-12-11', ...full }, '2026-12-11');
  const { entry } = repo.saveEntry({ date: '2026-12-11', ...full, mood: 3 }, '2026-12-12');
  assert.equal(entry.completedOn, '2026-12-11');
});

test('an empty entry is not stored and writes no summary', () => {
  const { entry, summary } = repo.saveEntry({ date: '2026-12-12' }, '2026-12-12');
  assert.equal(entry, null);
  assert.equal(summary, null);
  assert.equal(store.readDaily('journal', '2026-12-12'), null);
});

test('a promise check alone is stored without a daily summary', () => {
  repo.saveEntry({ date: '2026-12-12', good: '짧음' }, '2026-12-12');
  const { entry, summary } = repo.saveEntry({ date: '2026-12-12', prevFixKept: false }, '2026-12-12');
  assert.equal(entry.prevFixKept, false);
  assert.equal(summary, null);
  assert.equal(store.readDaily('journal', '2026-12-12'), null);
});

test('clearing an existing entry removes that day summary', () => {
  repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  repo.saveEntry({ date: '2026-12-12' }, '2026-12-12');
  assert.equal(repo.getEntry('2026-12-12'), null);
  assert.equal(store.readDaily('journal', '2026-12-12'), null);
});

test('saveEntry throws joined validation errors', () => {
  assert.throws(() => repo.saveEntry({ date: '2026-12-13', mood: 99 }, '2026-12-12'), /미래 날짜.*감정 점수/);
});

test('weekly line is saved once per week and can be updated', () => {
  repo.saveWeeklyLine('2026-12-07', '버텼다');
  repo.saveWeeklyLine('2026-12-07', '잘 버텼다');
  assert.equal(repo.getWeeklyLine('2026-12-07'), '잘 버텼다');
  assert.equal(repo.getWeeklyLine('2026-11-30'), '');
});

test('export and import round-trip and re-sync daily summaries', () => {
  repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  const backup = repo.exportJournal();
  globalThis.localStorage.clear();
  const count = repo.importJournal(backup);
  assert.ok(count >= 1);
  assert.equal(repo.getEntry('2026-12-12').good, LONG);
  assert.equal(store.readDaily('journal', '2026-12-12').score, 100);
});

test('importJournal rejects files from other apps', () => {
  assert.throws(() => repo.importJournal({ format: 'lifeos-backup', data: { 'lifeos:body:x': {} } }), /회고 앱 백업이 아니다/);
});

test('resetJournal removes records and their day summaries', () => {
  repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  repo.saveWeeklyLine('2026-12-07', '버텼다');
  repo.saveSettings({ minChars: 12, onboarded: true });
  repo.resetJournal();
  assert.equal(repo.listEntries().length, 0);
  assert.equal(repo.getWeeklyLine('2026-12-07'), '');
  assert.deepEqual(repo.loadSettings(), { minChars: 10, onboarded: false });
  assert.equal(store.readDaily('journal', '2026-12-12'), null);
  assert.equal(store.exportData('journal').data['lifeos:journal:daily'], undefined);
});

test('notes: add, toggle done, remove, and no daily summary', () => {
  const note = repo.addNote({ kind: 'wish', text: '버스 도착 알림 있으면 좋겠다' }, '2026-12-12');
  assert.equal(note.kind, 'wish');
  assert.equal(note.date, '2026-12-12');
  assert.equal(repo.listNotes().length, 1);
  assert.equal(repo.toggleNoteDone(note.id).done, true);
  assert.equal(repo.toggleNoteDone(note.id).done, false);
  repo.removeNote(note.id);
  assert.equal(repo.listNotes().length, 0);
  assert.equal(store.readDaily('journal', '2026-12-12'), null);
});

test('addNote rejects invalid notes', () => {
  assert.throws(() => repo.addNote({ kind: 'wish', text: ' ' }, '2026-12-12'), /내용을 적어라/);
});

test('resetJournal also clears notes', () => {
  repo.addNote({ kind: 'mine', text: '지하철 와이파이 끊김' }, '2026-12-12');
  repo.resetJournal();
  assert.equal(repo.listNotes().length, 0);
});

test('readTradeBan reads the money app record without writing', () => {
  assert.equal(repo.readTradeBan(), null);
  store.addItem('money', 'trade-ban', { since: '2026-12-01', lossWon: 3000000, relapses: [] });
  const keysBefore = store.exportData('journal').data;
  assert.equal(repo.readTradeBan().lossWon, 3000000);
  assert.deepEqual(store.exportData('journal').data, keysBefore);
});

test('todayScore reads the stored summary', () => {
  assert.equal(repo.todayScore('2026-12-12'), null);
  repo.saveEntry({ date: '2026-12-12', ...full }, '2026-12-12');
  assert.equal(repo.todayScore('2026-12-12'), 100);
});
