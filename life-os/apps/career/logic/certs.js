// Read-only view of the knowledge app's certificates (SPEC 2: knowledge owns them).
// Data from another app is untrusted: keep only well-formed records.

import { DEADLINE_DAYS } from './constants.js';
import { diffDays, isDateKey } from './dates.js';

const STATUSES = ['preparing', 'acquired'];
const MIN_PER_HOUR = 60;

const str = (v, max = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : '');
const date = (v) => (isDateKey(v) ? v : null);

/**
 * @typedef {{id: string, name: string, subject: string, issuer: string, status: 'preparing'|'acquired',
 *   examDate: string|null, acquiredDate: string|null, expiresDate: string|null, grade: string, targetHours: number|null}} Cert
 */

/**
 * @param {unknown} raw items of lifeos:knowledge:certs
 * @returns {Cert[]}
 */
export function normalizeCerts(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && str(c.name) && STATUSES.includes(c.status))
    .map((c) => ({
      id: c.id,
      name: str(c.name),
      subject: str(c.subject, 30),
      issuer: str(c.issuer),
      status: c.status,
      examDate: date(c.examDate),
      acquiredDate: date(c.acquiredDate),
      expiresDate: date(c.expiresDate),
      grade: str(c.grade, 20),
      targetHours: typeof c.targetHours === 'number' && c.targetHours > 0 ? c.targetHours : null,
    }));
}

/**
 * @param {Cert} cert
 * @param {string} today
 * @returns {string} 'D-12', 'D-day', '시험 지남', '시험일 미정', '취득'
 */
export function certBadge(cert, today) {
  if (cert.status === 'acquired') return '취득';
  if (!cert.examDate) return '시험일 미정';
  const days = diffDays(today, cert.examDate);
  if (days > 0) return `D-${days}`;
  return days === 0 ? 'D-day' : '시험 지남';
}

/**
 * The preparing cert whose exam is today or within `window` days (nearest first).
 * @param {Cert[]} certs
 * @param {string} today
 * @param {number} [window]
 * @returns {{cert: Cert, days: number}|null}
 */
export function deadlineCert(certs, today, window = DEADLINE_DAYS) {
  const near = certs
    .filter((c) => c.status === 'preparing' && c.examDate)
    .map((c) => ({ cert: c, days: diffDays(today, c.examDate) }))
    .filter(({ days }) => days >= 0 && days <= window)
    .sort((a, b) => a.days - b.days);
  return near[0] ?? null;
}

/**
 * Study minutes the knowledge app logged under the cert's subject (read-only).
 * @param {Cert} cert
 * @param {unknown} sessions items of lifeos:knowledge:sessions
 * @returns {number}
 */
export function knowledgeMinutes(cert, sessions) {
  if (!cert.subject || !Array.isArray(sessions)) return 0;
  return sessions
    .filter((s) => s && s.subject === cert.subject && Number.isFinite(s.minutes) && s.minutes > 0)
    .reduce((sum, s) => sum + s.minutes, 0);
}

/**
 * @param {number} minutes
 * @param {number|null} targetHours
 * @returns {number|null} 0..1
 */
export function hoursRatio(minutes, targetHours) {
  return targetHours ? Math.min(1, minutes / (targetHours * MIN_PER_HOUR)) : null;
}
