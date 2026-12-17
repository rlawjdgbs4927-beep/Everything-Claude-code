// Coach copy (SPEC 7.3: short, imperative; say what is missing + one thing to do now)
// and the 21:00 check (SPEC 6.3).

import { NOTIFY_HOUR, PASS_SCORE, PERFECT_SCORE } from './constants.js';

/**
 * @param {number} minutes minutes left before 23:59
 * @returns {string}
 */
export function deadlineText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `마감까지 ${m}분`;
  return m === 0 ? `마감까지 ${h}시간` : `마감까지 ${h}시간 ${m}분`;
}

/**
 * @param {number} total today's total so far
 * @param {number} minutesLeft
 * @returns {string}
 */
export function headline(total, minutesLeft) {
  if (total >= PERFECT_SCORE) return '만점. 오늘 완벽하다';
  if (total >= PASS_SCORE) return `통과선 넘었다. 만점까지 ${PERFECT_SCORE - total}점`;
  return `${PASS_SCORE}점까지 ${PASS_SCORE - total}점. ${deadlineText(minutesLeft)}`;
}

/**
 * @param {'none'|'yellow'|'red'} level
 * @param {number} failRun
 * @param {{name: string, average: number}|null} weakest
 * @returns {{title: string, body: string, action: string}|null}
 */
export function warningCopy(level, failRun, weakest) {
  if (level === 'none') return null;
  if (level === 'yellow') {
    return {
      title: `${failRun}일 연속 미달`,
      body: '오늘도 못 넘기면 경고 모드다.',
      action: `오늘 ${PASS_SCORE}점 넘겨서 끊어라.`,
    };
  }
  const weak = weakest ? `가장 약한 곳: ${weakest.name} 평균 ${weakest.average}점.` : '';
  return {
    title: `경고 모드 · ${failRun}일 연속 미달`,
    body: `무너지는 중이다. ${weak}`.trim(),
    action: weakest ? `지금 ${weakest.name}부터 채워라.` : `지금 하나라도 기록해라.`,
  };
}

/**
 * @param {Date} now
 * @returns {number|null} ms until 21:00 today, null when it already passed
 */
export function msUntilNotify(now) {
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), NOTIFY_HOUR, 0, 0, 0);
  const ms = at.getTime() - now.getTime();
  return ms > 0 ? ms : null;
}

/**
 * @param {{now: Date, today: string, total: number, settings: {notify: boolean, lastNotifiedDate: string|null}}} input
 * @returns {boolean} true once a day after 21:00 while today is below 70
 */
export function shouldNotify({ now, today, total, settings }) {
  return settings.notify && now.getHours() >= NOTIFY_HOUR && total < PASS_SCORE && settings.lastNotifiedDate !== today;
}
