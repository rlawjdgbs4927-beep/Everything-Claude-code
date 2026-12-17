// Quarter review: score every goal of the quarter, then done / carry to next quarter / drop.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { saveReview } from '../data/projects-repo.js';
import { snapshot } from '../data/repo.js';
import { APP_ID, LIMITS, REVIEW_DECISION_LABELS, REVIEW_DECISIONS } from '../logic/constants.js';
import { isQuarterKey, nextQuarter, quarterLabel, quarterOf } from '../logic/dates.js';
import { goalRatio, krCurrent } from '../logic/goals.js';
import { card, linkButton, numberField, percent, textArea } from './parts.js';

function decisionRow(goal, data) {
  const ratio = goalRatio(goal, data.logs, data.tasks);
  const suggested = ratio !== null && ratio >= 1 ? 'done' : 'carry';
  let decision = suggested;
  const score = numberField({ label: '자기 점수', name: `score-${goal.id}`, value: ratio === null ? 5 : Math.round(ratio * 10), unit: '/10', min: LIMITS.selfScore[0], max: LIMITS.selfScore[1] });
  const buttons = REVIEW_DECISIONS.map((d) => h('button', {
    type: 'button', class: 'toggle', 'aria-pressed': String(d === suggested), text: REVIEW_DECISION_LABELS[d],
    onclick: (event) => {
      decision = d;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
    },
  }));
  const element = h('li', { class: 'review-goal' },
    h('h3', { class: 'goal-title', text: goal.title }),
    ratio !== null ? h('div', { class: 'kr-head' }, h('span', { text: '달성률' }), h('span', { class: 'num', text: percent(ratio) })) : null,
    ratio !== null ? progressBar(ratio, `${goal.title} 달성률`) : null,
    goal.keyResults.length ? h('ul', { class: 'mini-list' }, goal.keyResults.map((kr) => h('li', {},
      h('span', { text: kr.title }), h('span', { class: 'num', text: `${krCurrent(kr.id, data.logs)}/${kr.target}${kr.unit}` })))) : null,
    score.wrap,
    h('div', { class: 'toggle-row', role: 'group', 'aria-label': `${goal.title} 결정` }, buttons));
  return { element, read: () => ({ goalId: goal.id, selfScore: score.input.value, decision }) };
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, go: (hash: string) => void}} ctx
 * @param {string} quarterParam
 */
export function renderReview(main, ctx, quarterParam) {
  const quarter = isQuarterKey(quarterParam) ? quarterParam : quarterOf(ctx.today);
  const data = snapshot();
  const goals = data.goals.filter((g) => g.horizon === 'quarter' && g.period === quarter && g.status === 'active');
  if (goals.length === 0) {
    mount(main, card(`${quarterLabel(quarter)} 리뷰`, h('p', { class: 'hint', text: '리뷰할 진행 중 목표가 없다.' }), linkButton('#/goals', '목표로')));
    return;
  }
  const rows = goals.map((g) => decisionRow(g, data));
  const lesson = textArea({ label: '이번 분기에 배운 것 하나', name: 'lesson', maxlength: LIMITS.lesson, placeholder: '다음 분기에 바꿀 것까지' });
  const save = guard(APP_ID, () => {
    saveReview({ quarter, decisions: rows.map((r) => r.read()), lesson: lesson.input.value }, ctx.today);
    showMessage(`${quarterLabel(quarter)} 리뷰 끝. ${quarterLabel(nextQuarter(quarter))} 목표를 점검해라`, 'success');
    ctx.go('#/goals');
  });
  mount(main,
    card(`${quarterLabel(quarter)} 리뷰`,
      h('p', { class: 'hint', text: '목표마다 점수를 매기고 결정해라. "다음 분기로"는 핵심 결과 진행을 그대로 들고 간다.' }),
      h('ul', { class: 'review-list' }, rows.map((r) => r.element)),
      lesson.wrap,
      h('div', { class: 'button-row' },
        h('button', { type: 'button', class: 'primary', text: '리뷰 저장', onclick: save }),
        linkButton('#/goals', '나중에'))));
}
