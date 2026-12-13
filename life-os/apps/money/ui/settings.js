// 설정: 예산·시작일·위시 대기, 지출 카테고리, 고정비/구독, 백업, 초기화, 앱 목록.

import { InputError } from '../logic/errors.js';
import { WISH_WAIT_OPTIONS } from '../logic/constants.js';
import { monthlyFixedTotal, variableBudget } from '../logic/budget.js';
import { formatWon, parseAmount } from '../logic/format.js';
import {
  addFixed, deleteFixed, exportMoney, importMoney, loadFixed, resetMoney, saveSettings, setFixedActive,
} from '../data/repo.js';
import { amountInput, downloadJson, field, guard, h, section, selectField, showMessage, mount } from './dom.js';

const APPS = [
  ['hub', '허브'], ['body', '몸'], ['knowledge', '지식'], ['planner', '일정'],
  ['money', '돈'], ['condition', '컨디션·외모'], ['journal', '회고'], ['career', '진로'],
];
const DAYS = Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}일` }));

function budgetSection(ctx) {
  const budget = amountInput({ id: 'set-budget', value: String(ctx.settings.monthlyBudget) });
  const start = selectField('월 시작일 (돈 들어오는 날)', DAYS, String(ctx.settings.monthStartDay));
  const wait = selectField('위시리스트 대기', WISH_WAIT_OPTIONS.map((hrs) => ({ value: String(hrs), label: hrs < 48 ? `${hrs}시간` : `${hrs / 24}일` })), String(ctx.settings.wishWaitHours));
  const fixed = loadFixed();
  const save = guard(() => {
    const monthlyBudget = parseAmount(budget.value);
    if (monthlyBudget === null) throw new InputError('월 예산을 정수로 넣어라');
    saveSettings({ monthlyBudget, monthStartDay: Number(start.select.value), wishWaitHours: Number(wait.select.value) }, ctx.today);
    showMessage('저장했다', 'success');
    ctx.refresh();
  });
  return section('예산',
    field('월 예산 (원, 고정비 포함)', budget, `고정비 ${formatWon(monthlyFixedTotal(fixed))} 빼고 변동예산 ${formatWon(variableBudget(ctx.settings, fixed))}. 바꾸면 오늘부터 반영된다.`),
    start.el, wait.el, h('button', { type: 'button', class: 'primary', onclick: save, text: '저장' }));
}

function categorySection(ctx) {
  const list = ctx.settings.expenseCategories;
  const input = h('input', { type: 'text', id: 'new-cat', maxlength: 20, class: 'text-input', placeholder: '새 카테고리' });
  const write = (next, text) => guard(() => { saveSettings({ expenseCategories: next }, ctx.today); showMessage(text, 'success'); ctx.refresh(); });
  const rows = list.map((cat) => h('li', { class: 'chip static' }, cat,
    h('button', { type: 'button', class: 'chip-x', 'aria-label': `${cat} 삭제`, text: '×', onclick: write(list.filter((c) => c !== cat), `${cat} 뺐다. 지난 기록은 그대로`) })));
  const add = guard(() => write([...list, input.value], '추가했다')());
  return section('지출 카테고리', h('ul', { class: 'chip-row' }, rows),
    h('div', { class: 'inline-row' }, h('label', { for: 'new-cat', class: 'visually-hidden', text: '새 카테고리' }), input,
      h('button', { type: 'button', onclick: add, text: '추가' })),
    h('p', { class: 'hint', text: '수입 종류는 용돈·알바·월급·기타 고정.' }));
}

function fixedRow(ctx, f) {
  const when = f.cycle === 'yearly' ? `매년 ${f.month}월 ${f.day}일` : `매월 ${f.day}일`;
  let armed = false;
  const remove = guard((event) => {
    if (!armed) { armed = true; event.currentTarget.textContent = '정말?'; return; }
    deleteFixed(f.id);
    ctx.refresh();
  });
  return h('li', { class: `fixed-row${f.active ? '' : ' off'}` },
    h('div', {}, h('strong', { text: f.name }), ' ', h('span', { class: 'num', text: formatWon(f.amount) }),
      h('p', { class: 'hint', text: `${when}${f.active ? '' : ' · 해지됨'}` })),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'small ghost', text: f.active ? '해지' : '재개', onclick: guard(() => { setFixedActive(f.id, !f.active); ctx.refresh(); }) }),
      h('button', { type: 'button', class: 'small ghost', text: '삭제', onclick: remove })));
}

function fixedForm(ctx) {
  const name = h('input', { type: 'text', id: 'fx-name', maxlength: 20, class: 'text-input', placeholder: '예: 넷플릭스' });
  const amount = amountInput({ id: 'fx-amount' });
  const cycle = selectField('주기', [{ value: 'monthly', label: '매월' }, { value: 'yearly', label: '매년' }], 'monthly');
  const month = selectField('결제 월 (매년)', Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}월` })), '1');
  const day = h('input', { type: 'number', id: 'fx-day', min: 1, max: 31, value: '1', inputmode: 'numeric' });
  const add = guard(() => {
    addFixed({ name: name.value, amount: parseAmount(amount.value), cycle: cycle.select.value, month: Number(month.select.value), day: Number(day.value) }, ctx.today);
    showMessage('고정비 추가했다. 결제일에 오늘 화면에서 확인해라', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'add-fixed' }, h('summary', { class: 'btn', text: '+ 고정비/구독 추가' }),
    field('이름', name), field('금액 (원)', amount), cycle.el, month.el, field('결제일 (1~31, 말일은 31)', day),
    h('button', { type: 'button', class: 'primary', onclick: add, text: '고정비 추가' }));
}

