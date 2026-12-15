// First run (SPEC 8.1): confirm the shared profile, then set this app's goals.

import { readProfile } from '../../../shared/store.js';
import { guard, h, mount, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID } from '../logic/constants.js';
import { sanitizeWeight } from '../logic/validate.js';
import { saveSettings, saveWeight } from '../data/repo.js';
import { importControl } from './backup.js';
import { goalsForm } from './goals-form.js';
import { card, numberField } from './parts.js';

function profileCard(profile, today) {
  const age = Number(today.slice(0, 4)) - profile.birthYear;
  const bmi = profile.startWeightKg / (profile.heightCm / 100) ** 2;
  return card('프로필',
    h('p', { class: 'profile-line num', text: `${profile.heightCm}cm · ${age}세 · 시작 ${formatKg(profile.startWeightKg)} · BMI ${bmi.toFixed(1)}` }),
    h('p', { class: 'hint', text: '프로필은 Life OS 전체가 같이 쓴다. 바꾸려면 허브에서.' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderOnboarding(main, ctx) {
  const profile = readProfile();
  const form = goalsForm(ctx.settings, profile.startWeightKg);
  const weight = numberField({ label: '오늘 체중 (선택)', name: 'today-weight', unit: 'kg', min: 30, max: 250 });

  const start = guard(APP_ID, () => {
    const hasWeight = weight.input.value !== '';
    // Check the optional weight first so a typo never leaves a half-finished onboarding.
    const weightCheck = hasWeight ? sanitizeWeight({ kg: weight.input.value, date: ctx.today }) : { ok: true };
    if (!weightCheck.ok) throw new Error(weightCheck.errors.join(', '));
    saveSettings({ ...form.read(), onboarded: true }, ctx.today);
    if (hasWeight) saveWeight({ kg: weight.input.value, date: ctx.today });
    showMessage('시작한다. 오늘 할 일부터.', 'success');
    ctx.refresh();
  });

  mount(main,
    h('section', { class: 'hero' },
      h('h2', { class: 'onboard-title', text: '몸 만들기 시작' }),
      h('p', { class: 'hero-sub', text: '운동 루틴, 단백질, 체중. 매일 점수로 남는다.' })),
    profileCard(profile, ctx.today),
    card('목표', form.element),
    card('첫 기록', weight.wrap),
    h('button', { type: 'button', class: 'primary', text: '시작', onclick: start }),
    card('기존 기록이 있으면',
      h('p', { class: 'hint', text: '새 폰이거나 초기화했다면 몸 앱 백업 파일로 복원한다. 목표·기록 전부 돌아온다.' }),
      h('div', { class: 'button-row' }, ...importControl('백업 가져오기', () => ctx.refresh()))));
}
