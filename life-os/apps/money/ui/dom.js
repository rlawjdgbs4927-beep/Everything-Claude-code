// Tiny DOM helpers. User text always goes in through textContent / text nodes.

const SVG_NS = 'http://www.w3.org/2000/svg';
const MESSAGE_MS = 2600;

function applyProps(el, props) {
  Object.entries(props).forEach(([key, value]) => {
    if (value === null || value === undefined || value === false) return;
    if (key === 'class') el.setAttribute('class', value);
    else if (key === 'text') el.textContent = String(value);
    else if (key === 'value') el.value = String(value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  });
}

function appendChildren(el, children) {
  children.flat(Infinity).forEach((child) => {
    if (child === null || child === undefined || child === false) return;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  });
}

/**
 * @param {string} tag
 * @param {Record<string, any>} [props] attributes; `text` sets textContent, `on<event>` adds listeners
 * @param {...any} children nodes or strings (strings become text nodes)
 * @returns {HTMLElement}
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  applyProps(el, props);
  appendChildren(el, children);
  return el;
}

/**
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...any} children
 * @returns {SVGElement}
 */
export function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  applyProps(el, attrs);
  appendChildren(el, children);
  return el;
}

let messageTimer = null;

/**
 * Shows a short message in the shared live region.
 * @param {string} text
 * @param {'info'|'success'|'danger'} [kind]
 */
export function showMessage(text, kind = 'info') {
  const region = document.getElementById('message');
  if (!region) return;
  region.textContent = text;
  region.dataset.kind = kind;
  region.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { region.hidden = true; }, kind === 'danger' ? MESSAGE_MS * 2 : MESSAGE_MS);
}

/**
 * Wraps an action so any thrown error is logged and shown, never swallowed.
 * @template {any[]} A
 * @param {(...args: A) => any} fn
 * @returns {(...args: A) => any}
 */
export function guard(fn) {
  return (...args) => {
    try {
      return fn(...args);
    } catch (error) {
      if (error?.name !== 'InputError') console.error('[money]', error);
      showMessage(error instanceof Error ? error.message : '알 수 없는 오류', 'danger');
      return undefined;
    }
  };
}

/**
 * @param {string} filename
 * @param {unknown} data
 */
export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * @param {string} title
 * @param {...any} children
 * @returns {HTMLElement} a titled section
 */
export function section(title, ...children) {
  return h('section', { class: 'card' }, h('h2', { class: 'card-title', text: title }), ...children);
}

/**
 * Text input for won amounts (numeric keypad on phones).
 * @param {Record<string, any>} props
 * @returns {HTMLInputElement}
 */
export function amountInput(props = {}) {
  return /** @type {HTMLInputElement} */ (h('input', {
    type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0', class: 'amount-input num', ...props,
  }));
}

/**
 * Single-choice chip group. Returns the element and a getter for the chosen value.
 * @param {string} legend
 * @param {string[]} options
 * @param {string|null} [selected]
 * @returns {{el: HTMLElement, get: () => string|null}}
 */
export function chipGroup(legend, options, selected = null) {
  let value = selected;
  const buttons = options.map((option) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(option === value), text: option,
    onclick: (event) => {
      value = option;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
    },
  }));
  const el = h('fieldset', { class: 'field' }, h('legend', { text: legend }), h('div', { class: 'chip-row' }, buttons));
  return { el, get: () => value };
}

/**
 * @param {string} label
 * @param {Array<{value: string, label: string}>} options
 * @param {string} [selected]
 * @param {Record<string, any>} [props]
 * @returns {{el: HTMLElement, select: HTMLSelectElement}}
 */
export function selectField(label, options, selected, props = {}) {
  const id = `sel-${Math.random().toString(36).slice(2, 8)}`;
  const select = /** @type {HTMLSelectElement} */ (h('select', { id, ...props },
    options.map((o) => h('option', { value: o.value, text: o.label, selected: o.value === selected }))));
  return { el: h('div', { class: 'field' }, h('label', { for: id, text: label }), select), select };
}

/**
 * @param {string} label
 * @param {HTMLElement} input must have an id
 * @param {string} [hint]
 * @returns {HTMLElement}
 */
export function field(label, input, hint) {
  return h('div', { class: 'field' }, h('label', { for: input.id, text: label }), input, hint ? h('p', { class: 'hint', text: hint }) : null);
}

/**
 * Horizontal progress bar. Width is set via CSSOM (inline style attributes are blocked by the CSP).
 * @param {number} ratio 0..1
 * @param {string} label accessible name
 * @returns {HTMLElement}
 */
export function progressBar(ratio, label) {
  const clamped = Math.min(1, Math.max(0, ratio));
  const fill = h('span', { class: 'progress-fill' });
  fill.style.transform = `scaleX(${clamped})`;
  return h('div', {
    class: 'progress', role: 'progressbar', 'aria-label': label,
    'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(clamped * 100),
  }, fill);
}

/**
 * Replaces a container's content, skipping null/false parts (replaceChildren would print "null").
 * @param {HTMLElement} container
 * @param {...any} children
 */
export function mount(container, ...children) {
  container.replaceChildren();
  appendChildren(container, children);
}
