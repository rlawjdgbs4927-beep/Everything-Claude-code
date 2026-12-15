// Knowledge app constants. Numbers that shape scoring and limits live here only.

export const APP_ID = 'knowledge';
export const SCHEMA_VERSION = 1;
export const DEADLINE = '23:59';

export const DEFAULT_SETTINGS = Object.freeze({
  dailyGoalMin: 120,
  newCardsPerDay: 20,
  yearlyBooks: 24,
  onboarded: false,
  schemaVersion: SCHEMA_VERSION,
});

/** Inclusive [min, max] ranges for user input. */
export const LIMITS = Object.freeze({
  dailyGoalMin: [10, 960],
  newCardsPerDay: [0, 200],
  yearlyBooks: [1, 365],
  sessionMin: [1, 720],
  pages: [1, 20000],
  subject: 30,
  til: 300,
  cardSide: 500,
  deck: 30,
  title: 120,
  author: 60,
  note: 500,
  targetHours: [1, 5000],
});

/** Score weights (sum 100). Time vs goal, review queue cleared, at least one TIL. */
export const WEIGHTS = Object.freeze({ time: 50, review: 30, til: 20 });

export const GRADES = Object.freeze(['again', 'hard', 'good', 'easy']);
export const GRADE_LABELS = Object.freeze({ again: '다시', hard: '어려움', good: '보통', easy: '쉬움' });

export const DEFAULT_SUBJECT = '기타';
export const DEFAULT_DECK = '기본';
export const READING_SUBJECT = '독서';

/** A timer left running longer than this is probably forgotten. */
export const TIMER_WARN_MIN = 240;

export const BOOK_STATUS = Object.freeze(['reading', 'queue', 'done']);
export const BOOK_STATUS_LABELS = Object.freeze({ reading: '읽는 중', queue: '읽을 책', done: '완독' });
