import { test } from 'node:test';
import assert from 'node:assert/strict';
import { charCount, normalizeLine, tokenize, bigrams, similarity } from './text.js';

test('charCount counts trimmed characters, not UTF-16 units', () => {
  assert.equal(charCount('  운동 했다  '), 5);
  assert.equal(charCount('👍👍'), 2);
  assert.equal(charCount(null), 0);
});

test('normalizeLine collapses whitespace and rejects non-strings', () => {
  assert.equal(normalizeLine('  늦잠   잤다\n'), '늦잠 잤다');
  assert.equal(normalizeLine(42), '');
});

test('tokenize strips particles and drops stopwords and 1-char words', () => {
  assert.deepEqual(tokenize('오늘 운동을 빼먹었다. 또 늦잠!'), ['운동', '빼먹었다', '늦잠']);
  assert.deepEqual(tokenize('SNS를 3시간'), ['sns', '3시간']);
});

test('bigrams stay within words and skip single characters', () => {
  assert.deepEqual([...bigrams('늦잠 잤다 또')].sort(), ['늦잠', '잤다']);
});

test('similarity matches the same mistake written differently', () => {
  assert.ok(similarity('늦잠 잤다', '또 늦잠을 잤다') >= 0.4);
  assert.equal(similarity('늦잠 잤다', '운동 빼먹음'), 0);
  assert.equal(similarity('', '늦잠'), 0);
});
