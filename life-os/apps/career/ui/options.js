// Select options and labels for goals, certs and projects, used by several forms.

import { HORIZON_LABELS, HORIZONS } from '../logic/constants.js';
import { quarterLabel, quarterOf } from '../logic/dates.js';

/**
 * @param {{horizon: string, period: string}} goal
 * @returns {string} '2027년 1분기' / '2031년까지'
 */
export function periodLabel(goal) {
  return goal.horizon === 'quarter' ? quarterLabel(goal.period) : `${goal.period}년까지`;
}

/**
 * Active goals as [id, label] for linking a task or project. Current-quarter goals first.
 * @param {any[]} goals
 * @param {string} today
 * @param {string} emptyText
 * @returns {[string, string][]}
 */
export function goalOptions(goals, today, emptyText = '연결 없음') {
  const quarter = quarterOf(today);
  const rank = (g) => (g.horizon === 'quarter' && g.period === quarter ? -1 : HORIZONS.indexOf(g.horizon) === -1 ? 9 : 3 - HORIZONS.indexOf(g.horizon));
  const active = goals.filter((g) => g.status === 'active').sort((a, b) => rank(a) - rank(b));
  return [['', emptyText], ...active.map((g) => [g.id, `[${HORIZON_LABELS[g.horizon]}] ${g.title}`])];
}

/**
 * @param {any[]} certs knowledge certs
 * @returns {[string, string][]}
 */
export function certOptions(certs) {
  return [['', '자격증 연결 없음'], ...certs.filter((c) => c.status === 'preparing').map((c) => [c.id, c.name])];
}

/**
 * @param {any[]} projects
 * @returns {[string, string][]}
 */
export function projectOptions(projects) {
  return [['', '프로젝트 연결 없음'], ...projects.filter((p) => p.status !== 'shipped').map((p) => [p.id, p.title])];
}
