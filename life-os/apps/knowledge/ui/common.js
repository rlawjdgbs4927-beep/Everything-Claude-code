// Small UI building blocks shared by the knowledge screens (on top of shared/dom.js).

import { guard, h } from '../../../shared/dom.js';
import { APP_ID } from '../logic/constants.js';

export const APPS = Object.freeze([
  ['hub', '허브'], ['body', '몸'], ['knowledge', '지식'], ['planner', '일정'],
  ['money', '돈'], ['condition', '컨디션·외모'], ['journal', '회고'], ['career', '진로'],
]);

/**
 * Error-guarded handler bound to this app.
 * @param {(...args: any[]) => any} fn
 * @returns {(...args: any[]) => any}
 */
export const safe = (fn) => guard(APP_ID, fn);

/**
 * @param {string} title
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function section(title, ...children) {
  return h('section', { class: 'card', 'aria-label': title }, h('h2', { class: 'card-title', text: title }), ...children);
}

/**
 * @param {string} value
 * @param {string} label
 * @param {string} [cls]
 * @returns {HTMLElement}
 */
export function stat(value, label, cls = '') {
  return h('div', { class: `stat ${cls}`.trim() },
    h('span', { class: 'stat-value num', text: value }),
    h('span', { class: 'stat-label', text: label }));
}

/**
 * Labeled input. Returns the wrapper and the input element.
 * @param {string} id
 * @param {string} label
 * @param {Record<string, any>} attrs
 * @returns {{field: HTMLElement, input: HTMLInputElement}}
 */
export function field(id, label, attrs) {
  const tag = attrs.multiline ? 'textarea' : 'input';
  const { multiline: _m, ...rest } = attrs;
  const input = /** @type {HTMLInputElement} */ (h(tag, { id, name: id, ...rest }));
  return { field: h('div', { class: 'field' }, h('label', { for: id, text: label }), input), input };
}

/**
 * Button that asks once more before acting ("삭제" -> "정말 삭제?").
 * @param {string} text
 * @param {string} confirmText
 * @param {() => void} action
 * @param {string} [cls]
 * @returns {HTMLButtonElement}
 */
export function confirmButton(text, confirmText, action, cls = 'small danger-outline') {
  const button = /** @type {HTMLButtonElement} */ (h('button', { type: 'button', class: cls, text }));
  button.addEventListener('click', safe(() => {
    if (button.dataset.armed === 'true') {
      action();
      return;
    }
    button.dataset.armed = 'true';
    button.textContent = confirmText;
    setTimeout(() => {
      button.dataset.armed = 'false';
      button.textContent = text;
    }, 3000);
  }));
  return button;
}

/** @returns {HTMLElement} links to every Life OS app (SPEC 8.5) */
export function appLinks() {
  return h('ul', { class: 'app-links' },
    APPS.map(([id, name]) => h('li', {},
      h('a', { href: `../${id}/`, 'aria-current': id === APP_ID ? 'page' : null, text: name }))));
}

/**
 * Inline form that turns a text into a card: 앞면 prefilled, 뒷면 optional.
 * @param {string} idPrefix unique per row
 * @param {string} prefill
 * @param {(input: {front: string, back: string}) => void} onCreate
 * @returns {HTMLElement}
 */
export function toCardForm(idPrefix, prefill, onCreate) {
  const front = field(`${idPrefix}-front`, '앞면 (질문)', { multiline: true, rows: 2, value: prefill, maxlength: 500 });
  const back = field(`${idPrefix}-back`, '뒷면 (답, 비워도 된다)', { multiline: true, rows: 2, maxlength: 500 });
  const submit = safe((event) => {
    event.preventDefault();
    onCreate({ front: front.input.value, back: back.input.value });
  });
  return h('form', { class: 'to-card', onsubmit: submit },
    front.field, back.field, h('button', { type: 'submit', class: 'small primary-soft', text: '카드 만들기' }));
}
