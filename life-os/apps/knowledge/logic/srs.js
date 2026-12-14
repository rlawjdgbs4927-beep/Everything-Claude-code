// SM-2 style spaced repetition (Anki-like 4 buttons). Pure functions, no storage.
// Card SRS fields: state ('new'|'learning'|'review'), due (date key|null), interval (days),
// ease (>= MIN_EASE), reps, lapses, firstReviewDate, lastReviewDate.

import { addDays } from './dates.js';
import { GRADES } from './constants.js';

export const INITIAL_EASE = 2.5;
export const MIN_EASE = 1.3;
const EASE_STEP = 0.15;
const LAPSE_PENALTY = 0.2;
const HARD_FACTOR = 1.2;
const EASY_BONUS = 1.3;
const FIRST_INTERVALS = Object.freeze({ hard: 1, good: 1, easy: 4 });

/** @returns {object} SRS fields for a brand-new card */
export function newCardState() {
  return {
    state: 'new', due: null, interval: 0, ease: INITIAL_EASE, reps: 0, lapses: 0,
    firstReviewDate: null, lastReviewDate: null,
  };
}

const round2 = (n) => Math.round(n * 100) / 100;

function nextReviewInterval(card, grade) {
  const prev = Math.max(1, card.interval || 1);
  const ease = card.ease || INITIAL_EASE;
  if (grade === 'hard') return Math.max(prev, Math.round(prev * HARD_FACTOR));
  if (grade === 'good') return Math.max(prev + 1, Math.round(prev * ease));
  return Math.max(prev + 2, Math.round(prev * ease * EASY_BONUS));
}

function nextEase(card, grade) {
  const ease = card.ease || INITIAL_EASE;
  if (grade === 'again') return card.state === 'review' ? Math.max(MIN_EASE, round2(ease - LAPSE_PENALTY)) : ease;
  if (grade === 'hard') return Math.max(MIN_EASE, round2(ease - EASE_STEP));
  if (grade === 'easy') return round2(ease + EASE_STEP);
  return ease;
}

/**
 * Schedules a card after one answer. "again" puts it back in today's queue.
 * @param {object} card current card (SRS fields)
 * @param {'again'|'hard'|'good'|'easy'} grade
 * @param {string} today date key
 * @returns {object} patch with the new SRS fields (the input card is not modified)
 */
export function schedule(card, grade, today) {
  if (!GRADES.includes(grade)) throw new Error(`알 수 없는 평가: ${grade}`);
  const base = {
    ease: nextEase(card, grade),
    firstReviewDate: card.firstReviewDate ?? today,
    lastReviewDate: today,
  };
  if (grade === 'again') {
    return {
      ...base, state: 'learning', interval: 0, due: today, reps: card.reps ?? 0,
      lapses: (card.lapses ?? 0) + (card.state === 'review' ? 1 : 0),
    };
  }
  const interval = card.state === 'review' ? nextReviewInterval(card, grade) : FIRST_INTERVALS[grade];
  return {
    ...base, state: 'review', interval, due: addDays(today, interval),
    reps: (card.reps ?? 0) + 1, lapses: card.lapses ?? 0,
  };
}

/**
 * @param {object} card
 * @returns {{again: number, hard: number, good: number, easy: number}} next interval in days per button
 */
export function previewIntervals(card) {
  const today = '2000-01-01';
  return Object.fromEntries(GRADES.map((g) => [g, schedule(card, g, today).interval]));
}

/**
 * @param {object} card
 * @param {string} today
 * @returns {boolean} a started card whose due date has come
 */
export function isDue(card, today) {
  return card.state !== 'new' && typeof card.due === 'string' && card.due <= today;
}

/**
 * Today's study queue: every due card first (oldest due first), then new cards up to the daily limit.
 * @param {object[]} cards
 * @param {string} today
 * @param {number} newPerDay
 * @returns {{due: object[], fresh: object[], introducedToday: number, newLeftToday: number}}
 */
export function buildQueue(cards, today, newPerDay) {
  const seenToday = (c) => (c.lastReviewDate === today ? 1 : 0);
  // Unseen due cards first (oldest due first); cards failed today go to the back, earliest failure first.
  const due = cards.filter((c) => isDue(c, today)).sort((a, b) => (
    seenToday(a) - seenToday(b)
    || (seenToday(a) ? (a.updatedAt ?? '').localeCompare(b.updatedAt ?? '') : 0)
    || a.due.localeCompare(b.due)
    || a.createdAt.localeCompare(b.createdAt)));
  const introducedToday = cards.filter((c) => c.firstReviewDate === today).length;
  const newLeftToday = Math.max(0, newPerDay - introducedToday);
  const fresh = cards.filter((c) => c.state === 'new')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(0, newLeftToday);
  return { due, fresh, introducedToday, newLeftToday };
}

/**
 * @param {number} days
 * @returns {string} '지금', '3일', '2달', '1.4년'
 */
export function intervalLabel(days) {
  if (days <= 0) return '지금';
  if (days < 30) return `${days}일`;
  if (days < 365) return `${Math.round(days / 30)}달`;
  return `${(days / 365).toFixed(1)}년`;
}
