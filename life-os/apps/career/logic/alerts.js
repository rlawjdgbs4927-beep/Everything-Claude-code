// Hardcore warnings for the today screen: stalls, deadline, review due, empty month, idle projects.

import { PROJECT_STALE_DAYS, REVIEW_WINDOW_DAYS, STALL_DAYS } from './constants.js';
import { deadlineCert } from './certs.js';
import { diffDays, monthKey, prevQuarter, quarterOf, quarterRange } from './dates.js';
import { subtreeIds } from './goals.js';

const latest = (dates) => dates.filter(Boolean).reduce((max, d) => (d > max ? d : max), '') || null;
const dayOf = (iso) => (typeof iso === 'string' ? iso.slice(0, 10) : null);

function lastLogDate(taskIds, logs) {
  return latest(logs.filter((l) => taskIds.has(l.taskId)).map((l) => l.date));
}

/**
 * Active 1-year and current-quarter goals with no progress for STALL_DAYS or more.
 * Progress on any goal under a 1-year goal counts for it.
 * @param {{goals: any[], tasks: any[], logs: any[]}} data
 * @param {string} today
 * @returns {{goal: any, days: number, never: boolean}[]} longest stall first
 */
export function stalledGoals({ goals, tasks, logs }, today) {
  const quarter = quarterOf(today);
  return goals
    .filter((g) => g.status === 'active' && (g.horizon === 'y1' || (g.horizon === 'quarter' && g.period === quarter)))
    .map((goal) => {
      const ids = subtreeIds(goal.id, goals);
      const taskIds = new Set(tasks.filter((t) => ids.has(t.goalId)).map((t) => t.id));
      const last = lastLogDate(taskIds, logs);
      return { goal, days: diffDays(last ?? goal.date, today), never: last === null };
    })
    .filter(({ days }) => days >= STALL_DAYS)
    .sort((a, b) => b.days - a.days);
}

/**
 * Preparing certs that have career tasks but no progress for STALL_DAYS or more.
 * @param {{certs: any[], tasks: any[], logs: any[]}} data
 * @param {string} today
 * @returns {{cert: any, days: number}[]}
 */
export function stalledCerts({ certs, tasks, logs }, today) {
  return certs
    .filter((c) => c.status === 'preparing')
    .map((cert) => {
      const own = tasks.filter((t) => t.certId === cert.id);
      if (own.length === 0) return null;
      const last = lastLogDate(new Set(own.map((t) => t.id)), logs) ?? latest(own.map((t) => dayOf(t.createdAt) ?? t.date));
      return last ? { cert, days: diffDays(last, today) } : null;
    })
    .filter((x) => x && x.days >= STALL_DAYS)
    .sort((a, b) => b.days - a.days);
}

/**
 * When a project was last worked on: its own edits or logs on tasks tied to it.
 * @param {any} project
 * @param {{tasks: any[], logs: any[]}} data
 * @returns {string|null}
 */
export function projectLastTouched(project, { tasks, logs }) {
  const taskIds = new Set(tasks.filter((t) => t.projectId === project.id).map((t) => t.id));
  return latest([dayOf(project.updatedAt), project.date, lastLogDate(taskIds, logs)]);
}

/**
 * Projects being built and untouched for PROJECT_STALE_DAYS or more.
 * @param {{projects: any[], tasks: any[], logs: any[]}} data
 * @param {string} today
 * @returns {{project: any, days: number}[]}
 */
export function staleProjects({ projects, tasks, logs }, today) {
  return projects
    .filter((p) => p.status === 'building')
    .map((project) => ({ project, days: diffDays(projectLastTouched(project, { tasks, logs }) ?? today, today) }))
    .filter(({ days }) => days >= PROJECT_STALE_DAYS)
    .sort((a, b) => b.days - a.days);
}

/**
 * Quarter review due: last quarter still has open goals (overdue), or the current
 * quarter ends within REVIEW_WINDOW_DAYS and has goals but no review yet.
 * @param {{goals: any[], reviews: any[]}} data
 * @param {string} today
 * @returns {{quarter: string, overdue: boolean, daysLeft: number}|null}
 */
export function reviewDue({ goals, reviews }, today) {
  const current = quarterOf(today);
  const previous = prevQuarter(current);
  const openIn = (q) => goals.some((g) => g.horizon === 'quarter' && g.status === 'active' && g.period === q);
  if (openIn(previous)) return { quarter: previous, overdue: true, daysLeft: 0 };
  const daysLeft = diffDays(today, quarterRange(current).end);
  const reviewed = reviews.some((r) => r.quarter === current);
  if (daysLeft < REVIEW_WINDOW_DAYS && openIn(current) && !reviewed) return { quarter: current, overdue: false, daysLeft };
  return null;
}

/**
 * All warnings for the today screen, most urgent first.
 * @param {{goals: any[], tasks: any[], logs: any[], certs: any[], projects: any[], reviews: any[]}} data
 * @param {string} today
 * @returns {{kind: string, level: 'danger'|'warning', text: string, action?: {label: string, href: string}}[]}
 */
export function buildAlerts(data, today) {
  const out = [];
  const near = deadlineCert(data.certs, today);
  if (near) out.push({ kind: 'deadline', level: 'danger', text: `마감 임박 모드: ${near.cert.name} ${near.days === 0 ? '오늘 시험' : `D-${near.days}`}. 오늘 집중 점수는 이 자격증 진척만 인정한다.` });
  const review = reviewDue(data, today);
  if (review) {
    out.push({
      kind: 'review', level: review.overdue ? 'danger' : 'warning',
      text: review.overdue ? '지난 분기 리뷰가 밀렸다. 목표를 정리해야 다음 분기가 선다.' : `분기 끝까지 ${review.daysLeft}일. 분기 리뷰 해라.`,
      action: { label: '분기 리뷰', href: `#/goals/review/${review.quarter}` },
    });
  }
  if (!data.tasks.some((t) => t.month === monthKey(today))) {
    out.push({ kind: 'month', level: 'warning', text: '이번 달 할 일이 없다. 진척을 기록하려면 먼저 정해라.' });
  }
  stalledGoals(data, today).slice(0, 2).forEach(({ goal, days, never }) => out.push({
    kind: 'stall', level: 'warning', text: `"${goal.title}" ${never ? `만든 지 ${days}일째 진척 0` : `${days}일째 정체`}.`,
  }));
  stalledCerts(data, today).slice(0, 1).forEach(({ cert, days }) => out.push({
    kind: 'cert-stall', level: 'warning', text: `${cert.name} ${days}일째 진척 없다.`,
  }));
  staleProjects(data, today).slice(0, 1).forEach(({ project, days }) => out.push({
    kind: 'project', level: 'warning', text: `프로젝트 "${project.title}" ${days}일째 방치.`,
    action: { label: '포트폴리오', href: '#/portfolio' },
  }));
  return out;
}
