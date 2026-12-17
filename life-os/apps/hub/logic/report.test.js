import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appAverages, personalBests, reportLines, totalXp, weekReport } from './report.js';

const ALL = ['body', 'knowledge', 'planner', 'money', 'condition', 'journal', 'career'];
const scoresOf = (value, extra = {}) => ({ ...Object.fromEntries(ALL.map((id) => [id, value])), ...extra });
const day = (date, total, extra = {}, final = true) => ({ date, total, pass: total >= 70, final, scores: scoresOf(total, extra) });

test('appAverages averages each app over the days', () => {
  const avg = appAverages([day('a', 80, { body: 100 }), day('b', 60, { body: 50 })]);
  assert.equal(avg.body, 75);
  assert.equal(avg.knowledge, 70);
  assert.equal(appAverages([]).body, 0);
});

test('weekReport summarises a Monday-Sunday week against the week before', () => {
  const history = [
    day('2026-12-07', 50, { body: 20 }), day('2026-12-08', 60, { body: 20 }),
    day('2026-12-14', 80, { body: 40 }), day('2026-12-15', 90, { body: 60 }), day('2026-12-16', 40, { body: 50 }),
    day('2026-12-17', 30, {}, false),
  ];
  const report = weekReport(history, '2026-12-14');
  assert.equal(report.start, '2026-12-14');
  assert.equal(report.end, '2026-12-20');
  assert.equal(report.days, 4);
  assert.equal(report.passDays, 2);
  assert.equal(report.average, 60);
  assert.equal(report.xp, 240);
  assert.equal(report.inProgress, true);
  assert.equal(report.best.date, '2026-12-15');
  assert.equal(report.worst.date, '2026-12-17');
  assert.equal(report.previousAverage, 55);
  assert.equal(report.apps.find((a) => a.id === 'body').delta, 25); // (40+60+50+30)/4 - 20
  assert.equal(report.focus.id, 'body');
});

test('weekReport without days and without a previous week', () => {
  assert.equal(weekReport([], '2026-12-14'), null);
  const report = weekReport([day('2026-12-14', 100)], '2026-12-14');
  assert.equal(report.previousAverage, null);
  assert.equal(report.apps[0].delta, null);
  assert.equal(report.focus, null);
});

test('totalXp sums the daily totals (SPEC 6.3)', () => {
  assert.equal(totalXp([day('a', 80), day('b', 45)]), 125);
});

test('personalBests', () => {
  const history = [
    day('2026-12-07', 80), day('2026-12-08', 95), day('2026-12-09', 72), day('2026-12-10', 10),
    day('2026-12-11', 100), day('2026-12-12', 30, {}, false),
  ];
  const bests = personalBests(history);
  assert.equal(bests.longestStreak, 3);
  assert.equal(bests.bestDay.total, 100);
  assert.equal(bests.judgedDays, 5);
  assert.equal(bests.passDays, 4);
  assert.equal(bests.passRate, 80);
  assert.equal(bests.perfectAppDays, 7);
  assert.equal(bests.bestWeek.start, '2026-12-07');
  assert.equal(bests.bestWeek.average, 71);
  assert.deepEqual(personalBests([]).bestDay, null);
});

test('reportLines coach the week', () => {
  const history = [day('2026-12-07', 50, { body: 20 }), day('2026-12-14', 80, { body: 40 }), day('2026-12-15', 60, { body: 40 })];
  const lines = reportLines(weekReport(history, '2026-12-14'));
  assert.equal(lines[0], '통과 1/2일, 평균 70점.');
  assert.equal(lines[1], '지난주보다 +20점.');
  assert.equal(lines[2], '다음 주 집중: 몸. 평균 40점, 하루 15점씩 놓쳤다.');
  const first = reportLines(weekReport([day('2026-12-14', 100)], '2026-12-14'));
  assert.equal(first[1], '지난주 기록이 없다. 이번 주가 기준이다.');
  assert.equal(first.length, 2);
  const flat = reportLines(weekReport([day('2026-12-07', 70), day('2026-12-14', 70)], '2026-12-14'));
  assert.equal(flat[1], '지난주와 같다. 정체는 후퇴다.');
});
