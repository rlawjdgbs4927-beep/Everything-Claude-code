// Whole-Life-OS backup: export everything, import with a preview and a 2-step confirm,
// and storage usage (localStorage is about 5MB, SPEC 5.3).

import { LIFE_OS_APPS, confirmButton, downloadJson, guard, h, progressBar, showMessage } from '../../../shared/dom.js';
import { backupAgeDays, backupFileName, formatBytes, inspectBackup } from '../logic/backup.js';
import { APP_ID } from '../logic/constants.js';
import { exportAll, importAll } from '../data/repo.js';
import { card } from './parts.js';

const QUOTA_CHARS = 5 * 1024 * 1024; // browsers allow about 5M UTF-16 characters per origin
const BYTES_PER_CHAR = 2;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const appName = (id) => LIFE_OS_APPS.find(([appId]) => appId === id)?.[1] ?? id;

function lastBackupLine(model) {
  const age = backupAgeDays(model.settings.lastBackupAt, model.now);
  if (age === null) return '아직 한 번도 안 했다.';
  return age === 0 ? '마지막 백업: 오늘.' : `마지막 백업: ${age}일 전.`;
}

function previewOf(check) {
  const exported = check.exportedAt ? new Date(check.exportedAt).toLocaleString('ko-KR') : '날짜 없음';
  return h('div', { class: 'preview' },
    h('p', { text: `백업 시각: ${exported}` }),
    h('ul', { class: 'mini-list' },
      Object.entries(check.apps).map(([id, count]) => h('li', {}, h('span', { text: appName(id) }), h('span', { class: 'num', text: `${count}개` }))),
      check.hasProfile ? h('li', {}, h('span', { text: '프로필' }), h('span', { text: '포함' })) : null));
}

function importer(refresh) {
  const slot = h('div', { class: 'import-slot', 'aria-live': 'polite' });
  const input = h('input', { type: 'file', id: 'import-file', accept: 'application/json,.json' });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('파일이 너무 크다. Life OS 백업이 맞는지 확인해라.');
      const parsed = JSON.parse(await file.text());
      const check = inspectBackup(parsed);
      if (!check.ok) throw new Error(check.error);
      slot.replaceChildren(previewOf(check), confirmButton('이 백업으로 덮어쓰기', '한 번 더 누르면 덮어쓴다', () => {
        const written = importAll(parsed);
        showMessage(`${written}개 항목을 가져왔다.`, 'success');
        refresh();
      }, { appId: APP_ID }));
    } catch (error) {
      console.error('[hub] import failed', error);
      slot.replaceChildren(h('p', { class: 'notice warn', text: error instanceof SyntaxError ? 'JSON 파일이 아니다.' : error.message }));
    }
  });
  return h('div', { class: 'field' }, h('label', { for: 'import-file', text: '백업 파일 가져오기' }), input, slot,
    h('p', { class: 'hint', text: '같은 항목은 파일 내용으로 덮어쓴다. 파일에 없는 기록은 그대로 둔다.' }));
}

/**
 * @param {any} model
 * @param {() => void} refresh
 * @returns {HTMLElement}
 */
export function backupCard(model, refresh) {
  const exportButton = h('button', { type: 'button', class: 'primary', text: '전체 백업 내보내기' });
  exportButton.addEventListener('click', guard(APP_ID, () => {
    downloadJson(backupFileName(model.today), exportAll());
    showMessage('백업 파일을 저장했다. 폰 밖(클라우드·PC)에도 옮겨둬라.', 'success');
    refresh();
  }));
  return card('전체 백업',
    h('p', { class: 'hint', text: `${lastBackupLine(model)} 모든 앱 기록이 파일 하나로 나온다. 사진은 각 앱의 "사진 내보내기"로 따로 챙겨라.` }),
    exportButton,
    importer(refresh));
}

/**
 * @param {any} model
 * @returns {HTMLElement}
 */
export function storageCard(model) {
  const ratio = model.storageChars / QUOTA_CHARS;
  return card('저장 공간',
    progressBar(ratio, '저장 공간 사용량'),
    h('p', { class: ratio > 0.8 ? 'notice warn' : 'hint',
      text: `약 ${formatBytes(model.storageChars * BYTES_PER_CHAR)} 사용 (한도의 ${Math.round(ratio * 100)}%).${ratio > 0.8 ? ' 곧 찬다. 백업하고 오래된 기록을 정리해라.' : ''}` }));
}
