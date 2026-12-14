// 단타 금지 모드: 마지막으로 단타 친 날(또는 시작한 날)부터 며칠 버텼는지, 그리고 매일 바뀌는 경고 한 줄.

import { daysBetween } from './dates.js';
import { formatWon } from './format.js';

/** Blunt lines aimed at the habit, never at hurting yourself. {loss} = money already lost. */
export const TRADE_LINES = Object.freeze([
  '단타 치지 마라. 이미 {loss} 태웠다.',
  '차트 열었냐? 당장 닫아. {loss} 벌써 잊었냐.',
  '단타로 돈 번다는 새끼들 말 믿지 마라. 네 계좌가 증거다.',
  '"한 번만 더"? 그 한 번이 {loss}였다. 꺼.',
  '손 근질거리면 폰 내려놓고 밖에 나가서 걸어라.',
  '단타는 투자가 아니라 도박이다. 도박 끊어.',
  '오늘 안 쳤으면 그게 오늘 수익이다.',
  '본전 생각나지? 그게 제일 위험한 생각이다. 쳐다보지도 마.',
  '{loss} 다시 모으는 방법은 단타가 아니라 오늘 안 쓰고 안 치는 거다.',
]);

const lastStart = (ban) => [ban.since, ...(ban.relapses ?? [])].sort().at(-1);

/**
 * @param {{since: string, relapses?: string[]}} ban
 * @param {string} today
 * @returns {number} days without day-trading
 */
export function cleanDays(ban, today) {
  return Math.max(0, daysBetween(lastStart(ban), today));
}

/**
 * @param {{since: string, relapses?: string[]}} ban
 * @param {string} today
 * @returns {number} longest run without day-trading
 */
export function longestClean(ban, today) {
  const points = [ban.since, ...[...(ban.relapses ?? [])].sort(), today];
  return points.slice(1).reduce((best, date, i) => Math.max(best, daysBetween(points[i], date)), 0);
}

/**
 * @param {string} today
 * @param {number} lossWon
 * @returns {string} today's line
 */
export function pickLine(today, lossWon) {
  const dayIndex = Math.abs(daysBetween('2026-01-01', today));
  return TRADE_LINES[dayIndex % TRADE_LINES.length].replaceAll('{loss}', formatWon(lossWon));
}
