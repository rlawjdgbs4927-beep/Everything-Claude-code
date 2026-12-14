// 단타 금지: the user asked this app to swear at them so they never day-trade again.
// The ban itself (start date, money lost, relapse days) is owned by the money app
// (lifeos:money:trade-ban). This app only READS it (SPEC 5.2) and adds the harsh voice.
// Deliberate exception to SPEC 7.3 "비난하지 않는다", requested by the user for this topic only.
// Lines attack the habit, never the user's worth or safety.

import { formatWon } from '../../../shared/format.js';
import { diffDays, isDateKey } from './dates.js';

/** What the user said they lost before the ban (used until the money app tracks it). */
export const DEFAULT_LOSS_WON = 3_000_000;

/** Where to call when it gets out of hand (Korea, free, 24h). Same line as the money app. */
export const HELP_LINE = '1336 (한국도박문제예방치유원, 24시간 무료)';

export const CLEAN_LINES = Object.freeze([
  '단타 치지 마라, 씨발. 이미 {loss} 꼴아박았다.',
  '차트 왜 켜? {loss} 처날린 거 벌써 까먹었냐. 당장 꺼.',
  '"이번엔 다르다"? 지랄하지 마. 저번에도 그 소리 하고 {loss} 날렸다.',
  '손가락 근질거리면 폰 던지고 밖에 나가서 뛰어라, 이 새끼야.',
  '단타는 투자가 아니라 좆같은 도박이다. 네 계좌의 {loss}가 증거다.',
  '본전 찾겠다고? 그게 {loss} 날린 새끼 사고방식이다. 꺼져.',
  'MTS 여는 순간 네 돈은 남의 돈이다. 씨발, 열지 마.',
  '{loss} 다시 모으려면 몇 달을 일해야 한다. 그걸 몇 분 만에 태웠다.',
  '오늘 안 치면 그게 오늘 수익이다. 버텨, 이 새끼야.',
]);

export const RELAPSE_LINES = Object.freeze([
  '또 쳤냐? 씨발, 정신 못 차렸네. 오늘부터 다시 0일이다.',
  '{loss} 날리고 또 쳤다. 오늘 회고에 왜 쳤는지 똑바로 적어라. 핑계 말고.',
  '또 쳤다. 좆됐다고 느끼면 그게 맞다. 지금 MTS 지우고 내일 0일부터 다시 버텨라.',
]);

const TRADING_WORDS = /단타|스캘핑|레버리지|물타기|손절|코인|\bMTS\b|\bHTS\b/i;
const EPOCH = '2026-01-01';

const MENTION_LINES = Object.freeze({
  bad: '단타 적었네. 숨기지 않은 건 잘했다. 근데 씨발, 다시는 치지 마라. 돈 앱에서 "오늘 단타 쳤다" 눌러서 기록해라.',
  good: '단타로 번 건 잘한 게 아니다, 운이다. 다음 판에 다 토해낸다. 잘한 것 다시 써라.',
  fix: '"안 친다"는 말로만 하지 마라. 내일 MTS 지우는 것까지 적어라.',
});

function validBan(ban) {
  return Boolean(ban) && isDateKey(ban.since) && Number.isSafeInteger(ban.lossWon) && ban.lossWon > 0;
}

/**
 * @param {{since: string, lossWon: number, relapses?: string[]}|null} ban money app's record
 * @param {string} today
 * @returns {{tracked: boolean, cleanDays: number|null, tradedToday: boolean, lossWon: number}}
 */
export function tradeStatus(ban, today) {
  if (!validBan(ban)) return { tracked: false, cleanDays: null, tradedToday: false, lossWon: DEFAULT_LOSS_WON };
  const relapses = Array.isArray(ban.relapses) ? ban.relapses.filter(isDateKey) : [];
  const lastStart = [ban.since, ...relapses].filter((d) => d <= today).sort().at(-1) ?? ban.since;
  return {
    tracked: true,
    cleanDays: Math.max(0, diffDays(lastStart, today)),
    tradedToday: relapses.includes(today),
    lossWon: ban.lossWon,
  };
}

/**
 * @param {string} today
 * @param {{tradedToday: boolean, lossWon: number}} status
 * @returns {string} today's line (stable for the day)
 */
export function pickLine(today, status) {
  const lines = status.tradedToday ? RELAPSE_LINES : CLEAN_LINES;
  const index = Math.abs(diffDays(EPOCH, today)) % lines.length;
  return lines[index].replaceAll('{loss}', formatWon(status.lossWon));
}

/**
 * @param {unknown} text
 * @returns {boolean}
 */
export function mentionsDayTrading(text) {
  return typeof text === 'string' && TRADING_WORDS.test(text);
}

/**
 * @param {'good'|'bad'|'fix'} lineKey
 * @param {unknown} text
 * @returns {string|null} warning when a journal line talks about day-trading
 */
export function mentionWarning(lineKey, text) {
  return mentionsDayTrading(text) ? MENTION_LINES[lineKey] ?? null : null;
}
