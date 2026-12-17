// 설정: 예산·시작일·위시 대기, 지출 카테고리, 고정비/구독, 백업, 초기화, 앱 목록.

import { InputError } from '../logic/errors.js';
import { WISH_WAIT_OPTIONS } from '../logic/constants.js';
import { periodFixedTotal, variableBudget } from '../logic/budget.js';
import { periodFor } from '../logic/dates.js';
import { formatWon, parseAmount, toManInput } from '../logic/format.js';
import { exportMoney, importMoney, loadFixed, loadTradeBan, resetMoney, saveSettings, stopTradeBan } from '../data/repo.js';
import { amountInput, downloadJson, field, guard, h, section, selectField, showMessage, mount } from './dom.js';

const APPS = [
  ['hub', '허브'], ['body', '몸'], ['knowledge', '지식'], ['planner', '일정'],
  ['money', '돈'], ['condition', '컨디션·외모'], ['journal', '회고'], ['career', '진로'],
];
const DAYS = Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}일` }));

function budgetSection(ctx) {
  const budget = amountInput({ id: 'set-budget', value: toManInput(ctx.settings.monthlyBudget) });
  const start = selectField('월 시작일 (돈 들어오는 날)', DAYS, String(ctx.settings.monthStartDay));
  const wait = selectField('위시리스트 대기', WISH_WAIT_OPTIONS.map((hrs) => ({ value: String(hrs), label: hrs < 48 ? `${hrs}시간` : `${hrs / 24}일` })), String(ctx.settings.wishWaitHours));
  const fixed = loadFixed();
  const period = periodFor(ctx.today, ctx.settings.monthStartDay);
  const save = guard(() => {
    const monthlyBudget = parseAmount(budget.value);
    if (monthlyBudget === null) throw new InputError('월 예산을 정수로 넣어라');
    saveSettings({ monthlyBudget, monthStartDay: Number(start.select.value), wishWaitHours: Number(wait.select.value) }, ctx.today);
    showMessage('저장했다', 'success');
    ctx.refresh();
  });
  return section('예산',
    field('월 예산 (만원, 고정비 포함)', budget, `이번 달 고정 지출 ${formatWon(periodFixedTotal(fixed, period))} 빼고 변동예산 ${formatWon(variableBudget(ctx.settings, fixed, period))}. 바꾸면 오늘부터 반영된다.`),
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

function tradeSection(ctx) {
  if (!loadTradeBan()) return null;
  let step = 0;
  const stop = guard((event) => {
    step += 1;
    if (step === 1) { event.currentTarget.textContent = '진짜 끈다? 끄는 이유가 단타 치려는 거면 누르지 마라'; return; }
    stopTradeBan();
    showMessage('단타 금지 모드를 껐다', 'info');
    ctx.refresh();
  });
  return section('단타 금지 모드',
    h('p', { class: 'hint', text: '오늘 화면 맨 위에 매일 경고가 뜬다. 투자금 칸으로 옮길 땐 한 번 더 묻는다.' }),
    h('button', { type: 'button', class: 'danger-outline', onclick: stop, text: '단타 금지 모드 끄기' }));
}

function rulesSection() {
  return section('점수 규칙',
    h('ul', { class: 'rules' },
      h('li', { text: '마감 50점: 오늘 23:59 전에 "오늘 기록 끝" 또는 "무지출로 마감".' }),
      h('li', { text: '예산 50점: 변동 지출이 오늘 예산 이내면 만점, 30% 넘게 초과하면 0점.' }),
      h('li', { text: '오늘 예산 = 이번 달 남은 변동예산 ÷ 남은 날. 아끼면 내일 늘고, 넘기면 줄어든다.' }),
      h('li', { text: '단, 실제 생활금 잔고(나갈 고정 지출 뺀 것) ÷ 남은 날보다 크지 않다. 잔고 0원이면 0원. 수입·이체·잔액 맞추기 하면 바로 다시 계산.' }),
      h('li', { text: '고정 지출(매월·매년·특정 날짜)은 예산 점수에 안 들어간다. 그 달 월 예산에서 먼저 빠진다.' }),
      h('li', { text: '금액은 만원 단위로 넣는다. 0.65 = 6,500원.' })));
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
  mount(main, budgetSection(ctx), h('a', { class: 'banner', href: '#/fixed', text: '고정 지출 관리 →' }), categorySection(ctx), tradeSection(ctx), rulesSection(), backupSection(ctx), appLinks());
}
