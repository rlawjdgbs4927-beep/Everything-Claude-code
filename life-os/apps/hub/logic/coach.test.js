import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deadlineText, headline, msUntilNotify, shouldNotify, warningCopy } from './coach.js';

test('deadlineText', () => {
  assert.equal(deadlineText(192), '마감까지 3시간 12분');
  assert.equal(deadlineText(45), '마감까지 45분');
  assert.equal(deadlineText(120), '마감까지 2시간');
});

test('headline tells what is missing and what is left', () => {
  assert.equal(headline(52, 300), '70점까지 18점. 마감까지 5시간');
  assert.equal(headline(70, 300), '통과선 넘었다. 만점까지 30점');
  assert.equal(headline(100, 300), '만점. 오늘 완벽하다');
});

test('warningCopy for yellow and red', () => {
  assert.equal(warningCopy('none', 0, null), null);
  const yellow = warningCopy('yellow', 2, null);
  assert.equal(yellow.title, '2일 연속 미달');
  assert.match(yellow.body, /오늘도 못 넘기면 경고 모드/);
  const red = warningCopy('red', 4, { name: '몸', average: 12 });
  assert.equal(red.title, '경고 모드 · 4일 연속 미달');
  assert.match(red.body, /몸 평균 12점/);
  assert.match(red.action, /몸부터/);
});

test('msUntilNotify points at 21:00 today, null once it passed', () => {
  assert.equal(msUntilNotify(new Date(2026, 11, 17, 20, 30, 0)), 30 * 60 * 1000);
  assert.equal(msUntilNotify(new Date(2026, 11, 17, 21, 0, 0)), null);
});

test('shouldNotify once per day after 21:00 when below 70', () => {
  const settings = { notify: true, lastNotifiedDate: null };
  const at = (h) => new Date(2026, 11, 17, h, 5, 0);
  assert.equal(shouldNotify({ now: at(21), today: '2026-12-17', total: 50, settings }), true);
  assert.equal(shouldNotify({ now: at(20), today: '2026-12-17', total: 50, settings }), false);
  assert.equal(shouldNotify({ now: at(22), today: '2026-12-17', total: 70, settings }), false);
  assert.equal(shouldNotify({ now: at(22), today: '2026-12-17', total: 50, settings: { ...settings, notify: false } }), false);
  assert.equal(shouldNotify({ now: at(22), today: '2026-12-17', total: 50, settings: { ...settings, lastNotifiedDate: '2026-12-17' } }), false);
});
