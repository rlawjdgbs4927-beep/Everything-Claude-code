import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTree, carriedGoalFields, goalRatio, krCurrent, paceOf, parentCandidates, subtreeIds, yearBucket,
} from './goals.js';

const goal = (id, horizon, parentId = null, over = {}) => ({
  id, horizon, parentId, title: id, period: horizon === 'quarter' ? '2026-Q4' : '2027',
  status: 'active', keyResults: [], certIds: [], why: '', date: '2026-10-01', ...over,
});

const G = [
  goal('v5', 'y5'), goal('v3', 'y3', 'v5'), goal('y1', 'y1', 'v3'),
  goal('q', 'quarter', 'y1', { keyResults: [{ id: 'kr1', title: '기출', target: 10, unit: '회' }, { id: 'kr2', title: '모의', target: 2, unit: '회' }] }),
  goal('lost', 'quarter', 'gone'),
  goal('dropped', 'y1', 'v3', { status: 'dropped' }),
  goal('underDropped', 'quarter', 'dropped'),
];

test('parentCandidates: active goals on any longer horizon, nearest first', () => {
  assert.deepEqual(parentCandidates(G, 'quarter').map((g) => g.id), ['y1', 'v3', 'v5']);
  assert.deepEqual(parentCandidates(G, 'y3').map((g) => g.id), ['v5']);
  assert.deepEqual(parentCandidates(G, 'y5'), []);
});

test('buildTree nests the ladder and collects orphans', () => {
  const { roots, orphans } = buildTree(G);
  assert.equal(roots.length, 1);
  assert.equal(roots[0].children[0].children[0].children[0].goal.id, 'q');
  assert.deepEqual(orphans.map((n) => n.goal.id).sort(), ['lost', 'underDropped']);
});

test('buildTree allows skipped levels but not a parent at the same or lower level', () => {
  const { roots, orphans } = buildTree([goal('v5', 'y5'), goal('skip', 'y1', 'v5'), goal('q', 'quarter'), goal('up', 'y3', 'q')]);
  assert.equal(roots[0].children[0].goal.id, 'skip');
  assert.deepEqual(orphans.map((n) => n.goal.id).sort(), ['q', 'up']);
});

const logs = [
  { taskId: 't', krId: 'kr1', krDelta: 4, minutes: 30, date: '2026-12-01' },
  { taskId: 't', krId: 'kr1', krDelta: 2, minutes: 30, date: '2026-12-02' },
  { taskId: 't', krId: 'kr2', krDelta: 3, minutes: 30, date: '2026-12-03' },
  { taskId: 't', krId: null, krDelta: null, minutes: 30, date: '2026-12-03' },
];

test('krCurrent sums deltas', () => {
  assert.equal(krCurrent('kr1', logs), 6);
  assert.equal(krCurrent('none', logs), 0);
});

test('goalRatio: key results average (capped), else task share, else null', () => {
  const q = G.find((g) => g.id === 'q');
  assert.equal(goalRatio(q, logs, []), (0.6 + 1) / 2);
  const plain = goal('p', 'quarter');
  const tasks = [{ goalId: 'p', done: true }, { goalId: 'p', done: false }, { goalId: 'x', done: true }];
  assert.equal(goalRatio(plain, [], tasks), 0.5);
  assert.equal(goalRatio(plain, [], []), null);
  assert.equal(goalRatio({ ...plain, status: 'done' }, [], []), 1);
});

test('paceOf flags goals behind the quarter clock', () => {
  const q = G.find((g) => g.id === 'q');
  const late = paceOf(q, '2026-12-17', [], []);
  assert.equal(late.behind, true);
  assert.equal(late.actual, 0);
  assert.ok(late.expected > 0.8);
  assert.equal(paceOf(q, '2026-12-17', logs, []).behind, false);
  assert.equal(paceOf(q, '2027-01-05', [], []), null, 'other quarter');
  assert.equal(paceOf(goal('p', 'quarter'), '2026-12-17', [], []), null, 'nothing measures it');
});

test('subtreeIds and yearBucket walk the ladder', () => {
  assert.deepEqual([...subtreeIds('v3', G)].sort(), ['dropped', 'lost', 'q', 'underDropped', 'v3', 'y1'].filter((id) => id !== 'lost').sort());
  const byId = new Map(G.map((g) => [g.id, g]));
  assert.equal(yearBucket('q', byId).id, 'y1');
  assert.equal(yearBucket('lost', byId).id, 'lost');
  assert.equal(yearBucket('v3', byId).id, 'v3');
  assert.equal(yearBucket(null, byId), null);
});

test('carriedGoalFields copies a quarter goal into the next quarter', () => {
  const q = G.find((g) => g.id === 'q');
  const next = carriedGoalFields(q, '2027-Q1');
  assert.equal(next.period, '2027-Q1');
  assert.equal(next.carriedFrom, 'q');
  assert.deepEqual(next.keyResults.map((kr) => kr.id), ['kr1', 'kr2']);
  assert.notEqual(next.keyResults[0], q.keyResults[0], 'copied, not shared');
});
