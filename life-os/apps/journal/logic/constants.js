// Journal app constants. Pure data, no DOM.

export const APP_ID = 'journal';

/** Daily deadline (Asia/Seoul). A day's entry counts as on time if completed on that calendar day. */
export const DEADLINE = '23:59';

export const COLLECTIONS = Object.freeze({
  entries: 'entries',
  weekly: 'weekly',
  settings: 'settings',
  notes: 'notes',
});

export const DEFAULT_SETTINGS = Object.freeze({ minChars: 10, onboarded: false });
export const MIN_CHARS_LIMITS = Object.freeze({ min: 1, max: 100 });

export const MOOD_MIN = 1;
export const MOOD_MAX = 10;
export const MAX_TAGS = 5;
export const MAX_LINE_LENGTH = 500;

export const MOOD_TAGS = Object.freeze([
  '뿌듯', '집중', '평온', '의욕', '감사', '설렘',
  '피곤', '불안', '짜증', '무기력', '우울', '스트레스',
]);

export const LINES = Object.freeze([
  Object.freeze({ key: 'good', label: '잘한 것', placeholder: '오늘 잘한 것 하나' }),
  Object.freeze({ key: 'bad', label: '못한 것', placeholder: '오늘 못한 것 하나' }),
  Object.freeze({ key: 'fix', label: '내일 고칠 것', placeholder: '내일 바로 할 행동 하나' }),
]);

export const POINTS = Object.freeze({ line: 25, mood: 15, onTime: 10 });

export const REPEAT = Object.freeze({ threshold: 3, windowDays: 30, similarity: 0.4 });
