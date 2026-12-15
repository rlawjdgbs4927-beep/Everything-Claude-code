import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dDayLabel, expiryState, minutesPerDayNeeded, nextExam, splitCerts, studyMinutesFor, targetRatio,
} from './certs.js';

const T = '2026-12-15';

test('dDayLabel', () => {
  assert.equal(dDayLabel('2027-01-07', T), 'D-23');
  assert.equal(dDayLabel(T, T), 'D-day');
  assert.equal(dDayLabel('2026-12-01', T), '시험 지남');
  assert.equal(dDayLabel(null, T), '시험일 미정');
});

test('expiryState warns 90 days ahead', () => {
  assert.equal(expiryState(null, T), 'none');
  assert.equal(expiryState('2027-12-31', T), 'ok');
  assert.equal(expiryState('2027-03-15', T), 'soon');
  assert.equal(expiryState('2026-12-14', T), 'expired');
});

test('study minutes match the subject exactly; target ratio and daily need', () => {
  const sessions = [{ subject: '정보처리기사', minutes: 90 }, { subject: '영어', minutes: 30 }, { subject: '정보처리기사', minutes: 30 }];
  assert.equal(studyMinutesFor({ subject: '정보처리기사' }, sessions), 120);
  assert.equal(targetRatio(120, 10), 0.2);
  assert.equal(targetRatio(900, 10), 1);
  assert.equal(targetRatio(120, null), null);
  assert.equal(minutesPerDayNeeded(120, 10, '2026-12-25', T), 48);
  assert.equal(minutesPerDayNeeded(600, 10, '2026-12-25', T), null);
  assert.equal(minutesPerDayNeeded(0, 10, T, T), null);
  assert.equal(minutesPerDayNeeded(0, null, '2026-12-25', T), null);
});

test('splitCerts orders by exam date / acquired date; nextExam skips past exams', () => {
  const certs = [
    { name: 'C', status: 'preparing', examDate: null },
    { name: 'B', status: 'preparing', examDate: '2027-03-01' },
    { name: 'A', status: 'preparing', examDate: '2026-12-01' },
    { name: 'X', status: 'acquired', acquiredDate: '2025-05-01' },
    { name: 'Y', status: 'acquired', acquiredDate: '2026-06-01' },
  ];
  const { preparing, acquired } = splitCerts(certs);
  assert.deepEqual(preparing.map((c) => c.name), ['A', 'B', 'C']);
  assert.deepEqual(acquired.map((c) => c.name), ['Y', 'X']);
  assert.equal(nextExam(certs, T).name, 'B');
  assert.equal(nextExam([], T), null);
});
