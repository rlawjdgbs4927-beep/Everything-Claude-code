// First run: confirm the shared profile, then set this app's goals.

import { h, mount, showMessage } from '../../../shared/dom.js';
import { readProfile } from '../../../shared/store.js';
import { saveSettings } from '../data/repo.js';
import { goalForm } from './settings.js';
import { section } from './common.js';

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: object, refresh: () => void}} ctx
 */
export function renderOnboarding(main, ctx) {
  const profile = readProfile();
  const age = Number(ctx.today.slice(0, 4)) - profile.birthYear;
  mount(main,
    h('div', { class: 'hero' },
      h('h2', { class: 'onboard-title', text: '매일 배우고, 매일 복습한다.' }),
      h('p', { class: 'hero-sub', text: '학습 시간 50 · 복습 카드 30 · 오늘 배운 것 20. 합계 100점.' })),
    section('프로필',
      h('p', { class: 'hint', text: `${profile.birthYear}년생 (${age}세) · ${profile.heightCm}cm. 프로필은 허브에서 바꾼다.` })),
    section('목표',
      goalForm(ctx.settings, (goals) => {
        saveSettings({ ...goals, onboarded: true }, ctx.today);
        showMessage('시작한다. 타이머부터 켜라', 'success');
        ctx.refresh();
      }, '시작')));
}
