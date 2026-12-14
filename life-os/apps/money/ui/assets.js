// 자산 탭: 생활금·비상금·투자금 + 저축 칸. 총자산, 칸별 잔액, 잔액 맞추기, 평가액, 목표.

import { InputError } from '../logic/errors.js';
import { formatKoreanDate } from '../logic/dates.js';
import { formatPercent, formatSigned, formatWon, parseAmount, toManInput } from '../logic/format.js';
import { addBucket, addValuation, archiveBucket, loadAssets, loadTxs, reconcileBucket, renameBucket, setBucketGoal } from '../data/repo.js';
import { amountInput, field, guard, h, progressBar, showMessage, mount } from './dom.js';
import { entryForm } from './entry.js';

const KIND_LABEL = { living: '쓰는 돈', emergency: '건드리지 않는 돈', invest: '불리는 돈', saving: '모으는 돈' };

const RECENT_OUTFLOWS = 3;

/** Last withdrawals from 비상금, with their reasons. */
function emergencyOutflow(bucketId) {
  return loadTxs().filter((tx) => tx.type === 'transfer' && tx.bucketId === bucketId).slice(-RECENT_OUTFLOWS).reverse();
}

/**
 * Collapsible one-field form (no browser prompt dialogs).
 * @param {string} summary
 * @param {string} id
 * @param {string} label
 * @param {(amount: number) => void} onSubmit
 * @param {{allowNegative?: boolean}} [options]
 */
function inlineAmountForm(summary, id, label, onSubmit, options = {}) {
  const input = amountInput({ id });
  const submit = guard(() => {
    const value = parseAmount(input.value, options);
    if (value === null) throw new InputError('금액을 정수로 넣어라');
    onSubmit(value);
  });
  return h('details', { class: 'inline-form' }, h('summary', { class: 'btn small', text: summary }),
    field(label, input), h('button', { type: 'button', class: 'small accent', onclick: submit, text: '저장' }));
}

function investBlock(ctx, row) {
  const { invest } = row;
  const value = inlineAmountForm('평가액 입력', `val-${row.bucket.id}`, '지금 평가액 (만원)', (amount) => {
    addValuation(row.bucket.id, amount, ctx.today);
    showMessage('평가액 저장했다', 'success');
    ctx.refresh();
  });
  const rate = invest.returnRate;
  return [
    h('dl', { class: 'kv' },
      h('dt', { text: '넣은 원금' }), h('dd', { class: 'num', text: formatWon(invest.principal) }),
      h('dt', { text: '평가액' }), h('dd', { class: 'num', text: formatWon(invest.value) }),
      h('dt', { text: '수익률' }), h('dd', { class: `num ${rate > 0 ? 'up' : rate < 0 ? 'down' : ''}`, text: `${rate > 0 ? '+' : ''}${formatPercent(rate)} (${formatSigned(invest.value - invest.principal)})` })),
    invest.stale ? h('p', { class: 'notice warning', text: '평가 후 돈이 오갔다. 평가액을 새로 넣어라.' }) : null,
    invest.valuedOn ? h('p', { class: 'hint', text: `마지막 평가 ${formatKoreanDate(invest.valuedOn)}` }) : null,
    value,
  ];
}

function goalBlock(ctx, row) {
  const { goal } = row;
  if (!goal) return null;
  return h('div', { class: 'goal' },
    progressBar(goal.pct, '목표 진행'),
    h('p', { class: `hint${goal.overdue ? ' bad' : ''}` },
      `목표 ${formatWon(row.bucket.target)}까지 ${formatWon(goal.remaining)} 남음`,
      goal.perMonth !== null ? (goal.overdue ? ' · 기한 지났다' : ` · 매달 ${formatWon(goal.perMonth)} 넣어라`) : ''));
}

