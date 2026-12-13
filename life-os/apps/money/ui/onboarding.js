// 첫 실행: 프로필 확인 + 월 예산·시작일 + 생활금·비상금·투자금 현재 잔액.

import { InputError } from '../logic/errors.js';
import { readProfile } from '../../../shared/store.js';
import { parseAmount } from '../logic/format.js';
import { completeOnboarding } from '../data/repo.js';
import { amountInput, field, guard, h, section, selectField, showMessage, mount } from './dom.js';

const DAYS = Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}일` }));

function profileLine(today) {
  const profile = readProfile();
  const age = Number(today.slice(0, 4)) - profile.birthYear;
  return h('p', { class: 'hint', text: `프로필: ${profile.birthYear}년생 (올해 ${age}세) · ${profile.timeZone}. 프로필은 허브에서 바꾼다.` });
}

const readWon = (input, label) => {
  const value = parseAmount(input.value || '0');
  if (value === null) throw new InputError(`${label}을 정수로 넣어라`);
  return value;
};

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: () => void}} ctx
 */
export function renderOnboarding(main, ctx) {
  const budget = amountInput({ id: 'ob-budget' });
  const start = selectField('월 시작일 (용돈·월급 들어오는 날)', DAYS, '1');
  const living = amountInput({ id: 'ob-living' });
  const emergency = amountInput({ id: 'ob-emergency' });
  const invest = amountInput({ id: 'ob-invest' });
  const go = guard(() => {
    const monthlyBudget = readWon(budget, '월 예산');
    if (monthlyBudget === 0) throw new InputError('월 예산을 넣어라. 예산이 없으면 점수도 없다');
    completeOnboarding({
      monthlyBudget,
      monthStartDay: Number(start.select.value),
      balances: { living: readWon(living, '생활금'), emergency: readWon(emergency, '비상금'), invest: readWon(invest, '투자금') },
    });
    showMessage('시작한다. 쓴 돈은 바로 적어라', 'success');
    ctx.refresh();
  });
  mount(main, 
    h('section', { class: 'hero' }, h('h2', { class: 'onboard-title', text: '돈 관리 시작' }),
      h('p', { class: 'hero-sub', text: '매일 쓴 돈을 다 적고 마감한다. 예산 안이면 만점.' }), profileLine(ctx.today)),
    section('한 달 예산', field('월 예산 (만원, 고정비 포함)', budget, '예: 30 = 30만원, 0.5 = 5천원. 고정 지출은 오늘 화면 "고정 지출"에서 따로 넣는다.'), start.el),
    section('지금 가진 돈', field('생활금 (쓰는 돈)', living), field('비상금 (건드리지 않는 돈)', emergency), field('투자금 (넣은 원금)', invest),
      h('p', { class: 'hint', text: '모르면 0. 나중에 자산 탭 "잔액 맞추기"로 고친다.' })),
    h('button', { type: 'button', class: 'primary', onclick: go, text: '시작' }),
  );
}
