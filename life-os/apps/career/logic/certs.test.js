import { test } from 'node:test';
import assert from 'node:assert/strict';
import { certBadge, deadlineCert, hoursRatio, knowledgeMinutes, normalizeCerts } from './certs.js';

const TODAY = '2026-12-17';
const cert = (over) => ({ id: 'c1', name: '정보처리기사', subject: '정처기', status: 'preparing', examDate: '2027-01-10', ...over });

test('normalizeCerts keeps only well-formed knowledge records', () => {
  const out = normalizeCerts([
    cert({ examDate: 'bad', targetHours: 120 }),
    { id: 2, name: 'x', status: 'preparing' },
    { id: 'c3', name: '', status: 'acquired' },
    { id: 'c4', name: 'SQLD', status: 'unknown' },
    null,
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].examDate, null);
  assert.equal(out[0].targetHours, 120);
  assert.deepEqual(normalizeCerts('nope'), []);
});

test('certBadge', () => {
  assert.equal(certBadge(cert(), TODAY), 'D-24');
  assert.equal(certBadge(cert({ examDate: TODAY }), TODAY), 'D-day');
  assert.equal(certBadge(cert({ examDate: '2026-12-01' }), TODAY), '시험 지남');
  assert.equal(certBadge(cert({ examDate: null }), TODAY), '시험일 미정');
  assert.equal(certBadge(cert({ status: 'acquired' }), TODAY), '취득');
});

test('deadlineCert picks the nearest exam inside the window', () => {
  const certs = normalizeCerts([
    cert({ id: 'far', examDate: '2027-03-01' }),
    cert({ id: 'near', examDate: '2026-12-30' }),
    cert({ id: 'past', examDate: '2026-12-16' }),
    cert({ id: 'done', status: 'acquired', examDate: '2026-12-20' }),
  ]);
  const hit = deadlineCert(certs, TODAY);
  assert.equal(hit.cert.id, 'near');
  assert.equal(hit.days, 13);
  assert.equal(deadlineCert(certs, TODAY, 5), null);
});

test('knowledgeMinutes sums sessions by subject defensively', () => {
  const sessions = [
    { subject: '정처기', minutes: 50 }, { subject: '정처기', minutes: 'x' },
    { subject: '영어', minutes: 30 }, null, { subject: '정처기', minutes: 25 },
  ];
  assert.equal(knowledgeMinutes(normalizeCerts([cert()])[0], sessions), 75);
  assert.equal(knowledgeMinutes(normalizeCerts([cert({ subject: '' })])[0], sessions), 0);
  assert.equal(knowledgeMinutes(normalizeCerts([cert()])[0], null), 0);
});

test('hoursRatio', () => {
  assert.equal(hoursRatio(60, 2), 0.5);
  assert.equal(hoursRatio(600, 2), 1);
  assert.equal(hoursRatio(60, null), null);
});
