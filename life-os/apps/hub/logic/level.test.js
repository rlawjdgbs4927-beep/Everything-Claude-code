import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelInfo, rankName, xpForLevel } from './level.js';

test('xpForLevel follows 500 × n × (n + 1) / 2 (SPEC 6.3)', () => {
  assert.equal(xpForLevel(0), 0);
  assert.equal(xpForLevel(1), 500);
  assert.equal(xpForLevel(2), 1500);
  assert.equal(xpForLevel(10), 27500);
});

test('levelInfo finds the level and the progress to the next one', () => {
  assert.deepEqual(levelInfo(0), { level: 0, xp: 0, floor: 0, next: 500, toNext: 500, ratio: 0 });
  const info = levelInfo(1000);
  assert.equal(info.level, 1);
  assert.equal(info.floor, 500);
  assert.equal(info.next, 1500);
  assert.equal(info.toNext, 500);
  assert.equal(info.ratio, 0.5);
  assert.equal(levelInfo(1500).level, 2);
  assert.equal(levelInfo(1499).level, 1);
});

test('levelInfo treats junk as 0 XP', () => {
  assert.equal(levelInfo(-20).level, 0);
  assert.equal(levelInfo(NaN).xp, 0);
});

test('rankName climbs with the level', () => {
  assert.equal(rankName(0), '입문');
  assert.equal(rankName(1), '견습');
  assert.equal(rankName(5), '숙련');
  assert.equal(rankName(30), '전설');
});
