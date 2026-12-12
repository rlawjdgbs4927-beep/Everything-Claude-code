import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRule, ruleMatches, dueRecurringTasks, describeRule } from './recurrence.js';

const rule = (over) => ({
  id: 'r1', title: '영단어', priority: 'mid', type: 'daily', days: [],
  startDate: '2026-12-01', active: true, skipDates: [], ...over,
});

test('validateRule normalizes weekly days and rejects bad input', () => {
  const res = validateRule({ title: '운동', type: 'weekly', days: [5, 1, 1], startDate: '2026-12-12' });
  assert.equal(res.ok, true);
  assert.deepEqual(res.value.days, [1, 5]);
  assert.equal(validateRule({ title: '운동', type: 'weekly', days: [], startDate: '2026-12-12' }).ok, false);
  assert.equal(validateRule({ title: '운동', type: 'weekly', days: [7], startDate: '2026-12-12' }).ok, false);
  assert.equal(validateRule({ title: '운동', type: 'monthly', startDate: '2026-12-12' }).ok, false);
  assert.equal(validateRule({ title: '', type: 'daily', startDate: '2026-12-12' }).ok, false);
  assert.deepEqual(validateRule({ title: 'a', type: 'daily', days: [1], startDate: '2026-12-12' }).value.days, []);
});

test('ruleMatches honors type, start date, skip dates and active flag', () => {
  assert.equal(ruleMatches(rule(), '2026-12-12'), true);
  assert.equal(ruleMatches(rule(), '2026-11-30'), false);
  assert.equal(ruleMatches(rule({ active: false }), '2026-12-12'), false);
  assert.equal(ruleMatches(rule({ skipDates: ['2026-12-12'] }), '2026-12-12'), false);
  assert.equal(ruleMatches(rule({ type: 'weekdays' }), '2026-12-12'), false);
  assert.equal(ruleMatches(rule({ type: 'weekdays' }), '2026-12-11'), true);
  assert.equal(ruleMatches(rule({ type: 'weekly', days: [6] }), '2026-12-12'), true);
});

test('dueRecurringTasks creates each rule once per origin date', () => {
  const due = dueRecurringTasks([rule()], [], '2026-12-12');
  assert.equal(due.length, 1);
  assert.equal(due[0].recurringId, 'r1');
  assert.equal(due[0].originDate, '2026-12-12');
  const moved = [{ recurringId: 'r1', originDate: '2026-12-12', date: '2026-12-13' }];
  assert.equal(dueRecurringTasks([rule()], moved, '2026-12-12').length, 0);
});

test('describeRule reads naturally, Monday first', () => {
  assert.equal(describeRule(rule()), '매일');
  assert.equal(describeRule(rule({ type: 'weekdays' })), '평일');
  assert.equal(describeRule(rule({ type: 'weekly', days: [0, 1, 3] })), '월·수·일');
});
