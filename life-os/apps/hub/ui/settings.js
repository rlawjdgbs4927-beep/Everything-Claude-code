// Settings: start date, 21:00 alert, profile, backup, storage, re-lock, reset, rules, app links.

import { appLinks, confirmButton, guard, h, mount, showMessage } from '../../../shared/dom.js';
import { formatKg } from '../../../shared/format.js';
import { APP_ID, NOTIFY_HOUR, PASS_SCORE, SCORED_APPS } from '../logic/constants.js';
import { earliestRecord } from '../logic/history.js';
import { latestWeight } from '../logic/metrics.js';
import { ageFrom, bmi, validateProfile, validateStartDate } from '../logic/validate.js';
import { loadSnapshot, relockAll, resetAll, saveProfile, saveSettings } from '../data/repo.js';
import { backupCard, storageCard } from './backup.js';
import { requestNotifyPermission } from './notify.js';
import { card } from './parts.js';

function startDateCard(model, refresh) {
  const input = h('input', { type: 'date', id: 'start-date', value: model.settings.startDate ?? model.today, max: model.today });
  const earliest = earliestRecord(model.dailies);
  const save = h('button', { type: 'button', text: '저장' });
  save.addEventListener('click', guard(APP_ID, () => {
    const error = validateStartDate(input.value, model.today);
    if (error) throw new Error(error);
    saveSettings({ startDate: input.value });
    showMessage('판정 시작일을 바꿨다.', 'success');
    refresh();
  }));
  return card('판정 시작일',
    h('div', { class: 'inline-form' }, h('div', { class: 'field' }, h('label', { for: 'start-date', text: '이날부터 점수를 매긴다' }), input), save),
    h('p', { class: 'hint', text: `앞당기면 그 사이 날도 바로 마감 확정된다.${earliest ? ` 가장 오래된 앱 기록: ${earliest}` : ''}` }));
}

function notifyCard(model, refresh) {
  const box = h('input', { type: 'checkbox', id: 'notify', checked: model.settings.notify });
  const toggle = async () => {
    if (box.checked && !(await requestNotifyPermission())) {
      box.checked = false;
      showMessage('알림 권한이 없다. 브라우저 설정에서 허용해라.', 'danger');
      return;
    }
    saveSettings({ notify: box.checked });
    showMessage(box.checked ? `${NOTIFY_HOUR}시 점검을 켰다.` : `${NOTIFY_HOUR}시 점검을 껐다.`, 'success');
    refresh();
  };
  box.addEventListener('change', () => toggle().catch((error) => {
    console.error('[hub] notify toggle failed', error);
    box.checked = false;
    showMessage(error instanceof Error ? error.message : '알림 설정을 못 바꿨다.', 'danger');
  }));
  return card(`${NOTIFY_HOUR}시 점검`,
    h('label', { class: 'check', for: 'notify' }, box, `${NOTIFY_HOUR}시에 ${PASS_SCORE}점 미만이면 알림`),
    h('p', { class: 'hint', text: '서버가 없어서 허브가 열려 있거나 백그라운드에 살아 있을 때만 울린다. 아이폰은 홈 화면에 추가한 앱에서만 된다.' }));
}

function profileField(id, label, value, unit, attrs) {
  return h('div', { class: 'field' },
    h('label', { for: id, text: `${label} (${unit})` }),
    h('input', { type: 'number', id, name: id, value, inputmode: 'decimal', required: true, ...attrs }));
}

