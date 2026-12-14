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

const T = '2026-12-14';
const Y = '2026-12-13';
const daily = (date) => store.readDaily('knowledge', date);

beforeEach(() => globalThis.localStorage.clear());

test('settings: defaults, validation, persistence', () => {
  assert.equal(repo.loadSettings().dailyGoalMin, 120);
  assert.equal(repo.loadSettings().onboarded, false);
  repo.saveSettings({ dailyGoalMin: 90, newCardsPerDay: 10, yearlyBooks: 12, onboarded: true }, T);
  assert.deepEqual(
    [repo.loadSettings().dailyGoalMin, repo.loadSettings().newCardsPerDay, repo.loadSettings().onboarded], [90, 10, true]);
  assert.throws(() => repo.saveSettings({ dailyGoalMin: 1 }, T), /10~960/);
});

test('no records -> no summary; a session writes one; deleting it removes it', () => {
  repo.refreshDay(T, T);
  assert.equal(daily(T), null);
  repo.addSession({ date: T, minutes: 60, subject: '영어' }, T);
  const summary = daily(T);
  assert.equal(summary.score, 25 + 30); // half the time goal + nothing due
  assert.equal(summary.metrics.studyMin, 60);
  assert.match(summary.note, /공부 1시간/);
  repo.removeSession(repo.listSessions()[0].id, T);
  assert.equal(daily(T), null);
});

test('TIL adds 20 points; past dates are re-scored on edit', () => {
  repo.addTil('클로저는 함수와 환경의 묶음', Y, T);
  assert.equal(daily(Y).score, 50);
  assert.equal(daily(T), null);
  assert.throws(() => repo.addTil('x', '2026-12-15', T), /미래/);
});

test('cards: grading clears the queue and is logged; again keeps the card due', () => {
  repo.saveSettings({ dailyGoalMin: 120, newCardsPerDay: 20, yearlyBooks: 24 }, T);
  const a = repo.addCard({ front: 'Q1', back: 'A1' }, null, T);
  const b = repo.addCard({ front: 'Q2', back: 'A2' }, null, T);
  repo.gradeCard(a.id, 'good', T);
  repo.gradeCard(b.id, 'again', T);
  let m = daily(T).metrics;
  assert.deepEqual([m.reviewed, m.reviewCleared, m.dueLeft], [2, 1, 1]);
  assert.equal(daily(T).score, 15);
  repo.gradeCard(b.id, 'good', T);
  m = daily(T).metrics;
  assert.deepEqual([m.reviewCleared, m.dueLeft], [2, 0]);
  assert.equal(repo.listCards().find((c) => c.id === a.id).due, '2026-12-15');
  assert.equal(repo.listReviews().length, 3);
});

test('TIL and book note become cards with a back-link', () => {
  repo.addTil('HTTP 캐시는 ETag로 검증한다', T, T);
  const til = repo.listTil()[0];
  const card = repo.tilToCard(til.id, { front: 'ETag의 역할?', back: '캐시 검증' }, T);
  assert.equal(card.deck, 'TIL');
  assert.deepEqual(card.source, { type: 'til', id: til.id });
  assert.equal(repo.listTil()[0].cardId, card.id);

  repo.addBook({ title: '코스모스', totalPages: 700 }, T);
  const book = repo.listBooks()[0];
  repo.addNote(book.id, { text: '우리는 별의 먼지', page: 12 });
  const note = repo.listNotes(book.id)[0];
  const noteCard = repo.noteToCard(note.id, { front: '우리는 무엇으로 만들어졌나?' }, T);
  assert.equal(noteCard.deck, '코스모스');
  assert.equal(repo.listNotes()[0].cardId, noteCard.id);
});

test('reading log moves the bookmark, logs study time and finishes the book', () => {
  repo.addBook({ title: '짧은 책', totalPages: 100, status: 'queue' }, T);
  const id = repo.listBooks()[0].id;
  assert.equal(repo.listBooks()[0].startedDate, null);
  const first = repo.logReading(id, { page: 40, minutes: 30 }, T);
  assert.deepEqual(first, { finished: false, pages: 40 });
  let book = repo.listBooks()[0];
  assert.deepEqual([book.currentPage, book.status, book.startedDate], [40, 'reading', T]);
  assert.equal(repo.listSessions()[0].subject, '독서');
  assert.equal(daily(T).metrics.readingMin, 30);
  assert.equal(repo.logReading(id, { page: 100, minutes: '' }, T).finished, true);
  book = repo.listBooks()[0];
  assert.deepEqual([book.status, book.finishedDate], ['done', T]);
  assert.equal(repo.listSessions().length, 1);
  assert.throws(() => repo.logReading(id, { page: 101 }, T), /0~100/);
});

test('book status changes and removal (notes go, sessions stay)', () => {
  repo.addBook({ title: 'A', totalPages: 300 }, T);
  const id = repo.listBooks()[0].id;
  repo.logReading(id, { page: 10, minutes: 15 }, T);
  repo.addNote(id, { text: '메모' });
  repo.setBookStatus(id, 'done', T);
  assert.equal(repo.listBooks()[0].currentPage, 300);
  repo.setBookStatus(id, 'reading', T);
  assert.equal(repo.listBooks()[0].finishedDate, null);
  assert.throws(() => repo.setBookStatus(id, 'lost', T), /알 수 없는/);
  repo.removeBook(id);
  assert.deepEqual([repo.listBooks().length, repo.listNotes().length, repo.listSessions().length], [0, 0, 1]);
});

test('timer: start, stop records minutes on the start day; short runs are not saved', () => {
  const start = new Date(2026, 11, 14, 9, 0);
  repo.startTimer('수학', start);
  assert.throws(() => repo.startTimer('x', start), /이미/);
  const result = repo.stopTimer(new Date(2026, 11, 14, 9, 45, 30), T);
  assert.deepEqual(result, { saved: true, minutes: 45 });
  assert.equal(repo.getTimer(), null);
  assert.equal(repo.listSessions()[0].subject, '수학');
  repo.startTimer('', start);
  assert.deepEqual(repo.stopTimer(new Date(2026, 11, 14, 9, 0, 40), T), { saved: false, minutes: 0 });
  assert.throws(() => repo.stopTimer(start, T), /없다/);
  repo.startTimer('x', start);
  repo.cancelTimer();
  assert.equal(repo.getTimer(), null);
});

test('past day: snapshot keeps its review numbers; backfill without snapshot gives no free review points', () => {
  const card = repo.addCard({ front: 'Q' }, null, Y);
  store.updateItem('knowledge', 'cards', card.id, { date: Y });
  repo.addSession({ date: Y, minutes: 120 }, T);
  assert.equal(daily(Y).metrics.dueLeft, 1); // card existed, nothing reviewed, no snapshot
  assert.equal(daily(Y).score, 50 + 0);
  repo.addTil('x', Y, T);
  assert.equal(daily(Y).score, 70); // snapshot reused
});

test('export, import (replace), reset', () => {
  repo.addTil('하나', T, T);
  const backup = repo.exportKnowledge();
  repo.addTil('둘', T, T);
  assert.equal(repo.listTil().length, 2);
  repo.importKnowledge(backup);
  assert.equal(repo.listTil().length, 1);
  assert.throws(() => repo.importKnowledge({ format: 'lifeos-backup', data: { 'lifeos:money:x': { items: [] } } }), /지식 앱/);
  assert.equal(repo.listTil().length, 1);
  assert.ok(repo.resetKnowledge() >= 2);
  assert.equal(repo.listTil().length, 0);
  assert.equal(repo.storedScore(T), null);
});
