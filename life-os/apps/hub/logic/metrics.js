// Turns each app's daily metrics (SPEC 6.1) into short display lines.
// Values come from other apps' storage, so every number is checked first.

import { formatKg, formatMinutes, formatWon } from '../../../shared/format.js';
import { isDateKey } from './dates.js';

const NOTE_MAX = 80;
const MOOD_MAX = 10;

const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const grouped = (n) => Math.round(n).toLocaleString('ko-KR');
const ratio = (label, a, b, unit = '') => (num(a) !== null && num(b) ? `${label} ${a}/${b}${unit}` : null);

const DESCRIBE = {
  body: (m) => [
    num(m.volumeKg) ? `볼륨 ${grouped(m.volumeKg)}kg` : null,
    ratio('세트', m.sets, m.plannedSets),
    ratio('단백질', m.proteinG, m.proteinTargetG, 'g'),
    num(m.weightKg) ? `체중 ${formatKg(m.weightKg)}` : null,
  ],
  knowledge: (m) => [
    num(m.studyMin) !== null && num(m.goalMin) ? `공부 ${formatMinutes(m.studyMin)} / ${formatMinutes(m.goalMin)}` : null,
    num(m.tilCount) ? `배운 것 ${m.tilCount}개` : null,
    m.dueLeft === 0 ? '복습 끝' : null,
    num(m.dueLeft) > 0 ? `복습 ${m.dueLeft}장 남음` : null,
  ],
  planner: (m) => [ratio('할 일', m.done, m.planned), ratio('MIT', m.mitDone, m.mitTotal)],
  money: (m) => [
    num(m.spentWon) !== null && num(m.budgetWon) !== null ? `지출 ${formatWon(m.spentWon)} / 예산 ${formatWon(m.budgetWon)}` : null,
    m.noSpend === 1 ? '무지출' : null,
  ],
  journal: (m) => [
    num(m.linesDone) !== null ? `회고 ${m.linesDone}/3줄` : null,
    num(m.mood) !== null ? `감정 ${m.mood}/${MOOD_MAX}` : null,
  ],
  career: (m) => [
    num(m.logs) !== null && num(m.minutes) !== null ? `진척 ${m.logs}건 · ${formatMinutes(m.minutes)}` : null,
    num(m.tasksDone) ? `할 일 완료 ${m.tasksDone}` : null,
    m.focusMet === 1 ? '집중 과제 달성' : null,
    m.focusMet === 0 ? '집중 과제 미달' : null,
    num(m.examDays) !== null ? `시험 D-${m.examDays}` : null,
  ],
};

/**
 * @param {string} appId
 * @param {unknown} metrics the `metrics` object of a daily summary
 * @returns {string[]} display lines; [] for apps without a known format
 */
export function describeMetrics(appId, metrics) {
  const describe = DESCRIBE[appId];
  if (!describe || typeof metrics !== 'object' || metrics === null) return [];
  return describe(metrics).filter(Boolean);
}

/**
 * @param {unknown} note
 * @returns {string} trimmed note, '' when it is not a string
 */
export function safeNote(note) {
  return typeof note === 'string' ? note.trim().slice(0, NOTE_MAX) : '';
}

/**
 * The newest body weight (SPEC 1: the body app is the source of the current weight).
 * @param {Record<string, {metrics?: {weightKg?: unknown}}>} bodyDays
 * @returns {{date: string, kg: number}|null}
 */
export function latestWeight(bodyDays) {
  const hit = Object.entries(bodyDays ?? {})
    .filter(([date, day]) => isDateKey(date) && num(day?.metrics?.weightKg))
    .sort(([a], [b]) => (a < b ? 1 : -1))[0];
  return hit ? { date: hit[0], kg: hit[1].metrics.weightKg } : null;
}