function profileCard(model, refresh) {
  const { profile } = model;
  const year = model.now.getFullYear();
  const weight = latestWeight(model.dailies.body);
  const kg = weight?.kg ?? profile.startWeightKg;
  const form = h('form', { class: 'profile-form', novalidate: true },
    h('div', { class: 'two-col' },
      profileField('birthYear', '출생 연도', profile.birthYear, '년', { step: 1, min: 1900, max: year }),
      profileField('heightCm', '키', profile.heightCm, 'cm', { step: 0.1, min: 100, max: 250 })),
    profileField('startWeightKg', '시작 체중', profile.startWeightKg, 'kg', { step: 0.1, min: 30, max: 300 }),
    h('button', { type: 'submit', text: '프로필 저장' }));
  form.addEventListener('submit', guard(APP_ID, (event) => {
    event.preventDefault();
    const result = validateProfile(Object.fromEntries(new FormData(form)), year);
    if (!result.ok) throw new Error(Object.values(result.errors)[0]);
    saveProfile(result.value);
    showMessage('프로필을 저장했다. 모든 앱에 반영된다.', 'success');
    refresh();
  }));
  return card('프로필',
    h('p', { class: 'profile-line num',
      text: `${ageFrom(profile.birthYear, year)}세 · 현재 ${formatKg(kg)}${weight ? ` (${weight.date})` : ' (시작 체중)'} · BMI ${bmi(kg, profile.heightCm) ?? '–'}` }),
    form);
}

function dangerCard(model, refresh) {
  const relock = confirmButton('마감 기록 다시 계산', '한 번 더 누르면 지금 기록으로 다시 확정한다', () => {
    const count = relockAll(model.settings.startDate, loadSnapshot().dailies, model.today);
    showMessage(`${count}일을 다시 확정했다.`, 'success');
    refresh();
  }, { appId: APP_ID });
  const reset = confirmButton('Life OS 전체 초기화', '한 번 더 누르면 모든 앱 기록이 사라진다', () => {
    const count = resetAll();
    showMessage(`${count}개 항목을 지웠다. 프로필은 남겼다.`, 'success');
    window.location.hash = '#/today';
    refresh();
  }, { appId: APP_ID });
  return card('위험 구역',
    h('p', { class: 'hint', text: '마감 확정은 기록 조작을 막는 장치다. 실제로 잘못 적은 기록을 고쳤거나 백업을 가져온 뒤에만 다시 계산해라.' }),
    relock,
    h('p', { class: 'hint', text: '전체 초기화는 8개 앱의 모든 기록을 지운다. 먼저 백업해라.' }),
    reset);
}

function rulesCard() {
  return h('details', { class: 'card' },
    h('summary', { class: 'card-title', text: '하드코어 규칙' }),
    h('ul', { class: 'rules' },
      h('li', { text: `하루 총점 = 앱 점수 × 가중치 합 ÷ 100. 소수점은 버린다.` }),
      h('li', { text: `${PASS_SCORE}점 이상이면 연속 +1, 못 넘기면 0으로 돌아간다.` }),
      h('li', { text: '2일 연속 미달은 노란 경고, 3일 연속은 경고 모드다.' }),
      h('li', { text: '마감은 23:59. 지난 날은 확정되고, 나중에 앱 기록을 고쳐도 점수는 안 바뀐다.' }),
      h('li', { text: '하루 XP = 그날 총점. 레벨 n에 필요한 누적 XP = 500 × n × (n+1) ÷ 2.' }),
      h('li', { text: '기록이 없는 앱은 그날 0점이다.' })),
    h('ul', { class: 'mini-list' }, SCORED_APPS.map((app) => h('li', {},
      h('span', {}, h('span', { class: `dot c-${app.id}`, 'aria-hidden': 'true' }), ` ${app.name}`),
      h('span', { class: 'num', text: `×${app.weight}` })))));
}

/**
 * @param {HTMLElement} main
 * @param {any} model
 * @param {() => void} refresh
 */
export function renderSettings(main, model, refresh) {
  mount(main,
    startDateCard(model, refresh),
    notifyCard(model, refresh),
    profileCard(model, refresh),
    backupCard(model, refresh),
    storageCard(model),
    dangerCard(model, refresh),
    rulesCard(),
    card('Life OS 앱 목록', appLinks(APP_ID)));
}
