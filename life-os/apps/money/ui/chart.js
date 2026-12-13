// Hand-drawn SVG charts (no libraries). Colors come from CSS classes using tokens.

import { s } from './dom.js';

const W = 320;
const H = 140;
const PAD = { top: 12, right: 8, bottom: 22, left: 40 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

const shortDate = (key) => {
  const [, m, d] = key.split('-').map(Number);
  return `${m}/${d}`;
};

/** @param {number} n won -> '12만' / '8천' axis label */
const compact = (n) => {
  if (Math.abs(n) >= 10000) return `${Math.round(n / 1000) / 10}만`;
  if (Math.abs(n) >= 1000) return `${Math.round(n / 100) / 10}천`;
  return String(n);
};

const yAt = (value, min, max) => PAD.top + INNER_H - ((value - min) / (max - min || 1)) * INNER_H;

function frame(min, max, first, last, label) {
  const grid = [min, (min + max) / 2, max].map((v) => [
    s('line', { class: 'chart-grid', x1: PAD.left, x2: W - PAD.right, y1: yAt(v, min, max), y2: yAt(v, min, max) }),
    s('text', { class: 'chart-axis', x: PAD.left - 6, y: yAt(v, min, max) + 4, 'text-anchor': 'end', text: compact(v) }),
  ]);
  const xLabels = [
    s('text', { class: 'chart-axis', x: PAD.left, y: H - 4, text: first }),
    s('text', { class: 'chart-axis', x: W - PAD.right, y: H - 4, 'text-anchor': 'end', text: last }),
  ];
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label }, grid, xLabels);
}

/**
 * Daily spending bars; bars over the day's budget are drawn in the danger color.
 * @param {Array<{date: string, value: number, budget: number}>} points
 * @param {string} label
 * @returns {SVGElement}
 */
export function spendBars(points, label) {
  const max = Math.max(1000, ...points.map((p) => Math.max(p.value, p.budget)));
  const svg = frame(0, max, shortDate(points[0].date), shortDate(points[points.length - 1].date), label);
  const slot = INNER_W / points.length;
  const barW = Math.max(2, slot * 0.62);
  points.forEach((p, i) => {
    const x = PAD.left + slot * i + (slot - barW) / 2;
    const height = Math.max(p.value > 0 ? 2 : 0, (p.value / max) * INNER_H);
    svg.append(s('rect', { class: `chart-bar${p.value > p.budget ? ' over' : ''}`, x, y: PAD.top + INNER_H - height, width: barW, height, rx: 2 }));
    svg.append(s('line', { class: 'chart-budget', x1: x - 1, x2: x + barW + 1, y1: yAt(p.budget, 0, max), y2: yAt(p.budget, 0, max) }));
  });
  return svg;
}

/**
 * @param {Array<{label: string, value: number}>} points
 * @param {string} label
 * @returns {SVGElement}
 */
export function lineChart(points, label) {
  const values = points.map((p) => p.value);
  const min = Math.min(0, ...values);
  const max = Math.max(1000, ...values);
  const svg = frame(min, max, points[0].label, points[points.length - 1].label, label);
  const xAt = (i) => PAD.left + (points.length === 1 ? INNER_W / 2 : (i / (points.length - 1)) * INNER_W);
  svg.append(s('polyline', { class: 'chart-line', points: points.map((p, i) => `${xAt(i)},${yAt(p.value, min, max)}`).join(' ') }));
  points.forEach((p, i) => svg.append(s('circle', { class: 'chart-dot', cx: xAt(i), cy: yAt(p.value, min, max), r: 3.5 })));
  return svg;
}
