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

const TODAY = '2026-12-13';
const HOUR = 3600e3;

beforeEach(() => globalThis.localStorage.clear());

function onboard() {
  repo.completeOnboarding({ monthlyBudget: 310000, monthStartDay: 1, balances: { living: 100000, emergency: 50000, invest: 200000 } });
  return repo.loadBuckets();
}

test('onboarding saves settings and creates the three buckets', () => {
  assert.equal(repo.loadSettings().onboarded, false);
  const buckets = onboard();
  assert.equal(repo.loadSettings().onboarded, true);
  assert.deepEqual(buckets.map((b) => [b.kind, b.name, b.initial]), [['living', '생활금', 100000], ['emergency', '비상금', 50000], ['invest', '투자금', 200000]]);
  onboard();
  assert.equal(repo.loadBuckets().length, 3, 'second onboarding does not duplicate buckets');
});

test('adding an expense writes the hub summary for that day', () => {
  const [living] = onboard();
  repo.addTx({ type: 'expense', amount: 5000, category: '식비', bucketId: living.id, date: TODAY, need: true }, TODAY);
  const daily = store.readDaily('money', TODAY);
  assert.equal(daily.score, 50);
  assert.equal(daily.metrics.spentWon, 5000);
});

test('the daily budget is capped by the real 생활금 balance', () => {
  const [living] = onboard(); // 생활금 100,000, budget 310,000, Dec 13..31 = 19 days
  repo.addTx({ type: 'expense', amount: 1, category: '식비', bucketId: living.id, date: TODAY }, TODAY);
  assert.equal(store.readDaily('money', TODAY).metrics.budgetWon, Math.floor(100000 / 19));
  repo.reconcileBucket(living.id, 0, TODAY);
  assert.equal(store.readDaily('money', TODAY).metrics.budgetWon, 0, 'balance 0 -> nothing to spend');
});

test('closing the day adds 50 points and a no-spend close is 100', () => {
  onboard();
  repo.closeDay(TODAY);
  repo.closeDay(TODAY);
  assert.equal(repo.loadCloses().length, 1);
  assert.equal(store.readDaily('money', TODAY).score, 100);
  repo.reopenDay(TODAY);
  assert.equal(store.readDaily('money', TODAY), null, 'no record left -> summary removed');
});

test('invalid input throws with a readable message', () => {
  onboard();
  assert.throws(() => repo.addTx({ type: 'expense', amount: 0, category: '식비', bucketId: 'nope', date: TODAY }, TODAY), /금액/);
});

test('editing an earlier day re-scores later days of the period', () => {
  const [living] = onboard();
  repo.addTx({ type: 'expense', amount: 9000, category: '식비', bucketId: living.id, date: '2026-12-12' }, TODAY);
  repo.addTx({ type: 'expense', amount: 10000, category: '식비', bucketId: living.id, date: TODAY }, TODAY);
  const before = store.readDaily('money', TODAY).metrics.budgetWon;
  const [first] = repo.loadTxs();
  repo.updateTx(first.id, { ...first, amount: 90000 }, TODAY);
  assert.ok(store.readDaily('money', TODAY).metrics.budgetWon < before);
  repo.deleteTx(first.id, TODAY);
  assert.equal(store.readDaily('money', '2026-12-12'), null);
});

test('transfers move money between buckets; emergency needs a reason', () => {
  const [living, emergency] = onboard();
  repo.addTx({ type: 'transfer', amount: 10000, bucketId: living.id, toBucketId: emergency.id, date: TODAY }, TODAY);
  assert.throws(() => repo.addTx({ type: 'transfer', amount: 1, bucketId: emergency.id, toBucketId: living.id, date: TODAY }, TODAY), /이유/);
  const view = repo.loadAssets(TODAY);
  assert.equal(view.rows.find((r) => r.bucket.kind === 'emergency').balance, 60000);
  assert.equal(view.total, 350000);
});

test('reconcile records the difference as an adjustment', () => {
  const [living] = onboard();
  assert.equal(repo.reconcileBucket(living.id, 97000, TODAY), -3000);
  assert.equal(repo.reconcileBucket(living.id, 97000, TODAY), 0);
  assert.equal(repo.loadTxs().filter((t) => t.type === 'adjust').length, 1);
});

test('investment valuation changes the total', () => {
  const [, , invest] = onboard();
  repo.addValuation(invest.id, 230000, TODAY);
  assert.equal(repo.loadAssets(TODAY).total, 380000);
});

