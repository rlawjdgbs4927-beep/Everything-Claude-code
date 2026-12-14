// Quick record form: 지출 / 수입 / 옮기기. An expense is 3 taps: amount → category → 필요/욕구 저장.

import { InputError } from '../logic/errors.js';
import { INCOME_CATEGORIES } from '../logic/constants.js';
import { parseAmount } from '../logic/format.js';
import { addTx, livingBucket, loadBuckets, loadTradeBan } from '../data/repo.js';
import { amountInput, chipGroup, guard, h, selectField, showMessage } from './dom.js';

const MODES = [
  { id: 'expense', label: '지출' },
  { id: 'income', label: '수입' },
  { id: 'transfer', label: '칸 옮기기' },
];

const bucketOptions = (buckets) => buckets.map((b) => ({ value: b.id, label: b.name }));

function readAmount(input) {
  const amount = parseAmount(input.value);
  if (!amount) throw new InputError('금액부터 넣어라');
  return amount;
}

function dateField(today) {
  const input = h('input', { type: 'date', id: 'entry-date', value: today, max: today });
  const box = h('details', { class: 'date-more' }, h('summary', { text: '다른 날짜에 기록' }), h('label', { for: 'entry-date', text: '날짜' }), input);
  return { box, get: () => input.value || today };
}

function memoField() {
  const input = h('input', { type: 'text', id: 'entry-memo', maxlength: 100, placeholder: '메모 (선택)', class: 'text-input' });
  return { el: h('div', { class: 'field' }, h('label', { for: 'entry-memo', class: 'visually-hidden', text: '메모' }), input), input };
}

function saved(ctx, text) {
  showMessage(text, 'success');
  ctx.refresh();
}

function expenseBody(ctx, amount, date) {
  const category = chipGroup('카테고리', ctx.settings.expenseCategories);
  const memo = memoField();
  const save = (need) => guard(() => {
    const value = readAmount(amount);
    if (!category.get()) throw new InputError('카테고리를 골라라');
    addTx({ type: 'expense', amount: value, category: category.get(), need, memo: memo.input.value, bucketId: livingBucket().id, date: date.get() }, ctx.today);
    saved(ctx, need ? '지출 기록했다' : '욕구 지출 기록했다. 다음엔 위시리스트에 먼저 올려라');
  });
  return [category.el, memo.el, h('div', { class: 'save-row' },
    h('button', { type: 'button', class: 'primary', onclick: save(true), text: '필요로 저장' }),
    h('button', { type: 'button', class: 'primary want', onclick: save(false), text: '욕구로 저장' }))];
}

function incomeBody(ctx, amount, date) {
  const category = chipGroup('수입 종류', [...INCOME_CATEGORIES]);
  const buckets = loadBuckets();
  const target = selectField('들어간 칸', bucketOptions(buckets), buckets[0]?.id);
  const memo = memoField();
  const save = guard(() => {
    const value = readAmount(amount);
    if (!category.get()) throw new InputError('수입 종류를 골라라');
    addTx({ type: 'income', amount: value, category: category.get(), bucketId: target.select.value, memo: memo.input.value, date: date.get() }, ctx.today);
    saved(ctx, '수입 기록했다. 자산 탭에서 칸 나눠라');
  });
  return [category.el, target.el, memo.el, h('button', { type: 'button', class: 'primary', onclick: save, text: '수입 저장' })];
}

function transferBody(ctx, amount, date) {
  const buckets = loadBuckets();
  const from = selectField('보내는 칸', bucketOptions(buckets), buckets[0]?.id);
  const to = selectField('받는 칸', bucketOptions(buckets), buckets[1]?.id);
  const reason = h('input', { type: 'text', id: 'entry-reason', maxlength: 100, class: 'text-input', placeholder: '예: 병원비' });
  let confirmedInvest = false;
  const save = guard((event) => {
    const value = readAmount(amount);
    const intoInvest = buckets.find((b) => b.id === to.select.value)?.kind === 'invest';
    if (intoInvest && loadTradeBan() && !confirmedInvest) {
      confirmedInvest = true;
      event.currentTarget.textContent = '단타 자금 아니지? 장기투자면 한 번 더 눌러라';
      showMessage('투자금에 넣는 돈이 단타용이면 지금 멈춰라.', 'danger');
      return;
    }
    addTx({ type: 'transfer', amount: value, bucketId: from.select.value, toBucketId: to.select.value, reason: reason.value, date: date.get() }, ctx.today);
    saved(ctx, '칸 옮겼다');
  });
  return [h('div', { class: 'two-col' }, from.el, to.el),
    h('div', { class: 'field' }, h('label', { for: 'entry-reason', text: '이유 (비상금에서 꺼낼 땐 필수)' }), reason),
    h('button', { type: 'button', class: 'primary', onclick: save, text: '옮기기' })];
}

const BODIES = { expense: expenseBody, income: incomeBody, transfer: transferBody };

/**
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 * @param {string} [initialMode]
 * @returns {HTMLElement}
 */
export function entryForm(ctx, initialMode = 'expense') {
  const wrap = h('section', { class: 'card entry', 'aria-label': '빠른 기록' });
  const draw = (mode) => {
    const amount = amountInput({ id: 'entry-amount', 'aria-label': '금액 (만원)' });
    const date = dateField(ctx.today);
    const tabs = h('div', { class: 'segmented', role: 'group', 'aria-label': '기록 종류' }, MODES.map((m) => h('button', {
      type: 'button', 'aria-pressed': String(m.id === mode), text: m.label, onclick: () => draw(m.id),
    })));
    wrap.replaceChildren(tabs,
      h('div', { class: 'amount-row' }, amount, h('span', { class: 'amount-unit', text: '만원' })),
      ...BODIES[mode](ctx, amount, date), date.box);
  };
  draw(initialMode);
  return wrap;
}
