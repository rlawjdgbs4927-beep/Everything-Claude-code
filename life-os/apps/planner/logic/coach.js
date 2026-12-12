// One-line coach message for the today screen (SPEC 7.3: what is missing + one action).
import { MIN_TASKS } from './score.js';

/** @param {import('./score.js').DayPlan} plan @returns {string} */
export function coachLine(plan) {
  if (plan.planned === 0) return '오늘 할 일부터 적어. 최소 3개.';
  if (plan.mitTotal === 0) return 'MIT 안 정했다. 제일 중요한 거 하나 골라.';
  if (plan.mitDone < plan.mitTotal) return `MIT 남았다 (${plan.mitDone}/${plan.mitTotal}). 그것부터 끝내.`;
  const left = plan.planned - plan.done;
  if (left > 0) return `할 일 ${left}개 남았다. 다음 거 바로 잡아.`;
  if (plan.planned < MIN_TASKS) return `만점 하려면 할 일 ${MIN_TASKS - plan.planned}개 더 잡아.`;
  return '오늘 할 일 다 끝냈다. 내일 MIT 미리 정해둬.';
}
