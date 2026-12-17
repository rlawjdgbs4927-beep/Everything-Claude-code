// Hand-drawn SVG charts (SPEC 3: no libraries). Colors come from CSS classes.

import { s } from '../../../shared/dom.js';

const W = 320;
const H = 140;
const PAD = { top: 10, right: 8, bottom: 22, left: 34 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

/** @typedef {{date: string, value: number|null}} Point */

const shortDate = (key) => {
  const [, m, d] = key.split('-').map(Number);
  return `${m}/${d}`;
};
const yAt = (value, max) => PAD.top + INNER_H - (Math.min(value, max) / (max || 1)) * INNER_H;
const xAt = (i, count) => PAD.left + (count === 1 ? INNER_W / 2 : (i / (count - 1)) * INNER_W);

function frame(points, max, label, format) {
  const grid = [0, max / 2, max].map((v) => [
    s('line', { class: 'chart-grid', x1: PAD.left, x2: W - PAD.right, y1: yAt(v, max), y2: yAt(v, max) }),
    s('text', { class: 'chart-axis', x: PAD.left - 6, y: yAt(v, max) + 4, 'text-anchor': 'end', text: format(v) }),
  ]);
  const ends = points.length ? [
    s('text', { class: 'chart-axis', x: PAD.left, y: H - 4, text: shortDate(points[0].date) }),
    s('text', { class: 'chart-axis', x: W - PAD.right, y: H - 4, 'text-anchor': 'end', text: shortDate(points.at(-1).date) }),
  ] : [];
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label }, grid, ends);
}

/**
 * Bars per day; bars at/over the goal are solid, empty days are marked in red at the baseline.
 * @param {Point[]} points
 * @param {{max: number, goal: number, label: string, format: (v: number) => string}} options
 * @returns {SVGElement}
 */
export function barChart(points, { max, goal, label, format }) {
  const svg = frame(points, max, label, format);
  const slot = INNER_W / Math.max(points.length, 1);
  const barW = Math.max(2, slot * 0.62);
  points.forEach((p, i) => {
    const value = p.value ?? 0;
    const height = p.value === null ? 2 : Math.max(2, (Math.min(value, max) / max) * INNER_H);
    const cls = p.value === null ? 'chart-bar empty' : `chart-bar${value >= goal ? ' full' : ''}`;
    svg.append(s('rect', { class: cls, x: PAD.left + slot * i + (slot - barW) / 2, y: PAD.top + INNER_H - height, width: barW, height, rx: 2 }));
  });
  svg.append(s('line', { class: 'chart-goal', x1: PAD.left, x2: W - PAD.right, y1: yAt(goal, max), y2: yAt(goal, max) }));
  return svg;
}

/**
 * Score line (0-100); gaps for days without a score.
 * @param {Point[]} points
 * @param {string} label
 * @returns {SVGElement}
 */
export function scoreChart(points, label) {
  const max = 100;
  const svg = frame(points, max, label, (v) => String(Math.round(v)));
  const segments = points.reduce((acc, p, i) => {
    if (p.value === null) return [...acc, []];
    return [...acc.slice(0, -1), [...acc.at(-1), [xAt(i, points.length), yAt(p.value, max)]]];
  }, [[]]).filter((seg) => seg.length);
  segments.forEach((seg) => svg.append(s('polyline', { class: 'chart-line', points: seg.map((xy) => xy.join(',')).join(' ') })));
  points.forEach((p, i) => {
    if (p.value !== null) svg.append(s('circle', { class: 'chart-dot', cx: xAt(i, points.length), cy: yAt(p.value, max), r: points.length > 10 ? 2.2 : 3.5 }));
  });
  return svg;
}
