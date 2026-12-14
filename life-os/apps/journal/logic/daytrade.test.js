import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LOSS_WON, CLEAN_LINES, tradeStatus, pickLine, mentionWarning, mentionsDayTrading,
} from './daytrade.js';

const ban = { since: '2026-12-01', lossWon: 3_000_000, relapses: ['2026-12-05'] };

test('tradeStatus without a money-app ban falls back to the 300만원 default', () => {
  assert.deepEqual(tradeStatus(null, '2026-12-14'), {
    tracked: false, cleanDays: null, tradedToday: false, lossWon: DEFAULT_LOSS_WON,
  });
});

test('tradeStatus counts days since the last relapse', () => {
  assert.deepEqual(tradeStatus(ban, '2026-12-14'), {
    tracked: true, cleanDays: 9, tradedToday: false, lossWon: 3_000_000,
  });
});

test('tradeStatus flags a relapse today and resets to 0', () => {
  const status = tradeStatus({ ...ban, relapses: ['2026-12-14'] }, '2026-12-14');
  assert.equal(status.tradedToday, true);
  assert.equal(status.cleanDays, 0);
});

test('tradeStatus tolerates malformed money data', () => {
  const status = tradeStatus({ since: 'bad', lossWon: 'x', relapses: 'y' }, '2026-12-14');
  assert.equal(status.tracked, false);
  assert.equal(status.lossWon, DEFAULT_LOSS_WON);
});

test('pickLine is stable per day, rotates daily and fills in the loss', () => {
  const status = tradeStatus(ban, '2026-12-14');
  const a = pickLine('2026-12-14', status);
  assert.equal(a, pickLine('2026-12-14', status));
  assert.notEqual(a, pickLine('2026-12-15', status));
  const all = CLEAN_LINES.map((_, i) => pickLine(`2026-12-${String(10 + i).padStart(2, '0')}`, status));
  assert.ok(all.some((line) => line.includes('300만원')));
  assert.ok(all.every((line) => !line.includes('{loss}')));
});

test('pickLine switches to relapse lines on a day-trade day', () => {
  const status = tradeStatus({ ...ban, relapses: ['2026-12-14'] }, '2026-12-14');
  assert.match(pickLine('2026-12-14', status), /또 쳤냐|또 쳤다/);
});

test('mentionsDayTrading catches day-trading words', () => {
  assert.equal(mentionsDayTrading('오늘 또 단타 쳤다'), true);
  assert.equal(mentionsDayTrading('코인 스캘핑하다 물림'), true);
  assert.equal(mentionsDayTrading('스쿼트 PR'), false);
});

test('mentionWarning differs for the good and bad lines', () => {
  assert.match(mentionWarning('bad', '단타 쳐서 20만원 잃음'), /숨기지 않은 건 잘했다/);
  assert.match(mentionWarning('good', '단타로 10만원 벌었다'), /운이다/);
  assert.match(mentionWarning('fix', '내일은 단타 안 친다'), /말로만/);
  assert.equal(mentionWarning('bad', '늦잠 잤다'), null);
});
