// Money data access. The only module that talks to shared/store.js.
// Every write re-syncs the hub summary for the affected days (SPEC 6.1).

import { InputError } from '../logic/errors.js';
import {
  addItem, clearApp, exportData, importData, readDaily, readItems, removeDaily, removeItem, updateItem, writeDaily,
} from '../../../shared/store.js';
import { APP_ID, COLLECTIONS, DEFAULT_BUCKETS, DEFAULT_SETTINGS, FIXED_CATEGORY } from '../logic/constants.js';
import { dateRange, periodFor } from '../logic/dates.js';
import { migrateTxs } from '../logic/migrate.js';
import { buildDailySummary } from '../logic/score.js';
import { pendingFixed } from '../logic/fixed.js';
import { canBuy } from '../logic/wishlist.js';
import { adjustmentFor, bucketBalance, goalProgress, investView, totalAssets } from '../logic/buckets.js';
import { sanitizeBucket, sanitizeFixed, sanitizeSettings, sanitizeTx, sanitizeWish, validateMoneyBackup } from '../logic/validate.js';

const C = COLLECTIONS;
const raise = (result) => {
  if (!result.ok) throw new InputError(result.errors.join(', '));
  return result.value;
};
const findById = (collection, id) => {
  const item = readItems(APP_ID, collection).find((x) => x.id === id);
  if (!item) throw new InputError('기록을 찾지 못했다. 새로고침해라.');
  return item;
};
const lastOf = (items) => items[items.length - 1];

// ---------- Settings ----------

/** @returns {{onboarded: boolean, monthlyBudget: number, monthStartDay: number, wishWaitHours: number, expenseCategories: string[]}} */
export function loadSettings() {
  const [saved] = readItems(APP_ID, C.settings);
  return { ...DEFAULT_SETTINGS, ...(saved ?? {}), expenseCategories: [...(saved?.expenseCategories ?? DEFAULT_SETTINGS.expenseCategories)] };
}

function writeSettings(next) {
  const [saved] = readItems(APP_ID, C.settings);
  if (saved) updateItem(APP_ID, C.settings, saved.id, next);
  else addItem(APP_ID, C.settings, next);
}

/**
 * Validates and saves settings, then re-scores today.
 * @param {Record<string, any>} patch
 * @param {string} today
 * @returns {ReturnType<typeof loadSettings>}
 */
export function saveSettings(patch, today) {
  const current = loadSettings();
  const value = raise(sanitizeSettings({ ...current, ...patch }));
  writeSettings({ ...value, onboarded: current.onboarded });
  syncDaily(today);
  return loadSettings();
}

/**
 * First run: budget + starting balances of 생활금·비상금·투자금.
 * @param {{monthlyBudget: number, monthStartDay: number, balances: {living: number, emergency: number, invest: number}}} input
 */
export function completeOnboarding({ monthlyBudget, monthStartDay, balances }) {
  const value = raise(sanitizeSettings({ ...loadSettings(), monthlyBudget, monthStartDay }));
  const existing = readItems(APP_ID, C.buckets);
  const checked = DEFAULT_BUCKETS.map((b) => raise(sanitizeBucket({ ...b, initial: balances[b.kind] ?? 0 })));
  checked.forEach((bucket, order) => {
    const found = existing.find((b) => b.kind === bucket.kind && !b.archived);
    if (found) updateItem(APP_ID, C.buckets, found.id, { initial: bucket.initial });
    else addItem(APP_ID, C.buckets, { ...bucket, order, archived: false });
  });
  writeSettings({ ...value, onboarded: true });
}

// ---------- Buckets ----------

