// Hand-drawn SVG charts (no libraries). Colors come from CSS classes using tokens.

import { s } from './dom.js';

const W = 320;
const H = 132;
const PAD = { top: 10, right: 8, bottom: 22, left: 26 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

const shortDate = (key) => {
  const [, m, d] = key.split('-').map(Number);
  return `${m}/${d}`;
};

function xAt(i, count) {
  return PAD.left + (count === 1 ? INNER_W / 2 : (i / (count - 1)) * INNER_W);
}

function yAt(value, min, max) {
  return PAD.top + INNER_H - ((value - min) / (max - min)) * INNER_H;
}

function frame(min, max, points, label) {
  const mid = Math.round((min + max) / 2);
  const grid = [min, mid, max].map((v) => [
    s('line', { class: 'chart-grid', x1: PAD.left, x2: W - PAD.right, y1: yAt(v, min, max), y2: yAt(v, min, max) }),
    s('text', { class: 'chart-axis', x: PAD.left - 6, y: yAt(v, min, max) + 4, 'text-anchor': 'end', text: v }),
  ]);
  const first = points[0];
  const last = points[points.length - 1];
  const xLabels = [
    s('text', { class: 'chart-axis', x: PAD.left, y: H - 4, text: shortDate(first.date) }),
    s('text', { class: 'chart-axis', x: W - PAD.right, y: H - 4, 'text-anchor': 'end', text: shortDate(last.date) }),
  ];
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label }, grid, xLabels);
}

function segments(points) {
  return points.reduce((acc, p, i) => {
    if (p.value === null) return [...acc, []];
    const last = acc[acc.length - 1];
    return [...acc.slice(0, -1), [...last, { ...p, i }]];
  }, [[]]).filter((seg) => seg.length);
}

/**
 * @param {Array<{date: string, value: number|null}>} points
 * @param {{min: number, max: number, label: string}} options
 * @returns {SVGElement}
 */
export function lineChart(points, { min, max, label }) {
  const svg = frame(min, max, points, label);
  segments(points).forEach((seg) => {
    const coords = seg.map((p) => `${xAt(p.i, points.length)},${yAt(p.value, min, max)}`).join(' ');
    svg.append(s('polyline', { class: 'chart-line', points: coords }));
  });
  points.forEach((p, i) => {
    if (p.value === null) return;
    svg.append(s('circle', { class: 'chart-dot', cx: xAt(i, points.length), cy: yAt(p.value, min, max), r: points.length > 10 ? 2 : 3.5 }));
  });
  return svg;
}

/**
 * @param {Array<{date: string, value: number|null}>} points
 * @param {{max: number, label: string, goal?: number}} options
 * @returns {SVGElement}
 */
export function barChart(points, { max, label, goal }) {
  const svg = frame(0, max, points, label);
  const slot = INNER_W / points.length;
  const barW = Math.max(2, slot * 0.62);
  points.forEach((p, i) => {
    const x = PAD.left + slot * i + (slot - barW) / 2;
    const value = p.value ?? 0;
    const height = Math.max(2, (value / max) * INNER_H);
    const cls = p.value === null ? 'chart-bar empty' : `chart-bar${goal !== undefined && value >= goal ? ' full' : ''}`;
    svg.append(s('rect', { class: cls, x, y: PAD.top + INNER_H - height, width: barW, height, rx: 2 }));
  });
  return svg;
}
