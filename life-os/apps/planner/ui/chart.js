// Hand-drawn SVG bar chart (SPEC 3: no chart libraries).
import { svg, h } from './dom.js';
import { formatShortDate } from '../logic/dates.js';

const W = 340;
const H = 140;
const PAD_BOTTOM = 18;
const PAD_TOP = 8;

/**
 * @param {{date: string, value: number}[]} points value 0-100
 * @param {{label: string, threshold?: number}} opts
 * @returns {HTMLElement}
 */
export function barChart(points, { label, threshold }) {
  const plotH = H - PAD_BOTTOM - PAD_TOP;
  const slot = W / points.length;
  const barW = Math.max(2, slot * 0.6);
  const y = (v) => PAD_TOP + plotH - (plotH * Math.max(0, Math.min(100, v))) / 100;
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label });
  root.append(svg('line', { x1: 0, x2: W, y1: y(0), y2: y(0), class: 'chart-axis' }));
  if (threshold !== undefined) {
    root.append(svg('line', { x1: 0, x2: W, y1: y(threshold), y2: y(threshold), class: 'chart-threshold' }));
  }
  const labelEvery = points.length > 10 ? 7 : 1;
  points.forEach((p, i) => {
    const x = i * slot + (slot - barW) / 2;
    const pass = threshold === undefined || p.value >= threshold;
    root.append(svg('rect', {
      x, y: y(p.value), width: barW, height: Math.max(0, y(0) - y(p.value)), rx: 2,
      class: pass ? 'chart-bar' : 'chart-bar is-low',
    }));
    if ((points.length - 1 - i) % labelEvery === 0) {
      const t = svg('text', { x: x + barW / 2, y: H - 4, class: 'chart-label', 'text-anchor': 'middle' });
      t.textContent = formatShortDate(p.date);
      root.append(t);
    }
  });
  const list = h('ul', { class: 'sr-only' }, points.map((p) => h('li', { text: `${p.date}: ${p.value}` })));
  return h('figure', { class: 'chart-wrap' }, root, h('figcaption', { class: 'hint', text: label }), list);
}
