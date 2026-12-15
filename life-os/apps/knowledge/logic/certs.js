// Certifications: preparing (exam date, study time toward it) and acquired (grade, expiry). Pure functions.

import { diffDays } from './dates.js';

export const CERT_STATUS = Object.freeze(['preparing', 'acquired']);
export const CERT_STATUS_LABELS = Object.freeze({ preparing: '준비 중', acquired: '취득' });
const EXPIRY_WARN_DAYS = 90;
const MIN_PER_HOUR = 60;

/**
 * @param {string|null} examDate
 * @param {string} today
 * @returns {string} 'D-23', 'D-day', '시험 지남', or '시험일 미정'
 */
export function dDayLabel(examDate, today) {
  if (!examDate) return '시험일 미정';
  const days = diffDays(today, examDate);
  if (days > 0) return `D-${days}`;
  return days === 0 ? 'D-day' : '시험 지남';
}

/**
 * @param {string|null} expiresDate
 * @param {string} today
 * @returns {'none'|'ok'|'soon'|'expired'}
 */
export function expiryState(expiresDate, today) {
  if (!expiresDate) return 'none';
  const days = diffDays(today, expiresDate);
  if (days < 0) return 'expired';
  return days <= EXPIRY_WARN_DAYS ? 'soon' : 'ok';
}

/**
 * Study minutes logged under the cert's subject name (the timer/manual subject must match exactly).
 * @param {{subject: string}} cert
 * @param {{subject: string, minutes: number}[]} sessions
 * @returns {number}
 */
export function studyMinutesFor(cert, sessions) {
  return sessions.filter((s) => s.subject === cert.subject).reduce((sum, s) => sum + s.minutes, 0);
}

/**
 * @param {number} minutes
 * @param {number|null} targetHours
 * @returns {number|null} 0..1, null without a target
 */
export function targetRatio(minutes, targetHours) {
  if (!targetHours) return null;
  return Math.min(1, minutes / (targetHours * MIN_PER_HOUR));
}

/**
 * Hours a day needed from today to hit the target by the exam.
 * @param {number} minutes logged so far
 * @param {number|null} targetHours
 * @param {string|null} examDate
 * @param {string} today
 * @returns {number|null} minutes per day (rounded up), null when it cannot be computed or is already met
 */
export function minutesPerDayNeeded(minutes, targetHours, examDate, today) {
  if (!targetHours || !examDate) return null;
  const left = targetHours * MIN_PER_HOUR - minutes;
  const days = diffDays(today, examDate);
  if (left <= 0 || days <= 0) return null;
  return Math.ceil(left / days);
}

/**
 * Preparing: nearest exam first, undated last. Acquired: newest first.
 * @param {object[]} certs
 * @returns {{preparing: object[], acquired: object[]}}
 */
export function splitCerts(certs) {
  const preparing = certs.filter((c) => c.status === 'preparing')
    .sort((a, b) => (a.examDate ?? '9999').localeCompare(b.examDate ?? '9999') || a.name.localeCompare(b.name, 'ko'));
  const acquired = certs.filter((c) => c.status === 'acquired')
    .sort((a, b) => (b.acquiredDate ?? '').localeCompare(a.acquiredDate ?? ''));
  return { preparing, acquired };
}

/**
 * The preparing cert with the nearest upcoming exam (today included).
 * @param {object[]} certs
 * @param {string} today
 * @returns {object|null}
 */
export function nextExam(certs, today) {
  return splitCerts(certs).preparing.find((c) => c.examDate && c.examDate >= today) ?? null;
}
