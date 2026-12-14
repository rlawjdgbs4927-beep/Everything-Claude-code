import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanDays, pickLine, TRADE_LINES, longestClean } from './trade.js';

test('cleanDays counts days since the ban started or the last relapse', () => {
  assert.equal(cleanDays({ since: '2026-12-14', relapses: [] }, '2026-12-14'), 0);
  assert.equal(cleanDays({ since: '2026-12-01', relapses: [] }, '2026-12-14'), 13);
  assert.equal(cleanDays({ since: '2026-12-01', relapses: ['2026-12-10'] }, '2026-12-14'), 4);
});

test('longestClean finds the best run including the current one', () => {
  assert.equal(longestClean({ since: '2026-12-01', relapses: ['2026-12-10', '2026-12-12'] }, '2026-12-14'), 9);
  assert.equal(longestClean({ since: '2026-12-01', relapses: [] }, '2026-12-20'), 19);
});

test('pickLine rotates daily, fills in the loss, never empty', () => {
  const a = pickLine('2026-12-14', 3_000_000);
  const b = pickLine('2026-12-15', 3_000_000);
  assert.notEqual(a, b);
  assert.equal(pickLine('2026-12-14', 3_000_000), a, 'same day, same line');
  assert.ok(TRADE_LINES.every((line) => line.length > 0));
  assert.ok(TRADE_LINES.some((line) => line.includes('{loss}')));
  assert.ok(!pickLine('2026-12-16', 3_000_000).includes('{loss}'));
  assert.ok(TRADE_LINES.map((_, i) => pickLine(`2026-01-${String(i + 1).padStart(2, '0')}`, 3_000_000)).some((l) => l.includes('300만원')));
});
