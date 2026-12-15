// Small building blocks shared by the body screens.

import { h } from '../../../shared/dom.js';
import { addDays, formatKoreanDate } from '../logic/dates.js';

let fieldSeq = 0;

/**
 * @param {string|null} title
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function card(title, ...children) {
  return h('section', { class: 'card' }, title ? h('h2', { class: 'card-title', text: title }) : null, ...children);
}

/**
 * Labelled number input. type=number + step=any so any decimal is accepted.
 * @param {{label: string, value?: string|number|null, name?: string, unit?: string, integer?: boolean, min?: number, max?: number}} options
 * @returns {{wrap: HTMLElement, input: HTMLInputElement}}
 */
export function numberField({ label, value = '', name, unit, integer = false, min, max }) {
  fieldSeq += 1;
  const id = `f-${name ?? 'n'}-${fieldSeq}`;
  const input = /** @type {HTMLInputElement} */ (h('input', {
    id, name, type: 'number', inputmode: integer ? 'numeric' : 'decimal', step: integer ? 1 : 'any',
    min, max, value: value ?? '', class: 'num',
  }));
  const wrap = h('div', { class: 'field' },
    h('label', { for: id, text: label }),
    h('div', { class: 'input-unit' }, input, unit ? h('span', { class: 'unit-label', 'aria-hidden': 'true', text: unit }) : null));
  return { wrap, input };
}

/**
 * @param {{label: string, value?: string, name?: string, maxlength?: number, placeholder?: string}} options
 * @returns {{wrap: HTMLElement, input: HTMLInputElement}}
 */
export function textField({ label, value = '', name, maxlength = 30, placeholder }) {
  fieldSeq += 1;
  const id = `f-${name ?? 't'}-${fieldSeq}`;
  const input = /** @type {HTMLInputElement} */ (h('input', { id, name, type: 'text', maxlength, placeholder, value }));
  return { wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }), input), input };
}

/**
 * @param {{label: string, value: string, max: string}} options
 * @returns {{wrap: HTMLElement, input: HTMLInputElement}}
 */
export function dateField({ label, value, max }) {
  fieldSeq += 1;
  const id = `f-date-${fieldSeq}`;
  const input = /** @type {HTMLInputElement} */ (h('input', { id, type: 'date', value, max }));
  return { wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }), input), input };
}

/**
 * Toggle button (aria-pressed).
 * @param {string} text
 * @param {boolean} pressed
 * @param {() => void} onClick
 * @param {string} [className]
 * @param {string} [key] data-key, so focus can be restored after a re-render
 * @returns {HTMLButtonElement}
 */
export function toggle(text, pressed, onClick, className = 'chip', key) {
  return /** @type {HTMLButtonElement} */ (h('button', {
    type: 'button', class: className, 'aria-pressed': pressed ? 'true' : 'false', text, onclick: onClick, 'data-key': key,
  }));
}

/**
 * ◀ date ▶ navigation for screens that can edit past days.
 * @param {string} date
 * @param {string} today
 * @param {string} route e.g. 'workout'
 * @returns {HTMLElement}
 */
export function dateNav(date, today, route) {
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const isToday = date === today;
  return h('nav', { class: 'date-nav', 'aria-label': '날짜 이동' },
    h('a', { class: 'btn', href: `#/${route}/${prev}`, 'aria-label': '전날', text: '‹' }),
    h('p', { class: 'date-nav-title' }, formatKoreanDate(date), isToday ? h('span', { class: 'today-tag', text: '오늘' }) : null),
    isToday
      ? h('span', { class: 'btn disabled', 'aria-hidden': 'true', text: '›' })
      : h('a', { class: 'btn', href: next === today ? `#/${route}` : `#/${route}/${next}`, 'aria-label': '다음날', text: '›' }));
}

/**
 * Small stat block.
 * @param {string} label
 * @param {string} value
 * @param {string} [className]
 * @returns {HTMLElement}
 */
export function stat(label, value, className = '') {
  return h('div', { class: `stat ${className}`.trim() },
    h('span', { class: 'stat-value num', text: value }), h('span', { class: 'stat-label', text: label }));
}

/**
 * Coach list (SPEC 7.3): what is missing + what to do now.
 * @param {string[]} lines
 * @returns {HTMLElement}
 */
export function coachList(lines) {
  if (lines.length === 0) return h('p', { class: 'coach-done', text: '오늘 할 거 다 했다. 내일도 이렇게.' });
  return h('ul', { class: 'coach' }, lines.map((line) => h('li', { text: line })));
}
