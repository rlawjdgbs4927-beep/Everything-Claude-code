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

const MON = '2026-12-14'; // upper day with default settings
const TUE = '2026-12-15'; // lower day
const WED = '2026-12-09'; // rest day (Wednesday)

// These cases use the gym upper/lower split (Mon upper, Tue lower, Wed rest); the home
// program has its own logic tests.
const GYM = { program: 'upper-lower', trainingDays: [1, 2, 4, 5] };
beforeEach(() => {
  globalThis.localStorage.clear();
  repo.saveSettings(GYM, '2026-12-01');
});

const benchSet = (date, kg = 60, reps = 10) => repo.addSet({ exerciseId: 'bench', kg, reps, date });

test('settings default, save and re-score only today', () => {
  globalThis.localStorage.clear();
  assert.equal(repo.loadSettings().program, 'home');
  repo.saveSettings(GYM, '2026-12-01');
  assert.equal(repo.loadSettings().onboarded, false);
  repo.addProtein({ grams: 60, date: MON });
  repo.addProtein({ grams: 60, date: TUE });
  repo.saveSettings({ onboarded: true, proteinPerKg: 1.6 }, TUE);
  assert.equal(repo.loadSettings().proteinPerKg, 1.6);
  assert.equal(store.readDaily('body', TUE).metrics.proteinTargetG, 114);
  assert.equal(store.readDaily('body', MON).metrics.proteinTargetG, 143);
  assert.throws(() => repo.saveSettings({ proteinPerKg: 5 }), /단백질 계수/);
});

test('adding a set writes the daily summary', () => {
  benchSet(MON);
  const daily = store.readDaily('body', MON);
  assert.equal(daily.metrics.sets, 1);
  assert.equal(daily.metrics.volumeKg, 600);
  assert.equal(daily.score, 3); // 1/17 sets of 50
});

test('invalid input throws a readable error and writes nothing', () => {
  assert.throws(() => repo.addSet({ exerciseId: 'bench', kg: 'x', reps: 5, date: MON }), /무게/);
  assert.equal(store.readDaily('body', MON), null);
});

test('deleting the only record of a day removes the summary (not 0점)', () => {
  const [record] = benchSet(MON);
  repo.removeSet(record.id);
  assert.equal(store.readDaily('body', MON), null);
});

test('weight is one per day, updates later protein targets', () => {
  repo.addProtein({ grams: 100, date: TUE });
  repo.saveWeight({ kg: 70, date: MON });
  repo.saveWeight({ kg: 80, date: MON });
  assert.equal(repo.listWeights().length, 1);
  assert.equal(store.readDaily('body', TUE).metrics.proteinTargetG, 160);
  assert.equal(store.readDaily('body', MON).metrics.weightKg, 80);
  repo.removeWeight(repo.listWeights()[0].id);
  assert.equal(store.readDaily('body', MON), null);
  assert.equal(store.readDaily('body', TUE).metrics.proteinTargetG, 143);
});

test('a later PR note is recomputed when an earlier session changes', () => {
  benchSet('2026-12-07', 60, 10);
  benchSet(MON, 62.5, 10);
  assert.match(store.readDaily('body', MON).note, /벤치프레스 PR/);
  repo.addSet({ exerciseId: 'bench', kg: 70, reps: 10, date: '2026-12-07' });
  assert.doesNotMatch(store.readDaily('body', MON).note, /PR/);
});

test('recovery toggles on a rest day', () => {
  repo.toggleRecovery(WED, 'walk');
  repo.toggleRecovery(WED, 'stretch');
  assert.deepEqual(repo.dayView(WED).recoveryItems.sort(), ['stretch', 'walk']);
  assert.equal(store.readDaily('body', WED).score, 50);
  repo.toggleRecovery(WED, 'walk');
  repo.toggleRecovery(WED, 'stretch');
  assert.equal(store.readDaily('body', WED), null);
});

