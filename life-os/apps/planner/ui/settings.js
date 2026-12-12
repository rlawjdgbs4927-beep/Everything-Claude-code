// Settings: goals, Google Calendar connection, data backup/reset, Life OS links.
import { h, field, section } from './dom.js';
import { guard, notify, notifyError } from './notify.js';
import * as repo from './repo.js';
import { exportData, importData, readProfile, APP_IDS } from '../../../shared/store.js';
import { startConnect, disconnect, isConnected, redirectUri } from './gcal-client.js';
import { validatePlannerBackup } from '../logic/backup.js';
import { validateClientId } from '../logic/gcal.js';
import { MIT_LIMIT_MIN, MIT_LIMIT_MAX } from '../logic/settings.js';

const APP_NAMES = Object.freeze({
  hub: '허브', body: '몸', knowledge: '지식', planner: '일정', money: '돈',
  condition: '컨디션·외모', journal: '회고', career: '진로',
});

/** @param {number} value @param {(n: number) => void} onchange */
export function mitSelect(value, onchange) {
  const options = [];
  for (let n = MIT_LIMIT_MIN; n <= MIT_LIMIT_MAX; n += 1) {
    options.push(h('option', { value: n, selected: n === value, text: `${n}개` }));
  }
  return h('select', { onchange: (e) => onchange(Number(e.target.value)) }, options);
}

function goalsCard(ctx) {
  const select = mitSelect(ctx.settings.mitLimit, (n) => guard(() => {
    repo.saveSettings({ mitLimit: n });
    notify('저장했다.', 'success');
    ctx.refresh();
  }));
  return section('목표', field('하루 MIT 최대 개수', select),
    h('p', { class: 'hint', text: '점수 = 할 일 완료 60점(최소 3개 기준) + MIT 완료 40점. MIT 안 정하면 40점 날아간다.' }));
}

function gcalGuide() {
  return h('details', {}, h('summary', { text: '클라이언트 ID 만드는 법' }),
    h('ol', { class: 'guide' },
      h('li', { text: 'Google Cloud 콘솔에서 프로젝트를 만들고 Google Calendar API를 켠다.' }),
      h('li', { text: 'OAuth 동의 화면을 만들고 테스트 사용자에 내 구글 계정을 넣는다.' }),
      h('li', { text: '사용자 인증 정보 → OAuth 클라이언트 ID → 웹 애플리케이션.' }),
      h('li', {}, '승인된 리디렉션 URI에 이 주소를 넣는다: ', h('code', { text: redirectUri() })),
      h('li', { text: '만들어진 클라이언트 ID를 위 칸에 붙여넣고 저장.' })));
}

function gcalCard(ctx) {
  const input = h('input', { type: 'text', value: ctx.settings.gcalClientId, placeholder: '…apps.googleusercontent.com', autocomplete: 'off', spellcheck: 'false' });
  const save = (e) => {
    e.preventDefault();
    const value = input.value.trim();
    const res = value === '' ? { ok: true, value: '' } : validateClientId(value);
    if (!res.ok) return notify(res.error, 'danger');
    guard(() => { repo.saveSettings({ gcalClientId: res.value }); if (!res.value) disconnect(); notify('저장했다.', 'success'); ctx.refresh(); });
  };
  const connected = isConnected();
  const configured = Boolean(ctx.settings.gcalClientId);
  return section('구글 캘린더',
    h('p', { class: 'hint', text: configured ? (connected ? '연결됨. 일정을 읽고 추가·삭제한다.' : '연결 안 됨. 1시간마다 다시 연결이 필요할 수 있다.') : '클라이언트 ID를 넣어야 연결할 수 있다.' }),
    h('form', { class: 'stack', onsubmit: save }, field('OAuth 클라이언트 ID', input), h('button', { type: 'submit', class: 'btn ghost', text: '저장' })),
    configured ? h('div', { class: 'row' },
      connected
        ? h('button', { type: 'button', class: 'btn ghost', text: '연결 끊기', onclick: () => { disconnect(); ctx.refresh(); } })
        : h('button', { type: 'button', class: 'btn', text: '구글 캘린더 연결', onclick: () => startConnect(ctx.settings.gcalClientId) })) : null,
    gcalGuide());
}

function download(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: `lifeos-planner-${data.exportedAt.slice(0, 10)}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function importFile(file, ctx) {
  try {
    const res = validatePlannerBackup(JSON.parse(await file.text()));
    if (!res.ok) return notify(res.error, 'danger');
    importData(res.value);
    repo.migrateTasks();
    notify('가져왔다.', 'success');
    ctx.refresh();
  } catch (error) {
    notifyError(error, '파일을 읽지 못했다. 백업 JSON인지 확인해.');
  }
}

function resetControls(ctx) {
  const confirmBox = h('div', { class: 'stack', hidden: true },
    h('p', { class: 'warn', text: '일정 앱의 할 일·반복·목표·점수 기록이 전부 지워진다. 되돌릴 수 없다.' }),
    h('button', { type: 'button', class: 'btn danger', text: '정말 전부 지운다', onclick: () => guard(() => {
      repo.resetPlanner();
      disconnect();
      notify('초기화했다.', 'success');
      ctx.refresh();
    }) }));
  const first = h('button', { type: 'button', class: 'btn ghost danger-text', text: '데이터 초기화', onclick: () => { confirmBox.hidden = false; first.hidden = true; } });
  return h('div', { class: 'stack' }, first, confirmBox);
}

function dataCard(ctx) {
  const file = h('input', { type: 'file', accept: 'application/json,.json', onchange: (e) => e.target.files[0] && importFile(e.target.files[0], ctx) });
  return section('데이터',
    h('button', { type: 'button', class: 'btn ghost', text: '이 앱 데이터 내보내기', onclick: () => guard(() => download(exportData('planner'))) }),
    field('백업 가져오기 (JSON)', file),
    resetControls(ctx));
}

function profileCard() {
  const p = readProfile();
  return section('프로필',
    h('p', { class: 'hint', text: `${p.birthYear}년생 · ${p.heightCm}cm · ${p.timeZone}. 수정은 허브에서 한다.` }));
}

function linksCard() {
  const order = ['hub', ...APP_IDS.filter((id) => id !== 'hub')];
  return section('Life OS 앱 목록', h('ul', { class: 'links' }, order.map((id) =>
    h('li', {}, h('a', { href: `../${id}/`, class: id === 'planner' ? 'is-current' : '', text: APP_NAMES[id] ?? id })))));
}

/** @param {HTMLElement} root @param {object} ctx */
export function renderSettings(root, ctx) {
  root.replaceChildren(goalsCard(ctx), gcalCard(ctx), dataCard(ctx), profileCard(), linksCard());
}
