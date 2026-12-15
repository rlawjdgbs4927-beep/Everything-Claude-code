import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHomeExercise, loadOf, nextVariant, prevVariant, sameSlot, slotVariants, targetFor } from './exercises.js';

test('ladder variants share a slot, other exercises only match themselves', () => {
  assert.equal(sameSlot('push-up', 'decline-push-up'), true);
  assert.equal(sameSlot('push-up', 'pull-up'), false);
  assert.equal(sameSlot('bench', 'bench'), true);
  assert.equal(sameSlot('bench', 'ohp'), false);
  assert.deepEqual(slotVariants('bench'), ['bench']);
  assert.ok(slotVariants('push-up').length >= 3);
});

test('next / previous variant on the ladder', () => {
  assert.equal(nextVariant('push-up'), 'decline-push-up');
  assert.equal(prevVariant('push-up'), 'incline-push-up');
  assert.equal(prevVariant('incline-push-up'), null);
  assert.equal(nextVariant('pull-up'), null);
  assert.equal(nextVariant('bench'), null);
});

test('targetFor uses the variant rep range, keeps planned sets', () => {
  assert.deepEqual(targetFor({ exerciseId: 'push-up', sets: 4 }, 'negative-pull-up'), { sets: 4, repMin: 3, repMax: 6 });
  assert.deepEqual(targetFor({ exerciseId: 'bench', sets: 4, repMin: 6, repMax: 10 }, 'bench'), { sets: 4, repMin: 6, repMax: 10 });
});

test('loadOf: bodyweight share + added kg, external load otherwise', () => {
  assert.equal(loadOf({ exerciseId: 'push-up', kg: 0 }, 70), 44.8); // 64% of body weight (Wurm & Ebben)
  assert.equal(loadOf({ exerciseId: 'pull-up', kg: 5 }, 70), 75);
  assert.equal(loadOf({ exerciseId: 'db-curl', kg: 5 }, 70), 5);
  assert.equal(loadOf({ exerciseId: 'bench', kg: 60 }, 70), 60);
  assert.equal(loadOf({ exerciseId: 'unknown', kg: 3 }, 70), 3);
});

test('isHomeExercise', () => {
  assert.equal(isHomeExercise('push-up'), true);
  assert.equal(isHomeExercise('bench'), false);
});
