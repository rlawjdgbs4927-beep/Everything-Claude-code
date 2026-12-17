import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAlerts, projectLastTouched, reviewDue, stalledCerts, stalledGoals, staleProjects } from './alerts.js';

const T = '2026-12-17';
const goal = (id, horizon, over = {}) => ({
  id, horizon, parentId: null, title: id, status: 'active', period: horizon === 'quarter' ? '2026-Q4' : '2027',
  keyResults: [], certIds: [], date: '2026-12-01', ...over,
});
const goals = [
  goal('y1', 'y1'), goal('q1', 'quarter', { parentId: 'y1' }), goal('q2', 'quarter', { parentId: 'y1', date: '2026-12-15' }),
  goal('prevQ', 'quarter', { period: '2026-Q3', status: 'done' }),
];
const tasks = [
  { id: 't1', month: '2026-12', goalId: 'q1', certId: 'c1', projectId: 'p1', done: false, createdAt: '2026-12-02T00:00:00Z' },
];
const logs = [{ taskId: 't1', date: '2026-12-05', minutes: 30 }];

test('stalledGoals: goals idle 7+ days, children count for the 1-year goal', () => {
  const out = stalledGoals({ goals, tasks, logs }, T);
  assert.deepEqual(out.map((s) => [s.goal.id, s.days, s.never]), [['y1', 12, false], ['q1', 12, false]]);
  const fresh = stalledGoals({ goals, tasks, logs: [{ taskId: 't1', date: '2026-12-16', minutes: 5 }] }, T);
  assert.deepEqual(fresh, []);
  const never = stalledGoals({ goals: [goal('n', 'quarter', { date: '2026-12-01' })], tasks: [], logs: [] }, T);
  assert.equal(never[0].never, true);
  assert.equal(never[0].days, 16);
});

test('stalledCerts: preparing certs with tasks and no recent progress', () => {
  const certs = [{ id: 'c1', name: '정처기', status: 'preparing' }, { id: 'c2', name: 'SQLD', status: 'preparing' }];
  assert.deepEqual(stalledCerts({ certs, tasks, logs }, T).map((s) => [s.cert.id, s.days]), [['c1', 12]]);
  assert.deepEqual(stalledCerts({ certs, tasks, logs: [] }, T)[0].days, 15, 'falls back to task creation');
  assert.deepEqual(stalledCerts({ certs: [{ ...certs[0], status: 'acquired' }], tasks, logs }, T), []);
});

test('projects: last touched and stale', () => {
  const p = { id: 'p1', title: '블로그', status: 'building', date: '2026-11-01', updatedAt: '2026-11-20T00:00:00Z' };
  assert.equal(projectLastTouched(p, { tasks, logs }), '2026-12-05');
  assert.deepEqual(staleProjects({ projects: [p], tasks, logs: [] }, T).map((s) => s.days), [27]);
  assert.deepEqual(staleProjects({ projects: [p], tasks, logs }, T), []);
  assert.deepEqual(staleProjects({ projects: [{ ...p, status: 'shipped' }], tasks, logs: [] }, T), []);
});

test('reviewDue: overdue last quarter, or the last week of this one', () => {
  assert.equal(reviewDue({ goals, reviews: [] }, T), null, '14 days left');
  assert.deepEqual(reviewDue({ goals, reviews: [] }, '2026-12-27'), { quarter: '2026-Q4', overdue: false, daysLeft: 4 });
  assert.equal(reviewDue({ goals, reviews: [{ quarter: '2026-Q4' }] }, '2026-12-27'), null);
  assert.deepEqual(reviewDue({ goals, reviews: [] }, '2027-01-03'), { quarter: '2026-Q4', overdue: true, daysLeft: 0 });
});

test('buildAlerts: deadline, empty month, stalls, in order', () => {
  const certs = [{ id: 'c1', name: '정처기', status: 'preparing', examDate: '2026-12-27' }];
  const data = { goals, tasks, logs, certs, projects: [], reviews: [] };
  assert.deepEqual(buildAlerts(data, T).map((a) => a.kind), ['deadline', 'stall', 'stall', 'cert-stall']);
  assert.deepEqual(buildAlerts({ ...data, certs: [] }, '2027-01-03').map((a) => a.kind), ['review', 'month', 'stall']);
  const empty = buildAlerts({ goals: [], tasks: [], logs: [], certs: [], projects: [], reviews: [] }, T);
  assert.deepEqual(empty.map((a) => a.kind), ['month']);
});
