// Input validation at the boundary (forms and backup import). Returns {ok, value} or {ok: false, errors}.

import { BUCKET_KINDS, LIMITS, TX_TYPES, WISH_WAIT_OPTIONS } from './constants.js';
import { isDateKey } from './dates.js';

const fail = (errors) => ({ ok: false, errors });
const pass = (value) => ({ ok: true, value });
const isWon = (n) => Number.isSafeInteger(n) && n > 0 && n <= LIMITS.maxAmount;
const isWonOrZero = (n) => n === 0 || isWon(n);
const cleanText = (value, max) => String(value ?? '').trim().slice(0, max);
const isName = (value) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= LIMITS.maxName;

function txErrors(input, ctx) {
  const errors = [];
  if (!TX_TYPES.includes(input.type)) errors.push('기록 종류가 잘못됐다');
  const amountOk = input.type === 'adjust'
    ? Number.isSafeInteger(input.amount) && input.amount !== 0 && Math.abs(input.amount) <= LIMITS.maxAmount
    : isWon(input.amount);
  if (!amountOk) errors.push('금액은 1원 이상 정수로 넣어라');
  if (!isDateKey(input.date) || input.date > ctx.today) errors.push('날짜가 잘못됐다 (미래 날짜 불가)');
  if (!ctx.bucketIds.includes(input.bucketId)) errors.push('자산 칸을 골라라');
  if ((input.type === 'expense' || input.type === 'income') && !isName(input.category)) errors.push('카테고리를 골라라');
  if (input.type === 'transfer') {
    if (!ctx.bucketIds.includes(input.toBucketId) || input.toBucketId === input.bucketId) errors.push('옮길 칸을 다르게 골라라');
    if (ctx.emergencyIds.includes(input.bucketId) && !cleanText(input.reason, LIMITS.maxText)) errors.push('비상금을 꺼내는 이유를 적어라');
  }
  return errors;
}

/**
 * @param {Record<string, any>} input
 * @param {{today: string, bucketIds: string[], emergencyIds: string[]}} ctx
 * @returns {{ok: true, value: object}|{ok: false, errors: string[]}}
 */
export function sanitizeTx(input, ctx) {
  const errors = txErrors(input, ctx);
  if (errors.length) return fail(errors);
  const value = { type: input.type, amount: input.amount, date: input.date, bucketId: input.bucketId };
  if (input.type === 'expense' || input.type === 'income') value.category = input.category.trim();
  if (input.type === 'expense') value.need = input.need !== false;
  if (input.type === 'transfer') value.toBucketId = input.toBucketId;
  const memo = cleanText(input.memo, LIMITS.maxText);
  const reason = cleanText(input.reason, LIMITS.maxText);
  if (memo || input.memo !== undefined) value.memo = memo;
  if (reason) value.reason = reason;
  if (input.fixedId) {
    value.fixedId = String(input.fixedId);
    if (isDateKey(input.fixedDue)) value.fixedDue = input.fixedDue;
  }
  if (input.wishId) value.wishId = String(input.wishId);
  return pass(value);
}

/**
 * @param {Record<string, any>} input
 * @returns {{ok: true, value: object}|{ok: false, errors: string[]}}
 */
export function sanitizeSettings(input) {
  const errors = [];
  if (!isWonOrZero(input.monthlyBudget)) errors.push('월 예산은 0원 이상 정수');
  if (!Number.isInteger(input.monthStartDay) || input.monthStartDay < 1 || input.monthStartDay > LIMITS.maxStartDay) {
    errors.push('월 시작일은 1~28일');
  }
  if (!WISH_WAIT_OPTIONS.includes(input.wishWaitHours)) errors.push('위시 대기 시간이 잘못됐다');
  const categories = Array.isArray(input.expenseCategories)
    ? [...new Set(input.expenseCategories.map((c) => cleanText(c, LIMITS.maxName)).filter(Boolean))]
    : [];
  if (categories.length === 0 || categories.length > LIMITS.maxCategories) errors.push('지출 카테고리는 1~20개');
  if (errors.length) return fail(errors);
  return pass({
    monthlyBudget: input.monthlyBudget,
    monthStartDay: input.monthStartDay,
    wishWaitHours: input.wishWaitHours,
    expenseCategories: categories,
  });
}

