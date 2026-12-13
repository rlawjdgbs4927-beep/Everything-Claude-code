// 고정 지출: 매월·매년 정해진 날, 또는 특정 날짜에 한 번 나가는 돈.
// 그 달 월 예산에서 먼저 빠지고, 날짜가 되면 오늘 화면에서 한 탭으로 확인한다.

import { monthlyFixedTotal, periodFixedTotal } from '../logic/budget.js';
import { formatKoreanDate, periodFor } from '../logic/dates.js';
import { formatWon, parseAmount } from '../logic/format.js';
import { InputError } from '../logic/errors.js';
import { addFixed, deleteFixed, loadFixed, setFixedActive } from '../data/repo.js';
import { amountInput, field, guard, h, mount, section, showMessage } from './dom.js';

const CYCLES = [
  { id: 'monthly', label: '매월' },
  { id: 'yearly', label: '매년' },
  { id: 'once', label: '특정 날짜 한 번' },
];

/**
 * @param {any} f fixed cost
 * @returns {string} e.g. '매월 10일', '매년 3월 2일', '12월 20일 (일) 한 번'
 */
function whenText(f) {
  if (f.cycle === 'once') return `${formatKoreanDate(f.onDate)} 한 번`;
  return f.cycle === 'yearly' ? `매년 ${f.month}월 ${f.day}일` : `매월 ${f.day}일`;
}

function fixedRow(ctx, f) {
  let armed = false;
  const remove = guard((event) => {
    if (!armed) { armed = true; event.currentTarget.textContent = '정말?'; return; }
    deleteFixed(f.id);
    ctx.refresh();
  });
  const past = f.cycle === 'once' && f.onDate < ctx.today;
  return h('li', { class: `fixed-row${f.active && !past ? '' : ' off'}` },
    h('div', {}, h('strong', { text: f.name }), ' ', h('span', { class: 'num', text: formatWon(f.amount) }),
      h('p', { class: 'hint', text: `${whenText(f)}${f.active ? '' : ' · 해지됨'}${past ? ' · 지난 일정' : ''}` })),
    h('div', { class: 'button-row' },
      f.cycle === 'once' ? null : h('button', { type: 'button', class: 'small ghost', text: f.active ? '해지' : '재개', onclick: guard(() => { setFixedActive(f.id, !f.active); ctx.refresh(); }) }),
      h('button', { type: 'button', class: 'small ghost', text: '삭제', onclick: remove })));
}

function whenFields(cycle, ctx) {
  if (cycle === 'once') {
    const onDate = h('input', { type: 'date', id: 'fx-date', min: ctx.today });
    return { els: [field('나가는 날짜', onDate)], read: () => ({ onDate: onDate.value }) };
  }
  const day = h('input', { type: 'number', id: 'fx-day', min: 1, max: 31, value: '1', inputmode: 'numeric' });
  const els = [field('결제일 (1~31, 말일은 31)', day)];
  let month = null;
  if (cycle === 'yearly') {
    month = h('input', { type: 'number', id: 'fx-month', min: 1, max: 12, value: '1', inputmode: 'numeric' });
    els.unshift(field('결제 월 (1~12)', month));
  }
  return { els, read: () => ({ day: Number(day.value), month: month ? Number(month.value) : undefined }) };
}

function addForm(ctx) {
  const box = h('section', { class: 'card', 'aria-label': '고정 지출 추가' });
  const draw = (cycle) => {
    const name = h('input', { type: 'text', id: 'fx-name', maxlength: 20, class: 'text-input', placeholder: cycle === 'once' ? '예: 콘서트 티켓, 등록금' : '예: 넷플릭스, 통신비' });
    const amount = amountInput({ id: 'fx-amount' });
    const when = whenFields(cycle, ctx);
    const add = guard(() => {
      const won = parseAmount(amount.value);
      if (!won) throw new InputError('금액을 만원 단위로 넣어라 (예: 1.35)');
      addFixed({ name: name.value, amount: won, cycle, ...when.read() }, ctx.today);
      showMessage('고정 지출 추가했다. 그날 오늘 화면에서 확인해라', 'success');
      ctx.refresh();
    });
    const tabs = h('div', { class: 'segmented', role: 'group', 'aria-label': '주기' }, CYCLES.map((c) => h('button', {
      type: 'button', 'aria-pressed': String(c.id === cycle), text: c.label, onclick: () => draw(c.id),
    })));
    box.replaceChildren(h('h2', { class: 'card-title', text: '고정 지출 추가' }), tabs,
      field('이름', name), field('금액 (만원)', amount), ...when.els,
      h('button', { type: 'button', class: 'primary', onclick: add, text: '고정 지출 추가' }));
  };
  draw('monthly');
  return box;
}

const byNextDate = (today) => (a, b) => {
  const key = (f) => (f.cycle === 'once' ? `0${f.onDate}` : `1${String(f.month ?? 0).padStart(2, '0')}${String(f.day).padStart(2, '0')}`);
  return key(a).localeCompare(key(b));
};

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderFixed(main, ctx) {
  const fixed = loadFixed();
  const period = periodFor(ctx.today, ctx.settings.monthStartDay);
  const recurring = fixed.filter((f) => f.cycle !== 'once').sort(byNextDate(ctx.today));
  const once = fixed.filter((f) => f.cycle === 'once').sort(byNextDate(ctx.today)).reverse();
  const list = (items, empty) => (items.length
    ? h('ul', { class: 'plain-list' }, items.map((f) => fixedRow(ctx, f)))
    : h('p', { class: 'hint', text: empty }));
  mount(main,
    h('a', { class: 'back', href: '#/today', text: '← 오늘' }),
    h('section', { class: 'hero' },
      h('p', { class: 'hero-label', text: '이번 달 고정 지출' }),
      h('p', { class: 'hero-value num', text: formatWon(periodFixedTotal(fixed, period)) }),
      h('p', { class: 'hero-sub', text: `매달 반복 ${formatWon(monthlyFixedTotal(fixed))} · 1년이면 ${formatWon(monthlyFixedTotal(fixed) * 12)}. 월 예산에서 먼저 빠진다.` })),
    addForm(ctx),
    section('매월·매년', list(recurring, '없다. 구독·통신비부터 다 적어라.')),
    section('특정 날짜', list(once, '없다. 정해진 날 나갈 돈(등록금, 티켓, 경조사)을 미리 적어라.')),
  );
}
