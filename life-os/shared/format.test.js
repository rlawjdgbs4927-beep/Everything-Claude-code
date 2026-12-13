import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatWon, formatSignedWon, toManInput, parseManInput, formatKg, formatMinutes } from './format.js';

test('formatWon shows 만원 units without float errors', () => {
  assert.equal(formatWon(12400), '1.24만원');
  assert.equal(formatWon(300000), '30만원');
  assert.equal(formatWon(12345678), '1,234.5678만원');
  assert.equal(formatWon(0), '0만원');
  assert.equal(formatWon(-5000), '-0.5만원');
});

test('formatSignedWon adds + only for positive', () => {
  assert.equal(formatSignedWon(5000), '+0.5만원');
  assert.equal(formatSignedWon(-5000), '-0.5만원');
  assert.equal(formatSignedWon(0), '0만원');
});

test('toManInput has no grouping', () => {
  assert.equal(toManInput(12345678), '1234.5678');
});

test('parseManInput reads 만원 text into integer won', () => {
  assert.equal(parseManInput('1.24'), 12400);
  assert.equal(parseManInput('30만원'), 300000);
  assert.equal(parseManInput('1,000'), 10000000);
  assert.equal(parseManInput('.5'), 5000);
  assert.equal(parseManInput('0.00001'), null);
  assert.equal(parseManInput('abc'), null);
  assert.equal(parseManInput(''), null);
  assert.equal(parseManInput('-1'), null);
  assert.equal(parseManInput('-1', { allowNegative: true }), -10000);
  assert.equal(parseManInput('100', { max: 10000 }), null);
});

test('formatKg and formatMinutes follow SPEC 7.3', () => {
  assert.equal(formatKg(71.84), '71.8kg');
  assert.equal(formatKg(80), '80.0kg');
  assert.equal(formatMinutes(85), '1시간 25분');
  assert.equal(formatMinutes(40), '40분');
  assert.equal(formatMinutes(120), '2시간');
  assert.equal(formatMinutes(-3), '0분');
});
