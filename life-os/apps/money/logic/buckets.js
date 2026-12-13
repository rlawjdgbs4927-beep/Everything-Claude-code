// 자산 칸 (생활금·비상금·투자금 + 저축 칸). Balances are derived from records, never stored.

import { daysBetween } from './dates.js';

const DAYS_PER_MONTH = 30.4375;

/**
 * Signed effect of one record on one bucket.
 * @param {any} tx
 * @param {string} bucketId
 * @returns {number}
 */
function effectOn(tx, bucketId) {
  switch (tx.type) {
    case 'income': return tx.bucketId === bucketId ? tx.amount : 0;
    case 'expense': return tx.bucketId === bucketId ? -tx.amount : 0;
    case 'adjust': return tx.bucketId === bucketId ? tx.amount : 0;
    case 'transfer':
      if (tx.bucketId === bucketId) return -tx.amount;
      return tx.toBucketId === bucketId ? tx.amount : 0;
    default: return 0;
  }
}

const touches = (tx, id) => tx.bucketId === id || tx.toBucketId === id;

/**
 * @param {{id: string, initial: number}} bucket
 * @param {any[]} txs
 * @returns {number} ledger balance in won
 */
export function bucketBalance(bucket, txs) {
  return txs.reduce((sum, tx) => sum + effectOn(tx, bucket.id), bucket.initial ?? 0);
}

/**
 * @param {string} bucketId
 * @param {Array<{bucketId: string, date: string, createdAt?: string}>} valuations
 * @returns {any|null}
 */
export function latestValuation(bucketId, valuations) {
  return valuations
    .filter((v) => v.bucketId === bucketId)
    .reduce((best, v) => (!best || v.date > best.date || (v.date === best.date && (v.createdAt ?? '') > (best.createdAt ?? '')) ? v : best), null);
}

/**
 * 투자금: principal (money put in) vs the latest value the user entered.
 * stale = money moved after the last valuation, so the value needs updating.
 * @param {{id: string, initial: number}} bucket
 * @param {any[]} txs
 * @param {any[]} valuations
 * @returns {{principal: number, value: number, returnRate: number, stale: boolean, valuedOn: string|null}}
 */
export function investView(bucket, txs, valuations) {
  const principal = bucketBalance(bucket, txs);
  const latest = latestValuation(bucket.id, valuations);
  const value = latest ? latest.amount : principal;
  const stale = Boolean(latest) && txs.some((tx) => touches(tx, bucket.id) && tx.date > latest.date);
  return { principal, value, returnRate: principal > 0 ? (value - principal) / principal : 0, stale, valuedOn: latest?.date ?? null };
}

/**
 * @param {{id: string, kind: string, initial: number}} bucket
 * @param {any[]} txs
 * @param {any[]} valuations
 * @returns {number} what the bucket is worth now
 */
export function bucketValue(bucket, txs, valuations) {
  return bucket.kind === 'invest' ? investView(bucket, txs, valuations).value : bucketBalance(bucket, txs);
}

/**
 * @param {any[]} buckets
 * @param {any[]} txs
 * @param {any[]} valuations
 * @returns {number}
 */
export function totalAssets(buckets, txs, valuations) {
  return buckets.reduce((sum, b) => sum + bucketValue(b, txs, valuations), 0);
}

/**
 * Total assets as of the end of a date (for the trend chart).
 * @param {string} date
 * @param {any[]} buckets
 * @param {any[]} txs
 * @param {any[]} valuations
 * @returns {number}
 */
export function assetsAt(date, buckets, txs, valuations) {
  return totalAssets(buckets, txs.filter((tx) => tx.date <= date), valuations.filter((v) => v.date <= date));
}

/**
 * @param {{target?: number|null, deadline?: string|null}} bucket
 * @param {number} balance
 * @param {string} today
 * @returns {{pct: number, remaining: number, perMonth: number|null, overdue: boolean}|null} null without a target
 */
export function goalProgress(bucket, balance, today) {
  if (!bucket.target) return null;
  const remaining = Math.max(0, bucket.target - balance);
  const pct = Math.min(1, Math.max(0, balance / bucket.target));
  if (!bucket.deadline) return { pct, remaining, perMonth: null, overdue: false };
  const days = daysBetween(today, bucket.deadline);
  const overdue = days < 0 && remaining > 0;
  const months = Math.max(1, Math.ceil(days / DAYS_PER_MONTH));
  return { pct, remaining, perMonth: days < 0 ? remaining : Math.ceil(remaining / months), overdue };
}

/**
 * @param {number} ledger balance the app computed
 * @param {number} actual balance the user sees in the bank
 * @returns {number} signed adjustment to record (0 = already matches)
 */
export function adjustmentFor(ledger, actual) {
  return actual - ledger;
}