test('dayView puts it together with recommendations and coach lines', () => {
  benchSet('2026-12-07', 60, 10);
  const view = repo.dayView(MON);
  assert.equal(view.plan.name, '상체');
  assert.equal(view.proteinTargetG, 143);
  assert.equal(view.result.score, 0);
  assert.equal(view.recommendations.get('bench').reason, 'hold');
  assert.equal(view.coach.length, 3);
});

test('foods and body composition', () => {
  repo.addFood({ name: '참치캔', grams: 20 });
  assert.equal(repo.listFoods()[0].name, '참치캔');
  repo.removeFood(repo.listFoods()[0].id);
  assert.equal(repo.listFoods().length, 0);
  repo.saveBodyComp({ bodyFatPct: 15, date: MON });
  repo.saveBodyComp({ bodyFatPct: 14, waistCm: 78, date: MON });
  assert.deepEqual(repo.listBodyComp().map((r) => [r.bodyFatPct, r.waistCm]), [[14, 78]]);
  repo.removeBodyComp(repo.listBodyComp()[0].id);
  assert.equal(repo.listBodyComp().length, 0);
});

test('protein add/remove keeps the summary in sync', () => {
  const [log] = repo.addProtein({ name: '닭가슴살', grams: 23, date: MON });
  assert.equal(store.readDaily('body', MON).metrics.proteinG, 23);
  repo.removeProtein(log.id);
  assert.equal(store.readDaily('body', MON), null);
});

test('export, reset, import round trip; import validates', () => {
  benchSet(MON);
  repo.saveWeight({ kg: 72, date: MON });
  const backup = repo.exportBody();
  assert.ok(Object.keys(backup.data).every((k) => k.startsWith('lifeos:body:')));
  repo.resetAll();
  assert.equal(repo.listSets().length, 0);
  assert.equal(store.readDaily('body', MON), null);
  assert.equal(repo.importBody(JSON.parse(JSON.stringify(backup))) > 0, true);
  assert.equal(repo.listSets().length, 1);
  assert.throws(() => repo.importBody({ format: 'nope' }), /백업 파일/);
});

test('scoreOf reads the hub summary', () => {
  assert.equal(repo.scoreOf(MON), null);
  repo.saveWeight({ kg: 72, date: MON });
  assert.equal(repo.scoreOf(MON), 20);
  assert.equal(repo.scoreSeries([MON, TUE])[1].value, null);
});

test('future dates are rejected', () => {
  assert.throws(() => repo.saveWeight({ kg: 70, date: '2999-01-01' }), /미래/);
  assert.throws(() => repo.addSet({ exerciseId: 'bench', kg: 60, reps: 5, date: '2999-01-01' }), /미래/);
});

test('import stores sanitized numbers and re-syncs summaries from the records', () => {
  const now = 'x';
  const backup = {
    format: 'lifeos-backup', schemaVersion: 1, data: {
      'lifeos:body:protein-logs': { items: [{ id: 'p1', date: MON, name: 'a', grams: '23', createdAt: now, updatedAt: now }] },
      'lifeos:body:daily': { days: { [MON]: { score: 99, metrics: {} }, [TUE]: { score: 50, metrics: {} } } },
    },
  };
  repo.importBody(backup);
  assert.equal(repo.listProtein()[0].grams, 23);
  assert.equal(store.readDaily('body', MON).metrics.proteinG, 23);
  assert.notEqual(store.readDaily('body', MON).score, 99);
  assert.equal(store.readDaily('body', TUE), null);
});

test('home program: a harder variant fills the planned slot and volume counts body weight', () => {
  repo.saveSettings({ program: 'home', trainingDays: [1, 2, 4, 5] }, MON);
  repo.saveWeight({ kg: 70, date: MON });
  repo.addSet({ exerciseId: 'decline-push-up', kg: 0, reps: 12, date: MON });
  const view = repo.dayView(MON);
  assert.equal(view.plan.name, '상체 A');
  assert.equal(view.result.doneSets, 1);
  assert.equal(view.recommendations.get('push-up').exerciseId, 'push-up');
  assert.equal(store.readDaily('body', MON).metrics.volumeKg, 605); // 0.72 × 70 × 12
});
