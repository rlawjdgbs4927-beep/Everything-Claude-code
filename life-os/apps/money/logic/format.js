// Number formatting and parsing for the UI (SPEC 7.3: '12,400원').

import { LIMITS } from './constants.js';

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/**
 * @param {number} amount integer won
 * @returns {string} e.g. '12,400원'
 */
export function formatWon(amount) {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

/**
 * @param {number} amount
 * @returns {string} '+5,000원' / '-5,000원'
 */
export function formatSigned(amount) {
  return `${amount > 0 ? '+' : ''}${formatWon(amount)}`;
}

/**
 * Parses user input like '12,400' or '7000원' into integer won.
 * @param {unknown} raw
 * @param {{allowNegative?: boolean}} [options]
 * @returns {number|null} null if not a whole number in range
 */
export function parseAmount(raw, { allowNegative = false } = {}) {
  const text = String(raw ?? '').replace(/[,\s원]/g, '');
  const pattern = allowNegative ? /^-?\d+$/ : /^\d+$/;
  if (!pattern.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && Math.abs(value) <= LIMITS.maxAmount ? value : null;
}

/**
 * @param {number} ms
 * @returns {string} '13시간 20분', '2일 2시간', '1분'
 */
export function formatRemaining(ms) {
  const totalMinutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 48) return `${Math.floor(hours / 24)}일 ${hours % 24}시간`;
  if (hours === 0) return `${minutes}분`;
  return `${hours}시간 ${minutes}분`;
}

/**
 * @param {number} ratio 0.123 -> '12.3%'
 * @returns {string}
 */
export function formatPercent(ratio) {
  const value = Math.round(ratio * 1000) / 10;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

export { HOUR_MS };
