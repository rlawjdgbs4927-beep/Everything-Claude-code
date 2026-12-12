import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthlyCareerTasks, CAREER_COLLECTIONS } from './career.js';

test('reads this month items from the first career collection that has any', () => {
  const data = {
    'monthly-tasks': [],
    'month-tasks': [
      { id: '1', month: '2026-12', title: '정보처리기능사 필기 접수' },
      { id: '2', date: '2026-12-03', text: '포트폴리오 README', done: true },
      { id: '3', month: '2026-11', title: '지난달' },
      { id: 4, month: '2026-12', title: '숫자 id' },
      { id: '5', month: '2026-12', title: '' },
      { id: '6', month: '2026-12', title: { evil: true } },
    ],
  };
  const items = monthlyCareerTasks((c) => data[c] ?? [], '2026-12-12');
  assert.deepEqual(items, [
    { id: '1', title: '정보처리기능사 필기 접수', done: false },
    { id: '2', title: '포트폴리오 README', done: true },
  ]);
});

test('returns [] when the career app has no data or reading throws', () => {
  assert.deepEqual(monthlyCareerTasks(() => [], '2026-12-12'), []);
  assert.deepEqual(monthlyCareerTasks(() => { throw new Error('x'); }, '2026-12-12'), []);
  assert.ok(CAREER_COLLECTIONS.length > 0);
});