function bucketActions(ctx, row) {
  const { bucket } = row;
  const isInvest = bucket.kind === 'invest';
  // 투자금: the ledger balance is the principal put in; the market value has its own "평가액 입력".
  const label = isInvest ? '증권 계좌에 넣은 원금 (만원, 평가액 말고)' : `${bucket.name} 실제 잔액 (만원)`;
  const reconcile = inlineAmountForm('잔액 맞추기', `rec-${bucket.id}`, label, (actual) => {
    const diff = reconcileBucket(bucket.id, actual, ctx.today);
    const missing = isInvest ? '빠진 입금·출금이 있는지 봐라. 평가액도 새로 넣어라' : '빠진 지출이 있는지 봐라';
    showMessage(diff === 0 ? '기록과 딱 맞다' : `차이 ${formatSigned(diff)} 보정했다. ${missing}`, diff === 0 ? 'success' : 'info');
    ctx.refresh();
  }, { allowNegative: true });
  const name = h('input', { type: 'text', id: `name-${bucket.id}`, value: bucket.name, maxlength: 20, class: 'text-input' });
  const rename = h('details', { class: 'inline-form' }, h('summary', { class: 'btn small ghost', text: '이름' }),
    field('칸 이름', name),
    h('button', { type: 'button', class: 'small accent', text: '저장', onclick: guard(() => { renameBucket(bucket.id, name.value); ctx.refresh(); }) }));
  const target = amountInput({ id: `goal-${bucket.id}`, value: bucket.target ? toManInput(bucket.target) : '' });
  const deadline = h('input', { type: 'date', id: `due-${bucket.id}`, value: bucket.deadline ?? '', min: ctx.today });
  const goal = h('details', { class: 'inline-form' }, h('summary', { class: 'btn small ghost', text: '목표' }),
    field('목표 금액 (비우면 목표 없음)', target), field('기한 (선택)', deadline),
    h('button', { type: 'button', class: 'small accent', text: '저장', onclick: guard(() => {
      setBucketGoal(bucket.id, { target: parseAmount(target.value) ?? null, deadline: deadline.value || null });
      ctx.refresh();
    }) }));
  let armed = false;
  const archive = guard((event) => {
    if (!armed) { armed = true; event.currentTarget.textContent = '정말 지운다?'; return; }
    archiveBucket(bucket.id);
    showMessage(`${bucket.name} 칸을 지웠다`, 'success');
    ctx.refresh();
  });
  return h('div', { class: 'button-row' },
    reconcile,
    rename,
    bucket.kind === 'saving' ? goal : null,
    bucket.kind === 'saving' ? h('button', { type: 'button', class: 'small ghost', onclick: archive, text: '지우기' }) : null);
}

function bucketCard(ctx, row, total) {
  const { bucket } = row;
  const shown = row.invest ? row.invest.value : row.balance;
  const share = total > 0 ? Math.max(0, shown / total) : 0;
  const recent = bucket.kind === 'emergency' ? emergencyOutflow(bucket.id) : [];
  return h('section', { class: `card bucket ${bucket.kind}`, 'aria-label': bucket.name },
    h('div', { class: 'bucket-head' },
      h('div', {}, h('h2', { class: 'bucket-name', text: bucket.name }), h('p', { class: 'hint', text: `${KIND_LABEL[bucket.kind]} · 총자산의 ${formatPercent(share)}` })),
      h('p', { class: `bucket-value num${shown < 0 ? ' bad' : ''}`, text: formatWon(shown) })),
    row.invest ? investBlock(ctx, row) : null,
    goalBlock(ctx, row),
    recent.length ? h('ul', { class: 'plain-list' }, recent.map((tx) => h('li', { class: 'hint', text: `${formatKoreanDate(tx.date)} ${formatWon(tx.amount)} 꺼냄 · ${tx.reason ?? ''}` }))) : null,
    bucketActions(ctx, row));
}

function addBucketForm(ctx) {
  const name = h('input', { type: 'text', id: 'bucket-name', maxlength: 20, class: 'text-input', placeholder: '예: 여행 자금' });
  const target = amountInput({ id: 'bucket-target' });
  const deadline = h('input', { type: 'date', id: 'bucket-deadline', min: ctx.today });
  const add = guard(() => {
    addBucket({ name: name.value, initial: 0, target: parseAmount(target.value) ?? null, deadline: deadline.value || null });
    showMessage('칸을 만들었다. 생활금에서 옮겨 채워라', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'card add-bucket' }, h('summary', { text: '+ 저축 칸 추가' }),
    field('칸 이름', name), field('목표 금액 (선택)', target), field('기한 (선택)', deadline),
    h('button', { type: 'button', class: 'primary', onclick: add, text: '칸 만들기' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderAssets(main, ctx) {
  const { total, rows } = loadAssets(ctx.today);
  mount(main, 
    h('section', { class: 'hero' },
      h('p', { class: 'hero-label', text: '총자산' }),
      h('p', { class: 'hero-value num', text: formatWon(total) }),
      h('p', { class: 'hero-sub', text: '투자금은 평가액 기준. 실제 통장과 다르면 칸마다 "잔액 맞추기".' })),
    ...rows.map((row) => bucketCard(ctx, row, total)),
    h('h2', { class: 'section-title', text: '칸 옮기기' }),
    entryForm(ctx, 'transfer'),
    addBucketForm(ctx),
  );
}
