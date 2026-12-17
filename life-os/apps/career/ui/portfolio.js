// Portfolio: projects with status, link, deliverables checklist, time spent, idle warnings.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { toggleDeliverable, updateProject } from '../data/projects-repo.js';
import { snapshot } from '../data/repo.js';
import { projectLastTouched } from '../logic/alerts.js';
import { APP_ID, PROJECT_STALE_DAYS, PROJECT_STATUS, PROJECT_STATUS_LABELS } from '../logic/constants.js';
import { diffDays } from '../logic/dates.js';
import { badge, card, linkButton, percent, selectField, stat } from './parts.js';

const STATUS_ORDER = { building: 0, idea: 1, shipped: 2 };

function projectMinutes(project, data) {
  const ids = new Set(data.tasks.filter((t) => t.projectId === project.id).map((t) => t.id));
  return data.logs.filter((l) => ids.has(l.taskId)).reduce((s, l) => s + l.minutes, 0);
}

function deliverableList(project, ctx) {
  if (project.deliverables.length === 0) return null;
  const toggle = (d) => guard(APP_ID, () => {
    toggleDeliverable(project.id, d.id);
    ctx.refresh(`[data-deliverable="${d.id}"]`);
  });
  const done = project.deliverables.filter((d) => d.done).length;
  return h('div', { class: 'deliverables' },
    h('div', { class: 'kr-head' }, h('span', { text: '결과물' }), h('span', { class: 'num', text: `${done}/${project.deliverables.length} · ${percent(done / project.deliverables.length)}` })),
    progressBar(done / project.deliverables.length, `${project.title} 결과물 완료율`),
    h('ul', { class: 'check-list' }, project.deliverables.map((d) => h('li', {},
      h('button', { type: 'button', class: 'check-btn', 'data-deliverable': d.id, 'aria-pressed': String(d.done), onclick: toggle(d) },
        h('span', { class: 'box', 'aria-hidden': 'true', text: d.done ? '✓' : '' }), h('span', { text: d.text }))))));
}

function projectCard(project, data, ctx) {
  const last = projectLastTouched(project, data);
  const idle = last ? diffDays(last, ctx.today) : 0;
  const stale = project.status === 'building' && idle >= PROJECT_STALE_DAYS;
  const goal = data.goals.find((g) => g.id === project.goalId);
  const minutes = projectMinutes(project, data);
  const status = selectField({ label: '상태', name: `status-${project.id}`, value: project.status, options: PROJECT_STATUS.map((s) => [s, PROJECT_STATUS_LABELS[s]]) });
  status.input.addEventListener('change', guard(APP_ID, () => {
    updateProject(project.id, { status: status.input.value }, ctx.today);
    showMessage(status.input.value === 'shipped' ? `공개: ${project.title}` : '상태 변경', 'success');
    ctx.refresh();
  }));
  return h('article', { class: `card project ${project.status}${stale ? ' stale' : ''}`, 'data-project': project.id },
    h('div', { class: 'goal-head' },
      badge(PROJECT_STATUS_LABELS[project.status], project.status === 'shipped' ? 'ok' : project.status === 'building' ? 'accent' : ''),
      stale ? badge(`${idle}일 방치`, 'warn') : null,
      project.shippedDate ? h('span', { class: 'goal-period', text: `${project.shippedDate} 공개` }) : null),
    h('h3', { class: 'goal-title', text: project.title }),
    project.summary ? h('p', { class: 'goal-why', text: project.summary }) : null,
    project.link ? h('a', { class: 'project-link', href: project.link, target: '_blank', rel: 'noopener noreferrer', text: project.link.replace(/^https?:\/\//, '') }) : null,
    h('p', { class: 'hint' }, goal ? `목표: ${goal.title}` : '목표 연결 없음', ` · 진척 ${formatMinutes(minutes)}`, last ? ` · 마지막 작업 ${idle === 0 ? '오늘' : `${idle}일 전`}` : ''),
    deliverableList(project, ctx),
    h('div', { class: 'two-col' }, status.wrap, linkButton(`#/portfolio/edit/${project.id}`, '수정', 'btn')));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: (focus?: string) => void}} ctx
 */
export function renderPortfolio(main, ctx) {
  const data = snapshot();
  const projects = [...data.projects].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const count = (s) => projects.filter((p) => p.status === s).length;
  mount(main,
    h('section', { class: 'hero compact', 'aria-label': '포트폴리오 요약' },
      h('p', { class: 'hero-kicker', text: '공개한 결과물' }),
      h('div', { class: 'hero-score' }, h('strong', { class: 'big num', text: String(count('shipped')) }), h('span', { class: 'unit', text: '개' })),
      h('div', { class: 'stat-row' }, stat('만드는 중', `${count('building')}개`), stat('구상', `${count('idea')}개`),
        stat('결과물 체크', `${projects.flatMap((p) => p.deliverables).filter((d) => d.done).length}개`))),
    linkButton('#/portfolio/new', '+ 프로젝트 추가', 'btn add-btn'),
    projects.length
      ? projects.map((p) => projectCard(p, data, ctx))
      : card(null, h('p', { class: 'hint', text: '말이 아니라 링크로 증명한다. 깃허브 저장소, 배포 주소, 블로그 글. 만드는 중인 것부터 올려라.' })));
}
