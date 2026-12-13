// Number formatting and parsing for the UI (SPEC 7.3: '12,400원').

import { LIMITS } from './constants.js';

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

const WON_PER_MAN = 10_000;
const MAN_DECIMALS = 4; // 1원 = 0.0001만원

/**
 * Won → 만원 text without unit, e.g. 12400 -> '1.24', 12345678 -> '1,234.5678'.
 * Integer math only, so no float rounding errors.
 * @param {number} amount integer won
 * @param {{grouping?: boolean}} [options]
 * @returns {string}
 */
function toMan(amount, { grouping = true } = {}) {
  const won = Math.round(Math.abs(amount));
  const whole = Math.floor(won / WON_PER_MAN);
  const fraction = String(won % WON_PER_MAN).padStart(MAN_DECIMALS, '0').replace(/0+$/, '');
  const wholeText = grouping ? whole.toLocaleString('ko-KR') : String(whole);
  return `${amount < 0 && won > 0 ? '-' : ''}${wholeText}${fraction ? `.${fraction}` : ''}`;
}

/**
 * @param {number} amount integer won
 * @returns {string} e.g. '1.24만원', '30만원'
 */
export function formatWon(amount) {
  return `${toMan(amount)}만원`;
}

/**
 * @param {number} amount
 * @returns {string} '+0.5만원' / '-0.5만원'
 */
export function formatSigned(amount) {
  return `${amount > 0 ? '+' : ''}${formatWon(amount)}`;
}

/**
 * Value to prefill an amount input with (만원, no separators).
 * @param {number} amount integer won
 * @returns {string}
 */
export function toManInput(amount) {
  return toMan(amount, { grouping: false });
}

/**
 * Parses 만원 input like '1.24', '0.65' or '30만원' into integer won.
 * @param {unknown} raw
 * @param {{allowNegative?: boolean}} [options]
 * @returns {number|null} null if not a number, finer than 1원, or out of range
 */
export function parseAmount(raw, { allowNegative = false } = {}) {
  const text = String(raw ?? '').replace(/[,\s]|만원|원|만/g, '');
  const match = (allowNegative ? /^(-?)(\d*)(?:\.(\d{0,4}))?$/ : /^()(\d*)(?:\.(\d{0,4}))?$/).exec(text);
  if (!match || (!match[2] && !match[3])) return null;
  const won = Number(match[2] || '0') * WON_PER_MAN + Number((match[3] ?? '').padEnd(MAN_DECIMALS, '0'));
  const value = match[1] === '-' ? -won : won;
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
