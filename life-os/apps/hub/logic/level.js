// XP and level (SPEC 6.3): daily XP = daily total, level n needs 500 × n × (n + 1) / 2 XP.

import { XP_PER_LEVEL_UNIT } from './constants.js';

/** Rank names by minimum level, highest first. At ~75 XP a day, Lv 10 is about a year. */
const RANKS = Object.freeze([
  [21, '전설'], [16, '마스터'], [12, '강철'], [8, '정예'], [5, '숙련'], [3, '단련'], [1, '견습'], [0, '입문'],
]);

/**
 * @param {number} level
 * @returns {number} total XP needed to reach `level`
 */
export function xpForLevel(level) {
  return (XP_PER_LEVEL_UNIT * level * (level + 1)) / 2;
}

/**
 * @param {number} xp total XP
 * @returns {{level: number, xp: number, floor: number, next: number, toNext: number, ratio: number}}
 */
export function levelInfo(xp) {
  const total = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  let level = 0;
  while (xpForLevel(level + 1) <= total) level += 1;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, xp: total, floor, next, toNext: next - total, ratio: (total - floor) / (next - floor) };
}

/**
 * @param {number} level
 * @returns {string}
 */
export function rankName(level) {
  return RANKS.find(([min]) => level >= min)[1];
}
