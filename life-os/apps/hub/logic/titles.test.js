import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TITLES, evaluateTitles, longestRun, newlyEarned, titleContext } from './titles.js';

const ALL = ['body', 'knowledge', 'planner', 'money', 'condition', 'journal', 'career'];
const scoresOf = (value, extra = {}) => ({ ...Object.fromEntries(ALL.map((id) => [id, value])), ...extra });
const day = (date, total, scores = scoresOf(total)) => ({ date, total, pass: total >= 70, scores });
const dates = (n, from = 1) => Array.from({ length: n }, (_, i) => `2026-12-${String(from + i).padStart(2, '0')}`);

test('title ids are unique and every title has a name, a description and a target', () => {
  const ids = TITLES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  TITLES.forEach((t) => {
    assert.ok(t.name && t.desc && t.target > 0, t.id);
  });
});

test('longestRun finds the longest stretch matching a predicate', () => {
  assert.equal(longestRun([1, 1, 0, 1, 1, 1].map((v) => ({ v })), (d) => d.v === 1), 3);
  assert.equal(longestRun([], () => true), 0);
});

test('titleContext reads streaks, perfect app runs, weeks and comebacks', () => {
  // 2026-12-07 is a Monday: a full Monday-Sunday week of passes.
  const week = dates(7, 7).map((d) => day(d, 80, scoresOf(80, { body: 100 })));
  const fails = dates(3, 14).map((d) => day(d, 20));
  const comeback = day('2026-12-17', 100);
  const ctx = titleContext([...week, ...fails, comeback], 1200);
  assert.equal(ctx.longestStreak, 7);
  assert.equal(ctx.appRuns.body, 7);
  assert.equal(ctx.appRuns.knowledge, 1);
  assert.equal(ctx.perfectWeeks, 1);
  assert.equal(ctx.comebacks, 1);
  assert.equal(ctx.passDays, 8);
  assert.equal(ctx.bestTotal, 100);
  assert.equal(ctx.balancedDays, 8);
  assert.equal(ctx.level, 1);
});

test('a broken week is not a perfect week', () => {
  const days = dates(7, 7).map((d, i) => day(d, i === 3 ? 60 : 80));
  assert.equal(titleContext(days, 0).perfectWeeks, 0);
});

test('evaluateTitles marks done titles and reports progress', () => {
  const days = dates(7, 1).map((d) => day(d, 80));
  const titles = evaluateTitles(titleContext(days, 600));
  const byId = Object.fromEntries(titles.map((t) => [t.id, t]));
  assert.equal(byId['streak-7'].done, true);
  assert.equal(byId['streak-30'].done, false);
  assert.equal(byId['streak-30'].value, 7);
  assert.ok(Math.abs(byId['streak-30'].ratio - 7 / 30) < 1e-9);
  assert.equal(byId['elite-day'].done, false);
  assert.equal(byId['level-5'].value, 1);
});

test('newlyEarned returns done titles that were not stored yet', () => {
  const evaluated = [{ id: 'a', done: true }, { id: 'b', done: true }, { id: 'c', done: false }];
  assert.deepEqual(newlyEarned(evaluated, [{ titleId: 'a' }]).map((t) => t.id), ['b']);
});
