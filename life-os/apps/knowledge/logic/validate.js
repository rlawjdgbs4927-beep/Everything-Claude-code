// Input validation at the app boundary. Each function returns a clean copy or throws a Korean message.

import { BOOK_STATUS, DEFAULT_DECK, DEFAULT_SUBJECT, LIMITS } from './constants.js';
import { CERT_STATUS } from './certs.js';
import { isDateKey } from './dates.js';

function intIn(value, [min, max], name) {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name}은(는) ${min}~${max} 사이 정수로 넣어라`);
  return n;
}

function text(value, max, name, { required = true, fallback = '' } = {}) {
  const t = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!t && required) throw new Error(`${name}을(를) 입력해라`);
  if (t.length > max) throw new Error(`${name}은(는) ${max}자 이내로 줄여라`);
  return t || fallback;
}

function multiline(value, max, name, { required = true } = {}) {
  const t = typeof value === 'string' ? value.trim() : '';
  if (!t && required) throw new Error(`${name}을(를) 입력해라`);
  if (t.length > max) throw new Error(`${name}은(는) ${max}자 이내로 줄여라`);
  return t;
}

function pastDate(value, today) {
  if (!isDateKey(value)) throw new Error('날짜 형식이 잘못됐다');
  if (value > today) throw new Error('미래 날짜에는 기록할 수 없다');
  return value;
}

/**
 * @param {object} input
 * @returns {{dailyGoalMin: number, newCardsPerDay: number, yearlyBooks: number}}
 */
export function cleanGoals(input) {
  return {
    dailyGoalMin: intIn(input.dailyGoalMin, LIMITS.dailyGoalMin, '하루 학습 목표(분)'),
    newCardsPerDay: intIn(input.newCardsPerDay, LIMITS.newCardsPerDay, '하루 새 카드 수'),
    yearlyBooks: intIn(input.yearlyBooks, LIMITS.yearlyBooks, '연간 독서 목표(권)'),
  };
}

/**
 * @param {{date: string, minutes: unknown, subject?: string, bookId?: string, pages?: number}} input
 * @param {string} today
 * @returns {{date: string, minutes: number, subject: string, bookId?: string, pages?: number}}
 */
export function cleanSession(input, today) {
  const out = {
    date: pastDate(input.date, today),
    minutes: intIn(input.minutes, LIMITS.sessionMin, '학습 시간(분)'),
    subject: text(input.subject, LIMITS.subject, '과목', { required: false, fallback: DEFAULT_SUBJECT }),
  };
  if (input.bookId) return { ...out, bookId: String(input.bookId), pages: Math.max(0, Number(input.pages) || 0) };
  return out;
}

/**
 * @param {{text: unknown, date: string}} input
 * @param {string} today
 * @returns {{text: string, date: string}}
 */
export function cleanTil(input, today) {
  return { text: multiline(input.text, LIMITS.til, '오늘 배운 것'), date: pastDate(input.date, today) };
}

/**
 * @param {{front: unknown, back?: unknown, deck?: unknown}} input
 * @returns {{front: string, back: string, deck: string}}
 */
export function cleanCard(input) {
  return {
    front: multiline(input.front, LIMITS.cardSide, '앞면'),
    back: multiline(input.back, LIMITS.cardSide, '뒷면', { required: false }),
    deck: text(input.deck, LIMITS.deck, '덱 이름', { required: false, fallback: DEFAULT_DECK }),
  };
}

/**
 * @param {{title: unknown, author?: unknown, totalPages: unknown, status?: string}} input
 * @returns {{title: string, author: string, totalPages: number, status: string}}
 */
export function cleanBook(input) {
  const status = BOOK_STATUS.includes(input.status) ? input.status : 'reading';
  return {
    title: text(input.title, LIMITS.title, '책 제목'),
    author: text(input.author, LIMITS.author, '저자', { required: false }),
    totalPages: intIn(input.totalPages, LIMITS.pages, '전체 페이지'),
    status,
  };
}

/**
 * @param {unknown} page
 * @param {number} totalPages
 * @returns {number}
 */
export function cleanPage(page, totalPages) {
  return intIn(page, [0, totalPages], '현재 페이지');
}

/**
 * @param {{text: unknown, page?: unknown}} input
 * @param {number} totalPages
 * @returns {{text: string, page: number|null}}
 */
export function cleanNote(input, totalPages) {
  const raw = input.page;
  const page = raw === undefined || raw === null || raw === '' ? null : intIn(raw, [1, totalPages], '페이지');
  return { text: multiline(input.text, LIMITS.note, '메모'), page };
}

function optionalDate(value, name) {
  if (value === undefined || value === null || value === '') return null;
  if (!isDateKey(value)) throw new Error(`${name} 형식이 잘못됐다`);
  return value;
}

/**
 * @param {{name: unknown, issuer?: unknown, status?: string, examDate?: unknown, acquiredDate?: unknown,
 *   expiresDate?: unknown, grade?: unknown, targetHours?: unknown}} input
 * @param {string} today
 * @returns {{name: string, subject: string, issuer: string, status: string, examDate: string|null,
 *   acquiredDate: string|null, expiresDate: string|null, grade: string, targetHours: number|null}}
 */
export function cleanCert(input, today) {
  const status = CERT_STATUS.includes(input.status) ? input.status : 'preparing';
  const name = text(input.name, LIMITS.subject, '자격증 이름');
  const acquiredDate = status === 'acquired' ? (optionalDate(input.acquiredDate, '취득일') ?? today) : null;
  if (acquiredDate && acquiredDate > today) throw new Error('취득일은 오늘 이후일 수 없다');
  const rawHours = input.targetHours;
  return {
    name,
    subject: name,
    issuer: text(input.issuer, LIMITS.author, '시행 기관', { required: false }),
    status,
    examDate: optionalDate(input.examDate, '시험일'),
    acquiredDate,
    expiresDate: optionalDate(input.expiresDate, '만료일'),
    grade: text(input.grade, LIMITS.subject, '점수·등급', { required: false }),
    targetHours: rawHours === undefined || rawHours === null || rawHours === '' ? null : intIn(rawHours, LIMITS.targetHours, '목표 공부 시간(시간)'),
  };
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Checks a backup holds only knowledge keys with the expected shapes (shared importData checks the envelope).
 * @param {unknown} backup
 * @returns {number} number of keys
 */
export function checkKnowledgeBackup(backup) {
  if (!isObject(backup) || backup.format !== 'lifeos-backup' || !isObject(backup.data)) {
    throw new Error('Life OS 백업 파일이 아니다');
  }
  const entries = Object.entries(backup.data);
  if (entries.length === 0) throw new Error('백업에 지식 데이터가 없다');
  entries.forEach(([key, value]) => {
    if (!key.startsWith('lifeos:knowledge:')) throw new Error(`지식 앱 백업이 아니다 (${key})`);
    const okShape = isObject(value) && (Array.isArray(value.items) || isObject(value.days));
    if (!okShape) throw new Error(`형식이 잘못된 항목: ${key}`);
  });
  return entries.length;
}
