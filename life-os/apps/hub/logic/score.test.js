import { test } from 'node:test';
import assert from 'node:assert/strict';
import { biggestGap, breakdown, dayTotal, passRoute, sanitizeScore, scoresFor } from './score.js';

const all = (score) => ({ body: score, knowledge: score, planner: score, money: score, condition: score, journal: score, career: score });

test('sanitizeScore clamps and rejects junk from other apps', () => {
  assert.equal(sanitizeScore(82), 82);
  assert.equal(sanitizeScore(82.6), 83);
  assert.equal(sanitizeScore(140), 100);
  assert.equal(sanitizeScore(-3), 0);
  assert.equal(sanitizeScore('90'), 0);
  assert.equal(sanitizeScore(NaN), 0);
  assert.equal(sanitizeScore(undefined), 0);
});

test('scoresFor reads every scored app and counts a missing summary as 0', () => {
  const days = { body: { '2026-12-17': { score: 90 } }, knowledge: { '2026-12-17': { score: 'x' } } };
  const scores = scoresFor(days, '2026-12-17');
  assert.equal(scores.body, 90);
  assert.equal(scores.knowledge, 0);
  assert.equal(scores.career, 0);
  assert.equal(Object.keys(scores).length, 7);
});

test('dayTotal weighs scores and floors (no rounding up into a pass)', () => {
  assert.equal(dayTotal(all(100)), 100);
  assert.equal(dayTotal(all(0)), 0);
  assert.equal(dayTotal({ ...all(0), body: 100, knowledge: 100, planner: 100, money: 50 }), 70);
  // 69.75 stays a fail
  assert.equal(dayTotal({ ...all(0), body: 100, knowledge: 100, planner: 100, money: 47, journal: 1, career: 1 }), 69);
});

test('breakdown lists points and the points still on the table', () => {
  const rows = breakdown({ ...all(0), body: 80 });
  const body = rows.find((r) => r.id === 'body');
  assert.equal(body.points, 20);
  assert.equal(body.potential, 5);
  assert.equal(rows.find((r) => r.id === 'knowledge').potential, 25);
});

test('biggestGap picks the app with the most points left, heavier weight on ties', () => {
  assert.equal(biggestGap(all(0)).id, 'body');
  assert.equal(biggestGap({ ...all(100), money: 0, planner: 40 }).id, 'money');
  assert.equal(biggestGap(all(100)), null);
});

test('passRoute takes the biggest gap first and stops once 70 is reached', () => {
  const route = passRoute({ ...all(100), body: 0, knowledge: 0 });
  assert.equal(route.reachable, true);
  assert.equal(route.need, 20);
  assert.deepEqual(route.steps, [{ id: 'body', from: 0, to: 80, gain: 20 }]);
  assert.ok(dayTotal({ ...all(100), body: 80, knowledge: 0 }) >= 70);
});

test('passRoute spans several apps and raises the last one only as far as needed', () => {
  const route = passRoute({ ...all(0), body: 100, knowledge: 100, planner: 100 });
  assert.equal(route.need, 5);
  assert.deepEqual(route.steps, [{ id: 'condition', from: 0, to: 34, gain: 5 }]);
  const wide = passRoute({ ...all(0), body: 60, knowledge: 60 });
  assert.deepEqual(wide.steps.map((s) => s.id), ['planner', 'condition', 'body']);
  const after = { ...all(0), body: 60, knowledge: 60 };
  wide.steps.forEach((s) => { after[s.id] = s.to; });
  assert.ok(dayTotal(after) >= 70);
});

test('passRoute from an empty day needs the full 70', () => {
  const route = passRoute(all(0));
  assert.equal(route.reachable, true);
  assert.equal(route.need, 70);
  assert.equal(route.steps.reduce((sum, s) => sum + s.gain, 0), 70);
});

test('passRoute is empty when already passing', () => {
  const route = passRoute(all(80));
  assert.equal(route.need, 0);
  assert.deepEqual(route.steps, []);
});
