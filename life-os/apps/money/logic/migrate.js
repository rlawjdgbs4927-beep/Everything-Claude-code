// Schema migration (SPEC 5.4). v1 is the first schema; this fills defaults for records
// written by older builds or hand-edited backups and drops records that cannot be read.

import { TX_TYPES } from './constants.js';
import { isDateKey } from './dates.js';

/**
 * @param {any} tx
 * @param {string} livingId bucket that receives records without a bucket
 * @returns {any|null} a new record in the current schema, or null if unreadable
 */
export function migrateTx(tx, livingId) {
  if (!tx || !TX_TYPES.includes(tx.type) || !Number.isSafeInteger(tx.amount) || !isDateKey(tx.date)) return null;
  const base = { ...tx, bucketId: tx.bucketId ?? livingId, memo: tx.memo ?? '' };
  return tx.type === 'expense' ? { ...base, need: tx.need !== false } : base;
}

/**
 * @param {any[]} txs
 * @param {string} livingId
 * @returns {any[]}
 */
export function migrateTxs(txs, livingId) {
  return txs.map((tx) => migrateTx(tx, livingId)).filter(Boolean);
}
