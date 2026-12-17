// Goal ladder: 5년 → 3년 → 1년 → 분기 (key results) → monthly tasks. Pure functions.

import { HORIZONS, PACE_SLACK } from './constants.js';
import { quarterElapsed, quarterOf } from './dates.js';

const TREE_STATUSES = ['active', 'done'];
const rank = (horizon) => HORIZONS.indexOf(horizon);
/** A parent must sit on a longer horizon (levels may be skipped, e.g. 1년 directly under 5년). */
const canParent = (parent, child) => rank(parent.horizon) >= 0 && rank(parent.horizon) < rank(child.horizon);

/** @typedef {{id: string, horizon: string, title: string, parentId: string|null, period: string, status: string,
 *   keyResults: {id: string, title: string, target: number, unit: string}[], certIds: string[], date: string}} Goal */
/** @typedef {{goal: Goal, children: TreeNode[]}} TreeNode */

/**
 * Active goals that can be the parent of a goal at `horizon`, nearest level first.
 * @param {Goal[]} goals
 * @param {string} horizon
 * @returns {Goal[]}
 */
export function parentCandidates(goals, horizon) {
  return goals
    .filter((g) => g.status === 'active' && canParent(g, { horizon }))
    .sort((a, b) => rank(b.horizon) - rank(a.horizon));
}

/**
 * Builds the visible tree (active + achieved goals). A goal whose parent is missing or
 * closed is an orphan: it still shows, under "연결 없음", so it gets fixed.
 * @param {Goal[]} goals
 * @returns {{roots: TreeNode[], orphans: TreeNode[]}}
 */
export function buildTree(goals) {
  const visible = goals.filter((g) => TREE_STATUSES.includes(g.status));
  const ids = new Set(visible.map((g) => g.id));
  const nodeOf = (goal) => ({
    goal,
    children: visible.filter((c) => c.parentId === goal.id && canParent(goal, c)).map(nodeOf),
  });
  const attached = (g) => {
    const parent = visible.find((p) => p.id === g.parentId);
    return Boolean(parent && ids.has(parent.id) && canParent(parent, g));
  };
  return {
    roots: visible.filter((g) => g.horizon === 'y5').map(nodeOf),
    orphans: visible.filter((g) => g.horizon !== 'y5' && !attached(g)).map(nodeOf),
  };
}

/**
 * @param {string} krId
 * @param {{krId: string|null, krDelta: number|null}[]} logs
 * @returns {number} current value = sum of deltas logged against the key result
 */
export function krCurrent(krId, logs) {
  return Math.round(logs.filter((l) => l.krId === krId).reduce((sum, l) => sum + (l.krDelta ?? 0), 0) * 100) / 100;
}

/**
 * Progress of one goal: key results average, else share of its tasks done.
 * @param {Goal} goal
 * @param {any[]} logs
 * @param {{goalId: string|null, done: boolean}[]} tasks
 * @returns {number|null} 0..1, null when nothing measures it yet
 */
export function goalRatio(goal, logs, tasks) {
  if (goal.status === 'done') return 1;
  if (goal.keyResults.length > 0) {
    const ratios = goal.keyResults.map((kr) => Math.max(0, Math.min(1, krCurrent(kr.id, logs) / kr.target)));
    return ratios.reduce((a, b) => a + b, 0) / ratios.length;
  }
  const own = tasks.filter((t) => t.goalId === goal.id);
  return own.length ? own.filter((t) => t.done).length / own.length : null;
}

/**
 * Pace check for a goal of the current quarter: progress vs share of the quarter gone.
 * @param {Goal} goal
 * @param {string} today
 * @param {any[]} logs
 * @param {any[]} tasks
 * @returns {{expected: number, actual: number, behind: boolean}|null}
 */
export function paceOf(goal, today, logs, tasks) {
  if (goal.horizon !== 'quarter' || goal.status !== 'active' || goal.period !== quarterOf(today)) return null;
  const actual = goalRatio(goal, logs, tasks);
  if (actual === null) return null;
  const expected = quarterElapsed(today);
  return { expected, actual, behind: actual < expected - PACE_SLACK };
}

/**
 * Ids of a goal and every goal under it.
 * @param {string} goalId
 * @param {Goal[]} goals
 * @returns {Set<string>}
 */
export function subtreeIds(goalId, goals) {
  const out = new Set([goalId]);
  let grew = true;
  while (grew) {
    grew = false;
    goals.forEach((g) => {
      if (g.parentId && out.has(g.parentId) && !out.has(g.id)) {
        out.add(g.id);
        grew = true;
      }
    });
  }
  return out;
}

/**
 * The 1-year goal a goal rolls up to (itself if it is one). Longer goals map to themselves.
 * @param {string|null} goalId
 * @param {Map<string, Goal>} byId
 * @returns {Goal|null}
 */
export function yearBucket(goalId, byId) {
  let goal = goalId ? byId.get(goalId) : null;
  const seen = new Set();
  while (goal && goal.horizon === 'quarter' && !seen.has(goal.id)) {
    seen.add(goal.id);
    const parent = goal.parentId ? byId.get(goal.parentId) : null;
    if (!parent) return goal;
    goal = parent;
  }
  return goal ?? null;
}

/**
 * Fields for continuing a quarter goal next quarter. Key result ids stay the same,
 * so progress already logged carries over.
 * @param {Goal} goal
 * @param {string} quarter
 * @returns {Record<string, unknown>}
 */
export function carriedGoalFields(goal, quarter) {
  return {
    horizon: 'quarter', title: goal.title, why: goal.why ?? '', parentId: goal.parentId, period: quarter,
    keyResults: goal.keyResults.map((kr) => ({ ...kr })), certIds: [...goal.certIds], status: 'active', carriedFrom: goal.id,
  };
}
