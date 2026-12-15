// Settings (SPEC 8.4-8.5): goals, backup, reset, Life OS app list.

import { appLinks, confirmButton, downloadJson, guard, h, mount, showMessage } from '../../../shared/dom.js';
import { APP_ID } from '../logic/constants.js';
import { weightOn } from '../logic/weight.js';
import { exportBody, listProtein, listSets, listWeights, resetAll, saveSettings } from '../data/repo.js';
import { inAppBrowserName } from '../logic/env.js';
import { importControl } from './backup.js';
import { readProfile } from '../../../shared/store.js';
import { goalsForm } from './goals-form.js';
import { card } from './parts.js';

function goalsCard(ctx) {
  const weightKg = weightOn(listWeights(), ctx.today) ?? readProfile().startWeightKg;
  const form = goalsForm(ctx.settings, weightKg);
  const save = guard(APP_ID, () => {
    saveSettings(form.read(), ctx.today);
    showMessage('목표 저장. 오늘 점수부터 적용.', 'success');
    ctx.refresh();
  });
  return card('목표', form.element,
    h('p', { class: 'hint', text: '바꾼 목표는 오늘 점수부터 적용된다. 지난 날은 기록을 고칠 때 다시 계산된다.' }),
    h('button', { type: 'button', class: 'primary', text: '목표 저장', onclick: save }));
}

function backupCard(ctx) {
  const exportNow = guard(APP_ID, () => {
    downloadJson(`lifeos-body-${ctx.today}.json`, exportBody());
    showMessage('백업 파일 저장', 'success');
  });
  return card('데이터',
    h('div', { class: 'button-row' },
      h('button', { type: 'button', text: '내보내기', onclick: exportNow }),
      ...importControl('가져오기', () => ctx.refresh())),
    h('p', { class: 'hint', text: '가져오기는 몸 앱 데이터만 덮어쓴다. 형식이 틀린 파일은 거부한다.' }),
    confirmButton('데이터 초기화', '한 번 더 누르면 몸 기록 전부 지운다', () => {
      resetAll();
      showMessage('몸 앱 데이터를 지웠다', 'success');
      ctx.refresh();
    }, { appId: APP_ID }));
}

function whereRunning() {
  const inApp = inAppBrowserName(navigator.userAgent);
  if (inApp) return `${inApp} 안 브라우저 (기록이 지워질 수 있다)`;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  return standalone ? '홈 화면 앱' : '브라우저';
}

function storageCard() {
  const persisted = h('dd', { class: 'num', text: '확인 중' });
  if (navigator.storage?.persisted) {
    navigator.storage.persisted()
      .then((yes) => { persisted.textContent = yes ? '허용됨' : '브라우저가 정함'; })
      .catch(() => { persisted.textContent = '알 수 없음'; });
  } else {
    persisted.textContent = '지원 안 함';
  }
  const row = (label, value) => h('div', { class: 'kv' }, h('dt', { text: label }), typeof value === 'string' ? h('dd', { text: value }) : value);
  return card('저장 상태',
    h('dl', { class: 'kv-list' },
      row('저장된 기록', `세트 ${listSets().length} · 단백질 ${listProtein().length} · 체중 ${listWeights().length}`),
      row('지금 실행 위치', whereRunning()),
      row('영구 저장', persisted)),
    h('p', { class: 'hint', text: '기록은 이 폰의 이 브라우저 안에만 있다. 아이폰은 사파리와 홈 화면 앱의 저장소가 서로 따로라서, 한쪽에 쓴 기록이 다른 쪽엔 안 보인다. 한 곳에서만 써라. 옮기려면 여기서 내보내기 → 다른 쪽에서 가져오기.' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderSettings(main, ctx) {
  mount(main,
    goalsCard(ctx),
    storageCard(),
    backupCard(ctx),
    card('Life OS 앱 목록', appLinks(APP_ID)));
}
