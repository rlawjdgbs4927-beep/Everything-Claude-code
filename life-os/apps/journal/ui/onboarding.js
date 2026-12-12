// First run: confirm profile, explain the scoring, set the per-line minimum.

import { readProfile } from '../../../shared/store.js';
import { saveSettings } from '../data/repo.js';
import { DEADLINE, POINTS } from '../logic/constants.js';
import { h, section } from './dom.js';
import { goalForm } from './settings.js';

/**
 * @param {HTMLElement} main
 * @param {{settings: any, refresh: () => void}} ctx
 */
export function renderOnboarding(main, ctx) {
  const p = readProfile();
  const age = new Date().getFullYear() - p.birthYear;
  const start = (minChars) => {
    saveSettings({ minChars, onboarded: true });
    ctx.refresh();
  };
  main.replaceChildren(
    h('section', { class: 'hero' },
      h('h2', { class: 'onboard-title', text: '하루 3줄. 매일.' }),
      h('p', { class: 'hero-sub', text: '잘한 것, 못한 것, 내일 고칠 것. 감정 점수 하나. 빼먹으면 허브에서 0점이다.' })),
    section('프로필 확인',
      h('p', { class: 'num', text: `${p.sex === 'male' ? '남성' : '여성'} · ${p.birthYear}년생 (${age}세) · ${p.heightCm}cm` }),
      h('p', { class: 'hint', text: '틀렸으면 허브에서 고쳐라.' })),
    section('점수 기준',
      h('ul', { class: 'rules' },
        h('li', { text: `3줄 각 ${POINTS.line}점 (최소 글자 수 넘겨야 인정)` }),
        h('li', { text: `감정 점수 ${POINTS.mood}점` }),
        h('li', { text: `마감 ${DEADLINE} 안에 3줄 완성 ${POINTS.onTime}점` }))),
    section('목표 설정', goalForm(ctx.settings, start, '시작')),
  );
}
