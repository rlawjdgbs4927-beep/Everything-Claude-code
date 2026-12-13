import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatWon, formatSigned, parseAmount, toManInput, formatRemaining, formatPercent } from './format.js';

test('formatWon shows 만원 with up to 4 decimals', () => {
  assert.equal(formatWon(12400), '1.24만원');
  assert.equal(formatWon(6500), '0.65만원');
  assert.equal(formatWon(300000), '30만원');
  assert.equal(formatWon(12345678), '1,234.5678만원');
  assert.equal(formatWon(0), '0만원');
  assert.equal(formatWon(-3000), '-0.3만원');
});

test('formatSigned marks income and expense', () => {
  assert.equal(formatSigned(5000), '+0.5만원');
  assert.equal(formatSigned(-5000), '-0.5만원');
});

test('parseAmount reads 만원 input into integer won without float error', () => {
  assert.equal(parseAmount('1.24'), 12400);
  assert.equal(parseAmount('0.65'), 6500);
  assert.equal(parseAmount('30'), 300000);
  assert.equal(parseAmount('1,234.5678만원'), 12345678);
  assert.equal(parseAmount(' 7 만원 '), 70000);
  assert.equal(parseAmount('.5'), 5000);
  assert.equal(parseAmount('-0.5', { allowNegative: true }), -5000);
  assert.equal(parseAmount('-0.5'), null);
  assert.equal(parseAmount('0.12345'), null, 'below 1원');
  assert.equal(parseAmount('1.2.3'), null);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('abc'), null);
});

test('toManInput prefills inputs in 만원', () => {
  assert.equal(toManInput(12400), '1.24');
  assert.equal(toManInput(300000), '30');
  assert.equal(toManInput(-5000), '-0.5');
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
