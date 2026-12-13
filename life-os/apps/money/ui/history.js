// 내역: 기간별 기록 목록, 검색, 수정/삭제.

import { InputError } from '../logic/errors.js';
import { INCOME_CATEGORIES } from '../logic/constants.js';
import { formatKoreanDate, formatPeriod, nextPeriod, periodFor, previousPeriod } from '../logic/dates.js';
import { formatWon, parseAmount, toManInput } from '../logic/format.js';
import { deleteTx, loadBuckets, loadTxs, updateTx } from '../data/repo.js';
import { amountInput, field, guard, h, section, selectField, showMessage, mount } from './dom.js';
import { txList } from './tx-list.js';

let viewPeriod = null;
let query = '';

const matches = (tx, q) => !q || [tx.category, tx.memo, tx.reason].some((t) => (t ?? '').includes(q));

function periodNav(ctx, period, onChange) {
  const start = ctx.settings.monthStartDay;
  const isCurrent = period.end >= ctx.today;
  return h('div', { class: 'period-nav' },
    h('button', { type: 'button', 'aria-label': '이전 달', text: '‹', onclick: () => onChange(previousPeriod(period, start)) }),
    h('p', { class: 'period-title num', text: formatPeriod(period) }),
    h('button', { type: 'button', 'aria-label': '다음 달', text: '›', disabled: isCurrent, onclick: () => onChange(nextPeriod(period, start)) }));
}

function grouped(txs) {
  const dates = [...new Set(txs.map((tx) => tx.date))].sort().reverse();
  return dates.map((date) => {
    const day = txs.filter((tx) => tx.date === date).reverse();
    const out = day.filter((tx) => tx.type === 'expense').reduce((s, tx) => s + tx.amount, 0);
    return h('section', { class: 'day-group' },
      h('h3', { class: 'day-head' }, h('span', { text: formatKoreanDate(date) }), h('span', { class: 'num', text: `-${formatWon(out)}` })),
      txList(day));
  });
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderHistory(main, ctx) {
  const period = viewPeriod ?? periodFor(ctx.today, ctx.settings.monthStartDay);
  const search = h('input', { type: 'search', id: 'tx-search', value: query, placeholder: '카테고리·메모 검색', class: 'text-input' });
  const listBox = h('div', { class: 'history-list' });
  const draw = () => {
    const txs = loadTxs().filter((tx) => tx.date >= period.start && tx.date <= period.end && matches(tx, query.trim()));
    listBox.replaceChildren(...(txs.length ? grouped(txs) : [h('p', { class: 'hint empty', text: '기록이 없다.' })]));
  };
  search.addEventListener('input', () => { query = search.value; draw(); });
  mount(main, 
    periodNav(ctx, period, (p) => { viewPeriod = p; renderHistory(main, ctx); }),
    h('div', { class: 'field' }, h('label', { for: 'tx-search', class: 'visually-hidden', text: '검색' }), search),
    listBox);
  draw();
}

function categoryOptions(ctx, tx) {
  const list = tx.type === 'income' ? [...INCOME_CATEGORIES] : [...ctx.settings.expenseCategories];
  const all = list.includes(tx.category) ? list : [tx.category, ...list];
  return all.map((c) => ({ value: c, label: c }));
}

function editFields(ctx, tx) {
  const buckets = loadBuckets().map((b) => ({ value: b.id, label: b.name }));
  const amount = amountInput({ id: 'edit-amount', value: toManInput(tx.amount) });
  const date = h('input', { type: 'date', id: 'edit-date', value: tx.date, max: ctx.today });
  const memo = h('input', { type: 'text', id: 'edit-memo', value: tx.memo ?? '', maxlength: 100, class: 'text-input' });
  const fields = { amount, date, memo };
  const els = [field('금액 (만원)', amount), field('날짜', date)];
  if (tx.type === 'expense' || tx.type === 'income') {
    fields.category = selectField('카테고리', categoryOptions(ctx, tx), tx.category);
    els.push(fields.category.el);
  }
  if (tx.type === 'expense' && !tx.fixedId) {
    fields.need = selectField('구분', [{ value: 'need', label: '필요' }, { value: 'want', label: '욕구' }], tx.need === false ? 'want' : 'need');
    els.push(fields.need.el);
  }
  fields.bucket = selectField(tx.type === 'transfer' ? '보내는 칸' : '칸', buckets, tx.bucketId);
  els.push(fields.bucket.el);
  if (tx.type === 'transfer') {
    fields.to = selectField('받는 칸', buckets, tx.toBucketId);
    fields.reason = h('input', { type: 'text', id: 'edit-reason', value: tx.reason ?? '', maxlength: 100, class: 'text-input' });
    els.push(fields.to.el, field('이유', fields.reason));
  }
  els.push(field('메모', memo));
  return { fields, els };
}

function collect(tx, fields) {
  const amount = parseAmount(fields.amount.value, { allowNegative: tx.type === 'adjust' });
  if (amount === null) throw new InputError('금액을 정수로 넣어라');
  return {
    type: tx.type, amount, date: fields.date.value, memo: fields.memo.value, bucketId: fields.bucket.select.value,
    category: fields.category?.select.value, need: fields.need ? fields.need.select.value === 'need' : tx.need,
    toBucketId: fields.to?.select.value, reason: fields.reason?.value,
  };
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void, navigate: (hash: string) => void}} ctx
 * @param {string} id
 */
export function renderEdit(main, ctx, id) {
  const tx = loadTxs().find((t) => t.id === id);
  if (!tx) { renderHistory(main, ctx); return; }
  const { fields, els } = editFields(ctx, tx);
  let confirmDelete = false;
  const save = guard(() => { updateTx(id, collect(tx, fields), ctx.today); showMessage('수정했다', 'success'); ctx.navigate('#/history'); });
  const del = guard((event) => {
    if (!confirmDelete) { confirmDelete = true; event.currentTarget.textContent = '정말 삭제? 한 번 더 눌러라'; return; }
    deleteTx(id, ctx.today);
    showMessage('삭제했다', 'success');
    ctx.navigate('#/history');
  });
  mount(main, 
    h('a', { class: 'back', href: '#/history', text: '← 내역' }),
    section('기록 수정', ...els,
      tx.fixedId ? h('p', { class: 'hint', text: '고정비 결제 기록이다. 삭제하면 오늘 화면에서 다시 확인을 묻는다.' }) : null,
      h('button', { type: 'button', class: 'primary', onclick: save, text: '저장' }),
      h('button', { type: 'button', class: 'danger-outline', onclick: del, text: '삭제' })));
}
