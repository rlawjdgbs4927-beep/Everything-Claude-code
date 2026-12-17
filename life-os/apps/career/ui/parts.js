// Small building blocks shared by the career screens. User text always goes in as text nodes.

import { h } from '../../../shared/dom.js';

let seq = 0;
const nextId = (name) => `f-${name}-${++seq}`;

/**
 * @param {string|null} title
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function card(title, ...children) {
  return h('section', { class: 'card', 'aria-label': title ?? null },
    title ? h('h2', { class: 'card-title', text: title }) : null, ...children);
}

/**
 * @param {{label: string, value?: string|number|null, name?: string, maxlength?: number, placeholder?: string, required?: boolean}} o
 * @returns {{wrap: HTMLElement, input: HTMLInputElement}}
 */
export function textField({ label, value = '', name = 't', maxlength = 80, placeholder, required = false }) {
  const id = nextId(name);
  const input = /** @type {HTMLInputElement} */ (h('input', { id, name, type: 'text', maxlength, placeholder, value: value ?? '', required }));
  return { wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }), input), input };
}

/**
 * @param {{label: string, value?: string, name?: string, maxlength?: number, placeholder?: string}} o
 * @returns {{wrap: HTMLElement, input: HTMLTextAreaElement}}
 */
export function textArea({ label, value = '', name = 'ta', maxlength = 200, placeholder }) {
  const id = nextId(name);
  const input = /** @type {HTMLTextAreaElement} */ (h('textarea', { id, name, maxlength, placeholder, rows: 2 }));
  input.value = value ?? '';
  return { wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }), input), input };
}

/**
 * @param {{label: string, value?: string|number|null, name?: string, unit?: string, min?: number, max?: number, step?: string|number}} o
 * @returns {{wrap: HTMLElement, input: HTMLInputElement}}
 */
export function numberField({ label, value = '', name = 'n', unit, min, max, step = 1 }) {
  const id = nextId(name);
  const input = /** @type {HTMLInputElement} */ (h('input', {
    id, name, type: 'number', inputmode: step === 1 ? 'numeric' : 'decimal', min, max, step, value: value ?? '', class: 'num',
  }));
  return {
    wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }),
      h('div', { class: 'input-unit' }, input, unit ? h('span', { class: 'unit-label', 'aria-hidden': 'true', text: unit }) : null)),
    input,
  };
}

/**
 * @param {{label: string, options: [string, string][], value?: string|null, name?: string}} o [value, text] pairs
 * @returns {{wrap: HTMLElement, input: HTMLSelectElement}}
 */
export function selectField({ label, options, value = '', name = 's' }) {
  const id = nextId(name);
  const input = /** @type {HTMLSelectElement} */ (h('select', { id, name, class: 'select' },
    options.map(([v, text]) => h('option', { value: v, text, selected: v === (value ?? '') }))));
  return { wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }), input), input };
}

/**
 * @param {{label: string, checked?: boolean, name?: string}} o
 * @returns {{wrap: HTMLElement, input: HTMLInputElement}}
 */
export function checkField({ label, checked = false, name = 'c' }) {
  const id = nextId(name);
  const input = /** @type {HTMLInputElement} */ (h('input', { id, name, type: 'checkbox', checked }));
  return { wrap: h('label', { class: 'check', for: id }, input, h('span', { text: label })), input };
}

/**
 * @param {string} text
 * @param {string} [kind] css modifier: ok / warn / danger / accent
 * @returns {HTMLElement}
 */
export function badge(text, kind = '') {
  return h('span', { class: `badge${kind ? ` ${kind}` : ''}`, text });
}

/**
 * Text link styled as a button, for moving between screens.
 * @param {string} href
 * @param {string} text
 * @param {string} [cls]
 * @returns {HTMLElement}
 */
export function linkButton(href, text, cls = 'btn') {
  return h('a', { href, class: cls, text });
}

/**
 * Two-cell stat for the compact rows.
 * @param {string} label
 * @param {string} value
 * @param {boolean} [ok]
 * @returns {HTMLElement}
 */
export function stat(label, value, ok = false) {
  return h('div', { class: `stat${ok ? ' ok' : ''}` },
    h('span', { class: 'stat-value num', text: value }), h('span', { class: 'stat-label', text: label }));
}

/** @param {number} ratio 0..1 @returns {string} '42%' */
export const percent = (ratio) => `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`;
