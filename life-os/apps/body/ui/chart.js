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

const xAt = (i, count) => PAD.left + (count === 1 ? INNER_W / 2 : (i / (count - 1)) * INNER_W);
const yAt = (value, min, max) => PAD.top + INNER_H - ((value - min) / (max - min || 1)) * INNER_H;

function frame({ min, max, keys, label, format }) {
  const mid = (min + max) / 2;
  const grid = [min, mid, max].map((v) => [
    s('line', { class: 'chart-grid', x1: PAD.left, x2: W - PAD.right, y1: yAt(v, min, max), y2: yAt(v, min, max) }),
    s('text', { class: 'chart-axis', x: PAD.left - 6, y: yAt(v, min, max) + 4, 'text-anchor': 'end', text: format(v) }),
  ]);
  const xLabels = keys.length ? [
    s('text', { class: 'chart-axis', x: PAD.left, y: H - 4, text: shortDate(keys[0]) }),
    s('text', { class: 'chart-axis', x: W - PAD.right, y: H - 4, 'text-anchor': 'end', text: shortDate(keys[keys.length - 1]) }),
  ] : [];
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label }, grid, xLabels);
}

function segments(points) {
  return points.reduce((acc, p, i) => {
    if (p.value === null) return [...acc, []];
    return [...acc.slice(0, -1), [...acc[acc.length - 1], { ...p, i }]];
  }, [[]]).filter((seg) => seg.length);
}

/**
 * Nice y-range around the values with some padding.
 * @param {number[]} values
 * @param {{pad?: number, floorZero?: boolean}} [options]
 * @returns {{min: number, max: number}}
 */
export function rangeOf(values, { pad = 0.5, floorZero = false } = {}) {
  if (values.length === 0) return { min: 0, max: 1 };
  const low = Math.min(...values);
  const high = Math.max(...values);
  const min = floorZero ? 0 : Math.floor(low - pad);
  const max = Math.ceil(high + pad);
  return { min, max: max === min ? min + 1 : max };
}

/**
 * Line chart with one or more series on the same dates.
 * @param {Array<{points: Point[], className: string, dots?: boolean, line?: boolean}>} series
 * @param {{min: number, max: number, label: string, format?: (v: number) => string}} options
 * @returns {SVGElement}
 */
export function lineChart(series, { min, max, label, format = (v) => String(Math.round(v)) }) {
  const keys = series[0]?.points.map((p) => p.date) ?? [];
  const svg = frame({ min, max, keys, label, format });
  series.forEach(({ points, className, dots = true, line = true }) => {
    if (line) {
      segments(points).forEach((seg) => {
        const coords = seg.map((p) => `${xAt(p.i, points.length)},${yAt(p.value, min, max)}`).join(' ');
        svg.append(s('polyline', { class: `chart-line ${className}`, points: coords }));
      });
    }
    if (dots) {
      points.forEach((p, i) => {
        if (p.value === null) return;
        svg.append(s('circle', { class: `chart-dot ${className}`, cx: xAt(i, points.length), cy: yAt(p.value, min, max), r: points.length > 10 ? 2.2 : 3.5 }));
      });
    }
  });
  return svg;
}

/**
 * Bar chart; bars at/over the goal are drawn solid, missing days in red.
 * @param {Point[]} points
 * @param {{max: number, label: string, goal?: number, format?: (v: number) => string}} options
 * @returns {SVGElement}
 */
export function barChart(points, { max, label, goal, format = (v) => String(Math.round(v)) }) {
  const keys = points.map((p) => p.date);
  const svg = frame({ min: 0, max, keys, label, format });
  const slot = INNER_W / Math.max(points.length, 1);
  const barW = Math.max(2, slot * 0.62);
  points.forEach((p, i) => {
    const x = PAD.left + slot * i + (slot - barW) / 2;
    const value = p.value ?? 0;
    const height = Math.max(2, (Math.min(value, max) / max) * INNER_H);
    const reached = goal !== undefined && value >= goal;
    const cls = p.value === null ? 'chart-bar empty' : `chart-bar${reached || goal === undefined ? ' full' : ''}`;
    svg.append(s('rect', { class: cls, x, y: PAD.top + INNER_H - height, width: barW, height, rx: 2 }));
  });
  if (goal !== undefined && goal <= max) {
    svg.append(s('line', { class: 'chart-goal', x1: PAD.left, x2: W - PAD.right, y1: yAt(goal, 0, max), y2: yAt(goal, 0, max) }));
  }
  return svg;
}
