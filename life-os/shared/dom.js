// Shared DOM helpers (SPEC 7, 9). User text always goes in through text nodes,
// never innerHTML. Inline style attributes are blocked by the CSP, so dynamic
// sizes are set through CSSOM (el.style.*), as progressBar() does.

const SVG_NS = 'http://www.w3.org/2000/svg';
const MESSAGE_MS = 2600;

const isEmpty = (value) => value === null || value === undefined || value === false;

function applyProps(el, props) {
  Object.entries(props).forEach(([key, value]) => {
    if (isEmpty(value)) return;
    if (key === 'class') el.setAttribute('class', value);
    else if (key === 'text') el.textContent = String(value);
    else if (key === 'value') el.value = String(value);
    else if (key === 'style') throw new Error('style 속성은 CSP에 막힌다. el.style.* (CSSOM)로 설정해.');
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  });
}

function appendChildren(el, children) {
  children.flat(Infinity).forEach((child) => {
    if (isEmpty(child)) return;
    el.append(typeof child === 'object' ? child : document.createTextNode(String(child)));
  });
}

/**
 * Creates an HTML element.
 * @param {string} tag
 * @param {Record<string, any>} [props] attributes; `text` sets textContent, `on<event>` adds a listener
 * @param {...any} children nodes or strings (strings become text nodes; null/false are skipped)
 * @returns {HTMLElement}
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  applyProps(el, props);
  appendChildren(el, children);
  return el;
}

/**
 * Creates an SVG element (for charts).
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

/**
 * Replaces a container's content. Skips null/false parts
 * (replaceChildren(null) would print the text "null").
 * @param {Element} container
 * @param {...any} children
 */
export function mount(container, ...children) {
  container.replaceChildren();
  appendChildren(container, children);
}

/**
 * Accessible horizontal progress bar. Needs the .progress styles from tokens.css.
 * @param {number} ratio 0..1 (clamped)
 * @param {string} label accessible name, e.g. '단백질 목표'
 * @returns {HTMLElement}
 */
export function progressBar(ratio, label) {
  const clamped = Math.min(1, Math.max(0, Number(ratio) || 0));
  const fill = h('span', { class: 'progress-fill' });
  fill.style.transform = `scaleX(${clamped})`;
  return h('div', {
    class: 'progress', role: 'progressbar', 'aria-label': label,
    'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(clamped * 100),
  }, fill);
}

let messageTimer = null;

/**
 * Shows a short message in the page's live region (<div id="message" class="message" role="status" hidden>).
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
 * Wraps an action so a thrown error is logged and shown to the user, never swallowed.
 * @template {any[]} A
 * @param {string} appId used as the log prefix
 * @param {(...args: A) => any} fn
 * @returns {(...args: A) => any}
 */
export function guard(appId, fn) {
  return (...args) => {
    try {
      return fn(...args);
    } catch (error) {
      console.error(`[${appId}]`, error);
      showMessage(error instanceof Error ? error.message : '알 수 없는 오류', 'danger');
      return undefined;
    }
  };
}

/**
 * Saves data as a JSON file download (backups).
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
