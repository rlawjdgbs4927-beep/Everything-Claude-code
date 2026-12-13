import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestDue, pendingFixed, upcomingFixed } from './fixed.js';

const netflix = { id: 'n', name: '넷플릭스', amount: 13500, cycle: 'monthly', day: 10, active: true, date: '2026-10-01' };
const yearly = { id: 'y', name: '도메인', amount: 20000, cycle: 'yearly', month: 3, day: 2, active: true, date: '2026-01-01' };

test('latestDue finds this or last occurrence', () => {
  assert.equal(latestDue(netflix, '2026-12-13'), '2026-12-10');
  assert.equal(latestDue(netflix, '2026-12-05'), '2026-11-10');
  assert.equal(latestDue(yearly, '2026-12-13'), '2026-03-02');
  assert.equal(latestDue(yearly, '2026-02-01'), '2025-03-02');
});

test('pendingFixed lists unconfirmed due payments since the cost was added', () => {
  const pending = pendingFixed([netflix, yearly], [], '2026-12-13');
  assert.deepEqual(pending.map((p) => [p.fixed.id, p.dueDate, p.daysLate]), [['n', '2026-12-10', 3], ['y', '2026-03-02', 286]]);
});

test('pendingFixed skips confirmed, skipped, inactive and pre-creation dues', () => {
  const txs = [{ type: 'expense', fixedId: 'n', fixedDue: '2026-12-10' }];
  assert.equal(pendingFixed([netflix], txs, '2026-12-13').length, 0);
  assert.equal(pendingFixed([{ ...netflix, skippedDues: ['2026-12-10'] }], [], '2026-12-13').length, 0);
  assert.equal(pendingFixed([{ ...netflix, active: false }], [], '2026-12-13').length, 0);
  assert.equal(pendingFixed([{ ...netflix, date: '2026-12-11' }], [], '2026-12-13').length, 0);
});

test('upcomingFixed lists dues in the next days', () => {
  const up = upcomingFixed([netflix], '2026-12-08', 3);
  assert.deepEqual(up.map((u) => u.dueDate), ['2026-12-10']);
  assert.equal(upcomingFixed([netflix], '2026-12-01', 3).length, 0);
});
