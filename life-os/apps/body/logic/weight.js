// Body-weight trend: latest value, 7-day average, weekly rate vs goal.

import { GOALS } from './constants.js';
import { addDays } from './dates.js';

const AVG_DAYS = 7;
const MIN_ENTRIES_PER_WEEK = 3;

/** @typedef {{date: string, kg: number}} WeightRecord */

const round = (n, digits) => Math.round(n * 10 ** digits) / 10 ** digits;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

function between(weights, from, to) {
  return weights.filter((w) => w.date >= from && w.date <= to).map((w) => w.kg);
}

/**
 * @param {WeightRecord[]} weights
 * @param {string} date
 * @returns {number|null} latest weight on or before the date
 */
export function weightOn(weights, date) {
  const latest = weights.filter((w) => w.date <= date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return latest ? latest.kg : null;
}

/**
 * Trailing 7-day average of logged weights for each key.
 * @param {WeightRecord[]} weights
 * @param {string[]} keys
 * @returns {Array<{date: string, value: number|null}>}
 */
export function movingAverageSeries(weights, keys) {
  return keys.map((date) => {
    const window = between(weights, addDays(date, 1 - AVG_DAYS), date);
    return { date, value: window.length ? round(mean(window), 1) : null };
  });
}

/**
 * This week's average minus last week's.
 * @param {WeightRecord[]} weights
 * @param {string} today
 * @returns {{rateKg: number, ratePct: number}|null} null with fewer than 3 entries in either week
 */
export function weeklyRate(weights, today) {
  const recent = between(weights, addDays(today, 1 - AVG_DAYS), today);
  const before = between(weights, addDays(today, 1 - 2 * AVG_DAYS), addDays(today, -AVG_DAYS));
  if (recent.length < MIN_ENTRIES_PER_WEEK || before.length < MIN_ENTRIES_PER_WEEK) return null;
  const diff = mean(recent) - mean(before);
  return { rateKg: round(diff, 2), ratePct: round((diff / mean(before)) * 100, 2) };
}

const ADVICE = {
  'lean-bulk': {
    slow: '증량 느리다. 하루 밥 반 공기(약 200kcal) 더 먹어라.',
    fast: '증량 너무 빠르다. 지방 붙는다. 간식 하나 빼라.',
  },
  maintain: {
    slow: '체중이 늘고 있다. 간식 하나 빼라.',
    fast: '체중이 빠지고 있다. 한 끼 양을 늘려라.',
  },
  cut: {
    slow: '감량 느리다. 하루 200kcal 줄이거나 걷기 30분 더 해라.',
    fast: '감량 너무 빠르다. 근손실 온다. 탄수화물 조금 늘려라.',
  },
};

/**
 * @param {string} goal key of GOALS
 * @param {{rateKg: number, ratePct: number}|null} rate
 * @returns {{status: 'ok'|'slow'|'fast'|'insufficient', text: string}}
 */
export function rateAdvice(goal, rate) {
  if (!rate) return { status: 'insufficient', text: '2주 동안 주 3번 이상 재야 속도가 나온다.' };
  const range = GOALS[goal] ?? GOALS['lean-bulk'];
  const advice = ADVICE[goal] ?? ADVICE['lean-bulk'];
  // Bulk moves up, so "slow" is below the range. Cut/maintain move down (or hold),
  // so "slow" is above the range and "fast" is below it (see ADVICE texts).
  const tooLow = rate.ratePct < range.minPct;
  const tooHigh = rate.ratePct > range.maxPct;
  const goingUp = goal === 'lean-bulk' || !GOALS[goal];
  const slow = goingUp ? tooLow : tooHigh;
  const fast = goingUp ? tooHigh : tooLow;
  if (slow) return { status: 'slow', text: advice.slow };
  if (fast) return { status: 'fast', text: advice.fast };
  return { status: 'ok', text: `${range.name} 속도 정상. 그대로 가라.` };
}
