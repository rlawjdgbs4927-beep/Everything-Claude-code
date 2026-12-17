// Career app constants. Numbers that shape scoring, warnings and input limits live here only.

export const APP_ID = 'career';
export const SCHEMA_VERSION = 1;

/** Storage collections (lifeos:career:<name>). planner reads `monthly-tasks` (title, month, done). */
export const COLLECTIONS = Object.freeze({
  settings: 'settings',
  goals: 'goals',
  tasks: 'monthly-tasks',
  logs: 'progress-logs',
  projects: 'projects',
  reviews: 'reviews',
});

/** Goal ladder, top to bottom. */
export const HORIZONS = Object.freeze(['y5', 'y3', 'y1', 'quarter']);
export const HORIZON_LABELS = Object.freeze({ y5: '5년', y3: '3년', y1: '1년', quarter: '분기' });
/** Default target year offset for new long-range goals. */
export const HORIZON_YEARS = Object.freeze({ y5: 5, y3: 3, y1: 0 });

export const GOAL_STATUS = Object.freeze(['active', 'done', 'dropped', 'carried']);
export const GOAL_STATUS_LABELS = Object.freeze({ active: '진행 중', done: '달성', dropped: '포기', carried: '다음 분기로 이월' });

export const PROJECT_STATUS = Object.freeze(['idea', 'building', 'shipped']);
export const PROJECT_STATUS_LABELS = Object.freeze({ idea: '구상', building: '만드는 중', shipped: '공개함' });

export const REVIEW_DECISIONS = Object.freeze(['done', 'carry', 'drop']);
export const REVIEW_DECISION_LABELS = Object.freeze({ done: '달성 처리', carry: '다음 분기로', drop: '버린다' });

export const DEFAULT_SETTINGS = Object.freeze({
  onboarded: false,
  vision: '',
  dailyTargetMin: 30,
  schemaVersion: SCHEMA_VERSION,
});

/** Inclusive [min, max] ranges and max text lengths for user input. */
export const LIMITS = Object.freeze({
  title: 80,
  why: 200,
  vision: 120,
  note: 200,
  unit: 10,
  link: 300,
  summary: 200,
  lesson: 400,
  deliverable: 60,
  deliverables: 12,
  keyResults: 3,
  certLinks: 5,
  dailyTargetMin: [10, 600],
  logMin: [1, 720],
  krTarget: [1, 1_000_000],
  krDelta: [-1_000_000, 1_000_000],
  selfScore: [0, 10],
  year: [2000, 2100],
});

/** Daily score (sum 100): any progress on this month's tasks, time vs target, focus rule. */
export const WEIGHTS = Object.freeze({ progress: 60, time: 25, focus: 15 });

export const QUICK_MINUTES = Object.freeze([15, 30, 60, 90]);
export const QUICK_LOG_MIN = 30;

/** No progress for this many days on an active goal / preparing cert -> stall warning. */
export const STALL_DAYS = 7;
/** A project being built and untouched this long -> stale warning. */
export const PROJECT_STALE_DAYS = 14;
/** A preparing cert with an exam this close -> deadline mode (focus = that cert). */
export const DEADLINE_DAYS = 30;
/** The quarter review opens this many days before the quarter ends. */
export const REVIEW_WINDOW_DAYS = 7;
/** Behind pace when progress trails time elapsed by more than this (0..1). */
export const PACE_SLACK = 0.1;
/** Focus rule without a near exam: every active quarter goal touched within this many days. */
export const COVERAGE_DAYS = 7;

export const KNOWLEDGE_CERTS_URL = '../knowledge/#/books';
