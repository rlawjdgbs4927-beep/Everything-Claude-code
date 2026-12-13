import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatWon, formatSigned, parseAmount, formatRemaining, formatPercent } from './format.js';

test('formatWon uses thousands separators', () => {
  assert.equal(formatWon(12400), '12,400원');
  assert.equal(formatWon(0), '0원');
  assert.equal(formatWon(-3000), '-3,000원');
});

test('formatSigned marks income and expense', () => {
  assert.equal(formatSigned(5000), '+5,000원');
  assert.equal(formatSigned(-5000), '-5,000원');
});

test('parseAmount reads digits and commas into integer won', () => {
  assert.equal(parseAmount('12,400'), 12400);
  assert.equal(parseAmount(' 7000원 '), 7000);
  assert.equal(parseAmount('-5,000', { allowNegative: true }), -5000);
  assert.equal(parseAmount('-5,000'), null);
  assert.equal(parseAmount('12.5'), null);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('abc'), null);
});

test('formatRemaining shows hours and minutes', () => {
  assert.equal(formatRemaining(13 * 3600e3 + 20 * 60e3), '13시간 20분');
  assert.equal(formatRemaining(50 * 3600e3), '2일 2시간');
  assert.equal(formatRemaining(30e3), '1분');
});

test('formatPercent rounds to one decimal', () => {
  assert.equal(formatPercent(0.1234), '12.3%');
  assert.equal(formatPercent(-0.05), '-5%');
});
