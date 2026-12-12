// Run: node --test life-os/shared/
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
const store = await import('./store.js');

beforeEach(() => globalThis.localStorage.clear());

test('todayKey uses the local calendar date, not UTC', () => {
  assert.equal(store.todayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('keyFor rejects unknown apps and bad collection names', () => {
  assert.equal(store.keyFor('body', 'workouts'), 'lifeos:body:workouts');
  assert.throws(() => store.keyFor('games', 'x'), /Unknown appId/);
  assert.throws(() => store.keyFor('body', 'Bad Name'), /Invalid collection/);
});

test('addItem fills metadata and does not mutate the previous list', () => {
  const first = store.addItem('body', 'workouts', { name: '스쿼트' });
  const second = store.addItem('body', 'workouts', { name: '벤치' });
  assert.equal(first.length, 1);
  assert.equal(second.length, 2);
  assert.ok(second[0].id && second[0].createdAt && second[0].date);
});

test('updateItem patches a copy and keeps id/createdAt', () => {
  const [item] = store.addItem('money', 'transactions', { amount: 1000 });
  const [updated] = store.updateItem('money', 'transactions', item.id, { amount: 2000, id: 'hack' });
  assert.equal(updated.amount, 2000);
  assert.equal(updated.id, item.id);
  assert.equal(updated.createdAt, item.createdAt);
  assert.throws(() => store.updateItem('money', 'transactions', 'nope', {}), /not found/);
});

test('removeItem drops the record', () => {
  const [item] = store.addItem('journal', 'entries', { text: 'a' });
  assert.deepEqual(store.removeItem('journal', 'entries', item.id), []);
});

test('writeDaily clamps score and readDaily returns it', () => {
  store.writeDaily('body', '2026-12-11', { score: 130, metrics: { sets: 20 } });
  assert.equal(store.readDaily('body', '2026-12-11').score, 100);
  assert.equal(store.readDaily('body', '2026-12-12'), null);
  assert.throws(() => store.writeDaily('body', '2026-12-11', { score: 'x' }), /score/);
});

test('profile defaults hold the user baseline and accept patches', () => {
  assert.equal(store.readProfile().heightCm, 182);
  assert.equal(store.updateProfile({ heightCm: 183 }).heightCm, 183);
  assert.equal(store.readProfile().birthYear, 2007);
});

test('export/import round-trips and rejects foreign files', () => {
  store.addItem('career', 'goals', { title: '자격증' });
  const backup = store.exportData();
  globalThis.localStorage.clear();
  assert.equal(store.importData(backup), 1);
  assert.equal(store.readItems('career', 'goals')[0].title, '자격증');
  assert.throws(() => store.importData({ foo: 1 }), /백업 파일/);
});

test('corrupt JSON falls back to an empty list', () => {
  globalThis.localStorage.setItem('lifeos:body:workouts', '{oops');
  const original = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(store.readItems('body', 'workouts'), []);
  } finally {
    console.error = original;
  }
});

test('removeDaily deletes only that day', () => {
  store.writeDaily('journal', '2026-12-11', { score: 80, metrics: {} });
  store.writeDaily('journal', '2026-12-12', { score: 90, metrics: {} });
  assert.equal(store.removeDaily('journal', '2026-12-11'), true);
  assert.equal(store.readDaily('journal', '2026-12-11'), null);
  assert.equal(store.readDaily('journal', '2026-12-12').score, 90);
  assert.equal(store.removeDaily('journal', '2026-12-11'), false);
});

test('clearApp removes one app and keeps others and the profile', () => {
  store.addItem('planner', 'tasks', { title: 'a' });
  store.writeDaily('planner', '2026-12-12', { score: 50, metrics: {} });
  store.addItem('money', 'transactions', { amount: 1 });
  store.updateProfile({ heightCm: 182 });
  assert.equal(store.clearApp('planner'), 2);
  assert.deepEqual(store.readItems('planner', 'tasks'), []);
  assert.equal(store.readDaily('planner', '2026-12-12'), null);
  assert.equal(store.readItems('money', 'transactions').length, 1);
  assert.equal(store.readProfile().heightCm, 182);
  assert.throws(() => store.clearApp('nope'), /Unknown appId/);
});
