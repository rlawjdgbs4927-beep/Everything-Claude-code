import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanLink, cleanText, sanitizeGoal, sanitizeLog, sanitizeProject, sanitizeReview, sanitizeSettings, sanitizeTask,
} from './validate.js';

let seq = 0;
const makeId = () => `id-${++seq}`;
const TODAY = '2026-12-17';

test('cleanText trims and collapses whitespace, rejects non-strings', () => {
  assert.equal(cleanText('  a \n b  '), 'a b');
  assert.equal(cleanText(42), '');
});

test('settings: target range and vision length', () => {
  const good = sanitizeSettings({ vision: ' 백엔드 개발자 ', dailyTargetMin: '45', onboarded: true });
  assert.deepEqual(good.value, { onboarded: true, vision: '백엔드 개발자', dailyTargetMin: 45, schemaVersion: 1 });
  assert.equal(sanitizeSettings({ dailyTargetMin: 5 }).ok, false);
  assert.equal(sanitizeSettings({ dailyTargetMin: 30, vision: 'x'.repeat(121) }).ok, false);
});

test('goal: long-range goals keep a year and drop key results', () => {
  const out = sanitizeGoal({ horizon: 'y1', title: '정보처리기사 취득', period: 2027, keyResults: [{ title: 'x', target: 1 }] }, { makeId });
  assert.equal(out.ok, true);
  assert.equal(out.value.period, '2027');
  assert.deepEqual(out.value.keyResults, []);
  assert.equal(out.value.status, 'active');
  assert.equal(out.value.closedDate, null);
});

test('goal: quarter needs a quarter key and valid key results', () => {
  const out = sanitizeGoal({
    horizon: 'quarter', title: '필기 합격', period: '2027-Q1', parentId: 'g1',
    keyResults: [{ title: '기출 회독', target: '5', unit: '회' }, { title: '' }],
  }, { makeId });
  assert.equal(out.ok, true);
  assert.equal(out.value.keyResults.length, 1);
  assert.deepEqual(out.value.keyResults[0], { id: out.value.keyResults[0].id, title: '기출 회독', target: 5, unit: '회' });
  assert.equal(sanitizeGoal({ horizon: 'quarter', title: 'a', period: '2027' }).ok, false);
  assert.equal(sanitizeGoal({ horizon: 'quarter', title: 'a', period: '2027-Q1', keyResults: [{ title: 'k', target: 0 }] }).ok, false);
  const four = Array.from({ length: 4 }, (_, i) => ({ title: `k${i}`, target: 1 }));
  assert.equal(sanitizeGoal({ horizon: 'quarter', title: 'a', period: '2027-Q1', keyResults: four }).ok, false);
});

test('goal: rejects unknown horizon, empty title and too many cert links', () => {
  assert.equal(sanitizeGoal({ horizon: 'y10', title: 'a', period: 2030 }).ok, false);
  assert.equal(sanitizeGoal({ horizon: 'y5', title: '  ', period: 2031 }).ok, false);
  const certIds = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.equal(sanitizeGoal({ horizon: 'y1', title: 'a', period: 2027, certIds }).ok, false);
  const dup = sanitizeGoal({ horizon: 'y1', title: 'a', period: 2027, certIds: ['a', 'a', 7] });
  assert.deepEqual(dup.value.certIds, ['a']);
});

test('goal: closed status keeps a valid closed date', () => {
  const out = sanitizeGoal({ horizon: 'y3', title: 'a', period: 2029, status: 'done', closedDate: TODAY });
  assert.equal(out.value.closedDate, TODAY);
});

test('task: month, title and done date', () => {
  const out = sanitizeTask({ month: '2026-12', title: '기출 1회독', goalId: 'g', done: true, doneDate: TODAY });
  assert.deepEqual(out.value, {
    month: '2026-12', title: '기출 1회독', goalId: 'g', certId: null, projectId: null,
    done: true, doneDate: TODAY, carriedFrom: null,
  });
  assert.equal(sanitizeTask({ month: '2026-13', title: 'a' }).ok, false);
  assert.equal(sanitizeTask({ month: '2026-12', title: '' }).ok, false);
  assert.equal(sanitizeTask({ month: '2026-12', title: 'a', done: false, doneDate: TODAY }).value.doneDate, null);
});

test('log: no future dates, minutes in range, key result delta required', () => {
  const out = sanitizeLog({ date: TODAY, taskId: 't', minutes: '30', note: ' 1장 ' }, TODAY);
  assert.deepEqual(out.value, { date: TODAY, taskId: 't', minutes: 30, krId: null, krDelta: null, note: '1장' });
  assert.equal(sanitizeLog({ date: '2026-12-18', taskId: 't', minutes: 30 }, TODAY).ok, false);
  assert.equal(sanitizeLog({ date: TODAY, taskId: 't', minutes: 0 }, TODAY).ok, false);
  assert.equal(sanitizeLog({ date: TODAY, taskId: 't', minutes: 2.5 }, TODAY).ok, false);
  assert.equal(sanitizeLog({ date: TODAY, minutes: 10 }, TODAY).ok, false);
  assert.equal(sanitizeLog({ date: TODAY, taskId: 't', minutes: 10, krId: 'k' }, TODAY).ok, false);
  assert.equal(sanitizeLog({ date: TODAY, taskId: 't', minutes: 10, krId: 'k', krDelta: '1.5' }, TODAY).value.krDelta, 1.5);
});

test('cleanLink allows only http(s)', () => {
  assert.equal(cleanLink(''), '');
  assert.equal(cleanLink('https://github.com/me'), 'https://github.com/me');
  assert.equal(cleanLink('javascript:alert(1)'), null);
  assert.equal(cleanLink('not a url'), null);
  assert.equal(cleanLink(`https://a.com/${'x'.repeat(300)}`), null);
});

test('project: link, deliverables, shipped date', () => {
  const out = sanitizeProject({
    title: '포트폴리오 사이트', status: 'shipped', shippedDate: TODAY, link: 'https://me.dev',
    deliverables: [{ text: '배포', done: true }, { text: ' ' }],
  }, { makeId });
  assert.equal(out.ok, true);
  assert.equal(out.value.deliverables.length, 1);
  assert.equal(out.value.deliverables[0].done, true);
  assert.equal(out.value.shippedDate, TODAY);
  assert.equal(sanitizeProject({ title: 'a', link: 'ftp://x' }).ok, false);
  assert.equal(sanitizeProject({ title: 'a', status: 'weird' }).value.status, 'idea');
  const many = Array.from({ length: 13 }, (_, i) => ({ text: `d${i}` }));
  assert.equal(sanitizeProject({ title: 'a', deliverables: many }).ok, false);
});

test('review: every decision needs a goal, score and choice', () => {
  const ok = sanitizeReview({ quarter: '2026-Q4', decisions: [{ goalId: 'g', selfScore: '7', decision: 'carry' }], lesson: '꾸준함' });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.decisions[0].selfScore, 7);
  assert.equal(sanitizeReview({ quarter: '2026-Q4', decisions: [{ goalId: 'g', selfScore: 11, decision: 'carry' }] }).ok, false);
  assert.equal(sanitizeReview({ quarter: '2026-Q4', decisions: [{ goalId: 'g', selfScore: 5, decision: 'maybe' }] }).ok, false);
  assert.equal(sanitizeReview({ quarter: '2026-Q4', decisions: [{ selfScore: 5, decision: 'drop' }] }).ok, false);
  assert.equal(sanitizeReview({ quarter: 'Q4', decisions: [] }).ok, false);
});