test('saving bucket with a goal can be archived only when empty', () => {
  const [living] = onboard();
  const trip = repo.addBucket({ name: '여행', initial: 0, target: 500000, deadline: '2027-06-01' });
  assert.equal(repo.loadAssets(TODAY).rows.find((r) => r.bucket.id === trip.id).goal.remaining, 500000);
  repo.addTx({ type: 'transfer', amount: 1000, bucketId: living.id, toBucketId: trip.id, date: TODAY }, TODAY);
  assert.throws(() => repo.archiveBucket(trip.id), /잔액/);
  assert.throws(() => repo.archiveBucket(living.id), /기본 칸/);
  repo.renameBucket(living.id, '생활비');
  assert.equal(repo.loadBuckets()[0].name, '생활비');
});

test('fixed costs: confirm once per due date, or skip', () => {
  onboard();
  const fixed = repo.addFixed({ name: '넷플릭스', amount: 13500, cycle: 'monthly', day: 10 }, '2026-12-01');
  assert.equal(repo.loadPendingFixed(TODAY).length, 1);
  repo.confirmFixed(fixed.id, '2026-12-10', TODAY);
  assert.equal(repo.loadPendingFixed(TODAY).length, 0);
  const tx = repo.loadTxs().find((t) => t.fixedId === fixed.id);
  assert.equal(tx.category, '고정비');
  assert.equal(tx.date, '2026-12-10');
  assert.throws(() => repo.confirmFixed(fixed.id, '2026-12-10', TODAY), /이미/);
  const other = repo.addFixed({ name: '음악', amount: 7900, cycle: 'monthly', day: 12 }, '2026-12-01');
  repo.skipFixed(other.id, '2026-12-12');
  assert.equal(repo.loadPendingFixed(TODAY).length, 0);
  repo.setFixedActive(other.id, false);
  assert.equal(repo.loadFixed().find((f) => f.id === other.id).active, false);
  repo.deleteFixed(other.id);
  assert.equal(repo.loadFixed().length, 1);
});

test('wishlist: buy only after waiting, drop counts as saved', () => {
  onboard();
  const now = 1_000_000;
  const wish = repo.addWish({ name: '이어폰', price: 189000 }, now);
  assert.throws(() => repo.buyWish(wish.id, now + HOUR, TODAY), /대기/);
  repo.buyWish(wish.id, now + 25 * HOUR, TODAY);
  const tx = repo.loadTxs().find((t) => t.wishId === wish.id);
  assert.equal(tx.need, false);
  assert.equal(tx.amount, 189000);
  const other = repo.addWish({ name: '신발', price: 99000 }, now);
  repo.dropWish(other.id, now);
  assert.equal(repo.loadWishes().find((w) => w.id === other.id).status, 'dropped');
});

test('settings validate and keep onboarding flag', () => {
  onboard();
  repo.saveSettings({ monthlyBudget: 400000, wishWaitHours: 72 }, TODAY);
  assert.equal(repo.loadSettings().monthlyBudget, 400000);
  assert.equal(repo.loadSettings().onboarded, true);
  assert.throws(() => repo.saveSettings({ monthStartDay: 30 }, TODAY), /1~28/);
});

test('export, import and reset only touch money data', () => {
  const [living] = onboard();
  repo.addTx({ type: 'income', amount: 50000, category: '알바', bucketId: living.id, date: TODAY }, TODAY);
  store.addItem('body', 'workouts', { exercise: '스쿼트' });
  const backup = repo.exportMoney();
  assert.ok(Object.keys(backup.data).every((k) => k.startsWith('lifeos:money:')));
  repo.resetMoney();
  assert.equal(repo.loadTxs().length, 0);
  assert.equal(store.readItems('body', 'workouts').length, 1);
  repo.importMoney(JSON.parse(JSON.stringify(backup)));
  assert.equal(repo.loadTxs().length, 1);
  assert.throws(() => repo.importMoney({ format: 'lifeos-backup', data: { 'lifeos:body:x': { items: [] } } }), /돈 앱/);
});

test('trade ban: start, relapse resets the count, stop', () => {
  onboard();
  assert.equal(repo.loadTradeBan(), null);
  assert.throws(() => repo.startTradeBan(0, TODAY), /날린 돈/);
  assert.throws(() => repo.recordTrade(TODAY), /꺼져/);
  repo.startTradeBan(3_000_000, '2026-12-01');
  repo.recordTrade('2026-12-10');
  repo.recordTrade('2026-12-10');
  assert.deepEqual(repo.loadTradeBan().relapses, ['2026-12-10']);
  assert.equal(repo.loadTradeBan().lossWon, 3_000_000);
  repo.stopTradeBan();
  assert.equal(repo.loadTradeBan(), null);
});

test('reconcile on 투자금 corrects the principal and flags the valuation stale', () => {
  const [, , invest] = onboard();
  repo.addValuation(invest.id, 230000, '2026-12-12');
  assert.equal(repo.reconcileBucket(invest.id, 250000, TODAY), 50000);
  const row = repo.loadAssets(TODAY).rows.find((r) => r.bucket.kind === 'invest');
  assert.equal(row.invest.principal, 250000);
  assert.equal(row.invest.stale, true);
});
