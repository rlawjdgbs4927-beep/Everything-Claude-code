// Backup import control, shared by settings and onboarding (restore on a new phone).

import { guard, h, showMessage } from '../../../shared/dom.js';
import { APP_ID } from '../logic/constants.js';
import { importBody } from '../data/repo.js';

function readFile(input, onDone) {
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
      onDone();
    }))
    .catch((error) => {
      console.error(`[${APP_ID}] import read failed`, error);
      showMessage('파일을 읽지 못했다', 'danger');
    })
    .finally(() => { input.value = ''; });
}

/**
 * A button-styled label + hidden file input that imports a body backup.
 * @param {string} text button text
 * @param {() => void} onDone called after a successful import
 * @returns {HTMLElement[]}
 */
export function importControl(text, onDone) {
  const id = 'import-file';
  const input = h('input', { id, type: 'file', accept: 'application/json,.json', class: 'visually-hidden' });
  input.addEventListener('change', () => readFile(input, onDone));
  return [h('label', { for: id, class: 'btn', text }), input];
}
