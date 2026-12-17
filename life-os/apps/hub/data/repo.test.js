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
const store = await import('../../../shared/store.js');
const repo = await import('./repo.js');
const { buildModel } = await import('./model.js');

const at = (date, h = 10) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, h, 0, 0);
};
const passDay = (date) => {
  ['body', 'knowledge', 'planner'].forEach((app) => store.writeDaily(app, date, { score: 100, metrics: {} }));
  store.writeDaily('money', date, { score: 50, metrics: {} });
};

beforeEach(() => globalThis.localStorage.clear());

test('settings default and save through migration', () => {
  assert.equal(repo.loadSettings().onboarded, false);
  repo.saveSettings({ onboarded: true, startDate: '2026-12-10', notify: 'bad' });
  const saved = repo.loadSettings();
  assert.equal(saved.onboarded, true);
  assert.equal(saved.startDate, '2026-12-10');
  assert.equal(saved.notify, false);
  repo.saveSettings({ notify: true });
  assert.equal(repo.loadSettings().startDate, '2026-12-10');
  assert.equal(store.readItems('hub', 'settings').length, 1);
});

test('loadSnapshot reads every app daily map', () => {
  store.writeDaily('body', '2026-12-15', { score: 80, metrics: {} });
  const { dailies, chars } = repo.loadSnapshot();
  assert.equal(dailies.body['2026-12-15'].score, 80);
  assert.deepEqual(dailies.career, {});
  assert.ok(chars > 0);
});

test('finished days are locked once and later edits do not move them', () => {
  passDay('2026-12-15');
  repo.saveSettings({ onboarded: true, startDate: '2026-12-15' });
  const first = buildModel(at('2026-12-16'));
  assert.equal(first.finalDays.length, 1);
  assert.equal(first.finalDays[0].total, 70);
  assert.equal(first.finalDays[0].locked, true);
  store.writeDaily('money', '2026-12-15', { score: 0, metrics: {} });
  const later = buildModel(at('2026-12-16', 22));
  assert.equal(later.finalDays[0].total, 70);
  assert.equal(later.finalDays[0].changed, true);
  assert.equal(later.finalDays[0].liveTotal, 65);
  assert.equal(store.readItems('hub', 'ledger').length, 1);
  repo.relockAll('2026-12-15', repo.loadSnapshot().dailies, '2026-12-16');
  assert.equal(buildModel(at('2026-12-16')).finalDays[0].total, 65);
});

test('model: streak, warning mode and the weakest app', () => {
  repo.saveSettings({ onboarded: true, startDate: '2026-12-10' });
  passDay('2026-12-10');
  passDay('2026-12-11');
  ['2026-12-12', '2026-12-13', '2026-12-14'].forEach((d) => store.writeDaily('knowledge', d, { score: 100, metrics: {} }));
  const model = buildModel(at('2026-12-15'));
  assert.equal(model.stats.failRun, 3);
  assert.equal(model.warning, 'red');
  assert.equal(model.weakest.id, 'body');
  assert.equal(model.stats.longest, 2);
  assert.equal(model.streakWithToday, 0);
  passDay('2026-12-15');
  assert.equal(buildModel(at('2026-12-15', 20)).streakWithToday, 1);
});

test('a career summary counts with weight 5', () => {
  repo.saveSettings({ onboarded: true, startDate: '2026-12-15' });
  passDay('2026-12-15');
  store.writeDaily('career', '2026-12-15', { score: 100, metrics: { minutes: 30, logs: 1 } });
  const model = buildModel(at('2026-12-15'));
  assert.equal(model.todayDay.scores.career, 100);
  assert.equal(model.todayDay.total, 75);
  assert.equal(model.inactive.includes('career'), false);
});

test('model records titles once and keeps them', () => {
  repo.saveSettings({ onboarded: true, startDate: '2026-12-10' });
  ['2026-12-10', '2026-12-11', '2026-12-12'].forEach(passDay);
  const model = buildModel(at('2026-12-13'));
  assert.deepEqual(model.freshTitles.map((t) => t.id), ['streak-3', 'perfect-body-3', 'perfect-knowledge-3', 'perfect-planner-3']);
  assert.equal(model.titles.find((t) => t.id === 'streak-3').earnedOn, '2026-12-12');
  const again = buildModel(at('2026-12-13'));
  assert.deepEqual(again.freshTitles, []);
  assert.equal(again.titles.find((t) => t.id === 'streak-3').done, true);
});

test('model before onboarding judges nothing', () => {
  passDay('2026-12-10');
  const model = buildModel(at('2026-12-13'));
  assert.deepEqual(model.history, []);
  assert.equal(store.readItems('hub', 'ledger').length, 0);
  assert.equal(model.inactive.includes('career'), true);
  assert.equal(model.inactive.includes('body'), false);
});

test('export, import and reset everything', () => {
  passDay('2026-12-10');
  store.updateProfile({ heightCm: 183 });
  const backup = repo.exportAll();
  assert.ok(repo.loadSettings().lastBackupAt);
  repo.resetAll();
  assert.equal(store.readDaily('body', '2026-12-10'), null);
  assert.equal(store.readProfile().heightCm, 183, 'profile survives a reset');
  const written = repo.importAll({ ...backup, data: { ...backup.data, 'lifeos:evil:x': { a: 1 } } });
  assert.ok(written > 0);
  assert.equal(store.readDaily('body', '2026-12-10').score, 100);
  assert.equal(globalThis.localStorage.getItem('lifeos:evil:x'), null);
  assert.throws(() => repo.importAll({ format: 'nope' }), /백업 파일이 아니다/);
});
