// First run (SPEC 8.1): profile check, 5-year vision, optional 1-year goal, daily target.

import { guard, h, mount, showMessage } from '../../../shared/dom.js';
import { readProfile } from '../../../shared/store.js';
import { addGoal, saveSettings } from '../data/repo.js';
import { APP_ID, HORIZON_YEARS, LIMITS, QUICK_MINUTES } from '../logic/constants.js';
import { importControl } from './backup.js';
import { card, textField } from './parts.js';

const LATE_MONTH = 11; // from November, a new 1-year goal defaults to next year

function targetPicker(initial) {
  let value = initial;
  const buttons = QUICK_MINUTES.map((min) => h('button', {
    type: 'button', class: 'toggle', 'aria-pressed': String(min === initial), text: `${min}분`,
    onclick: (event) => {
      value = min;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
    },
  }));
  return {
    element: h('fieldset', { class: 'field' }, h('legend', { text: '하루 진로 목표 시간' }), h('div', { class: 'toggle-row' }, buttons)),
    read: () => value,
  };
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: () => void, go: (hash: string) => void}} ctx
 */
export function renderOnboarding(main, ctx) {
  const profile = readProfile();
  const year = Number(ctx.today.slice(0, 4));
  const age = year - profile.birthYear;
  const y1Year = Number(ctx.today.slice(5, 7)) >= LATE_MONTH ? year + 1 : year;
  const vision = textField({ label: '5년 뒤 나는', name: 'vision', maxlength: LIMITS.title, placeholder: '예: 연봉 6천 백엔드 개발자, 내 서비스 1개 운영', required: true });
  const y1 = textField({ label: `${y1Year}년 안에 반드시 이룰 것 (선택)`, name: 'y1', maxlength: LIMITS.title, placeholder: '예: 정보처리기사 취득 + 첫 인턴' });
  const target = targetPicker(30);

  const start = guard(APP_ID, () => {
    if (!vision.input.value.trim()) throw new Error('5년 비전부터 써라. 한 줄이면 된다');
    const top = addGoal({ horizon: 'y5', title: vision.input.value, period: year + HORIZON_YEARS.y5 }, ctx.today);
    if (y1.input.value.trim()) addGoal({ horizon: 'y1', title: y1.input.value, period: y1Year, parentId: top.id }, ctx.today);
    saveSettings({ vision: vision.input.value, dailyTargetMin: target.read(), onboarded: true }, ctx.today);
    showMessage('설계 시작. 이제 분기 목표와 이번 달 할 일을 정해라', 'success');
    ctx.go('#/goals');
    ctx.refresh();
  });

  mount(main,
    h('section', { class: 'hero compact', 'aria-labelledby': 'onboard-title' },
      h('h2', { id: 'onboard-title', class: 'onboard-title', text: '진로 설계 시작' }),
      h('p', { class: 'profile-line', text: `${profile.heightCm}cm · ${age}세 · ${year}년` }),
      h('p', { class: 'hero-sub', text: '5년 → 1년 → 분기 → 이번 달 → 오늘. 매일 한 칸이라도 전진해야 점수가 붙는다.' })),
    card(null, vision.wrap, y1.wrap, target.element,
      h('p', { class: 'hint', text: '3년 목표와 분기 목표는 다음 화면에서 세운다. 비전은 설정에서 언제든 고친다.' }),
      h('button', { type: 'button', class: 'primary', text: '시작', onclick: start })),
    card('다른 폰에서 쓰던 기록이 있으면', h('div', { class: 'button-row' }, ...importControl('백업 가져오기', () => ctx.refresh()))));
}
