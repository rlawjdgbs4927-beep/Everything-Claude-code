// Hand-drawn SVG charts (SPEC 3: no libraries). Colors come from CSS classes using tokens.

import { s } from '../../../shared/dom.js';
import { shortDate } from '../logic/dates.js';
import { formatMinutes } from '../../../shared/format.js';

const W = 320;
const H = 140;
const PAD = Object.freeze({ top: 12, right: 6, bottom: 22, left: 34 });
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;
const CELL = 5;
const GAP = 1;

const yAt = (value, max) => PAD.top + INNER_H - (Math.min(value, max) / max) * INNER_H;

function axis(max, unit) {
  return [0, Math.round(max / 2), max].map((v) => [
    s('line', { class: 'chart-grid', x1: PAD.left, x2: W - PAD.right, y1: yAt(v, max), y2: yAt(v, max) }),
    s('text', { class: 'chart-axis', x: PAD.left - 4, y: yAt(v, max) + 3, 'text-anchor': 'end', text: `${v}${unit}` }),
  ]);
}

function xLabels(points) {
  const first = points[0];
  const last = points[points.length - 1];
  return [
    s('text', { class: 'chart-axis', x: PAD.left, y: H - 6, text: shortDate(first.date) }),
    s('text', { class: 'chart-axis', x: W - PAD.right, y: H - 6, 'text-anchor': 'end', text: shortDate(last.date) }),
  ];
}

/**
 * Daily minutes as bars with a dashed goal line.
 * @param {{date: string, value: number}[]} points
 * @param {number} goal
 * @param {string} label accessible summary
 * @returns {SVGElement}
 */
export function minutesBars(points, goal, label) {
  const max = Math.max(goal * 1.5, ...points.map((p) => p.value), 1);
  const slot = INNER_W / points.length;
  const barW = Math.max(2, slot * 0.7);
  const bars = points.map((p, i) => {
    const y = yAt(p.value, max);
    const cls = p.value === 0 ? 'chart-bar empty' : p.value >= goal ? 'chart-bar full' : 'chart-bar';
    const height = p.value === 0 ? 2 : PAD.top + INNER_H - y;
    return s('rect', {
      class: cls, x: PAD.left + i * slot + (slot - barW) / 2, y: p.value === 0 ? PAD.top + INNER_H - 2 : y,
      width: barW, height, rx: 1.5,
    }, s('title', { text: `${shortDate(p.date)} ${formatMinutes(p.value)}` }));
  });
  const goalY = yAt(goal, max);
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label },
    axis(Math.round(max), '분'), bars,
    s('line', { class: 'chart-goal', x1: PAD.left, x2: W - PAD.right, y1: goalY, y2: goalY }),
    xLabels(points));
}

/**
 * Daily score line (0-100); days without a score break the line and show as a low dot.
 * @param {{date: string, value: number|null}[]} points
 * @param {string} label
 * @returns {SVGElement}
 */
export function scoreLine(points, label) {
  const x = (i) => PAD.left + (points.length === 1 ? INNER_W / 2 : (i / (points.length - 1)) * INNER_W);
  const path = points.reduce((d, p, i) => {
    if (p.value === null) return d;
    const prev = points[i - 1];
    return `${d}${prev && prev.value !== null ? 'L' : 'M'}${x(i).toFixed(1)},${yAt(p.value, 100).toFixed(1)}`;
  }, '');
  const pass = yAt(70, 100);
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label },
    axis(100, ''),
    s('line', { class: 'chart-goal', x1: PAD.left, x2: W - PAD.right, y1: pass, y2: pass }),
    s('path', { class: 'chart-line', d: path }),
    points.map((p, i) => s('circle', {
      class: p.value === null ? 'chart-dot missing' : 'chart-dot', cx: x(i), cy: yAt(p.value ?? 0, 100), r: 2.2,
    })),
    xLabels(points));
}

/**
 * GitHub-style yearly heatmap.
 * @param {{date: string, minutes: number, level: number, col: number, row: number}[]} cells
 * @param {string} label
 * @returns {SVGElement}
 */
export function heatmap(cells, label) {
  const cols = cells[cells.length - 1].col + 1;
  const width = cols * (CELL + GAP);
  const height = 7 * (CELL + GAP);
  return s('svg', { viewBox: `0 0 ${width} ${height}`, class: 'heatmap', role: 'img', 'aria-label': label },
    cells.map((c) => s('rect', {
      class: `heat heat-${c.level}`, x: c.col * (CELL + GAP), y: c.row * (CELL + GAP), width: CELL, height: CELL, rx: 1,
    }, s('title', { text: `${c.date} ${formatMinutes(c.minutes)}` }))));
}