/** @returns {any[]} active buckets, default ones first */
export function loadBuckets() {
  return readItems(APP_ID, C.buckets).filter((b) => !b.archived).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

/** @returns {any} the 생활금 bucket (expenses and income default here) */
export function livingBucket() {
  const living = loadBuckets().find((b) => b.kind === 'living');
  if (!living) throw new InputError('생활금 칸이 없다. 설정에서 초기화 후 다시 시작해라.');
  return living;
}

/**
 * @param {{name: string, initial: number, target?: number|null, deadline?: string|null}} input
 * @returns {any} the new saving bucket
 */
export function addBucket(input) {
  const value = raise(sanitizeBucket({ ...input, kind: 'saving' }));
  return lastOf(addItem(APP_ID, C.buckets, { ...value, order: 10 + loadBuckets().length, archived: false }));
}

/**
 * @param {string} id
 * @param {string} name
 */
export function renameBucket(id, name) {
  const bucket = findById(C.buckets, id);
  const value = raise(sanitizeBucket({ ...bucket, name }));
  updateItem(APP_ID, C.buckets, id, { name: value.name });
}

/**
 * @param {string} id
 * @param {{target: number|null, deadline: string|null}} goal
 */
export function setBucketGoal(id, { target, deadline }) {
  const bucket = findById(C.buckets, id);
  const value = raise(sanitizeBucket({ ...bucket, target, deadline }));
  updateItem(APP_ID, C.buckets, id, { target: value.target, deadline: value.deadline });
}

/** @param {string} id */
export function archiveBucket(id) {
  const bucket = findById(C.buckets, id);
  if (bucket.kind !== 'saving') throw new InputError('기본 칸(생활금·비상금·투자금)은 지울 수 없다');
  if (bucketBalance(bucket, loadTxs()) !== 0) throw new InputError('잔액을 0원으로 옮긴 뒤 지워라');
  updateItem(APP_ID, C.buckets, id, { archived: true });
}

/**
 * @param {string} today
 * @returns {{total: number, rows: Array<{bucket: any, balance: number, invest: any|null, goal: any|null}>}}
 */
export function loadAssets(today) {
  const buckets = loadBuckets();
  const txs = loadTxs();
  const valuations = loadValuations();
  const rows = buckets.map((bucket) => {
    const balance = bucketBalance(bucket, txs);
    return {
      bucket,
      balance,
      invest: bucket.kind === 'invest' ? investView(bucket, txs, valuations) : null,
      goal: goalProgress(bucket, balance, today),
    };
  });
  return { total: totalAssets(buckets, txs, valuations), rows };
}

/** @returns {any[]} */
export function loadValuations() {
  return readItems(APP_ID, C.valuations);
}

/**
 * @param {string} bucketId
 * @param {number} amount current value of the investment
 * @param {string} today
 */
export function addValuation(bucketId, amount, today) {
  const bucket = findById(C.buckets, bucketId);
  if (bucket.kind !== 'invest') throw new InputError('평가액은 투자 칸에만 넣는다');
  if (!Number.isSafeInteger(amount) || amount < 0) throw new InputError('평가액은 0원 이상 정수');
  addItem(APP_ID, C.valuations, { bucketId, amount, date: today });
}

// ---------- Transactions ----------

/** @returns {any[]} all records in the current schema */
export function loadTxs() {
  const living = readItems(APP_ID, C.buckets).find((b) => b.kind === 'living');
  return migrateTxs(readItems(APP_ID, C.transactions), living?.id ?? '');
}

function txContext(today) {
  const buckets = loadBuckets();
  return {
    today,
    bucketIds: buckets.map((b) => b.id),
    emergencyIds: buckets.filter((b) => b.kind === 'emergency').map((b) => b.id),
  };
}

/**
 * @param {Record<string, any>} input raw form values
 * @param {string} today
 * @returns {any} the stored record
 */
export function addTx(input, today) {
  const value = raise(sanitizeTx(input, txContext(today)));
  const tx = lastOf(addItem(APP_ID, C.transactions, value));
  resyncFrom(value.date, today);
  return tx;
}

/**
 * @param {string} id
 * @param {Record<string, any>} input full new values
 * @param {string} today
 */
export function updateTx(id, input, today) {
  const old = findById(C.transactions, id);
  const value = raise(sanitizeTx({ ...input, fixedId: old.fixedId, fixedDue: old.fixedDue, wishId: old.wishId }, txContext(today)));
  updateItem(APP_ID, C.transactions, id, value);
  resyncFrom(old.date < value.date ? old.date : value.date, today);
}

/**
 * @param {string} id
 * @param {string} today
 */
export function deleteTx(id, today) {
  const old = findById(C.transactions, id);
  removeItem(APP_ID, C.transactions, id);
  resyncFrom(old.date, today);
}

/**
 * Records the gap between the app's balance and the real one as an adjustment.
 * @param {string} bucketId
 * @param {number} actual
 * @param {string} today
 * @returns {number} the adjustment (0 = already matched, nothing written)
 */
export function reconcileBucket(bucketId, actual, today) {
  const bucket = findById(C.buckets, bucketId);
  if (!Number.isSafeInteger(actual)) throw new InputError('실제 잔액을 정수로 넣어라');
  const diff = adjustmentFor(bucketBalance(bucket, loadTxs()), actual);
  if (diff !== 0) addTx({ type: 'adjust', amount: diff, bucketId, date: today, memo: '잔액 맞추기' }, today);
  return diff;
}

// ---------- Day close ----------

/** @returns {Array<{id: string, date: string}>} */
export function loadCloses() {
  return readItems(APP_ID, C.dayCloses);
}

/** @param {string} today closing is only possible for today (deadline 23:59) */
export function closeDay(today) {
  if (!loadCloses().some((c) => c.date === today)) addItem(APP_ID, C.dayCloses, { date: today });
  syncDaily(today);
}

/** @param {string} today */
export function reopenDay(today) {
  loadCloses().filter((c) => c.date === today).forEach((c) => removeItem(APP_ID, C.dayCloses, c.id));
  syncDaily(today);
}

// ---------- Fixed costs ----------

/** @returns {any[]} */
export function loadFixed() {
  return readItems(APP_ID, C.fixedCosts);
}

/**
 * @param {Record<string, any>} input
 * @param {string} today becomes the start date; earlier dues are never asked
 * @returns {any}
 */
export function addFixed(input, today) {
  const value = raise(sanitizeFixed(input));
  const fixed = lastOf(addItem(APP_ID, C.fixedCosts, { ...value, date: today, skippedDues: [] }));
  syncDaily(today);
  return fixed;
}

/**
 * @param {string} id
 * @param {boolean} active false = 해지
 */
export function setFixedActive(id, active) {
  findById(C.fixedCosts, id);
  updateItem(APP_ID, C.fixedCosts, id, { active });
}

/** @param {string} id past payments stay in the records */
export function deleteFixed(id) {
  findById(C.fixedCosts, id);
  removeItem(APP_ID, C.fixedCosts, id);
}

/**
 * @param {string} today
 * @returns {Array<{fixed: any, dueDate: string, daysLate: number}>}
 */
export function loadPendingFixed(today) {
  return pendingFixed(loadFixed(), loadTxs(), today);
}

/**
 * One-tap confirmation on the due date: records the payment from 생활금.
 * @param {string} fixedId
 * @param {string} dueDate
 * @param {string} today
 */
export function confirmFixed(fixedId, dueDate, today) {
  const fixed = findById(C.fixedCosts, fixedId);
  if (loadTxs().some((tx) => tx.fixedId === fixedId && tx.fixedDue === dueDate)) throw new InputError('이미 확인한 결제다');
  addTx({
    type: 'expense', amount: fixed.amount, category: FIXED_CATEGORY, bucketId: livingBucket().id,
    date: dueDate, need: true, memo: fixed.name, fixedId, fixedDue: dueDate,
  }, today);
}

/**
 * "이번엔 안 나감": no payment for this due date.
 * @param {string} fixedId
 * @param {string} dueDate
 */
export function skipFixed(fixedId, dueDate) {
  const fixed = findById(C.fixedCosts, fixedId);
  updateItem(APP_ID, C.fixedCosts, fixedId, { skippedDues: [...new Set([...(fixed.skippedDues ?? []), dueDate])] });
}

// ---------- Wishlist ----------

/** @returns {any[]} newest first */
export function loadWishes() {
  return [...readItems(APP_ID, C.wishlist)].sort((a, b) => b.addedAt - a.addedAt);
}

/**
 * @param {{name: string, price: number}} input
 * @param {number} now ms
 * @returns {any}
 */
export function addWish(input, now) {
  const value = raise(sanitizeWish(input));
  return lastOf(addItem(APP_ID, C.wishlist, { ...value, addedAt: now, status: 'waiting' }));
}

/**
 * Buys after the wait: records a 욕구 expense from 생활금.
 * @param {string} id
 * @param {number} now ms
 * @param {string} today
 * @param {string} [category]
 */
export function buyWish(id, now, today, category = '쇼핑') {
  const wish = findById(C.wishlist, id);
  if (!canBuy(wish, now, loadSettings().wishWaitHours)) throw new InputError('아직 대기 중이다. 시간이 지나야 산다');
  addTx({ type: 'expense', amount: wish.price, category, bucketId: livingBucket().id, date: today, need: false, memo: wish.name, wishId: id }, today);
  updateItem(APP_ID, C.wishlist, id, { status: 'bought', resolvedAt: now });
}

/**
 * @param {string} id
 * @param {number} now ms
 */
export function dropWish(id, now) {
  findById(C.wishlist, id);
  updateItem(APP_ID, C.wishlist, id, { status: 'dropped', resolvedAt: now });
}

/** @param {string} id */
export function deleteWish(id) {
  findById(C.wishlist, id);
  removeItem(APP_ID, C.wishlist, id);
}

// ---------- 단타 금지 ----------

/** @returns {{id: string, since: string, lossWon: number, relapses: string[]}|null} */
export function loadTradeBan() {
  const [ban] = readItems(APP_ID, C.tradeBan);
  return ban ? { ...ban, relapses: [...(ban.relapses ?? [])] } : null;
}

/**
 * Turns the ban on (or restarts it) from today.
 * @param {number} lossWon money already lost to day-trading
 * @param {string} today
 */
export function startTradeBan(lossWon, today) {
  if (!Number.isSafeInteger(lossWon) || lossWon <= 0) throw new InputError('날린 돈을 만원 단위로 넣어라');
  const ban = loadTradeBan();
  const next = { since: today, lossWon, relapses: [] };
  if (ban) updateItem(APP_ID, C.tradeBan, ban.id, next);
  else addItem(APP_ID, C.tradeBan, next);
}

/**
 * Honest record of a day-trade: the clean count starts over from today.
 * @param {string} today
 */
export function recordTrade(today) {
  const ban = loadTradeBan();
  if (!ban) throw new InputError('단타 금지 모드가 꺼져 있다');
  updateItem(APP_ID, C.tradeBan, ban.id, { relapses: [...new Set([...ban.relapses, today])] });
}

/** Turns the ban off (history is removed). */
export function stopTradeBan() {
  const ban = loadTradeBan();
  if (ban) removeItem(APP_ID, C.tradeBan, ban.id);
}

// ---------- Hub summary ----------

/**
 * Re-writes (or removes) the hub summary for one date.
 * @param {string} date
 * @returns {object|null}
 */
export function syncDaily(date) {
  const summary = buildDailySummary(date, {
    txs: loadTxs(), closes: loadCloses(), settings: loadSettings(), fixedCosts: loadFixed(),
    living: readItems(APP_ID, C.buckets).find((b) => b.kind === 'living' && !b.archived) ?? null,
  });
  if (summary) return writeDaily(APP_ID, date, summary);
  removeDaily(APP_ID, date);
  return null;
}

/**
 * A change on `date` moves the daily budget of every later day in that period.
 * @param {string} date
 * @param {string} today
 */
export function resyncFrom(date, today) {
  const { end } = periodFor(date, loadSettings().monthStartDay);
  dateRange(date, end < today ? end : today).forEach(syncDaily);
}

// ---------- Backup ----------

/** @returns {object} backup of money data only */
export function exportMoney() {
  return exportData(APP_ID);
}

/**
 * @param {any} backup parsed JSON
 * @returns {number} keys imported
 */
export function importMoney(backup) {
  return importData(raise(validateMoneyBackup(backup)));
}

/** @returns {number} keys removed (profile and other apps stay) */
export function resetMoney() {
  return clearApp(APP_ID);
}

/**
 * @param {string} date
 * @returns {number|null} the hub score written for the date, null if none
 */
export function scoreOn(date) {
  return readDaily(APP_ID, date)?.score ?? null;
}
