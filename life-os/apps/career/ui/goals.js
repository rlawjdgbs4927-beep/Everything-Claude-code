// Goals: vision, time left, the 5년 → 3년 → 1년 → 분기 tree with key results and pace,
// knowledge certs linked to goals (read-only), and closed goals + past reviews.

import { confirmButton, guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { listReviews } from '../data/projects-repo.js';
import { setGoalStatus, snapshot } from '../data/repo.js';
import { reviewDue } from '../logic/alerts.js';
import { certBadge, hoursRatio, knowledgeMinutes } from '../logic/certs.js';
import { APP_ID, GOAL_STATUS_LABELS, HORIZON_LABELS, HORIZONS, KNOWLEDGE_CERTS_URL } from '../logic/constants.js';
import { diffDays, quarterElapsed, quarterLabel, quarterOf, quarterRange, yearElapsed } from '../logic/dates.js';
import { buildTree, goalRatio, krCurrent, paceOf } from '../logic/goals.js';
import { periodLabel } from './options.js';
import { badge, card, linkButton, percent } from './parts.js';

function gauge(label, ratio, left) {
  return h('div', { class: 'gauge' },
    h('div', { class: 'gauge-head' }, h('span', { text: label }), h('span', { class: 'num', text: `${percent(ratio)} 지남 · ${left}일 남음` })),
    progressBar(ratio, `${label} 지난 비율`));
}

function topCard(ctx) {
  const year = ctx.today.slice(0, 4);
  const quarter = quarterOf(ctx.today);
  return h('section', { class: 'vision', 'aria-label': '5년 비전' },
    h('p', { class: 'hero-kicker', text: '5년 비전' }),
    h('blockquote', { class: 'vision-text', text: ctx.settings.vision || '비전이 비어 있다. 설정에서 한 줄 써라.' }),
    gauge(`${year}년`, yearElapsed(ctx.today), diffDays(ctx.today, `${year}-12-31`)),
    gauge(quarterLabel(quarter), quarterElapsed(ctx.today), diffDays(ctx.today, quarterRange(quarter).end)));
}

function krList(goal, data) {
  if (goal.keyResults.length === 0) return null;
  return h('ul', { class: 'kr-list' }, goal.keyResults.map((kr) => {
    const current = krCurrent(kr.id, data.logs);
    return h('li', { class: current >= kr.target ? 'met' : '' },
      h('div', { class: 'kr-head' }, h('span', { text: kr.title }), h('span', { class: 'num', text: `${current}/${kr.target}${kr.unit}` })),
      progressBar(current / kr.target, `${kr.title} 진행`));
  }));
}

function goalActions(goal, ctx) {
  const close = (status, message) => guard(APP_ID, () => {
    setGoalStatus(goal.id, status, ctx.today);
    showMessage(message, 'success');
    ctx.refresh();
  });
  if (goal.status !== 'active') {
    return h('div', { class: 'goal-actions' }, h('button', { type: 'button', class: 'sm', text: '다시 열기', onclick: close('active', '다시 진행 중') }));
  }
  const next = HORIZONS[HORIZONS.indexOf(goal.horizon) + 1];
  return h('div', { class: 'goal-actions' },
    next ? linkButton(`#/goals/new/${next}/${goal.id}`, `+ ${HORIZON_LABELS[next]} 목표`, 'btn sm') : null,
    linkButton(`#/goals/edit/${goal.id}`, '수정', 'btn sm'),
    h('button', { type: 'button', class: 'sm', text: '달성', onclick: close('done', `달성: ${goal.title}`) }),
    confirmButton('포기', '정말 포기?', close('dropped', '포기로 닫았다'), { appId: APP_ID, className: 'sm danger-outline' }));
}

function goalNode(node, data, ctx) {
  const { goal } = node;
  const ratio = goalRatio(goal, data.logs, data.tasks);
  const pace = paceOf(goal, ctx.today, data.logs, data.tasks);
  const certs = data.certs.filter((c) => goal.certIds.includes(c.id));
  return h('li', { class: `goal-node h-${goal.horizon}${goal.status === 'done' ? ' achieved' : ''}`, 'data-goal': goal.id },
    h('article', { class: 'goal' },
      h('div', { class: 'goal-head' },
        badge(HORIZON_LABELS[goal.horizon], 'accent'), h('span', { class: 'goal-period', text: periodLabel(goal) }),
        goal.status === 'done' ? badge('달성', 'ok') : null),
      h('h3', { class: 'goal-title', text: goal.title }),
      goal.why ? h('p', { class: 'goal-why', text: goal.why }) : null,
      ratio !== null && goal.keyResults.length === 0 ? h('div', { class: 'kr-head' }, h('span', { text: '할 일 완료' }), h('span', { class: 'num', text: percent(ratio) })) : null,
      krList(goal, data),
      pace?.behind ? h('p', { class: 'pace warn-text', text: `뒤처짐: 분기 ${percent(pace.expected)} 지났는데 ${percent(pace.actual)}` }) : null,
      certs.length ? h('div', { class: 'chip-row' }, certs.map((c) => badge(`${c.name} ${certBadge(c, ctx.today)}`, c.status === 'acquired' ? 'ok' : 'accent'))) : null,
      goalActions(goal, ctx)),
    node.children.length ? h('ul', { class: 'goal-children' }, node.children.map((c) => goalNode(c, data, ctx))) : null);
}

function treeCard(data, ctx) {
  const { roots, orphans } = buildTree(data.goals);
  const addRow = h('div', { class: 'button-row' }, HORIZONS.map((hz) => linkButton(`#/goals/new/${hz}`, `+ ${HORIZON_LABELS[hz]}`, 'btn sm')));
  return card('목표 사다리',
    roots.length ? h('ul', { class: 'goal-tree' }, roots.map((n) => goalNode(n, data, ctx))) : h('p', { class: 'hint', text: '5년 목표부터 세워라. 그 아래로 3년 → 1년 → 분기 → 이번 달 할 일.' }),
    orphans.length ? h('div', { class: 'orphans' },
      h('p', { class: 'warn-text', text: `상위 목표와 연결 안 된 목표 ${orphans.length}개. 수정에서 상위 목표를 골라라.` }),
      h('ul', { class: 'goal-tree' }, orphans.map((n) => goalNode(n, data, ctx)))) : null,
    addRow);
}

function certsCard(data, ctx) {
  const linkedGoals = (cert) => data.goals.filter((g) => g.status === 'active' && g.certIds.includes(cert.id)).map((g) => g.title);
  const careerMinutes = (cert) => {
    const ids = new Set(data.tasks.filter((t) => t.certId === cert.id).map((t) => t.id));
    return data.logs.filter((l) => ids.has(l.taskId)).reduce((s, l) => s + l.minutes, 0);
  };
  const rows = data.certs.map((cert) => {
    const studied = knowledgeMinutes(cert, data.sessions);
    const ratio = hoursRatio(studied, cert.targetHours);
    const goals = linkedGoals(cert);
    return h('li', { class: 'cert' },
      h('div', { class: 'cert-head' }, h('strong', { text: cert.name }), badge(certBadge(cert, ctx.today), cert.status === 'acquired' ? 'ok' : 'accent')),
      ratio !== null ? h('div', { class: 'kr-head' }, h('span', { text: `지식 앱 공부 ${formatMinutes(studied)}` }), h('span', { class: 'num', text: `목표 ${cert.targetHours}시간의 ${percent(ratio)}` })) : null,
      ratio !== null ? progressBar(ratio, `${cert.name} 공부 시간`) : null,
      h('p', { class: goals.length ? 'hint' : 'hint warn-text', text: goals.length ? `목표: ${goals.join(', ')} · 진로 진척 ${formatMinutes(careerMinutes(cert))}` : '어느 목표에도 연결 안 됨. 목표 수정에서 연결해라.' }));
  });
  return card('자격증 (지식 앱)',
    rows.length ? h('ul', { class: 'cert-list' }, rows) : h('p', { class: 'hint', text: '자격증은 지식 앱에서 입력한다. 여기서는 목표와 연결해서 본다.' }),
    linkButton(KNOWLEDGE_CERTS_URL, '지식 앱에서 자격증 추가·수정'));
}

function historyCard(data) {
  const closed = data.goals.filter((g) => g.status === 'dropped' || g.status === 'carried');
  const reviews = listReviews();
  if (closed.length === 0 && reviews.length === 0) return null;
  const avg = (r) => (r.decisions.length ? (r.decisions.reduce((s, d) => s + d.selfScore, 0) / r.decisions.length).toFixed(1) : '-');
  return h('details', { class: 'card' },
    h('summary', { class: 'card-title', text: `지난 목표 ${closed.length} · 분기 리뷰 ${reviews.length}` }),
    reviews.length ? h('ul', { class: 'mini-list' }, reviews.map((r) => h('li', {},
      h('span', { text: `${quarterLabel(r.quarter)} · 평균 ${avg(r)}/10` }), h('span', { class: 'hint', text: r.lesson || '배운 점 없음' })))) : null,
    closed.length ? h('ul', { class: 'mini-list' }, closed.map((g) => h('li', {},
      h('span', { text: `[${HORIZON_LABELS[g.horizon]}] ${g.title}` }), h('span', { class: 'hint', text: GOAL_STATUS_LABELS[g.status] })))) : null);
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderGoals(main, ctx) {
  const data = snapshot();
  const due = reviewDue(data, ctx.today);
  mount(main,
    topCard(ctx),
    due ? h('p', { class: `alert ${due.overdue ? 'danger' : 'warning'} solo` },
      h('span', { class: 'alert-text', text: `${quarterLabel(due.quarter)} 리뷰 ${due.overdue ? '밀림' : `D-${due.daysLeft}`}` }),
      h('a', { class: 'alert-link', href: `#/goals/review/${due.quarter}`, text: '리뷰 하기' })) : null,
    treeCard(data, ctx),
    certsCard(data, ctx),
    historyCard(data));
}
