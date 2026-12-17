import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(i) { return [...this.#map.keys()][i] ?? null; }
  getItem(k) { return this.#map.has(k) ? this.#map.get(k) : null; }
  setItem(k, v) { this.#map.set(k, String(v)); }
  removeItem(k) { this.#map.delete(k); }
  clear() { this.#map.clear(); }
}

globalThis.localStorage = new MemoryStorage();
const repo = await import('./repo.js');
const projects = await import('./projects-repo.js');
const store = await import('../../../shared/store.js');

const T = '2026-12-17';
const daily = (date) => store.readDaily('career', date);
const seedCerts = (items) => localStorage.setItem('lifeos:knowledge:certs', JSON.stringify({ schemaVersion: 1, items }));

let y1;
let q;
let task;
beforeEach(() => {
  localStorage.clear();
  repo.saveSettings({ onboarded: true, vision: '백엔드 개발자', dailyTargetMin: 60 }, T);
  const y5 = repo.addGoal({ horizon: 'y5', title: '백엔드 개발자', period: 2031 }, T);
  y1 = repo.addGoal({ horizon: 'y1', title: '첫 취업', period: 2027, parentId: y5.id }, T);
  q = repo.addGoal({
    horizon: 'quarter', title: '필기 합격', period: '2026-Q4', parentId: y1.id,
    keyResults: [{ title: '기출 회독', target: 5, unit: '회' }],
  }, T);
  task = repo.addTask({ title: '기출 1회독', goalId: q.id }, T);
});

test('settings validate and default', () => {
  assert.equal(repo.loadSettings().dailyTargetMin, 60);
  assert.throws(() => repo.saveSettings({ dailyTargetMin: 1 }, T), /하루 목표/);
});

test('goals: parent must be an active longer goal', () => {
  assert.throws(() => repo.addGoal({ horizon: 'y1', title: 'x', period: 2027, parentId: q.id }, T), /상위 목표/);
  assert.throws(() => repo.addGoal({ horizon: 'y1', title: 'x', period: 2027, parentId: 'nope' }, T), /상위 목표/);
  repo.setGoalStatus(y1.id, 'dropped', T);
  assert.throws(() => repo.addGoal({ horizon: 'quarter', title: 'x', period: '2026-Q4', parentId: y1.id }, T), /상위 목표/);
  assert.throws(() => repo.updateGoal(y1.id, { parentId: y1.id }, T), /자기 자신/);
});

test('goals: delete only when nothing depends on them', () => {
  assert.throws(() => repo.removeGoal(y1.id), /하위 목표/);
  assert.throws(() => repo.removeGoal(q.id), /연결된 할 일/);
  const lone = repo.addGoal({ horizon: 'y3', title: '혼자', period: 2029 }, T);
  repo.removeGoal(lone.id);
  assert.equal(repo.snapshot().goals.some((g) => g.id === lone.id), false);
});

test('a log writes the hub summary; deleting it removes the summary', () => {
  assert.equal(daily(T), null);
  const log = repo.addLog({ taskId: task.id, minutes: 30 }, T);
  assert.deepEqual(daily(T).metrics, { minutes: 30, logs: 1, tasksDone: 0, focusMet: 1 });
  assert.equal(daily(T).score, 60 + 13 + 15);
  repo.removeLog(log.id, T);
  assert.equal(daily(T), null);
});

test('log rules: task month, key result of its goal, mark done', () => {
  assert.throws(() => repo.addLog({ taskId: task.id, minutes: 30, date: '2026-11-30' }, T), /달 안에서만/);
  assert.throws(() => repo.addLog({ taskId: task.id, minutes: 30, krId: 'other', krDelta: 1 }, T), /핵심 결과/);
  assert.throws(() => repo.addLog({ taskId: 'missing', minutes: 30 }, T), /할 일/);
  const krId = repo.snapshot().goals.find((g) => g.id === q.id).keyResults[0].id;
  repo.addLog({ taskId: task.id, minutes: 60, krId, krDelta: 1, markDone: true }, T);
  const saved = repo.snapshot().tasks.find((t) => t.id === task.id);
  assert.equal(saved.done, true);
  assert.equal(saved.doneDate, T);
  assert.equal(daily(T).score, 100);
  assert.equal(daily(T).metrics.tasksDone, 1);
});

test('a past log re-scores the following week (focus coverage)', () => {
  const q2 = repo.addGoal({ horizon: 'quarter', title: '포트폴리오', period: '2026-Q4', parentId: y1.id }, T);
  const t2 = repo.addTask({ title: '블로그 글', goalId: q2.id }, T);
  repo.addLog({ taskId: task.id, minutes: 60 }, T);
  assert.equal(daily(T).metrics.focusMet, 0);
  repo.addLog({ taskId: t2.id, minutes: 10, date: '2026-12-14' }, T);
  assert.equal(daily(T).metrics.focusMet, 1, 'today re-scored after the past log');
  assert.equal(daily('2026-12-14').score, 60 + 4);
});

test('tasks: done toggle, delete guard, carry over', () => {
  repo.setTaskDone(task.id, true, T);
  assert.equal(repo.snapshot().tasks[0].doneDate, T);
  repo.setTaskDone(task.id, false, T);
  assert.equal(repo.snapshot().tasks[0].doneDate, null);
  repo.addLog({ taskId: task.id, minutes: 10 }, T);
  assert.throws(() => repo.removeTask(task.id), /지울 수 없다/);
  const spare = repo.addTask({ title: '지울 일' }, T);
  repo.removeTask(spare.id);
  assert.equal(repo.carryOver('2027-01'), 1);
  assert.equal(repo.carryOver('2027-01'), 0, 'not twice');
  const copy = repo.snapshot().tasks.find((t) => t.month === '2027-01');
  assert.equal(copy.carriedFrom, task.id);
  assert.throws(() => repo.addTask({ title: 'x', goalId: 'nope' }, T), /목표/);
});

test('todayView assembles score, coach and alerts', () => {
  const view = repo.todayView(T);
  assert.equal(view.result.score, 0);
  assert.equal(view.monthTasks.length, 1);
  assert.equal(view.coach[0].startsWith('오늘 진척 0'), true);
  repo.addLog({ taskId: task.id, minutes: 30 }, T);
  const after = repo.todayView(T);
  assert.equal(after.result.score, daily(T).score);
  assert.equal(after.minutes.get(task.id), 30);
  assert.equal(after.streak, 1);
});

test('knowledge certs are read-only input to deadline mode', () => {
  seedCerts([{ id: 'c1', name: '정보처리기사', subject: '정처기', status: 'preparing', examDate: '2026-12-30' }]);
  repo.addLog({ taskId: task.id, minutes: 60 }, T);
  assert.equal(daily(T).metrics.examDays, 13);
  assert.equal(daily(T).metrics.focusMet, 0);
  const certTask = repo.addTask({ title: '실기 요약', goalId: q.id, certId: 'c1' }, T);
  repo.addLog({ taskId: certTask.id, minutes: 10 }, T);
  assert.equal(daily(T).metrics.focusMet, 1);
  localStorage.setItem('lifeos:knowledge:certs', '{broken');
  assert.deepEqual(repo.snapshot().certs, []);
});

test('projects: link validation, deliverables, ship date, delete unlinks tasks', () => {
  assert.throws(() => projects.addProject({ title: 'x', link: 'javascript:1' }, T), /링크/);
  const p = projects.addProject({ title: '포트폴리오 사이트', status: 'building', deliverables: [{ text: '배포' }] }, T);
  const linked = repo.addTask({ title: '디자인', projectId: p.id }, T);
  projects.toggleDeliverable(p.id, p.deliverables[0].id);
  projects.updateProject(p.id, { status: 'shipped' }, T);
  const saved = repo.snapshot().projects[0];
  assert.equal(saved.deliverables[0].done, true);
  assert.equal(saved.shippedDate, T);
  projects.removeProject(p.id);
  assert.equal(repo.snapshot().tasks.find((t) => t.id === linked.id).projectId, null);
});

test('quarter review closes every goal: done, carry (keeps key results), drop', () => {
  const q2 = repo.addGoal({ horizon: 'quarter', title: '버릴 목표', period: '2026-Q4', parentId: y1.id }, T);
  assert.throws(() => projects.saveReview({ quarter: '2026-Q4', decisions: [{ goalId: q.id, selfScore: 6, decision: 'carry' }] }, T), /전부/);
  projects.saveReview({
    quarter: '2026-Q4', lesson: '평일 아침이 낫다',
    decisions: [{ goalId: q.id, selfScore: 6, decision: 'carry' }, { goalId: q2.id, selfScore: 2, decision: 'drop' }],
  }, T);
  const goals = repo.snapshot().goals;
  assert.equal(goals.find((g) => g.id === q.id).status, 'carried');
  assert.equal(goals.find((g) => g.id === q2.id).status, 'dropped');
  const next = goals.find((g) => g.carriedFrom === q.id);
  assert.equal(next.period, '2027-Q1');
  assert.equal(next.keyResults[0].id, goals.find((g) => g.id === q.id).keyResults[0].id);
  assert.equal(projects.listReviews()[0].lesson, '평일 아침이 낫다');
});

test('backup round trip, rejection, reset', () => {
  repo.addLog({ taskId: task.id, minutes: 30 }, T);
  const backup = projects.exportCareer();
  projects.resetAll();
  assert.equal(repo.snapshot().goals.length, 0);
  assert.equal(daily(T), null);
  assert.ok(projects.importCareer(backup) >= 5);
  assert.equal(repo.snapshot().goals.length, 3);
  assert.equal(daily(T).metrics.minutes, 30);
  assert.throws(() => projects.importCareer({ format: 'lifeos-backup', data: { 'lifeos:body:sets': { items: [] } } }), /가져오지 않았다/);
  assert.equal(repo.snapshot().goals.length, 3, 'a rejected file changes nothing');
});
