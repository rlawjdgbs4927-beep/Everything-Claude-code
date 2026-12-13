// Shared number formatting (SPEC 7.3). Money is stored as integer won;
// every app shows it in 만원 units, e.g. 12400 -> '1.24만원'.

const WON_PER_MAN = 10_000;
const MAN_DECIMALS = 4; // 1원 = 0.0001만원
const MAX_WON = 1_000_000_000_000; // 1조원: guard against typos

/**
 * Won -> 만원 number text without unit. Integer math only (no float errors).
 * @param {number} amount integer won
 * @param {{grouping?: boolean}} [options]
 * @returns {string} 12400 -> '1.24', 12345678 -> '1,234.5678'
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
 * @returns {string} '1.24만원', '30만원', '0만원'
 */
export function formatWon(amount) {
  return `${toMan(amount)}만원`;
}

/**
 * @param {number} amount integer won
 * @returns {string} '+0.5만원' / '-0.5만원'
 */
export function formatSignedWon(amount) {
  return `${amount > 0 ? '+' : ''}${formatWon(amount)}`;
}

/**
 * Value to prefill a 만원 input with (no separators, no unit).
 * @param {number} amount integer won
 * @returns {string}
 */
export function toManInput(amount) {
  return toMan(amount, { grouping: false });
}

/**
 * Parses 만원 input ('1.24', '0.65', '30만원', '1,000') into integer won.
 * @param {unknown} raw
 * @param {{allowNegative?: boolean, max?: number}} [options]
 * @returns {number|null} null if not a number, finer than 1원, or out of range
 */
export function parseManInput(raw, { allowNegative = false, max = MAX_WON } = {}) {
  const text = String(raw ?? '').replace(/[,\s]|만원|원|만/g, '');
  const pattern = allowNegative ? /^(-?)(\d*)(?:\.(\d{0,4}))?$/ : /^()(\d*)(?:\.(\d{0,4}))?$/;
  const match = pattern.exec(text);
  if (!match || (!match[2] && !match[3])) return null;
  const won = Number(match[2] || '0') * WON_PER_MAN + Number((match[3] ?? '').padEnd(MAN_DECIMALS, '0'));
  const value = match[1] === '-' ? -won : won;
  return Number.isSafeInteger(value) && Math.abs(value) <= max ? value : null;
}

/**
 * @param {number} kg
 * @returns {string} '71.8kg'
 */
export function formatKg(kg) {
  return `${(Math.round(kg * 10) / 10).toFixed(1)}kg`;
}

/**
 * @param {number} minutes integer minutes
 * @returns {string} '1시간 25분', '40분', '2시간'
 */
export function formatMinutes(minutes) {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest}분`;
  return rest === 0 ? `${hours}시간` : `${hours}시간 ${rest}분`;
}
