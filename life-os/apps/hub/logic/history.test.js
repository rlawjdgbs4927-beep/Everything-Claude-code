import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHistory, datesToLock, earliestRecord, lastRecordDates, lockEntry, sanitizeLedger } from './history.js';

const full = { score: 100 };
const dailies = {
  body: { '2026-12-15': full, '2026-12-16': { score: 40 }, '2026-12-17': { score: 90 } },
  knowledge: { '2026-12-15': full, '2026-12-17': { score: 60 } },
  planner: { '2026-12-15': full },
  money: { '2026-12-15': full },
};

test('datesToLock lists finished days from the start date that are not locked yet', () => {
  assert.deepEqual(datesToLock('2026-12-14', '2026-12-17', new Set(['2026-12-15'])), ['2026-12-14', '2026-12-16']);
  assert.deepEqual(datesToLock('2026-12-17', '2026-12-17', new Set()), []);
  assert.deepEqual(datesToLock(null, '2026-12-17', new Set()), []);
});

test('lockEntry freezes the scores and the total of a day', () => {
  const entry = lockEntry('2026-12-15', dailies);
  assert.equal(entry.date, '2026-12-15');
  assert.equal(entry.total, 75);
  assert.equal(entry.pass, true);
  assert.equal(entry.scores.condition, 0);
});

test('sanitizeLedger drops broken rows and duplicates, keeping the first lock', () => {
  const rows = sanitizeLedger([
    { date: '2026-12-15', scores: { body: 100, knowledge: 'x' } },
    { date: '2026-12-15', scores: { body: 0 } },
    { date: 'nope', scores: {} },
    null,
    { date: '2026-12-16' },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].scores.body, 100);
  assert.equal(rows[0].scores.knowledge, 0);
});

test('buildHistory uses locked scores for finished days and live scores for today', () => {
  const ledger = [lockEntry('2026-12-15', dailies), { ...lockEntry('2026-12-16', dailies) }];
  const later = { ...dailies, body: { ...dailies.body, '2026-12-16': { score: 100 } } };
  const days = buildHistory({ ledger, dailies: later, startDate: '2026-12-15', today: '2026-12-17' });
  assert.deepEqual(days.map((d) => d.date), ['2026-12-15', '2026-12-16', '2026-12-17']);
  const [d15, d16, d17] = days;
  assert.equal(d15.locked, true);
  assert.equal(d15.changed, false);
  assert.equal(d16.total, 10);
  assert.equal(d16.liveTotal, 25);
  assert.equal(d16.changed, true);
  assert.equal(d17.final, false);
  assert.equal(d17.total, 37);
});

test('buildHistory scores an unlocked finished day live', () => {
  const days = buildHistory({ ledger: [], dailies, startDate: '2026-12-16', today: '2026-12-17' });
  assert.equal(days[0].final, true);
  assert.equal(days[0].locked, false);
  assert.equal(days[0].total, 10);
});

test('buildHistory is empty before onboarding', () => {
  assert.deepEqual(buildHistory({ ledger: [], dailies, startDate: null, today: '2026-12-17' }), []);
});

test('earliestRecord and lastRecordDates read the summaries of every app', () => {
  assert.equal(earliestRecord(dailies), '2026-12-15');
  assert.equal(earliestRecord({}), null);
  const last = lastRecordDates(dailies);
  assert.equal(last.body, '2026-12-17');
  assert.equal(last.planner, '2026-12-15');
  assert.equal(last.career, null);
});
