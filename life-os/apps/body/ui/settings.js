// Settings (SPEC 8.4-8.5): goals, backup, reset, Life OS app list.

import { appLinks, confirmButton, downloadJson, guard, h, mount, showMessage } from '../../../shared/dom.js';
import { APP_ID } from '../logic/constants.js';
import { weightOn } from '../logic/weight.js';
import { exportBody, importBody, listWeights, resetAll, saveSettings } from '../data/repo.js';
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

function readFile(input, ctx) {
  const [file] = input.files ?? [];
  if (!file) return;
  file.text()
    .then(guard(APP_ID, (text) => {
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('JSON 파일이 아니다');
      }
      const count = importBody(parsed);
      showMessage(`가져오기 완료 (${count}개 항목)`, 'success');
      ctx.refresh();
    }))
    .catch((error) => {
      console.error(`[${APP_ID}] import read failed`, error);
      showMessage('파일을 읽지 못했다', 'danger');
    })
    .finally(() => { input.value = ''; });
}

function backupCard(ctx) {
  const fileInput = h('input', { id: 'import-file', type: 'file', accept: 'application/json,.json', class: 'visually-hidden' });
  fileInput.addEventListener('change', () => readFile(fileInput, ctx));
  const exportNow = guard(APP_ID, () => {
    downloadJson(`lifeos-body-${ctx.today}.json`, exportBody());
    showMessage('백업 파일 저장', 'success');
  });
  return card('데이터',
    h('div', { class: 'button-row' },
      h('button', { type: 'button', text: '내보내기', onclick: exportNow }),
      h('label', { for: 'import-file', class: 'btn', text: '가져오기' }), fileInput),
    h('p', { class: 'hint', text: '가져오기는 몸 앱 데이터만 덮어쓴다. 형식이 틀린 파일은 거부한다.' }),
    confirmButton('데이터 초기화', '한 번 더 누르면 몸 기록 전부 지운다', () => {
      resetAll();
      showMessage('몸 앱 데이터를 지웠다', 'success');
      ctx.refresh();
    }, { appId: APP_ID }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderSettings(main, ctx) {
  mount(main,
    goalsCard(ctx),
    backupCard(ctx),
    card('Life OS 앱 목록', appLinks(APP_ID)));
}
