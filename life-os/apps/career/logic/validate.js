// Input validation for every career record (SPEC 9: never trust input or backup files).
// Each sanitizer returns { ok, value, errors } and never mutates its input.

import {
  GOAL_STATUS, HORIZONS, LIMITS, PROJECT_STATUS, REVIEW_DECISIONS, SCHEMA_VERSION,
} from './constants.js';
import { isDateKey, isMonthKey, isQuarterKey } from './dates.js';

const defaultId = () => globalThis.crypto.randomUUID();

/** @typedef {{ok: boolean, value: any, errors: string[]}} Outcome */

const outcome = (value, errors) => ({ ok: errors.length === 0, value: errors.length ? null : value, errors });

/**
 * Trims and collapses whitespace. Returns '' for non-strings.
 * @param {unknown} raw
 * @returns {string}
 */
export function cleanText(raw) {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
}

const optionalId = (raw) => (typeof raw === 'string' && raw.length > 0 && raw.length <= 64 ? raw : null);

function intIn(raw, [min, max]) {
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function numberIn(raw, [min, max]) {
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
  return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}

function requiredText(raw, max, label, errors) {
  const text = cleanText(raw);
  if (!text) errors.push(`${label}을(를) 입력해라`);
  else if (text.length > max) errors.push(`${label}은(는) ${max}자 이내`);
  return text;
}

function optionalText(raw, max, label, errors) {
  const text = cleanText(raw);
  if (text.length > max) errors.push(`${label}은(는) ${max}자 이내`);
  return text;
}

/** Settings field checks: return the clean value or undefined when invalid (used by migrate). */
export const SETTINGS_FIELDS = Object.freeze({
  onboarded: (v) => (typeof v === 'boolean' ? v : undefined),
  vision: (v) => (typeof v === 'string' && cleanText(v).length <= LIMITS.vision ? cleanText(v) : undefined),
  dailyTargetMin: (v) => intIn(v, LIMITS.dailyTargetMin) ?? undefined,
});

/**
 * @param {Record<string, unknown>} input
 * @returns {Outcome}
 */
export function sanitizeSettings(input) {
  const errors = [];
  const vision = optionalText(input.vision, LIMITS.vision, '5년 비전', errors);
  const dailyTargetMin = intIn(input.dailyTargetMin, LIMITS.dailyTargetMin);
  if (dailyTargetMin === null) errors.push(`하루 목표는 ${LIMITS.dailyTargetMin[0]}~${LIMITS.dailyTargetMin[1]}분`);
  return outcome({ onboarded: input.onboarded === true, vision, dailyTargetMin, schemaVersion: SCHEMA_VERSION }, errors);
}

function sanitizeKeyResults(raw, errors, makeId) {
  const list = Array.isArray(raw) ? raw : [];
  const filled = list.filter((kr) => kr && cleanText(kr.title));
  if (filled.length > LIMITS.keyResults) errors.push(`핵심 결과는 ${LIMITS.keyResults}개까지`);
  return filled.slice(0, LIMITS.keyResults).map((kr) => {
    const target = numberIn(kr.target, LIMITS.krTarget);
    if (target === null) errors.push(`"${cleanText(kr.title)}" 목표 수치는 ${LIMITS.krTarget[0]} 이상 숫자`);
    return {
      id: optionalId(kr.id) ?? makeId(),
      title: requiredText(kr.title, LIMITS.title, '핵심 결과', errors),
      target,
      unit: optionalText(kr.unit, LIMITS.unit, '단위', errors),
    };
  });
}

function sanitizePeriod(horizon, raw, errors) {
  if (horizon === 'quarter') {
    if (!isQuarterKey(raw)) errors.push('분기를 골라라');
    return raw;
  }
  const year = intIn(raw, LIMITS.year);
  if (year === null) errors.push('목표 연도를 골라라');
  return String(year);
}

/**
 * @param {Record<string, any>} input
 * @param {{makeId?: () => string}} [options]
 * @returns {Outcome}
 */
export function sanitizeGoal(input, { makeId = defaultId } = {}) {
  const errors = [];
  const horizon = HORIZONS.includes(input.horizon) ? input.horizon : null;
  if (!horizon) errors.push('목표 단계가 잘못됐다');
  const certIds = Array.isArray(input.certIds) ? [...new Set(input.certIds.map(optionalId).filter(Boolean))] : [];
  if (certIds.length > LIMITS.certLinks) errors.push(`자격증 연결은 ${LIMITS.certLinks}개까지`);
  const status = GOAL_STATUS.includes(input.status) ? input.status : 'active';
  return outcome({
    horizon,
    title: requiredText(input.title, LIMITS.title, '목표', errors),
    why: optionalText(input.why, LIMITS.why, '이유', errors),
    parentId: optionalId(input.parentId),
    period: horizon ? sanitizePeriod(horizon, input.period, errors) : null,
    keyResults: horizon === 'quarter' ? sanitizeKeyResults(input.keyResults, errors, makeId) : [],
    certIds,
    status,
    closedDate: status === 'active' ? null : (isDateKey(input.closedDate) ? input.closedDate : null),
    carriedFrom: optionalId(input.carriedFrom),
  }, errors);
}

/**
 * @param {Record<string, any>} input
 * @returns {Outcome}
 */
export function sanitizeTask(input) {
  const errors = [];
  if (!isMonthKey(input.month)) errors.push('할 일의 달이 잘못됐다');
  const done = input.done === true;
  return outcome({
    month: input.month,
    title: requiredText(input.title, LIMITS.title, '할 일', errors),
    goalId: optionalId(input.goalId),
    certId: optionalId(input.certId),
    projectId: optionalId(input.projectId),
    done,
    doneDate: done && isDateKey(input.doneDate) ? input.doneDate : null,
    carriedFrom: optionalId(input.carriedFrom),
  }, errors);
}

/**
 * @param {Record<string, any>} input
 * @param {string} today logs cannot be in the future
 * @returns {Outcome}
 */
export function sanitizeLog(input, today) {
  const errors = [];
  if (!isDateKey(input.date) || input.date > today) errors.push('날짜는 오늘이나 지난 날');
  const taskId = optionalId(input.taskId);
  if (!taskId) errors.push('어떤 할 일인지 골라라');
  const minutes = intIn(input.minutes, LIMITS.logMin);
  if (minutes === null) errors.push(`시간은 ${LIMITS.logMin[0]}~${LIMITS.logMin[1]}분`);
  const krId = optionalId(input.krId);
  const krDelta = krId ? numberIn(input.krDelta, LIMITS.krDelta) : null;
  if (krId && (krDelta === null || krDelta === 0)) errors.push('핵심 결과에 더할 수치를 넣어라');
  return outcome({
    date: input.date, taskId, minutes, krId, krDelta,
    note: optionalText(input.note, LIMITS.note, '메모', errors),
  }, errors);
}

/**
 * Accepts only http(s) links so a stored link can never run script.
 * @param {unknown} raw
 * @returns {string|null} clean URL, '' for empty, null when invalid
 */
export function cleanLink(raw) {
  const text = cleanText(raw);
  if (!text) return '';
  if (text.length > LIMITS.link) return null;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * @param {Record<string, any>} input
 * @param {{makeId?: () => string}} [options]
 * @returns {Outcome}
 */
export function sanitizeProject(input, { makeId = defaultId } = {}) {
  const errors = [];
  const link = cleanLink(input.link);
  if (link === null) errors.push('링크는 http:// 또는 https:// 주소');
  const raw = Array.isArray(input.deliverables) ? input.deliverables.filter((d) => d && cleanText(d.text)) : [];
  if (raw.length > LIMITS.deliverables) errors.push(`결과물은 ${LIMITS.deliverables}개까지`);
  const status = PROJECT_STATUS.includes(input.status) ? input.status : 'idea';
  return outcome({
    title: requiredText(input.title, LIMITS.title, '프로젝트 이름', errors),
    summary: optionalText(input.summary, LIMITS.summary, '설명', errors),
    status,
    link: link ?? '',
    goalId: optionalId(input.goalId),
    deliverables: raw.slice(0, LIMITS.deliverables).map((d) => ({
      id: optionalId(d.id) ?? makeId(),
      text: requiredText(d.text, LIMITS.deliverable, '결과물', errors),
      done: d.done === true,
    })),
    shippedDate: status === 'shipped' && isDateKey(input.shippedDate) ? input.shippedDate : null,
  }, errors);
}

/**
 * @param {Record<string, any>} input
 * @returns {Outcome}
 */
export function sanitizeReview(input) {
  const errors = [];
  if (!isQuarterKey(input.quarter)) errors.push('리뷰할 분기가 잘못됐다');
  const decisions = (Array.isArray(input.decisions) ? input.decisions : []).map((d) => {
    const selfScore = intIn(d?.selfScore, LIMITS.selfScore);
    if (selfScore === null) errors.push('자기 점수는 0~10');
    if (!REVIEW_DECISIONS.includes(d?.decision)) errors.push('목표마다 결정을 골라라');
    return { goalId: optionalId(d?.goalId), selfScore, decision: d?.decision };
  });
  if (decisions.some((d) => !d.goalId)) errors.push('목표가 빠졌다');
  return outcome({
    quarter: input.quarter, decisions,
    lesson: optionalText(input.lesson, LIMITS.lesson, '배운 점', errors),
  }, errors);
}
