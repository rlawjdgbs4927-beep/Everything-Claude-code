// Daily career score (SPEC 6.1-6.2). 100 = progress on this month's task (60)
// + time vs daily target (25) + focus rule (15). Pure functions.

import { COVERAGE_DAYS, WEIGHTS } from './constants.js';
import { deadlineCert } from './certs.js';
import { addDays, monthKey, quarterOf } from './dates.js';
import { formatMinutes } from '../../../shared/format.js';

/**
 * @typedef {{mode: 'deadline', met: boolean, cert: import('./certs.js').Cert, days: number}
 *   | {mode: 'coverage', met: boolean, missing: any[], noGoals: boolean}} Focus
 */

/**
 * Focus rule for one day. A preparing cert with an exam within 30 days takes over:
 * that cert must get progress today. Otherwise every active goal of the quarter must
 * have been touched in the last 7 days.
 * @param {string} date
 * @param {{certs: any[], goals: any[], tasks: any[], logs: any[]}} data
 * @returns {Focus}
 */
export function focusRule(date, { certs, goals, tasks, logs }) {
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const near = deadlineCert(certs, date);
  if (near) {
    const met = logs.some((l) => l.date === date && taskById.get(l.taskId)?.certId === near.cert.id);
    return { mode: 'deadline', met, cert: near.cert, days: near.days };
  }
  const quarterGoals = goals.filter((g) => g.horizon === 'quarter' && g.status === 'active' && g.period === quarterOf(date));
  if (quarterGoals.length === 0) return { mode: 'coverage', met: false, missing: [], noGoals: true };
  const from = addDays(date, -(COVERAGE_DAYS - 1));
  const touched = new Set(logs
    .filter((l) => l.date >= from && l.date <= date)
    .map((l) => taskById.get(l.taskId)?.goalId)
    .filter(Boolean));
  const missing = quarterGoals.filter((g) => !touched.has(g.id));
  return { mode: 'coverage', met: missing.length === 0, missing, noGoals: false };
}

/**
 * Raw facts for one date: logs that count are on a task of that date's month.
 * @param {string} date
 * @param {{tasks: any[], logs: any[]}} data
 * @returns {{logs: any[], countable: any[], minutes: number, tasksDone: number}}
 */
export function dayFacts(date, { tasks, logs }) {
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const onDate = logs.filter((l) => l.date === date);
  const countable = onDate.filter((l) => taskById.get(l.taskId)?.month === monthKey(date));
  return {
    logs: onDate,
    countable,
    minutes: countable.reduce((sum, l) => sum + l.minutes, 0),
    tasksDone: tasks.filter((t) => t.done && t.doneDate === date).length,
  };
}

/**
 * @param {{progressCount: number, minutes: number, targetMin: number, focusMet: boolean}} input
 * @returns {{score: number, parts: {progress: number, time: number, focus: number}}}
 */
export function computeScore({ progressCount, minutes, targetMin, focusMet }) {
  if (progressCount <= 0) return { score: 0, parts: { progress: 0, time: 0, focus: 0 } };
  const parts = {
    progress: WEIGHTS.progress,
    time: Math.round(WEIGHTS.time * Math.min(1, minutes / Math.max(1, targetMin))),
    focus: focusMet ? WEIGHTS.focus : 0,
  };
  return { score: parts.progress + parts.time + parts.focus, parts };
}

/**
 * What is missing today + the one thing to do now (SPEC 7.3).
 * @param {{progressCount: number, minutes: number, targetMin: number}} facts
 * @param {Focus} focus
 * @returns {string[]}
 */
export function coachLines({ progressCount, minutes, targetMin }, focus) {
  const lines = [];
  if (progressCount === 0) lines.push('오늘 진척 0. 이번 달 할 일 하나 골라 15분이라도 해라');
  else if (minutes < targetMin) lines.push(`목표까지 ${formatMinutes(targetMin - minutes)} 남았다`);
  if (focus.met) return lines;
  if (focus.mode === 'deadline') lines.push(`${focus.cert.name} D-${focus.days}. 오늘 그 공부 기록이 없다`);
  else if (focus.noGoals) lines.push('이번 분기 목표가 없다. 목표 탭에서 세워라');
  else lines.push(`이번 주 "${focus.missing[0].title}" 진척 0. 오늘 건드려라`);
  return lines;
}

/**
 * Summary for the hub, or null when the day has no logs (SPEC 6.1: no record -> no summary).
 * @param {string} date
 * @param {{settings: {dailyTargetMin: number}, certs: any[], goals: any[], tasks: any[], logs: any[]}} data
 * @returns {{score: number, metrics: Record<string, number>, note: string}|null}
 */
export function buildDailySummary(date, data) {
  const facts = dayFacts(date, data);
  if (facts.logs.length === 0) return null;
  const focus = focusRule(date, data);
  const { score } = computeScore({
    progressCount: facts.countable.length, minutes: facts.minutes,
    targetMin: data.settings.dailyTargetMin, focusMet: focus.met,
  });
  const time = formatMinutes(facts.minutes);
  const note = focus.mode === 'deadline' ? `${focus.cert.name} D-${focus.days} · ${time}` : `진척 ${facts.countable.length}건 · ${time}`;
  return {
    score,
    metrics: {
      minutes: facts.minutes, logs: facts.countable.length, tasksDone: facts.tasksDone,
      focusMet: focus.met ? 1 : 0, ...(focus.mode === 'deadline' ? { examDays: focus.days } : {}),
    },
    note,
  };
}
