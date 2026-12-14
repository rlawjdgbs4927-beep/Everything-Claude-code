import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateCard, migrateSettings } from './migrate.js';
import { DEFAULT_SETTINGS } from './constants.js';

test('migrateCard fills missing SRS fields and keeps existing ones', () => {
  const old = { id: 'a', front: 'Q', due: '2026-12-01', state: 'review', interval: 5 };
  const card = migrateCard(old);
  assert.equal(card.interval, 5);
  assert.equal(card.ease, 2.5);
  assert.equal(card.deck, '기본');
  assert.equal(card.back, '');
  assert.equal(card.front, 'Q');
  assert.equal(old.ease, undefined);
});

test('migrateSettings keeps user values and stamps the version', () => {
  const s = migrateSettings({ dailyGoalMin: 90, schemaVersion: 0 }, DEFAULT_SETTINGS);
  assert.equal(s.dailyGoalMin, 90);
  assert.equal(s.newCardsPerDay, 20);
  assert.equal(s.schemaVersion, 1);
});