function fixedSection(ctx) {
  const fixed = loadFixed();
  const yearly = monthlyFixedTotal(fixed) * 12;
  return section('고정비/구독',
    h('p', { class: 'summary-line' }, h('strong', { class: 'num', text: formatWon(monthlyFixedTotal(fixed)) }), ` / 월 · 1년이면 ${formatWon(yearly)}`),
    fixed.length ? h('ul', { class: 'plain-list' }, fixed.map((f) => fixedRow(ctx, f))) : h('p', { class: 'hint', text: '없다. 구독부터 다 적어라.' }),
    fixedForm(ctx));
}

function backupSection(ctx) {
  const file = h('input', { type: 'file', id: 'import-file', accept: 'application/json,.json' });
  file.addEventListener('change', guard(async () => {
    const [chosen] = file.files;
    if (!chosen) return;
    try {
      importMoney(JSON.parse(await chosen.text()));
      showMessage('가져왔다', 'success');
      ctx.refresh();
    } catch (error) {
      if (error?.name !== 'InputError') console.error('[money] import failed', error);
      showMessage(`가져오기 실패: ${error.message}`, 'danger');
    }
  }));
  let step = 0;
  const reset = guard((event) => {
    step += 1;
    if (step === 1) { event.currentTarget.textContent = '정말 돈 앱 데이터를 다 지운다? 한 번 더'; return; }
    resetMoney();
    showMessage('돈 앱 데이터를 지웠다', 'success');
    ctx.navigate('#/today');
    ctx.refresh();
  });
  return section('데이터',
    h('button', { type: 'button', onclick: guard(() => downloadJson(`lifeos-money-${ctx.today}.json`, exportMoney())), text: '돈 앱 데이터 내보내기' }),
    field('가져오기 (JSON)', file, '같은 키는 백업 내용으로 덮어쓴다.'),
    h('button', { type: 'button', class: 'danger-outline', onclick: reset, text: '돈 앱 데이터 초기화' }),
    h('p', { class: 'hint', text: '초기화는 이 앱 기록만 지운다. 프로필과 다른 앱은 그대로.' }));
}

function rulesSection() {
  return section('점수 규칙',
    h('ul', { class: 'rules' },
      h('li', { text: '마감 50점: 오늘 23:59 전에 "오늘 기록 끝" 또는 "무지출로 마감".' }),
      h('li', { text: '예산 50점: 변동 지출이 오늘 예산 이내면 만점, 30% 넘게 초과하면 0점.' }),
      h('li', { text: '오늘 예산 = 이번 달 남은 변동예산 ÷ 남은 날. 아끼면 내일 늘고, 넘기면 줄어든다.' }),
      h('li', { text: '고정비 결제는 예산 점수에 안 들어간다. 월 예산에서 먼저 빠진다.' })));
}

function appLinks() {
  return section('Life OS 앱 목록', h('ul', { class: 'app-links' }, APPS.map(([id, name]) => h('li', {},
    h('a', { href: `../${id}/`, 'aria-current': id === 'money' ? 'page' : null, text: name })))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void, navigate: (hash: string) => void}} ctx
 */
export function renderSettings(main, ctx) {
  mount(main, budgetSection(ctx), fixedSection(ctx), categorySection(ctx), rulesSection(), backupSection(ctx), appLinks());
}
