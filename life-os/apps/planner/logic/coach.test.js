import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coachLine } from './coach.js';

const plan = (over) => ({ planned: 3, done: 0, postponed: 0, dropped: 0, mitTotal: 1, mitDone: 0, ...over });

test('coachLine picks the single most useful next step', () => {
  assert.match(coachLine(plan({ planned: 0, mitTotal: 0 })), /할 일부터/);
  assert.match(coachLine(plan({ mitTotal: 0 })), /MIT/);
  assert.match(coachLine(plan()), /MIT 남았다/);
  assert.match(coachLine(plan({ mitDone: 1, done: 1 })), /2개 남았다/);
  assert.match(coachLine(plan({ planned: 2, done: 2, mitDone: 1 })), /1개 더/);
  assert.match(coachLine(plan({ done: 3, mitDone: 1 })), /끝냈다/);
});
