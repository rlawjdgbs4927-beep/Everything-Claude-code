// Settings: goals, backup/restore, reset (2-step), Life OS app list.

import { downloadJson, h, mount, showMessage } from '../../../shared/dom.js';
import { todayKey } from '../../../shared/store.js';
import { exportKnowledge, importKnowledge, resetKnowledge, saveSettings } from '../data/repo.js';
import { DEADLINE, LIMITS, WEIGHTS } from '../logic/constants.js';
import { appLinks, confirmButton, field, safe, section } from './common.js';

/**
 * Goal form used by onboarding and settings.
 * @param {{dailyGoalMin: number, newCardsPerDay: number, yearlyBooks: number}} settings
 * @param {(goals: object) => void} onSubmit
 * @param {string} buttonText
 * @returns {HTMLFormElement}
 */
export function goalForm(settings, onSubmit, buttonText) {
  const num = (id, label, key) => field(id, label, {
    type: 'number', inputmode: 'numeric', min: LIMITS[key][0], max: LIMITS[key][1], value: settings[key], required: true,
  });
  const goal = num('goal-min', '하루 학습 목표 (분)', 'dailyGoalMin');
  const fresh = num('goal-new', '하루 새 카드 (장)', 'newCardsPerDay');
  const books = num('goal-books', '연간 독서 목표 (권)', 'yearlyBooks');
  const submit = safe((event) => {
    event.preventDefault();
    onSubmit({ dailyGoalMin: goal.input.value, newCardsPerDay: fresh.input.value, yearlyBooks: books.input.value });
  });
  return /** @type {HTMLFormElement} */ (h('form', { class: 'editor', onsubmit: submit },
    goal.field, fresh.field, books.field,
    h('p', { class: 'hint', text: '새 카드를 많이 넣을수록 다음 날 복습이 늘어난다. 하루 20장이면 몇 주 뒤 하루 100장 안팎.' }),
    h('button', { type: 'submit', class: 'primary', text: buttonText })));
}

function backupSection(ctx) {
  const doExport = safe(() => {
    downloadJson(`lifeos-knowledge-${todayKey()}.json`, exportKnowledge());
    showMessage('백업 파일을 저장했다', 'success');
  });
  const file = h('input', { id: 'import-file', type: 'file', accept: 'application/json,.json', class: 'visually-hidden' });
  file.addEventListener('change', async () => {
    const [picked] = file.files ?? [];
    if (!picked) return;
    try {
      const count = importKnowledge(JSON.parse(await picked.text()));
      showMessage(`가져오기 완료 (${count}개 항목)`, 'success');
      ctx.refresh();
    } catch (error) {
      console.error('[knowledge] import failed', error);
      showMessage(`가져오기 실패: ${error instanceof SyntaxError ? 'JSON 파일이 아니다' : error.message}`, 'danger');
    } finally {
      file.value = '';
    }
  });
  return section('백업',
    h('div', { class: 'button-row' },
      h('button', { type: 'button', onclick: doExport, text: '내보내기' }),
      h('label', { for: 'import-file', class: 'btn', text: '가져오기' }), file),
    h('p', { class: 'hint', text: '가져오기는 지금 지식 데이터를 전부 백업 내용으로 바꾼다.' }));
}

function resetSection(ctx) {
  return section('데이터 초기화',
    h('p', { class: 'hint', text: '공부 기록, 카드, 책, 배운 것, 점수가 전부 지워진다. 먼저 내보내기 해라.' }),
    confirmButton('지식 데이터 초기화', '한 번 더 누르면 전부 삭제', () => {
      resetKnowledge();
      showMessage('초기화했다', 'success');
      ctx.navigate('#/today');
      ctx.refresh();
    }, 'danger-outline'));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: object, refresh: () => void, navigate: (hash: string) => void}} ctx
 */
export function renderSettings(main, ctx) {
  mount(main,
    section('목표', goalForm(ctx.settings, (goals) => {
      saveSettings(goals, ctx.today);
      showMessage('목표를 바꿨다. 오늘 점수를 다시 계산했다', 'success');
      ctx.refresh();
    }, '저장')),
    section('점수 규칙',
      h('ul', { class: 'rules' },
        h('li', { text: `학습 시간 ${WEIGHTS.time}점: 목표 대비 비율 (목표 이상 만점)` }),
        h('li', { text: `복습 ${WEIGHTS.review}점: 오늘 복습할 카드를 0장 남겨야 만점. 남은 비율만큼 깎인다. 넘길 카드가 없으면 만점` }),
        h('li', { text: `오늘 배운 것 ${WEIGHTS.til}점: 1개 이상` }),
        h('li', { text: `마감 ${DEADLINE}. 기록이 하나도 없는 날은 0점` }))),
    backupSection(ctx),
    resetSection(ctx),
    section('Life OS 앱 목록', appLinks()));
}
