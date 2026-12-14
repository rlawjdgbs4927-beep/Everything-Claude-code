// Daily score (SPEC 6): time 50 + review 30 + TIL 20 = 100. Pure functions.

import { WEIGHTS } from './constants.js';
import { formatMinutes } from '../../../shared/format.js';

/**
 * Share of today's review queue that was cleared. Nothing due at all counts as fully cleared.
 * @param {number} cleared cards answered today that are no longer due
 * @param {number} left cards still due
 * @returns {number} 0..1
 */
export function reviewRatio(cleared, left) {
  const total = cleared + left;
  return total === 0 ? 1 : cleared / total;
}

/**
 * @param {{studyMin: number, goalMin: number, reviewCleared: number, dueLeft: number, tilCount: number}} m
 * @returns {{score: number, parts: {time: number, review: number, til: number}}}
 */
export function computeScore(m) {
  const timeRatio = m.goalMin > 0 ? Math.min(1, m.studyMin / m.goalMin) : 1;
  const parts = {
    time: Math.round(timeRatio * WEIGHTS.time),
    review: Math.round(reviewRatio(m.reviewCleared, m.dueLeft) * WEIGHTS.review),
    til: m.tilCount > 0 ? WEIGHTS.til : 0,
  };
  return { score: parts.time + parts.review + parts.til, parts };
}

/**
 * Coach lines: what is missing, each with one thing to do now. Empty when everything is done.
 * @param {{studyMin: number, goalMin: number, dueLeft: number, tilCount: number}} m
 * @returns {string[]}
 */
export function coachLines(m) {
  const lines = [];
  const short = m.goalMin - m.studyMin;
  if (short > 0) lines.push(`공부 ${formatMinutes(short)} 부족. 타이머 켜라`);
  if (m.dueLeft > 0) lines.push(`복습 ${m.dueLeft}장 남았다. 지금 넘겨라`);
  if (m.tilCount === 0) lines.push('오늘 배운 것 0개. 한 줄 써라');
  return lines;
}

/**
 * One-line note for the hub.
 * @param {{studyMin: number, dueLeft: number, tilCount: number}} m
 * @returns {string}
 */
export function buildNote(m) {
  const review = m.dueLeft === 0 ? '복습 완료' : `복습 ${m.dueLeft}장 남음`;
  return `공부 ${formatMinutes(m.studyMin)} · ${review} · 배운 것 ${m.tilCount}개`;
}
