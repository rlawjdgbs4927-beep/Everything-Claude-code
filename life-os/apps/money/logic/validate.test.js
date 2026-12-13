import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeTx, sanitizeSettings, sanitizeFixed, sanitizeBucket, sanitizeWish, validateMoneyBackup } from './validate.js';

const ctx = { today: '2026-12-13', bucketIds: ['L', 'E'], emergencyIds: ['E'] };

test('sanitizeTx accepts a valid expense', () => {
  const r = sanitizeTx({ type: 'expense', amount: 5000, category: '식비', bucketId: 'L', date: '2026-12-13', need: false, memo: ' 점심 ' }, ctx);
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { type: 'expense', amount: 5000, category: '식비', bucketId: 'L', date: '2026-12-13', need: false, memo: '점심' });
});

test('sanitizeTx rejects bad amount, future date and unknown bucket', () => {
  assert.equal(sanitizeTx({ type: 'expense', amount: 0, category: '식비', bucketId: 'L', date: '2026-12-13' }, ctx).ok, false);
  assert.equal(sanitizeTx({ type: 'expense', amount: 1.5, category: '식비', bucketId: 'L', date: '2026-12-13' }, ctx).ok, false);
  assert.equal(sanitizeTx({ type: 'expense', amount: 1, category: '식비', bucketId: 'L', date: '2026-12-14' }, ctx).ok, false);
  assert.equal(sanitizeTx({ type: 'expense', amount: 1, category: '식비', bucketId: 'X', date: '2026-12-13' }, ctx).ok, false);
  assert.equal(sanitizeTx({ type: 'loan', amount: 1, bucketId: 'L', date: '2026-12-13' }, ctx).ok, false);
});

test('sanitizeTx transfer needs a different target and a reason out of emergency', () => {
  assert.equal(sanitizeTx({ type: 'transfer', amount: 1, bucketId: 'L', toBucketId: 'L', date: '2026-12-13' }, ctx).ok, false);
  assert.equal(sanitizeTx({ type: 'transfer', amount: 1, bucketId: 'E', toBucketId: 'L', date: '2026-12-13' }, ctx).ok, false);
  const ok = sanitizeTx({ type: 'transfer', amount: 1, bucketId: 'E', toBucketId: 'L', date: '2026-12-13', reason: '병원비' }, ctx);
  assert.equal(ok.ok, true);
  assert.equal(ok.value.reason, '병원비');
});

test('sanitizeTx adjust allows negative but not zero', () => {
  assert.equal(sanitizeTx({ type: 'adjust', amount: -300, bucketId: 'L', date: '2026-12-13' }, ctx).ok, true);
  assert.equal(sanitizeTx({ type: 'adjust', amount: 0, bucketId: 'L', date: '2026-12-13' }, ctx).ok, false);
});

test('sanitizeTx keeps fixed-cost link fields', () => {
  const r = sanitizeTx({ type: 'expense', amount: 1, category: '고정비', bucketId: 'L', date: '2026-12-13', fixedId: 'f', fixedDue: '2026-12-10' }, ctx);
  assert.equal(r.value.fixedId, 'f');
  assert.equal(r.value.fixedDue, '2026-12-10');
});

test('sanitizeSettings validates budget, start day, wait and categories', () => {
  const r = sanitizeSettings({ monthlyBudget: 300000, monthStartDay: 25, wishWaitHours: 72, expenseCategories: ['식비', ' 식비 ', '교통', ''] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.value.expenseCategories, ['식비', '교통']);
  assert.equal(sanitizeSettings({ monthlyBudget: -1, monthStartDay: 1, wishWaitHours: 24, expenseCategories: ['a'] }).ok, false);
  assert.equal(sanitizeSettings({ monthlyBudget: 1, monthStartDay: 29, wishWaitHours: 24, expenseCategories: ['a'] }).ok, false);
  assert.equal(sanitizeSettings({ monthlyBudget: 1, monthStartDay: 1, wishWaitHours: 5, expenseCategories: ['a'] }).ok, false);
  assert.equal(sanitizeSettings({ monthlyBudget: 1, monthStartDay: 1, wishWaitHours: 24, expenseCategories: [] }).ok, false);
});

test('sanitizeFixed validates monthly and yearly costs', () => {
  assert.equal(sanitizeFixed({ name: '넷플릭스', amount: 13500, cycle: 'monthly', day: 10 }).ok, true);
  assert.equal(sanitizeFixed({ name: '도메인', amount: 20000, cycle: 'yearly', day: 2, month: 3 }).value.month, 3);
  assert.deepEqual(sanitizeFixed({ name: '콘서트', amount: 99000, cycle: 'once', onDate: '2026-12-20' }).value,
    { name: '콘서트', amount: 99000, cycle: 'once', onDate: '2026-12-20', active: true });
  assert.equal(sanitizeFixed({ name: '콘서트', amount: 1, cycle: 'once', onDate: '2026-13-01' }).ok, false);
  assert.equal(sanitizeFixed({ name: '', amount: 1, cycle: 'monthly', day: 1 }).ok, false);
  assert.equal(sanitizeFixed({ name: 'a', amount: 1, cycle: 'weekly', day: 1 }).ok, false);
  assert.equal(sanitizeFixed({ name: 'a', amount: 1, cycle: 'monthly', day: 32 }).ok, false);
  assert.equal(sanitizeFixed({ name: 'a', amount: 1, cycle: 'yearly', day: 1, month: 13 }).ok, false);
});

test('sanitizeBucket validates name, initial and optional goal', () => {
  assert.equal(sanitizeBucket({ name: '여행', kind: 'saving', initial: 0, target: 500000, deadline: '2027-06-01' }).ok, true);
  assert.equal(sanitizeBucket({ name: '여행', kind: 'saving', initial: 0 }).value.target, null);
  assert.equal(sanitizeBucket({ name: '', kind: 'saving', initial: 0 }).ok, false);
  assert.equal(sanitizeBucket({ name: 'a', kind: 'debt', initial: 0 }).ok, false);
  assert.equal(sanitizeBucket({ name: 'a', kind: 'saving', initial: -1 }).ok, false);
});

test('sanitizeWish validates name and price', () => {
  assert.equal(sanitizeWish({ name: '이어폰', price: 189000 }).ok, true);
  assert.equal(sanitizeWish({ name: '이어폰', price: 0 }).ok, false);
});

test('validateMoneyBackup only accepts money keys with item lists', () => {
  const good = { format: 'lifeos-backup', data: { 'lifeos:money:transactions': { items: [] }, 'lifeos:money:daily': { days: {} } } };
  assert.equal(validateMoneyBackup(good).ok, true);
  assert.equal(validateMoneyBackup({ format: 'x', data: {} }).ok, false);
  assert.equal(validateMoneyBackup({ format: 'lifeos-backup', data: { 'lifeos:body:workouts': { items: [] } } }).ok, false);
  assert.equal(validateMoneyBackup({ format: 'lifeos-backup', data: { 'lifeos:money:transactions': { items: 'no' } } }).ok, false);
  assert.equal(validateMoneyBackup({ format: 'lifeos-backup', data: { 'lifeos:money:transactions': { items: [{ type: 'expense', amount: 'x' }] } } }).ok, false);
});
