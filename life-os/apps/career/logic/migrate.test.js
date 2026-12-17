import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateGoal, migrateSettings } from './migrate.js';
import { validateCareerBackup } from './backup.js';

test('migrateSettings fills defaults and keeps valid fields', () => {
  assert.deepEqual(migrateSettings(undefined), { onboarded: false, vision: '', dailyTargetMin: 30, schemaVersion: 1 });
  assert.deepEqual(migrateSettings({ onboarded: true, vision: '개발자', dailyTargetMin: 'oops', extra: 1 }), {
    onboarded: true, vision: '개발자', dailyTargetMin: 30, schemaVersion: 1,
  });
});

test('migrateGoal adds missing v1 fields without dropping data', () => {
  const out = migrateGoal({ id: 'g', title: 'a', keyResults: 'broken' });
  assert.deepEqual(out.keyResults, []);
  assert.deepEqual(out.certIds, []);
  assert.equal(out.title, 'a');
  assert.equal(out.why, '');
});

const wrap = (data) => ({ format: 'lifeos-backup', schemaVersion: 1, data });
const item = (fields) => ({ id: 'x', date: '2026-12-17', createdAt: '', updatedAt: '', ...fields });

test('validateCareerBackup accepts a clean career backup', () => {
  const out = validateCareerBackup(wrap({
    'lifeos:career:settings': { items: [item({ onboarded: true, vision: 'v', dailyTargetMin: 30 })] },
    'lifeos:career:goals': { items: [item({ horizon: 'y1', title: 'a', period: '2027' })] },
    'lifeos:career:monthly-tasks': { items: [item({ month: '2026-12', title: 't' })] },
    'lifeos:career:progress-logs': { items: [item({ taskId: 't', minutes: 30 })] },
    'lifeos:career:daily': { days: { '2026-12-17': { score: 80 } } },
  }));
  assert.deepEqual(out, { ok: true, errors: [], count: 5 });
});

test('validateCareerBackup rejects foreign keys, unknown collections and bad records', () => {
  assert.equal(validateCareerBackup({ format: 'x' }).ok, false);
  assert.equal(validateCareerBackup(wrap({})).ok, false);
  assert.match(validateCareerBackup(wrap({ 'lifeos:body:sets': { items: [] } })).errors[0], /진로 앱 데이터가 아니다/);
  assert.match(validateCareerBackup(wrap({ 'lifeos:career:hack': { items: [] } })).errors[0], /모르는 항목/);
  assert.match(validateCareerBackup(wrap({ 'lifeos:career:goals': { items: [item({ horizon: 'y1', title: '' })] } })).errors[0], /goals 1번/);
  assert.match(validateCareerBackup(wrap({ 'lifeos:career:goals': { items: [{ title: 'a' }] } })).errors[0], /id·날짜/);
  assert.match(validateCareerBackup(wrap({ 'lifeos:career:goals': 'x' })).errors[0], /목록 형식/);
  assert.match(validateCareerBackup(wrap({ 'lifeos:career:daily': { days: { bad: {} } } })).errors[0], /daily/);
});
