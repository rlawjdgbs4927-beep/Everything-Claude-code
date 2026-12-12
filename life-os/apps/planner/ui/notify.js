// User-visible messages (SPEC 10: never fail silently).

const HIDE_AFTER_MS = 3500;
let timer = null;

/**
 * @param {string} message
 * @param {'info'|'success'|'danger'} [kind]
 */
export function notify(message, kind = 'info') {
  const box = document.getElementById('toast');
  if (!box) return;
  box.textContent = message;
  box.dataset.kind = kind;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { box.hidden = true; }, HIDE_AFTER_MS);
}

/** @param {unknown} error @param {string} [fallback] */
export function notifyError(error, fallback = '처리하지 못했다. 다시 해.') {
  console.error('[planner]', error);
  notify(error instanceof Error && error.message ? error.message : fallback, 'danger');
}

/**
 * Runs fn and reports any error to the user.
 * @template T
 * @param {() => T} fn
 * @param {T} [fallback]
 * @returns {T}
 */
export function guard(fn, fallback) {
  try {
    return fn();
  } catch (error) {
    notifyError(error);
    return fallback;
  }
}
