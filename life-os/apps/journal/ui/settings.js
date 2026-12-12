// Settings: goals, backup/restore, reset (2-step), Life OS app list.

import { readProfile, todayKey } from '../../../shared/store.js';
import { exportJournal, importJournal, resetJournal, saveSettings } from '../data/repo.js';
import { DEADLINE, MIN_CHARS_LIMITS } from '../logic/constants.js';
import { downloadJson, guard, h, section, showMessage } from './dom.js';

const APPS = [
  ['hub', '허브'], ['body', '몸'], ['knowledge', '지식'], ['planner', '일정'],
  ['money', '돈'], ['condition', '컨디션·외모'], ['journal', '회고'], ['career', '진로'],
];

/**
 * @param {{minChars: number}} settings
 * @param {(value: number) => void} onSubmit
 * @param {string} buttonText
 * @returns {HTMLFormElement}
 */
export function goalForm(settings, onSubmit, buttonText) {
  const input = h('input', {
    id: 'min-chars', type: 'number', inputmode: 'numeric', min: MIN_CHARS_LIMITS.min, max: MIN_CHARS_LIMITS.max, value: settings.minChars, required: true,
  });
  const submit = guard((event) => {
    event.preventDefault();
    onSubmit(Number(input.value));
  });
  return h('form', { class: 'field', onsubmit: submit },
    h('label', { for: 'min-chars', text: '한 줄 최소 글자 수' }), input,
    h('p', { class: 'hint', text: '이보다 짧으면 그 줄은 0점이다. 핑계 한 단어로 때우지 마라.' }),
    h('p', { class: 'hint', text: `마감 ${DEADLINE} (모든 앱 공통). 넘기면 마감 점수 10점이 없다.` }),
    h('button', { type: 'submit', class: 'primary', text: buttonText }));
}

function backupSection(ctx) {
  const doExport = guard(() => {
    downloadJson(`lifeos-journal-${todayKey()}.json`, exportJournal());
    showMessage('백업 파일을 저장했다', 'success');
  });
  const file = h('input', { id: 'import-file', type: 'file', accept: 'application/json,.json', class: 'visually-hidden' });
  file.addEventListener('change', async () => {
    const [picked] = file.files ?? [];
    if (!picked) return;
    try {
      const count = importJournal(JSON.parse(await picked.text()));
      showMessage(`가져오기 완료 (${count}개 항목)`, 'success');
      ctx.refresh();
    } catch (error) {
      console.error('[journal] import failed', error);
      showMessage(`가져오기 실패: ${error instanceof SyntaxError ? 'JSON 파일이 아니다' : error.message}`, 'danger');
    } finally {
      file.value = '';
    }
  });
  return section('백업',
    h('div', { class: 'button-row' },
      h('button', { type: 'button', onclick: doExport, text: '내보내기' }),
      h('label', { for: 'import-file', class: 'btn', text: '가져오기' }), file),
    h('p', { class: 'hint', text: '가져오기는 지금 회고 데이터를 덮어쓴다.' }));
}

function resetSection(ctx) {
  const confirm = h('button', { type: 'button', class: 'danger', hidden: true, text: '진짜 전부 지운다' });
  const start = h('button', { type: 'button', class: 'danger-outline', text: '회고 데이터 초기화' });
  start.addEventListener('click', () => {
    confirm.hidden = false;
    start.textContent = '취소';
    start.onclick = () => ctx.refresh();
  }, { once: true });
  confirm.addEventListener('click', guard(() => {
    resetJournal();
    showMessage('회고 데이터를 지웠다', 'success');
    ctx.refresh();
  }));
  return section('초기화', h('p', { class: 'hint', text: '회고·주간 한 줄·불편함 노트·설정이 모두 지워진다. 되돌릴 수 없다. 먼저 내보내기 해라.' }),
    h('div', { class: 'button-row' }, start, confirm));
}

function profileSection() {
  const p = readProfile();
  const age = new Date().getFullYear() - p.birthYear;
  return section('프로필', h('p', { class: 'num', text: `${p.sex === 'male' ? '남성' : '여성'} · ${age}세 · ${p.heightCm}cm` }),
    h('p', { class: 'hint', text: '프로필 수정은 허브에서 한다.' }));
}

function appLinks() {
  return section('Life OS 앱 목록', h('ul', { class: 'app-links' }, APPS.map(([id, name]) => h('li', {},
    h('a', { href: `../${id}/`, 'aria-current': id === 'journal' ? 'page' : null, text: name })))));
}

/**
 * @param {HTMLElement} main
 * @param {{settings: any, refresh: () => void}} ctx
 */
export function renderSettings(main, ctx) {
  const onGoal = (minChars) => {
    saveSettings({ minChars });
    showMessage('목표 저장했다. 오늘부터 적용된다.', 'success');
    ctx.refresh();
  };
  main.replaceChildren(
    section('목표', goalForm(ctx.settings, onGoal, '저장')),
    backupSection(ctx),
    resetSection(ctx),
    profileSection(),
    appLinks(),
  );
}
