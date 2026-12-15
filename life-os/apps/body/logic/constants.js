// Body app constants: catalog, programs, defaults. Pure data, no DOM.

import { HOME_EXERCISES, HOME_PROGRAM } from './home.js';

export const APP_ID = 'body';

export const COLLECTIONS = Object.freeze({
  settings: 'settings',
  sets: 'sets',
  protein: 'protein-logs',
  weights: 'weights',
  bodyComp: 'body-comp',
  foods: 'foods',
  recovery: 'recovery',
});

export const SCHEMA_VERSION = 1;

/** Goal direction -> weekly body-weight change range in % of body weight. */
export const GOALS = Object.freeze({
  'lean-bulk': { name: '린 벌크', minPct: 0.25, maxPct: 0.5 },
  maintain: { name: '유지', minPct: -0.25, maxPct: 0.25 },
  cut: { name: '감량', minPct: -1.0, maxPct: -0.5 },
});

export const PROTEIN_PER_KG = Object.freeze({ min: 1.6, max: 2.2, default: 2.0 });

/** Score weights (SPEC 6.2 body: 운동 + 단백질 + 체중 기록). */
export const SCORE_PARTS = Object.freeze({ training: 50, protein: 30, weight: 20 });
/** Protein at 90% of the target already earns full protein points. */
export const PROTEIN_FULL_RATIO = 0.9;
/** Recovery items needed on a planned rest day for full training points. */
export const RECOVERY_NEEDED = 2;

export const RECOVERY_ITEMS = Object.freeze([
  { id: 'stretch', name: '스트레칭 10분' },
  { id: 'walk', name: '걷기 30분' },
  { id: 'foam-roll', name: '폼롤러' },
  { id: 'light-cardio', name: '가벼운 유산소 20분' },
]);

/** step = smallest sensible load jump in kg for that lift. Gym lifts are type 'barbell' (no cap). */
const GYM_EXERCISES = {
  squat: { name: '스쿼트', step: 5 },
  deadlift: { name: '데드리프트', step: 5 },
  rdl: { name: '루마니안 데드리프트', step: 5 },
  'leg-press': { name: '레그프레스', step: 10 },
  'leg-curl': { name: '레그컬', step: 2.5 },
  'calf-raise': { name: '카프 레이즈', step: 5 },
  bench: { name: '벤치프레스', step: 2.5 },
  ohp: { name: '오버헤드프레스', step: 2.5 },
  'incline-db': { name: '인클라인 덤벨프레스', step: 2 },
  'barbell-row': { name: '바벨 로우', step: 2.5 },
  'lat-pulldown': { name: '랫풀다운', step: 2.5 },
  'cable-row': { name: '시티드 케이블 로우', step: 2.5 },
  'lateral-raise': { name: '사이드 레터럴 레이즈', step: 1 },
  'face-pull': { name: '페이스 풀', step: 2.5 },
  'triceps-pushdown': { name: '트라이셉스 푸시다운', step: 2.5 },
  'barbell-curl': { name: '바벨 컬', step: 2.5 },
};

export const EXERCISES = Object.freeze({ ...GYM_EXERCISES, ...HOME_EXERCISES });

const ex = (exerciseId, sets, repMin, repMax) => Object.freeze({ exerciseId, sets, repMin, repMax });

const UPPER = [ex('bench', 4, 6, 10), ex('barbell-row', 4, 6, 10), ex('ohp', 3, 8, 12), ex('lat-pulldown', 3, 8, 12), ex('lateral-raise', 3, 12, 20)];
const LOWER = [ex('squat', 4, 5, 8), ex('rdl', 3, 8, 10), ex('leg-press', 3, 10, 15), ex('leg-curl', 3, 10, 15), ex('calf-raise', 3, 12, 20)];
const PUSH = [ex('bench', 4, 6, 10), ex('ohp', 3, 8, 12), ex('incline-db', 3, 8, 12), ex('lateral-raise', 3, 12, 20), ex('triceps-pushdown', 3, 10, 15)];
const PULL = [ex('barbell-row', 4, 6, 10), ex('lat-pulldown', 3, 8, 12), ex('cable-row', 3, 10, 12), ex('face-pull', 3, 12, 20), ex('barbell-curl', 3, 8, 12)];
const FULL_A = [ex('squat', 3, 5, 8), ex('bench', 3, 6, 10), ex('barbell-row', 3, 6, 10), ex('lateral-raise', 3, 12, 20)];
const FULL_B = [ex('deadlift', 3, 4, 6), ex('ohp', 3, 8, 12), ex('lat-pulldown', 3, 8, 12), ex('leg-curl', 3, 10, 15)];

/** Weekdays: 0 = 일요일 ... 6 = 토요일. */
export const PROGRAMS = Object.freeze({
  'upper-lower': {
    name: '상하체 분할', defaultDays: [1, 2, 4, 5],
    days: [{ id: 'upper', name: '상체', exercises: UPPER }, { id: 'lower', name: '하체', exercises: LOWER }],
  },
  ppl: {
    name: '밀기·당기기·하체', defaultDays: [1, 2, 3, 4, 5, 6],
    days: [{ id: 'push', name: '밀기', exercises: PUSH }, { id: 'pull', name: '당기기', exercises: PULL }, { id: 'legs', name: '하체', exercises: LOWER }],
  },
  home: HOME_PROGRAM,
  'full-body': {
    name: '전신', defaultDays: [1, 3, 5],
    days: [{ id: 'full-a', name: '전신 A', exercises: FULL_A }, { id: 'full-b', name: '전신 B', exercises: FULL_B }],
  },
});

/** Built-in quick-add protein foods (grams of protein per serving). */
export const DEFAULT_FOODS = Object.freeze([
  { id: 'chicken', name: '닭가슴살 100g', grams: 23 },
  { id: 'egg', name: '계란 1개', grams: 6 },
  { id: 'shake', name: '프로틴 1스쿱', grams: 24 },
  { id: 'beef', name: '소고기 100g', grams: 26 },
  { id: 'milk', name: '우유 200ml', grams: 6 },
  { id: 'tofu', name: '두부 반 모', grams: 12 },
]);

export const DEFAULT_SETTINGS = Object.freeze({
  onboarded: false,
  goal: 'lean-bulk',
  targetWeightKg: 76,
  program: 'home',
  trainingDays: HOME_PROGRAM.defaultDays,
  proteinPerKg: PROTEIN_PER_KG.default,
});

export const WEEKDAY_NAMES = Object.freeze(['일', '월', '화', '수', '목', '금', '토']);
