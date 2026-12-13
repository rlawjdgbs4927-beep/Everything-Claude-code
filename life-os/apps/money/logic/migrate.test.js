import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateTx, migrateTxs } from './migrate.js';

test('migrateTx fills defaults without mutating the input', () => {
  const old = Object.freeze({ type: 'expense', amount: 1000, date: '2026-12-01' });
  const next = migrateTx(old, 'L');
  assert.equal(next.need, true);
  assert.equal(next.bucketId, 'L');
  assert.equal(next.memo, '');
  assert.equal(old.need, undefined);
});

test('migrateTx keeps existing values and drops broken records', () => {
  assert.equal(migrateTx({ type: 'expense', amount: 1, date: '2026-12-01', need: false, bucketId: 'E' }, 'L').bucketId, 'E');
  assert.deepEqual(migrateTxs([{ type: 'expense', amount: 'x' }, { type: 'income', amount: 5, date: '2026-12-01' }], 'L').length, 1);
});
