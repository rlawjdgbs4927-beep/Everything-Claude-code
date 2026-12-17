// 21:00 check (SPEC 6.3). No server: works only while the hub is open or alive in the
// background. Android Chrome needs ServiceWorkerRegistration.showNotification().

import { msUntilNotify } from '../logic/coach.js';

const GRACE_MS = 1000;
let timer = null;

/** @returns {Promise<boolean>} true when notifications are allowed */
export async function requestNotifyPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

/**
 * @param {string} title
 * @param {string} body
 * @returns {Promise<boolean>} true when shown
 */
export async function showSystemNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const options = { body, icon: './icon.svg', tag: 'lifeos-hub-21', lang: 'ko' };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options); // eslint-disable-line no-new
    return true;
  } catch (error) {
    console.error('[hub] notification failed', error);
    return false;
  }
}

/**
 * Runs `check` at 21:00 today (if still ahead). Call again after each render.
 * @param {() => void} check
 */
export function scheduleNotifyCheck(check) {
  clearTimeout(timer);
  const ms = msUntilNotify(new Date());
  if (ms !== null) timer = setTimeout(check, ms + GRACE_MS);
}
