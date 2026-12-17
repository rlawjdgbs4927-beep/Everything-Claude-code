// Certificates are owned by the knowledge app (SPEC 2). The hub only reads them.

import { diffDays, isDateKey } from './dates.js';

const NAME_MAX = 40;

/**
 * The nearest exam of a certificate still being prepared.
 * @param {unknown[]} certs readItems('knowledge', 'certs')
 * @param {string} today
 * @returns {{name: string, examDate: string, dDay: number}|null}
 */
export function upcomingExam(certs, today) {
  const exams = (Array.isArray(certs) ? certs : [])
    .filter((c) => c && c.status === 'preparing' && typeof c.name === 'string' && isDateKey(c.examDate) && c.examDate >= today)
    .sort((a, b) => (a.examDate < b.examDate ? -1 : 1));
  const [next] = exams;
  return next ? { name: next.name.slice(0, NAME_MAX), examDate: next.examDate, dDay: diffDays(today, next.examDate) } : null;
}

/**
 * @param {number} dDay days until the exam
 * @returns {string} 'D-12' / 'D-DAY'
 */
export function dDayText(dDay) {
  return dDay === 0 ? 'D-DAY' : `D-${dDay}`;
}
