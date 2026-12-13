import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canBuy, remainingMs, savedByDropping, waitingItems } from './wishlist.js';

const HOUR = 3600e3;
const item = { addedAt: 1_000_000, price: 30000, status: 'waiting' };

test('canBuy only after the wait time', () => {
  assert.equal(canBuy(item, 1_000_000 + 23 * HOUR, 24), false);
  assert.equal(canBuy(item, 1_000_000 + 24 * HOUR, 24), true);
  assert.equal(canBuy({ ...item, status: 'bought' }, 1e15, 24), false);
});

test('remainingMs never goes below zero', () => {
  assert.equal(remainingMs(item, 1_000_000 + HOUR, 24), 23 * HOUR);
  assert.equal(remainingMs(item, 1e15, 24), 0);
});

test('savedByDropping sums dropped items', () => {
  const items = [item, { price: 5000, status: 'dropped' }, { price: 7000, status: 'dropped' }, { price: 1, status: 'bought' }];
  assert.equal(savedByDropping(items), 12000);
  assert.equal(waitingItems(items).length, 1);
});
