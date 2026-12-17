// Portfolio projects, quarter reviews, backup and reset. Shares helpers with repo.js.

import {
  addItem, clearApp, exportData, importData, removeItem, todayKey, updateItem,
} from '../../../shared/store.js';
import { validateCareerBackup } from '../logic/backup.js';
import { APP_ID, COLLECTIONS } from '../logic/constants.js';
import { nextQuarter } from '../logic/dates.js';
import { carriedGoalFields } from '../logic/goals.js';
import { migrateGoal } from '../logic/migrate.js';
import { sanitizeGoal, sanitizeProject, sanitizeReview } from '../logic/validate.js';
import { checked, findOrThrow, list, syncDates } from './repo.js';

// ---------- Projects ----------

function checkGoal(value) {
  if (value.goalId) findOrThrow(COLLECTIONS.goals, value.goalId, '연결할 목표');
}

/**
 * @param {Record<string, unknown>} input
 * @param {string} [today]
 * @returns {any} the saved project
 */
export function addProject(input, today = todayKey()) {
  const value = checked(sanitizeProject({ ...input, shippedDate: input.status === 'shipped' ? today : null }));
  checkGoal(value);
  return addItem(APP_ID, COLLECTIONS.projects, value).at(-1);
}

/**
 * @param {string} id
 * @param {Record<string, unknown>} patch
 * @param {string} [today]
 */
export function updateProject(id, patch, today = todayKey()) {
  const current = findOrThrow(COLLECTIONS.projects, id, '프로젝트');
  const merged = { ...current, ...patch };
  const shippedDate = merged.status === 'shipped' ? (current.shippedDate ?? today) : null;
  const value = checked(sanitizeProject({ ...merged, shippedDate }));
  checkGoal(value);
  updateItem(APP_ID, COLLECTIONS.projects, id, value);
}

/**
 * @param {string} id project
 * @param {string} deliverableId
 */
export function toggleDeliverable(id, deliverableId) {
  const project = findOrThrow(COLLECTIONS.projects, id, '프로젝트');
  const deliverables = project.deliverables.map((d) => (d.id === deliverableId ? { ...d, done: !d.done } : d));
  updateItem(APP_ID, COLLECTIONS.projects, id, { deliverables });
}

/** Deletes a project; tasks that pointed to it keep their history but lose the link. @param {string} id */
export function removeProject(id) {
  findOrThrow(COLLECTIONS.projects, id, '프로젝트');
  list(COLLECTIONS.tasks).filter((t) => t.projectId === id)
    .forEach((t) => updateItem(APP_ID, COLLECTIONS.tasks, t.id, { projectId: null }));
  removeItem(APP_ID, COLLECTIONS.projects, id);
}

// ---------- Quarter review ----------

function applyDecision(decision, goal, today) {
  if (decision === 'done') updateItem(APP_ID, COLLECTIONS.goals, goal.id, { status: 'done', closedDate: today });
  if (decision === 'drop') updateItem(APP_ID, COLLECTIONS.goals, goal.id, { status: 'dropped', closedDate: today });
  if (decision === 'carry') {
    const next = checked(sanitizeGoal(carriedGoalFields(goal, nextQuarter(goal.period))));
    addItem(APP_ID, COLLECTIONS.goals, next);
    updateItem(APP_ID, COLLECTIONS.goals, goal.id, { status: 'carried', closedDate: today });
  }
}

/**
 * Saves the review and closes every reviewed goal (done / carried to next quarter / dropped).
 * @param {{quarter: string, decisions: {goalId: string, selfScore: unknown, decision: string}[], lesson?: string}} input
 * @param {string} [today]
 * @returns {any} the saved review
 */
export function saveReview(input, today = todayKey()) {
  const value = checked(sanitizeReview(input));
  const goals = list(COLLECTIONS.goals).map(migrateGoal);
  const open = goals.filter((g) => g.horizon === 'quarter' && g.period === value.quarter && g.status === 'active');
  const decided = new Set(value.decisions.map((d) => d.goalId));
  if (open.some((g) => !decided.has(g.id))) throw new Error('이 분기 목표 전부에 결정을 내려라');
  value.decisions.forEach((d) => {
    const goal = open.find((g) => g.id === d.goalId);
    if (!goal) throw new Error('이 분기의 진행 중 목표가 아니다');
    applyDecision(d.decision, goal, today);
  });
  const saved = addItem(APP_ID, COLLECTIONS.reviews, value).at(-1);
  syncDates([today], today);
  return saved;
}

/** @returns {any[]} newest first */
export function listReviews() {
  return [...list(COLLECTIONS.reviews)].sort((a, b) => b.quarter.localeCompare(a.quarter));
}

// ---------- Backup + reset ----------

/** @returns {ReturnType<typeof exportData>} */
export function exportCareer() {
  return exportData(APP_ID);
}

/**
 * Replaces all career data with a checked backup. Nothing is written if any record fails.
 * @param {unknown} backup parsed JSON
 * @returns {number} keys restored
 */
export function importCareer(backup) {
  const check = validateCareerBackup(backup);
  if (!check.ok) throw new Error(`가져오지 않았다: ${check.errors[0]}`);
  clearApp(APP_ID);
  return importData(backup);
}

/** @returns {number} keys removed */
export function resetAll() {
  return clearApp(APP_ID);
}