/**
 * @param {Record<string, any>} input
 * @returns {{ok: true, value: object}|{ok: false, errors: string[]}}
 */
export function sanitizeFixed(input) {
  const errors = [];
  if (!isName(input.name)) errors.push('이름을 1~20자로 넣어라');
  if (!isWon(input.amount)) errors.push('금액은 1원 이상 정수');
  if (!['monthly', 'yearly', 'once'].includes(input.cycle)) errors.push('주기는 매월·매년·한 번');
  if (input.cycle === 'once') {
    if (!isDateKey(input.onDate)) errors.push('나가는 날짜를 골라라');
  } else if (!Number.isInteger(input.day) || input.day < 1 || input.day > 31) {
    errors.push('결제일은 1~31일');
  }
  if (input.cycle === 'yearly' && (!Number.isInteger(input.month) || input.month < 1 || input.month > 12)) {
    errors.push('결제 월은 1~12월');
  }
  if (errors.length) return fail(errors);
  const base = { name: input.name.trim(), amount: input.amount, cycle: input.cycle, active: input.active !== false };
  if (input.cycle === 'once') return pass({ ...base, onDate: input.onDate });
  const value = { ...base, day: input.day };
  return pass(input.cycle === 'yearly' ? { ...value, month: input.month } : value);
}

/**
 * @param {Record<string, any>} input
 * @returns {{ok: true, value: object}|{ok: false, errors: string[]}}
 */
export function sanitizeBucket(input) {
  const errors = [];
  if (!isName(input.name)) errors.push('칸 이름을 1~20자로 넣어라');
  if (!BUCKET_KINDS.includes(input.kind)) errors.push('칸 종류가 잘못됐다');
  if (!isWonOrZero(input.initial)) errors.push('시작 잔액은 0원 이상 정수');
  const target = input.target === undefined || input.target === null || input.target === 0 ? null : input.target;
  if (target !== null && !isWon(target)) errors.push('목표 금액은 1원 이상 정수');
  const deadline = input.deadline ? input.deadline : null;
  if (deadline !== null && !isDateKey(deadline)) errors.push('기한 날짜가 잘못됐다');
  if (errors.length) return fail(errors);
  return pass({ name: input.name.trim(), kind: input.kind, initial: input.initial, target, deadline });
}

/**
 * @param {Record<string, any>} input
 * @returns {{ok: true, value: object}|{ok: false, errors: string[]}}
 */
export function sanitizeWish(input) {
  const errors = [];
  if (!isName(input.name)) errors.push('물건 이름을 1~20자로 넣어라');
  if (!isWon(input.price)) errors.push('가격은 1원 이상 정수');
  return errors.length ? fail(errors) : pass({ name: input.name.trim(), price: input.price });
}

function itemErrors(key, items) {
  if (!key.endsWith(':transactions')) return [];
  const bad = items.some((tx) => !tx || !TX_TYPES.includes(tx.type) || !Number.isSafeInteger(tx.amount));
  return bad ? [`${key}: 기록 형식이 잘못됐다`] : [];
}

/**
 * Checks a backup file before import: only money keys, collections with item lists.
 * @param {any} backup
 * @returns {{ok: true, value: any}|{ok: false, errors: string[]}}
 */
export function validateMoneyBackup(backup) {
  if (!backup || backup.format !== 'lifeos-backup' || typeof backup.data !== 'object' || backup.data === null) {
    return fail(['Life OS 백업 파일이 아니다']);
  }
  const errors = Object.entries(backup.data).flatMap(([key, value]) => {
    if (!key.startsWith('lifeos:money:')) return [`돈 앱 데이터가 아니다: ${key}`];
    if (key === 'lifeos:money:daily') return value && typeof value.days === 'object' ? [] : [`${key}: 형식이 잘못됐다`];
    if (!value || !Array.isArray(value.items)) return [`${key}: 목록이 없다`];
    return itemErrors(key, value.items);
  });
  return errors.length ? fail(errors) : pass(backup);
}
