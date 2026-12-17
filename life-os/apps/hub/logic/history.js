// Day lock-in. When a day passes the 23:59 deadline (SPEC 6.3) the hub freezes its
// per-app scores into its own ledger. Later edits inside other apps show up as
// "changed after the deadline" but never move a locked day: the record can't be gamed.

import { PASS_SCORE, SCORED_APP_IDS } from './constants.js';
import { addDays, dateRange, isDateKey } from './dates.js';
import { dayTotal, sanitizeScore, scoresFor } from './score.js';

/**
 * @param {string|null} startDate first judged day
 * @param {string} today
 * @param {Set<string>} lockedDates
 * @returns {string[]} finished days (before today) that still need a lock
 */
export function datesToLock(startDate, today, lockedDates) {
  if (!isDateKey(startDate)) return [];
  return dateRange(startDate, addDays(today, -1)).filter((date) => !lockedDates.has(date));
}

/**
 * @param {string} date
 * @param {Record<string, Record<string, {score?: unknown}>>} dailies
 * @returns {{date: string, scores: Record<string, number>, total: number, pass: boolean}}
 */
export function lockEntry(date, dailies) {
  const scores = scoresFor(dailies, date);
  const total = dayTotal(scores);
  return { date, scores, total, pass: total >= PASS_SCORE };
}

const cleanScores = (scores) => Object.fromEntries(SCORED_APP_IDS.map((id) => [id, sanitizeScore(scores?.[id])]));

/**
 * Ledger rows come from storage (or an imported backup): rebuild them from their scores.
 * @param {unknown[]} rows
 * @returns {{date: string, scores: Record<string, number>, lockedAt?: string}[]}
 */
export function sanitizeLedger(rows) {
  const seen = new Set();
  return (Array.isArray(rows) ? rows : []).flatMap((row) => {
    if (!row || !isDateKey(row.date) || typeof row.scores !== 'object' || row.scores === null) return [];
    if (seen.has(row.date)) return [];
    seen.add(row.date);
    return [{ date: row.date, scores: cleanScores(row.scores), lockedAt: row.lockedAt }];
  });
}

function liveDay(date, dailies, final) {
  const scores = scoresFor(dailies, date);
  const total = dayTotal(scores);
  return { date, scores, total, pass: total >= PASS_SCORE, final, locked: false, liveTotal: total, changed: false };
}

/**
 * Every judged day from startDate to today, oldest first. Today is live (not final).
 * @param {{ledger: unknown[], dailies: Record<string, Record<string, any>>, startDate: string|null, today: string}} input
 * @returns {{date: string, scores: Record<string, number>, total: number, pass: boolean,
 *   final: boolean, locked: boolean, liveTotal: number, changed: boolean}[]}
 */
export function buildHistory({ ledger, dailies, startDate, today }) {
  if (!isDateKey(startDate) || startDate > today) return [];
  const locked = new Map(sanitizeLedger(ledger).map((row) => [row.date, row]));
  return dateRange(startDate, today).map((date) => {
    const live = liveDay(date, dailies, date !== today);
    const row = locked.get(date);
    if (!row || date === today) return live;
    const total = dayTotal(row.scores);
    return { ...live, scores: row.scores, total, pass: total >= PASS_SCORE, locked: true, changed: total !== live.total };
  });
}

/**
 * @param {Record<string, Record<string, unknown>>} dailies
 * @returns {string|null} the oldest day any app recorded
 */
export function earliestRecord(dailies) {
  const dates = Object.values(dailies).flatMap((days) => Object.keys(days ?? {})).filter(isDateKey).sort();
  return dates[0] ?? null;
}

/**
 * @param {Record<string, Record<string, unknown>>} dailies
 * @returns {Record<string, string|null>} latest recorded day per scored app
 */
export function lastRecordDates(dailies) {
  return Object.fromEntries(SCORED_APP_IDS.map((id) => {
    const dates = Object.keys(dailies[id] ?? {}).filter(isDateKey).sort();
    return [id, dates.at(-1) ?? null];
  }));
}
