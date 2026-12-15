// Which session is planned for a date. Training weekdays rotate through the
// program's days in weekday order (Mon upper, Tue lower, Thu upper, ...), so a
// date always maps to the same plan and past scores stay reproducible.

import { PROGRAMS, WEEKDAY_NAMES } from './constants.js';
import { weekdayOf } from './dates.js';

/**
 * @typedef {{exerciseId: string, sets: number, repMin: number, repMax: number}} PlannedExercise
 * @typedef {{type: 'workout'|'rest', dayId: string|null, name: string, exercises: PlannedExercise[]}} Plan
 */

const REST = Object.freeze({ type: 'rest', dayId: null, name: '휴식', exercises: [] });
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

function dayForWeekday(weekday, settings) {
  const program = PROGRAMS[settings.program];
  const days = [...(settings.trainingDays ?? [])].sort((a, b) => a - b);
  const index = days.indexOf(weekday);
  if (!program || index === -1) return null;
  return program.days[index % program.days.length];
}

/**
 * @param {string} date YYYY-MM-DD
 * @param {{program: string, trainingDays: number[]}} settings
 * @returns {Plan}
 */
export function plannedSessionFor(date, settings) {
  const day = dayForWeekday(weekdayOf(date), settings);
  if (!day) return REST;
  return { type: 'workout', dayId: day.id, name: day.name, exercises: day.exercises };
}

/**
 * @param {Plan} plan
 * @returns {number}
 */
export function plannedSetCount(plan) {
  return plan.exercises.reduce((sum, e) => sum + e.sets, 0);
}

/**
 * @param {{program: string, trainingDays: number[]}} settings
 * @returns {Array<{weekday: number, label: string, name: string}>} Monday first
 */
export function weeklySchedule(settings) {
  return MONDAY_FIRST.map((weekday) => ({
    weekday, label: WEEKDAY_NAMES[weekday], name: dayForWeekday(weekday, settings)?.name ?? '휴식',
  }));
}
