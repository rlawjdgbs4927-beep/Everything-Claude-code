// Money app constants. Amounts are always integer won (SPEC 5.1).

export const APP_ID = 'money';

export const COLLECTIONS = Object.freeze({
  settings: 'settings',
  transactions: 'transactions',
  buckets: 'buckets',
  valuations: 'valuations',
  fixedCosts: 'fixed-costs',
  dayCloses: 'day-closes',
  wishlist: 'wishlist',
  tradeBan: 'trade-ban',
});

export const TX_TYPES = Object.freeze(['expense', 'income', 'transfer', 'adjust']);

export const DEFAULT_EXPENSE_CATEGORIES = Object.freeze([
  '식비', '카페·간식', '교통', '쇼핑', '생활', '문화·여가', '교육', '건강', '기타',
]);
export const INCOME_CATEGORIES = Object.freeze(['용돈', '알바', '월급', '기타']);
export const FIXED_CATEGORY = '고정비';
export const WISH_CATEGORY = '쇼핑';

export const BUCKET_KINDS = Object.freeze(['living', 'emergency', 'invest', 'saving']);
export const DEFAULT_BUCKETS = Object.freeze([
  Object.freeze({ kind: 'living', name: '생활금' }),
  Object.freeze({ kind: 'emergency', name: '비상금' }),
  Object.freeze({ kind: 'invest', name: '투자금' }),
]);

export const WISH_WAIT_OPTIONS = Object.freeze([24, 72, 168]);

export const DEFAULT_SETTINGS = Object.freeze({
  onboarded: false,
  monthlyBudget: 0,
  monthStartDay: 1,
  wishWaitHours: 24,
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
});

export const LIMITS = Object.freeze({
  maxAmount: 100_000_000_000,
  maxText: 100,
  maxName: 20,
  maxCategories: 20,
  maxStartDay: 28,
});

export const SCORE = Object.freeze({
  closePoints: 50,
  budgetPoints: 50,
  // Spending this far over the daily budget (30%) leaves 0 budget points.
  overZeroRatio: 0.3,
});
