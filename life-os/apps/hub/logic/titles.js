// Titles (SPEC 6.3: streak 7·30·100·365, perfect-score runs per app, …).
// Titles are judged on finished days only; once earned they are stored and never taken back.

import { PASS_SCORE, PERFECT_SCORE, RED_FAIL_DAYS, SCORED_APPS } from './constants.js';
import { weekStart } from './dates.js';
import { levelInfo } from './level.js';

const DAYS_PER_WEEK = 7;
const ELITE_TOTAL = 90;

const STREAK_TIERS = [
  [3, '시동'], [7, '일주일 생존'], [14, '2주 관통'], [30, '한 달 무패'],
  [50, '반백'], [100, '백일 전사'], [200, '이백일 철인'], [365, '1년 무결점'],
];
const APP_THEMES = {
  body: '강철 신체', knowledge: '지식 탐식가', planner: '실행 기계', money: '절제의 손',
  condition: '완벽 관리', journal: '성찰가', career: '설계자',
};
const APP_TIERS = [[3, 'I'], [7, 'II'], [30, 'III']];
const PASS_DAY_TIERS = [50, 100, 365];
const LEVEL_TIERS = [5, 10, 20];

const def = (id, group, name, desc, target, key) => Object.freeze({ id, group, name, desc, target, key });

/** Every title. `key` picks the number from titleContext() that is compared with `target`. */
export const TITLES = Object.freeze([
  ...STREAK_TIERS.map(([n, name]) => def(`streak-${n}`, 'streak', name, `${n}일 연속 통과`, n, 'longestStreak')),
  ...SCORED_APPS.flatMap((app) => APP_TIERS.map(([n, tier]) =>
    def(`perfect-${app.id}-${n}`, 'app', `${APP_THEMES[app.id]} ${tier}`, `${app.name} 만점 ${n}일 연속`, n, `appRuns.${app.id}`))),
  def('elite-day', 'feat', '엘리트 데이', `하루 총점 ${ELITE_TOTAL}점 이상`, ELITE_TOTAL, 'bestTotal'),
  def('flawless-day', 'feat', '완전무결', '하루 총점 100점 (모든 앱 만점)', PERFECT_SCORE, 'bestTotal'),
  def('balanced-day', 'feat', '빈틈 없음', `모든 앱 ${PASS_SCORE}점 이상인 날`, 1, 'balancedDays'),
  def('perfect-week', 'feat', '무결한 주', '월~일 7일 전부 통과', 1, 'perfectWeeks'),
  def('comeback', 'feat', '부활', `${RED_FAIL_DAYS}일 이상 미달 뒤 바로 통과`, 1, 'comebacks'),
  ...PASS_DAY_TIERS.map((n) => def(`pass-days-${n}`, 'total', `누적 ${n}일`, `통과한 날 누적 ${n}일`, n, 'passDays')),
  ...LEVEL_TIERS.map((n) => def(`level-${n}`, 'level', `레벨 ${n}`, `레벨 ${n} 도달`, n, 'level')),
]);

/**
 * @template T
 * @param {T[]} items
 * @param {(item: T) => boolean} predicate
 * @returns {number}
 */
export function longestRun(items, predicate) {
  let run = 0;
  let best = 0;
  items.forEach((item) => {
    run = predicate(item) ? run + 1 : 0;
    best = Math.max(best, run);
  });
  return best;
}

function countPerfectWeeks(days) {
  const weeks = new Map();
  days.forEach((d) => {
    const key = weekStart(d.date);
    weeks.set(key, [...(weeks.get(key) ?? []), d]);
  });
  return [...weeks.values()].filter((week) => week.length === DAYS_PER_WEEK && week.every((d) => d.pass)).length;
}

function countComebacks(days) {
  let fails = 0;
  let comebacks = 0;
  days.forEach((d) => {
    if (d.pass && fails >= RED_FAIL_DAYS) comebacks += 1;
    fails = d.pass ? 0 : fails + 1;
  });
  return comebacks;
}

/**
 * Numbers the titles are judged on.
 * @param {{date: string, total: number, pass: boolean, scores: Record<string, number>}[]} days finished days, oldest first
 * @param {number} xp total XP
 * @returns {Record<string, any>}
 */
export function titleContext(days, xp) {
  return {
    longestStreak: longestRun(days, (d) => d.pass),
    appRuns: Object.fromEntries(SCORED_APPS.map(({ id }) => [id, longestRun(days, (d) => d.scores[id] >= PERFECT_SCORE)])),
    bestTotal: days.reduce((best, d) => Math.max(best, d.total), 0),
    balancedDays: days.filter((d) => SCORED_APPS.every(({ id }) => d.scores[id] >= PASS_SCORE)).length,
    perfectWeeks: countPerfectWeeks(days),
    comebacks: countComebacks(days),
    passDays: days.filter((d) => d.pass).length,
    level: levelInfo(xp).level,
  };
}

const pick = (ctx, key) => key.split('.').reduce((value, part) => value?.[part], ctx) ?? 0;

/**
 * @param {ReturnType<typeof titleContext>} ctx
 * @returns {(typeof TITLES[number] & {value: number, done: boolean, ratio: number})[]}
 */
export function evaluateTitles(ctx) {
  return TITLES.map((title) => {
    const value = pick(ctx, title.key);
    return { ...title, value, done: value >= title.target, ratio: Math.min(1, value / title.target) };
  });
}

/**
 * @param {{id: string, done: boolean}[]} evaluated
 * @param {{titleId: string}[]} stored titles already earned
 * @returns {{id: string, done: boolean}[]} titles earned now for the first time
 */
export function newlyEarned(evaluated, stored) {
  const have = new Set(stored.map((row) => row.titleId));
  return evaluated.filter((title) => title.done && !have.has(title.id));
}
