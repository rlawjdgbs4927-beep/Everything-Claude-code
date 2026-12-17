import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDailySummary, coachLines, computeScore, dayFacts, focusRule } from './score.js';

const D = '2026-12-17';
const settings = { dailyTargetMin: 60 };
const goals = [
  { id: 'qa', horizon: 'quarter', status: 'active', period: '2026-Q4', title: '필기 합격' },
  { id: 'qb', horizon: 'quarter', status: 'active', period: '2026-Q4', title: '포트폴리오' },
  { id: 'old', horizon: 'quarter', status: 'active', period: '2026-Q3', title: '지난 분기' },
  { id: 'done', horizon: 'quarter', status: 'done', period: '2026-Q4', title: '끝남' },
];
const tasks = [
  { id: 'ta', month: '2026-12', goalId: 'qa', certId: 'c1', done: false },
  { id: 'tb', month: '2026-12', goalId: 'qb', certId: null, done: true, doneDate: D },
  { id: 'nov', month: '2026-11', goalId: 'qa', certId: null, done: false },
];
const log = (taskId, minutes, date = D) => ({ taskId, minutes, date, krId: null, krDelta: null });
const farCert = { id: 'c1', name: '정보처리기사', status: 'preparing', examDate: '2027-03-01' };
const nearCert = { ...farCert, examDate: '2026-12-30' };

test('computeScore: nothing without progress, then 60 + time share + focus', () => {
  assert.deepEqual(computeScore({ progressCount: 0, minutes: 90, targetMin: 60, focusMet: true }).score, 0);
  assert.deepEqual(computeScore({ progressCount: 1, minutes: 30, targetMin: 60, focusMet: false }), {
    score: 73, parts: { progress: 60, time: 13, focus: 0 },
  });
  assert.equal(computeScore({ progressCount: 2, minutes: 120, targetMin: 60, focusMet: true }).score, 100);
});

test('dayFacts counts only logs on tasks of the same month', () => {
  const facts = dayFacts(D, { tasks, logs: [log('ta', 20), log('nov', 30), log('tb', 10, '2026-12-16')] });
  assert.equal(facts.logs.length, 2);
  assert.equal(facts.countable.length, 1);
  assert.equal(facts.minutes, 20);
  assert.equal(facts.tasksDone, 1);
});

test('focusRule coverage: every active goal of the quarter touched within 7 days', () => {
  const logs = [log('ta', 20), log('tb', 20, '2026-12-11')];
  const covered = focusRule(D, { certs: [farCert], goals, tasks, logs });
  assert.equal(covered.mode, 'coverage');
  assert.equal(covered.met, true);
  const stale = focusRule(D, { certs: [], goals, tasks, logs: [log('ta', 20), log('tb', 20, '2026-12-10')] });
  assert.equal(stale.met, false);
  assert.deepEqual(stale.missing.map((g) => g.id), ['qb']);
  const none = focusRule('2027-01-02', { certs: [], goals, tasks, logs: [] });
  assert.equal(none.noGoals, true);
  assert.equal(none.met, false);
});

test('focusRule deadline: a near exam requires progress on that cert today', () => {
  const miss = focusRule(D, { certs: [nearCert], goals, tasks, logs: [log('tb', 30)] });
  assert.equal(miss.mode, 'deadline');
  assert.equal(miss.days, 13);
  assert.equal(miss.met, false);
  assert.equal(focusRule(D, { certs: [nearCert], goals, tasks, logs: [log('ta', 30)] }).met, true);
});

test('coachLines name the gap and one action', () => {
  const focusMiss = { mode: 'coverage', met: false, missing: [goals[1]], noGoals: false };
  assert.deepEqual(coachLines({ progressCount: 0, minutes: 0, targetMin: 60 }, focusMiss), [
    '오늘 진척 0. 이번 달 할 일 하나 골라 15분이라도 해라', '이번 주 "포트폴리오" 진척 0. 오늘 건드려라',
  ]);
  assert.deepEqual(coachLines({ progressCount: 1, minutes: 35, targetMin: 60 }, { met: true }), ['목표까지 25분 남았다']);
  assert.deepEqual(coachLines({ progressCount: 1, minutes: 60, targetMin: 60 }, { mode: 'deadline', met: false, cert: nearCert, days: 3 }),
    ['정보처리기사 D-3. 오늘 그 공부 기록이 없다']);
  assert.deepEqual(coachLines({ progressCount: 1, minutes: 60, targetMin: 60 }, { mode: 'coverage', met: false, noGoals: true, missing: [] }),
    ['이번 분기 목표가 없다. 목표 탭에서 세워라']);
});

test('buildDailySummary: null without logs, else score + metrics + note', () => {
  const base = { settings, certs: [], goals, tasks };
  assert.equal(buildDailySummary(D, { ...base, logs: [] }), null);
  const s = buildDailySummary(D, { ...base, logs: [log('ta', 30), log('tb', 30)] });
  assert.equal(s.score, 100);
  assert.deepEqual(s.metrics, { minutes: 60, logs: 2, tasksDone: 1, focusMet: 1 });
  assert.equal(s.note, '진척 2건 · 1시간');
  const deadline = buildDailySummary(D, { ...base, certs: [nearCert], logs: [log('tb', 30)] });
  assert.equal(deadline.score, 73);
  assert.equal(deadline.metrics.examDays, 13);
  assert.equal(deadline.note, '정보처리기사 D-13 · 30분');
  const lastMonthOnly = buildDailySummary(D, { ...base, logs: [log('nov', 30)] });
  assert.equal(lastMonthOnly.score, 0, 'a log exists, so the day is written, but it does not count');
});
