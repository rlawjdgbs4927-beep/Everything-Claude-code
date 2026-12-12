// Recurring task rules (B2): daily, weekdays, or chosen weekdays.
import { DAY_NAMES, dayOfWeek, isValidKey } from './dates.js';
import { validateTitle, newTaskFields, PRIORITIES } from './tasks.js';
import { ok, fail } from './result.js';

/** @typedef {'daily'|'weekdays'|'weekly'} RuleType */
/**
 * @typedef {object} RecurringRule
 * @property {string} id
 * @property {string} title
 * @property {'high'|'mid'|'low'} priority
 * @property {RuleType} type
 * @property {number[]} days     0=Sun..6=Sat, used when type is 'weekly'
 * @property {string} startDate
 * @property {boolean} active
 * @property {string[]} skipDates  dates whose generated task was deleted on purpose
 */

export const RULE_TYPES = Object.freeze(['daily', 'weekdays', 'weekly']);
export const RULE_TYPE_LABEL = Object.freeze({ daily: '매일', weekdays: '평일', weekly: '요일 지정' });
const MONDAY_FIRST = Object.freeze([1, 2, 3, 4, 5, 6, 0]);

function validateDays(days) {
  if (!Array.isArray(days) || days.length === 0) return fail('요일을 하나 이상 골라.');
  if (!days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) return fail('요일이 잘못됐다.');
  return ok([...new Set(days)].sort((a, b) => a - b));
}

/** @param {any} input @returns {{ok: boolean, value?: Omit<RecurringRule,'id'>, error?: string}} */
export function validateRule(input) {
  if (!input || typeof input !== 'object') return fail('입력이 비었다.');
  const title = validateTitle(input.title);
  if (!title.ok) return title;
  const priority = input.priority ?? 'mid';
  if (!PRIORITIES.includes(priority)) return fail('우선순위가 잘못됐다.');
  if (!RULE_TYPES.includes(input.type)) return fail('반복 방식이 잘못됐다.');
  if (!isValidKey(input.startDate)) return fail('시작 날짜가 잘못됐다.');
  let days = [];
  if (input.type === 'weekly') {
    const checked = validateDays(input.days);
    if (!checked.ok) return checked;
    days = checked.value;
  }
  return ok({
    title: title.value, priority, type: input.type, days,
    startDate: input.startDate, active: true, skipDates: [],
  });
}

/** @param {RecurringRule} rule @param {string} date @returns {boolean} */
export function ruleMatches(rule, date) {
  if (!rule.active || date < rule.startDate || (rule.skipDates ?? []).includes(date)) return false;
  const dow = dayOfWeek(date);
  if (rule.type === 'daily') return true;
  if (rule.type === 'weekdays') return dow >= 1 && dow <= 5;
  if (rule.type === 'weekly') return (rule.days ?? []).includes(dow);
  return false;
}

/**
 * Task fields that still need to be created for `date`.
 * @param {RecurringRule[]} rules
 * @param {{recurringId?: string, originDate?: string}[]} tasks
 * @param {string} date
 * @returns {object[]}
 */
export function dueRecurringTasks(rules, tasks, date) {
  return rules
    .filter((r) => ruleMatches(r, date))
    .filter((r) => !tasks.some((t) => t.recurringId === r.id && t.originDate === date))
    .map((r) => newTaskFields(
      { title: r.title, priority: r.priority, date },
      { recurringId: r.id, originDate: date },
    ));
}

/** @param {RecurringRule} rule @returns {string} */
export function describeRule(rule) {
  if (rule.type !== 'weekly') return RULE_TYPE_LABEL[rule.type] ?? '';
  return MONDAY_FIRST.filter((d) => rule.days.includes(d)).map((d) => DAY_NAMES[d]).join('·');
}
