// First run: confirm the profile and set the planner's goal (SPEC 8.1).
import { h, field, section } from './dom.js';
import { guard } from './notify.js';
import * as repo from './repo.js';
import { readProfile } from '../../../shared/store.js';
import { mitSelect } from './settings.js';

/** @param {HTMLElement} root @param {object} ctx */
export function renderOnboarding(root, ctx) {
  const p = readProfile();
  const age = new Date().getFullYear() - p.birthYear;
  let mitLimit = ctx.settings.mitLimit;
  const start = () => guard(() => {
    repo.saveSettings({ onboarded: true, mitLimit });
    ctx.refresh();
  });
  root.replaceChildren(
    h('section', { class: 'hero' },
      h('p', { class: 'hero-label', text: '일정 앱 시작' }),
      h('p', { class: 'coach', text: '하루를 할 일과 MIT로 쪼갠다. 매일 점수가 매겨지고 허브로 간다.' })),
    section('프로필 확인',
      h('p', { class: 'hint', text: `${p.birthYear}년생 (올해 ${age}세) · ${p.heightCm}cm · 시간대 ${p.timeZone}` })),
    section('목표',
      field('하루 MIT 최대 개수', mitSelect(mitLimit, (n) => { mitLimit = n; })),
      h('ul', { class: 'guide' },
        h('li', { text: '할 일 3개 이상 잡고 다 끝내면 60점.' }),
        h('li', { text: 'MIT를 정하고 끝내면 40점. 안 정하면 0점.' }),
        h('li', { text: '미루거나 버린 할 일은 원래 날짜에 미완료로 남는다.' }))),
    h('button', { type: 'button', class: 'btn block', text: '시작한다', onclick: start }));
}
