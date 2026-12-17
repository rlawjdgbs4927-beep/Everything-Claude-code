import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dDayText, upcomingExam } from './certs.js';

test('upcomingExam picks the nearest future exam being prepared', () => {
  const certs = [
    { name: '정보처리기사', status: 'preparing', examDate: '2027-03-01' },
    { name: 'SQLD', status: 'preparing', examDate: '2026-12-29' },
    { name: '컴활 1급', status: 'acquired', examDate: '2026-12-20' },
    { name: '지난 시험', status: 'preparing', examDate: '2026-12-01' },
    { name: 42, status: 'preparing', examDate: '2026-12-20' },
    null,
  ];
  assert.deepEqual(upcomingExam(certs, '2026-12-17'), { name: 'SQLD', examDate: '2026-12-29', dDay: 12 });
  assert.equal(upcomingExam([], '2026-12-17'), null);
  assert.equal(upcomingExam('junk', '2026-12-17'), null);
});

test('dDayText', () => {
  assert.equal(dDayText(0), 'D-DAY');
  assert.equal(dDayText(12), 'D-12');
});
