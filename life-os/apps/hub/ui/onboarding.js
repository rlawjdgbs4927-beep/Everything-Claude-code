// First run (SPEC 8.1): profile check, the hardcore rules, and the first judged day.

import { guard, h, mount, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID, PASS_SCORE } from '../logic/constants.js';
import { formatKoreanDate } from '../logic/dates.js';
import { earliestRecord } from '../logic/history.js';
import { ageFrom } from '../logic/validate.js';
import { saveSettings } from '../data/repo.js';

function startChoice(today, earliest) {
  const option = (value, label, checked) => h('label', { class: 'check' },
    h('input', { type: 'radio', name: 'start', value, checked }), label);
  return h('fieldset', { class: 'field' },
    h('legend', { text: '언제부터 판정할까' }),
    option(today, `오늘부터 (${formatKoreanDate(today)})`, true),
    earliest && earliest < today
      ? [option(earliest, `첫 앱 기록일부터 (${formatKoreanDate(earliest)})`, false),
        h('p', { class: 'hint', text: '지난 날도 바로 마감 확정되고 연속·경고에 들어간다. 빈 날은 0점이다.' })]
      : null);
}

/**
 * @param {HTMLElement} main
 * @param {any} model
 * @param {() => void} refresh
 */
export function renderOnboarding(main, model, refresh) {
  const { profile, today } = model;
  const earliest = earliestRecord(model.dailies);
  const form = h('form', { class: 'onboard-form' },
    startChoice(today, earliest),
    h('button', { type: 'submit', class: 'primary big-button', text: '시작' }));
  form.addEventListener('submit', guard(APP_ID, (event) => {
    event.preventDefault();
    const startDate = new FormData(form).get('start');
    saveSettings({ onboarded: true, startDate: String(startDate) });
    showMessage('시작했다. 오늘 70점 넘겨라.', 'success');
    refresh();
  }));
  mount(main,
    h('section', { class: 'hero', 'aria-label': '허브 시작' },
      h('h2', { class: 'onboard-title', text: '하루를 점수로 판정한다' }),
      h('p', { class: 'profile-line num',
        text: `${profile.heightCm}cm · ${ageFrom(profile.birthYear, model.now.getFullYear())}세 · 시작 ${formatKg(profile.startWeightKg)}` }),
      h('p', { class: 'hint', text: '프로필이 틀리면 시작한 뒤 설정에서 고쳐라. 모든 앱이 같은 프로필을 쓴다.' })),
    h('section', { class: 'card', 'aria-label': '규칙' },
      h('h2', { class: 'card-title', text: '규칙' }),
      h('ol', { class: 'rules' },
        h('li', { text: '7개 앱 점수를 가중치로 합쳐 하루 총점을 낸다. 기록이 없는 앱은 0점.' }),
        h('li', { text: `${PASS_SCORE}점 이상이면 연속 +1. 못 넘기면 연속은 0이다.` }),
        h('li', { text: '2일 연속 미달은 노란 경고, 3일 연속은 경고 모드.' }),
        h('li', { text: '23:59에 마감. 지난 날은 확정돼서 고칠 수 없다.' }),
        h('li', { text: '총점이 곧 XP. 레벨과 칭호가 쌓인다.' }))),
    h('section', { class: 'card', 'aria-label': '시작일' }, form));
}
