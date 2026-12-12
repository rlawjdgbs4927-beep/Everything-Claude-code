// Daily score for the hub contract (SPEC 6).
// score = 60 x done / max(planned, 3)  +  40 x MIT done / MIT total (0 if no MIT chosen)
// Tasks postponed away from a day or dropped still count as planned-but-missed on that day.

export const MIN_TASKS = 3;
export const COMPLETION_POINTS = 60;
export const MIT_POINTS = 40;

/**
 * @typedef {object} DayPlan
 * @property {number} planned
 * @property {number} done
 * @property {number} postponed
 * @property {number} dropped
 * @property {number} mitTotal
 * @property {number} mitDone
 */

const movedFrom = (task, date) => (task.postponedFrom ?? []).filter((p) => p.date === date);

/** @param {object[]} tasks @param {string} date @returns {DayPlan} */
export function dayPlan(tasks, date) {
  const onDay = tasks.filter((t) => t.date === date);
  const movedAway = tasks.filter((t) => t.date !== date && movedFrom(t, date).length > 0);
  const isDone = (t) => t.done && !t.dropped;
  const mitOnDay = onDay.filter((t) => t.mit);
  const mitMoved = movedAway.filter((t) => movedFrom(t, date).some((p) => p.mit));
  return {
    planned: onDay.length + movedAway.length,
    done: onDay.filter(isDone).length,
    postponed: movedAway.length,
    dropped: onDay.filter((t) => t.dropped).length,
    mitTotal: mitOnDay.length + mitMoved.length,
    mitDone: mitOnDay.filter(isDone).length,
  };
}

/** @param {DayPlan} plan @returns {number} 0-100 integer */
export function scoreFromPlan(plan) {
  if (plan.planned === 0) return 0;
  const completion = (COMPLETION_POINTS * plan.done) / Math.max(plan.planned, MIN_TASKS);
  const mit = plan.mitTotal === 0 ? 0 : (MIT_POINTS * plan.mitDone) / plan.mitTotal;
  return Math.round(completion + mit);
}

/** @param {DayPlan} plan @returns {string} */
function buildNote(plan) {
  const mit = plan.mitTotal === 0 ? 'MIT 미지정' : `MIT ${plan.mitDone}/${plan.mitTotal}`;
  const moved = plan.postponed > 0 ? ` · 미룸 ${plan.postponed}` : '';
  return `${mit} · 할 일 ${plan.done}/${plan.planned}${moved}`;
}

/**
 * Summary for writeDaily, or null when the day has no tasks (SPEC: no record, no summary).
 * @param {object[]} tasks
 * @param {string} date
 * @returns {{score: number, metrics: object, note: string}|null}
 */
export function dailySummary(tasks, date) {
  const plan = dayPlan(tasks, date);
  if (plan.planned === 0) return null;
  return {
    score: scoreFromPlan(plan),
    metrics: { ...plan, completionPct: Math.round((100 * plan.done) / plan.planned) },
    note: buildNote(plan),
  };
}
