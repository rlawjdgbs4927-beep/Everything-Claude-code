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

const concert = { id: 'c', name: '콘서트', amount: 99000, cycle: 'once', onDate: '2026-12-20', active: true, date: '2026-12-01' };

test('one-time cost is due only on its date', () => {
  assert.equal(latestDue(concert, '2026-12-19'), null);
  assert.equal(latestDue(concert, '2027-03-01'), '2026-12-20');
  assert.equal(pendingFixed([concert], [], '2026-12-19').length, 0);
  assert.deepEqual(pendingFixed([concert], [], '2026-12-21').map((p) => p.daysLate), [1]);
  assert.deepEqual(upcomingFixed([concert], '2026-12-18', 3).map((u) => u.dueDate), ['2026-12-20']);
});

test('one-time cost dated before it was added is still asked', () => {
  assert.equal(pendingFixed([{ ...concert, date: '2026-12-25' }], [], '2026-12-25').length, 1);
});

import { unpaidDuesBetween } from './fixed.js';

test('unpaidDuesBetween lists dues in a range that are not settled', () => {
  const dues = unpaidDuesBetween([netflix, concert], [], '2026-12-15', '2026-12-31');
  assert.deepEqual(dues.map((d) => [d.fixed.id, d.dueDate]), [['c', '2026-12-20']]);
  assert.deepEqual(unpaidDuesBetween([netflix], [], '2026-12-01', '2026-12-31').map((d) => d.dueDate), ['2026-12-10']);
  assert.equal(unpaidDuesBetween([netflix], [{ fixedId: 'n', fixedDue: '2026-12-10' }], '2026-12-01', '2026-12-31').length, 0);
});
