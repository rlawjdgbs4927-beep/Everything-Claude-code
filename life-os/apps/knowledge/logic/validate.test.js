import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkKnowledgeBackup, cleanCert, cleanBook, cleanCard, cleanGoals, cleanNote, cleanPage, cleanSession, cleanTil,
} from './validate.js';

const T = '2026-12-14';

test('cleanGoals accepts numeric strings and rejects out-of-range values', () => {
  assert.deepEqual(cleanGoals({ dailyGoalMin: '120', newCardsPerDay: 20, yearlyBooks: '24' }),
    { dailyGoalMin: 120, newCardsPerDay: 20, yearlyBooks: 24 });
  assert.throws(() => cleanGoals({ dailyGoalMin: 5, newCardsPerDay: 20, yearlyBooks: 24 }), /10~960/);
  assert.throws(() => cleanGoals({ dailyGoalMin: 120, newCardsPerDay: 1.5, yearlyBooks: 24 }), /정수/);
});

test('cleanSession: defaults subject, blocks future dates and bad minutes', () => {
  assert.deepEqual(cleanSession({ date: T, minutes: '45', subject: '  영어   독해 ' }, T),
    { date: T, minutes: 45, subject: '영어 독해' });
  assert.equal(cleanSession({ date: T, minutes: 10 }, T).subject, '기타');
  assert.throws(() => cleanSession({ date: '2026-12-15', minutes: 10 }, T), /미래/);
  assert.throws(() => cleanSession({ date: T, minutes: 0 }, T), /1~720/);
  assert.throws(() => cleanSession({ date: 'x', minutes: 10 }, T), /날짜/);
  assert.equal(cleanSession({ date: T, minutes: 10, bookId: 'b', pages: 12 }, T).pages, 12);
});

test('cleanTil and cleanCard', () => {
  assert.deepEqual(cleanTil({ text: ' 클로저 ', date: T }, T), { text: '클로저', date: T });
  assert.throws(() => cleanTil({ text: '   ', date: T }, T), /입력/);
  assert.throws(() => cleanTil({ text: 'a'.repeat(301), date: T }, T), /300자/);
  assert.deepEqual(cleanCard({ front: 'Q', back: '', deck: '' }), { front: 'Q', back: '', deck: '기본' });
  assert.throws(() => cleanCard({ front: '' }), /앞면/);
});

test('cleanBook, cleanPage, cleanNote', () => {
  assert.deepEqual(cleanBook({ title: '코스모스', totalPages: '700' }),
    { title: '코스모스', author: '', totalPages: 700, status: 'reading' });
  assert.equal(cleanBook({ title: 'a', totalPages: 1, status: 'queue' }).status, 'queue');
  assert.throws(() => cleanBook({ title: 'a', totalPages: 0 }), /전체 페이지/);
  assert.equal(cleanPage('120', 700), 120);
  assert.throws(() => cleanPage(701, 700), /0~700/);
  assert.deepEqual(cleanNote({ text: '메모', page: '' }, 100), { text: '메모', page: null });
  assert.equal(cleanNote({ text: '메모', page: 5 }, 100).page, 5);
});

test('checkKnowledgeBackup only accepts knowledge keys with known shapes', () => {
  const ok = { format: 'lifeos-backup', data: { 'lifeos:knowledge:cards': { items: [] }, 'lifeos:knowledge:daily': { days: {} } } };
  assert.equal(checkKnowledgeBackup(ok), 2);
  assert.throws(() => checkKnowledgeBackup({ format: 'x', data: {} }), /백업 파일이 아니다/);
  assert.throws(() => checkKnowledgeBackup({ format: 'lifeos-backup', data: {} }), /없다/);
  assert.throws(() => checkKnowledgeBackup({ format: 'lifeos-backup', data: { 'lifeos:body:workouts': { items: [] } } }), /지식 앱/);
  assert.throws(() => checkKnowledgeBackup({ format: 'lifeos-backup', data: { 'lifeos:knowledge:cards': { items: 3 } } }), /형식/);
});

test('cleanCert: preparing keeps the exam date; acquired defaults the date to today', () => {
  const prep = cleanCert({ name: ' 정보처리기사 ', examDate: '2027-03-01', targetHours: '100' }, T);
  assert.deepEqual([prep.name, prep.subject, prep.status, prep.examDate, prep.acquiredDate, prep.targetHours],
    ['정보처리기사', '정보처리기사', 'preparing', '2027-03-01', null, 100]);
  const got = cleanCert({ name: 'TOEIC', status: 'acquired', grade: '900', expiresDate: '2028-12-15' }, T);
  assert.deepEqual([got.acquiredDate, got.grade, got.targetHours], [T, '900', null]);
  assert.throws(() => cleanCert({ name: '' }, T), /자격증 이름/);
  assert.throws(() => cleanCert({ name: 'a', examDate: '2027-02-30' }, T), /시험일/);
  assert.throws(() => cleanCert({ name: 'a', status: 'acquired', acquiredDate: '2026-12-16' }, T), /오늘 이후/);
  assert.throws(() => cleanCert({ name: 'a', targetHours: 0 }, T), /1~5000/);
});
