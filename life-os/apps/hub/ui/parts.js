// Small view pieces shared by the hub screens. User/app text always goes in via text nodes.

import { h, s } from '../../../shared/dom.js';
import { PASS_SCORE, PERFECT_SCORE } from '../logic/constants.js';
import { breakdown } from '../logic/score.js';

/** @param {string} appId @returns {string} link to another Life OS app (same origin, SPEC 4) */
export const appHref = (appId) => `../${appId}/`;

/** @param {string} date @returns {string} */
export const dayHref = (date) => `#/history/${date}`;

/**
 * @param {string} title
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function card(title, ...children) {
  return h('section', { class: 'card', 'aria-label': title }, h('h2', { class: 'card-title', text: title }), ...children);
}

/**
 * Pass/fail as text (never color alone, SPEC 7.4).
 * @param {{pass: boolean, final: boolean}} day
 * @returns {HTMLElement}
 */
export function passTag(day) {
  if (!day.final && !day.pass) return h('span', { class: 'tag live', text: '진행 중' });
  return h('span', { class: `tag ${day.pass ? 'pass' : 'fail'}`, text: day.pass ? '통과' : '미달' });
}

/**
 * @param {{pass: boolean, final: boolean}} day
 * @returns {string} one-character mark next to a number: ○ pass, × fail, · in progress
 */
export function passMark(day) {
  if (day.pass) return '○';
  return day.final ? '×' : '·';
}

/**
 * Horizontal 0-100 gauge: one colored segment per app (its weighted points) and a tick at 70.
 * @param {Record<string, number>} scores
 * @param {string} label accessible summary
 * @returns {SVGElement}
 */
export function contributionBar(scores, label) {
  let x = 0;
  const segments = breakdown(scores).filter((row) => row.points > 0).map((row) => {
    const rect = s('rect', { class: `seg f-${row.id}`, x, y: 0, width: row.points, height: 10 },
      s('title', { text: `${row.name} ${row.score}점 → ${Math.round(row.points * 10) / 10}점` }));
    x += row.points;
    return rect;
  });
  return s('svg', { class: 'gauge', viewBox: `0 0 ${PERFECT_SCORE} 14`, preserveAspectRatio: 'none', role: 'img', 'aria-label': label },
    s('rect', { class: 'gauge-track', x: 0, y: 0, width: PERFECT_SCORE, height: 10 }),
    ...segments,
    s('line', { class: 'gauge-pass', x1: PASS_SCORE, x2: PASS_SCORE, y1: -1, y2: 14 }));
}

/**
 * @param {number} n
 * @returns {string} '+5' / '-3' / '±0'
 */
export function signed(n) {
  if (n > 0) return `+${n}`;
  return n < 0 ? `${n}` : '±0';
}

/**
 * A key figure: small label over a large number.
 * @param {string} label
 * @param {string} value
 * @param {string} [sub]
 * @param {string} [className]
 * @returns {HTMLElement}
 */
export function stat(label, value, sub = '', className = '') {
  return h('div', { class: `stat ${className}`.trim() },
    h('dt', { text: label }),
    h('dd', {}, h('strong', { class: 'num', text: value }), sub ? h('span', { class: 'stat-sub', text: sub }) : null));
}
