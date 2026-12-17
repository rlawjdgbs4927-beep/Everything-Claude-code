// Stacked daily chart in SVG (SPEC 3: no chart library). Each bar is a day,
// each segment an app's weighted points, the dashed line is the 70 pass line.

import { s } from '../../../shared/dom.js';
import { PASS_SCORE, PERFECT_SCORE } from '../logic/constants.js';
import { formatShortDate } from '../logic/dates.js';
import { breakdown } from '../logic/score.js';

const W = 320;
const H = 150;
const PAD = { top: 8, right: 4, bottom: 18, left: 22 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;
const BAR_FILL = 0.7;
const LABEL_EVERY = { 7: 1, 14: 2, 30: 5 };

const yOf = (value) => PAD.top + PLOT_H * (1 - value / PERFECT_SCORE);

function gridLines() {
  return [0, PASS_SCORE, PERFECT_SCORE].map((v) => [
    s('line', { class: v === PASS_SCORE ? 'chart-pass' : 'chart-grid', x1: PAD.left, x2: W - PAD.right, y1: yOf(v), y2: yOf(v) }),
    s('text', { class: 'chart-label', x: PAD.left - 4, y: yOf(v) + 3, 'text-anchor': 'end', text: String(v) }),
  ]);
}

function bar(day, x, width) {
  let top = yOf(0);
  const segments = breakdown(day.scores).filter((row) => row.points > 0).map((row) => {
    const height = (PLOT_H * row.points) / PERFECT_SCORE;
    top -= height;
    return s('rect', { class: `f-${row.id}`, x, y: top, width, height });
  });
  return s('g', { class: day.final ? 'bar' : 'bar live' },
    s('title', { text: `${formatShortDate(day.date)} ${day.total}점 ${day.pass ? '통과' : day.final ? '미달' : '진행 중'}` }),
    ...segments);
}

/**
 * @param {{date: string, total: number, pass: boolean, final: boolean, scores: Record<string, number>}[]} days oldest first
 * @param {string} label accessible summary of the chart
 * @returns {SVGElement}
 */
export function stackedChart(days, label) {
  const slot = PLOT_W / Math.max(days.length, 1);
  const width = Math.max(2, slot * BAR_FILL);
  const every = LABEL_EVERY[days.length] ?? Math.ceil(days.length / 6);
  const bars = days.map((day, i) => bar(day, PAD.left + i * slot + (slot - width) / 2, width));
  const labels = days.map((day, i) => ((days.length - 1 - i) % every === 0
    ? s('text', { class: 'chart-label', x: PAD.left + i * slot + slot / 2, y: H - 4, 'text-anchor': 'middle', text: formatShortDate(day.date) })
    : null));
  return s('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label },
    ...gridLines(), ...bars, ...labels);
}
