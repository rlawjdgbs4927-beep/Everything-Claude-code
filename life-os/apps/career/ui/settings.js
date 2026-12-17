// Settings (SPEC 8.4-8.5): vision + daily target, backup, reset, Life OS app list.

import { appLinks, confirmButton, downloadJson, guard, h, mount, showMessage } from '../../../shared/dom.js';
import { exportCareer, resetAll } from '../data/projects-repo.js';
import { saveSettings, snapshot } from '../data/repo.js';
import { APP_ID, LIMITS } from '../logic/constants.js';
import { importControl } from './backup.js';
import { card, numberField, textField } from './parts.js';

function goalsCard(ctx) {
  const vision = textField({ label: '5년 비전 (한 줄)', name: 'vision', value: ctx.settings.vision, maxlength: LIMITS.vision });
  const target = numberField({ label: '하루 진로 목표 시간', name: 'target', value: ctx.settings.dailyTargetMin, unit: '분', min: LIMITS.dailyTargetMin[0], max: LIMITS.dailyTargetMin[1] });
  const save = guard(APP_ID, () => {
    saveSettings({ vision: vision.input.value, dailyTargetMin: target.input.value }, ctx.today);
    showMessage('저장. 오늘 점수부터 적용', 'success');
    ctx.refresh();
  });
  return card('목표', vision.wrap, target.wrap,
    h('p', { class: 'hint', text: '시간 점수(25점)는 이 목표 대비 비율로 붙는다. 지난 날 점수는 그날 기록을 고칠 때 다시 계산된다.' }),
    h('button', { type: 'button', class: 'primary', text: '저장', onclick: save }));
}

function rulesCard() {
  return h('details', { class: 'card rules-card' },
    h('summary', { class: 'card-title', text: '점수 규칙' }),
    h('ul', { class: 'rules' },
      h('li', { text: '진척 60점: 이번 달 할 일에 오늘 진척 1건 이상.' }),
      h('li', { text: '시간 25점: 오늘 진척 시간 ÷ 하루 목표.' }),
      h('li', { text: '집중 15점: 30일 안에 시험이 있는 자격증이 있으면 그 자격증 진척을 오늘 해야 한다. 없으면 이번 분기 목표 전부를 최근 7일 안에 한 번씩 건드려야 한다.' }),
      h('li', { text: '진척이 없는 날은 0점. 하루 마감은 23:59.' })));
}

function backupCard(ctx) {
  const data = snapshot();
  const exportNow = guard(APP_ID, () => {
    downloadJson(`lifeos-career-${ctx.today}.json`, exportCareer());
    showMessage('백업 파일 저장', 'success');
  });
  return card('데이터',
    h('p', { class: 'hint num', text: `목표 ${data.goals.length} · 할 일 ${data.tasks.length} · 진척 ${data.logs.length} · 프로젝트 ${data.projects.length}` }),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', text: '내보내기', onclick: exportNow }),
      ...importControl('가져오기', () => ctx.refresh())),
    h('p', { class: 'hint', text: '가져오기는 진로 앱 데이터만 바꾼다. 형식이 하나라도 틀린 파일은 통째로 거부한다. 자격증은 지식 앱 백업에 들어 있다.' }),
    confirmButton('데이터 초기화', '한 번 더 누르면 진로 기록 전부 지운다', () => {
      resetAll();
      showMessage('진로 앱 데이터를 지웠다', 'success');
      ctx.refresh();
    }, { appId: APP_ID }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderSettings(main, ctx) {
  mount(main, goalsCard(ctx), rulesCard(), backupCard(ctx), card('Life OS 앱 목록', appLinks(APP_ID)));
}
