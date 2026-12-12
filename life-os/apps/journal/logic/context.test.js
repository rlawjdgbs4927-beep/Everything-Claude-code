import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectToday, LIFE_OS_APPS } from './context.js';

test('LIFE_OS_APPS weights sum to 100', () => {
  assert.equal(LIFE_OS_APPS.reduce((sum, app) => sum + app.weight, 0), 100);
});

test('collectToday lists other apps and projects the hub total', () => {
  const days = {
    body: { score: 80, note: '하체 데이' },
    knowledge: { score: 100 },
    money: { score: 50 },
  };
  const read = (appId) => days[appId] ?? null;
  const result = collectToday(read, 100);
  assert.equal(result.rows.some((row) => row.appId === 'journal'), false);
  assert.deepEqual(result.rows[0], { appId: 'body', name: '몸', weight: 25, score: 80, note: '하체 데이' });
  assert.equal(result.rows.find((row) => row.appId === 'planner').score, null);
  // (80*25 + 100*25 + 50*10 + 100*5) / 100 = 55
  assert.equal(result.projectedTotal, 55);
  assert.equal(result.passing, false);
});

test('collectToday survives a reader that throws', (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const result = collectToday(() => { throw new Error('corrupt'); }, null);
  assert.equal(result.projectedTotal, 0);
  assert.ok(result.rows.every((row) => row.score === null));
  assert.equal(logged.mock.callCount(), 6);
});
