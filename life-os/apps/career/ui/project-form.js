// Add or edit a portfolio project. Deliverables are one per line; existing lines keep their check.

import { confirmButton, guard, h, mount, showMessage } from '../../../shared/dom.js';
import { addProject, removeProject, updateProject } from '../data/projects-repo.js';
import { snapshot } from '../data/repo.js';
import { APP_ID, LIMITS, PROJECT_STATUS, PROJECT_STATUS_LABELS } from '../logic/constants.js';
import { goalOptions } from './options.js';
import { card, linkButton, selectField, textArea, textField } from './parts.js';

/**
 * Turns textarea lines into deliverables, keeping id/done of lines that did not change.
 * @param {string} text
 * @param {{id: string, text: string, done: boolean}[]} existing
 * @returns {{id?: string, text: string, done: boolean}[]}
 */
function parseDeliverables(text, existing) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean)
    .map((line) => existing.find((d) => d.text === line) ?? { text: line, done: false });
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, go: (hash: string) => void}} ctx
 * @param {string|null} id project to edit, null for a new one
 */
export function renderProjectForm(main, ctx, id) {
  const data = snapshot();
  const project = id ? data.projects.find((p) => p.id === id) : null;
  if (id && !project) {
    mount(main, card('프로젝트', h('p', { class: 'hint', text: '없는 프로젝트다.' }), linkButton('#/portfolio', '포트폴리오로')));
    return;
  }
  const title = textField({ label: '프로젝트 이름', name: 'p-title', value: project?.title, maxlength: LIMITS.title, required: true });
  const summary = textArea({ label: '한 줄 설명 (무엇을, 왜, 결과)', name: 'p-summary', value: project?.summary, maxlength: LIMITS.summary });
  const status = selectField({ label: '상태', name: 'p-status', value: project?.status ?? 'building', options: PROJECT_STATUS.map((s) => [s, PROJECT_STATUS_LABELS[s]]) });
  const link = textField({ label: '링크 (깃허브·배포 주소·글)', name: 'p-link', value: project?.link, maxlength: LIMITS.link, placeholder: 'https://' });
  link.input.type = 'url';
  link.input.inputMode = 'url';
  const goal = selectField({ label: '어느 목표의 증거인가', name: 'p-goal', value: project?.goalId ?? '', options: goalOptions(data.goals, ctx.today) });
  const deliverables = textArea({ label: `결과물 체크리스트 (한 줄에 하나, 최대 ${LIMITS.deliverables}개)`, name: 'p-deliv', maxlength: 1000, placeholder: 'README 작성\n배포\n회고 글' });
  deliverables.input.value = (project?.deliverables ?? []).map((d) => d.text).join('\n');
  deliverables.input.rows = 4;

  const save = guard(APP_ID, () => {
    const input = {
      title: title.input.value, summary: summary.input.value, status: status.input.value, link: link.input.value,
      goalId: goal.input.value || null, deliverables: parseDeliverables(deliverables.input.value, project?.deliverables ?? []),
    };
    if (project) updateProject(project.id, input, ctx.today);
    else addProject(input, ctx.today);
    showMessage(project ? '프로젝트 수정' : '프로젝트 추가', 'success');
    ctx.go('#/portfolio');
  });

  mount(main,
    card(project ? '프로젝트 수정' : '프로젝트 추가',
      title.wrap, summary.wrap, h('div', { class: 'two-col' }, status.wrap, goal.wrap), link.wrap, deliverables.wrap,
      h('p', { class: 'hint', text: '이번 달 할 일에 이 프로젝트를 연결하면 진척 시간이 여기 쌓이고, 14일 손 안 대면 경고가 뜬다.' }),
      h('div', { class: 'button-row' },
        h('button', { type: 'button', class: 'primary', text: '저장', onclick: save }),
        linkButton('#/portfolio', '취소')),
      project ? confirmButton('프로젝트 삭제', '한 번 더 누르면 지운다', () => {
        removeProject(project.id);
        showMessage('프로젝트를 지웠다', 'success');
        ctx.go('#/portfolio');
      }, { appId: APP_ID }) : null));
  title.input.focus();
}
