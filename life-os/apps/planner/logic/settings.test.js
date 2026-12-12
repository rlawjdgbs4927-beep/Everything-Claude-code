import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, validateSettingsPatch, validateGoalTitle, WEEK_GOALS_MAX } from './settings.js';

test('validateSettingsPatch checks each known field', () => {
  assert.deepEqual(validateSettingsPatch({ mitLimit: 2 }).value, { mitLimit: 2 });
  assert.equal(validateSettingsPatch({ mitLimit: 4 }).ok, false);
  assert.equal(validateSettingsPatch({ onboarded: 'yes' }).ok, false);
  assert.deepEqual(validateSettingsPatch({ gcalClientId: '' }).value, { gcalClientId: '' });
  assert.equal(validateSettingsPatch({ gcalClientId: 'bad' }).ok, false);
  assert.equal(validateSettingsPatch({ hacker: 1 }).ok, false);
  assert.equal(DEFAULT_SETTINGS.mitLimit, 3);
});

test('default Google client id is well-formed', () => {
  assert.equal(validateSettingsPatch({ gcalClientId: DEFAULT_SETTINGS.gcalClientId }).ok, true);
});

test('week goals have a title and a cap', () => {
  assert.equal(validateGoalTitle(' 기말 A ').value, '기말 A');
  assert.equal(validateGoalTitle('').ok, false);
  assert.equal(WEEK_GOALS_MAX, 5);
});
