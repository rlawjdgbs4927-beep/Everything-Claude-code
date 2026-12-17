// Weekly report and personal bests. Weeks run Monday to Sunday.

import { PERFECT_SCORE, SCORED_APPS } from './constants.js';
import { addDays, weekStart } from './dates.js';
import { longestRun } from './titles.js';

const DAYS_PER_WEEK = 7;
const average = (values) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0);

/**
 * @param {{scores: Record<string, number>}[]} days
 * @returns {Record<string, number>} average score per app (0 with no days)
 */
export function appAverages(days) {
  return Object.fromEntries(SCORED_APPS.map(({ id }) => [id, average(days.map((d) => d.scores[id] ?? 0))]));
}

/**
 * Daily XP = daily total (SPEC 6.3).
 * @param {{total: number}[]} days
 * @returns {number}
 */
export function totalXp(days) {
  return days.reduce((sum, d) => sum + d.total, 0);
}

const inWeek = (history, start) => {
  const end = addDays(start, DAYS_PER_WEEK - 1);
  return history.filter((d) => d.date >= start && d.date <= end);
};

function appRows(days, previous) {
  const now = appAverages(days);
  const before = previous.length ? appAverages(previous) : null;
  return SCORED_APPS.map((app) => ({
    ...app,
    average: now[app.id],
    delta: before ? now[app.id] - before[app.id] : null,
    gap: ((PERFECT_SCORE - now[app.id]) * app.weight) / 100,
  }));
}

/**
 * @param {{date: string, total: number, pass: boolean, final: boolean, scores: Record<string, number>}[]} history
 * @param {string} start Monday of the week
 * @returns {null|{start: string, end: string, days: number, passDays: number, average: number, xp: number,
 *   inProgress: boolean, best: object, worst: object, previousAverage: number|null, apps: object[], focus: object|null}}
 */
export function weekReport(history, start) {
  const days = inWeek(history, start);
  if (days.length === 0) return null;
  const previous = inWeek(history, addDays(start, -DAYS_PER_WEEK));
  const apps = appRows(days, previous);
  const ranked = [...days].sort((a, b) => b.total - a.total);
  const [focus] = [...apps].sort((a, b) => b.gap - a.gap);
  return {
    start,
    end: addDays(start, DAYS_PER_WEEK - 1),
    days: days.length,
    passDays: days.filter((d) => d.pass).length,
    average: average(days.map((d) => d.total)),
    xp: totalXp(days),
    inProgress: days.some((d) => !d.final),
    best: ranked[0],
    worst: ranked.at(-1),
    previousAverage: previous.length ? average(previous.map((d) => d.total)) : null,
    apps,
    focus: focus.gap > 0 ? focus : null,
  };
}

function bestWeek(final) {
  const starts = [...new Set(final.map((d) => weekStart(d.date)))];
  const weeks = starts.map((start) => {
    const days = inWeek(final, start);
    return { start, days: days.length, average: average(days.map((d) => d.total)) };
  });
  return weeks.sort((a, b) => b.average - a.average || b.days - a.days)[0] ?? null;
}

/**
 * Records over finished days.
 * @param {{date: string, total: number, pass: boolean, final: boolean, scores: Record<string, number>}[]} history
 * @returns {{longestStreak: number, bestDay: object|null, bestWeek: object|null, judgedDays: number,
 *   passDays: number, passRate: number, perfectAppDays: number}}
 */
export function personalBests(history) {
  const final = history.filter((d) => d.final);
  const passDays = final.filter((d) => d.pass).length;
  const bestDay = [...final].sort((a, b) => b.total - a.total)[0] ?? null;
  return {
    longestStreak: longestRun(final, (d) => d.pass),
    bestDay,
    bestWeek: bestWeek(final),
    judgedDays: final.length,
    passDays,
    passRate: final.length ? Math.round((100 * passDays) / final.length) : 0,
    perfectAppDays: final.reduce((sum, d) => sum + SCORED_APPS.filter(({ id }) => d.scores[id] >= PERFECT_SCORE).length, 0),
  };
}

/**
 * Coach summary of a week (SPEC 7.3).
 * @param {NonNullable<ReturnType<typeof weekReport>>} report
 * @returns {string[]}
 */
export function reportLines(report) {
  const lines = [`통과 ${report.passDays}/${report.days}일, 평균 ${report.average}점.`];
  if (report.previousAverage === null) lines.push('지난주 기록이 없다. 이번 주가 기준이다.');
  else {
    const delta = report.average - report.previousAverage;
    lines.push(delta === 0 ? '지난주와 같다. 정체는 후퇴다.' : `지난주보다 ${delta > 0 ? '+' : ''}${delta}점.`);
  }
  if (report.focus) {
    const gap = Math.round(report.focus.gap * 10) / 10;
    lines.push(`다음 주 집중: ${report.focus.name}. 평균 ${report.focus.average}점, 하루 ${gap}점씩 놓쳤다.`);
  }
  return lines;
}
