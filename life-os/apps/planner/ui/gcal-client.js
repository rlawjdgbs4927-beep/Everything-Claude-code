// Google Calendar network client (browser only).
// The short-lived OAuth access token lives in sessionStorage: it is a credential,
// not a record, so it is never written to localStorage or backups, and it
// disappears when the tab closes. Calendar data goes only to Google's API.
import {
  GCAL_API, buildAuthUrl, buildListUrl, buildEventBody, parseAuthHash, toPlannerEvent,
} from '../logic/gcal.js';
import { addDays } from '../logic/dates.js';

const TOKEN_KEY = 'lifeos-planner-gcal-token';
const STATE_KEY = 'lifeos-planner-gcal-state';
const CALENDAR_ID = 'primary';

export class GcalAuthError extends Error {}

/**
 * The redirect URI registered in Google Cloud. Always the folder URL ending in '/',
 * even when the page was opened as .../index.html, so it matches Google exactly.
 * @returns {string}
 */
export function redirectUri() {
  return `${location.origin}${location.pathname.replace(/index\.html$/, '')}`;
}

/** Leaves the page for Google's consent screen. @param {string} clientId */
export function startConnect(clientId) {
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE_KEY, state);
  location.assign(buildAuthUrl({ clientId, redirectUri: redirectUri(), state }));
}

/** Reads the token from the URL after Google redirects back. @returns {{status: string, error?: string}} */
export function consumeRedirect() {
  const result = parseAuthHash(location.hash, sessionStorage.getItem(STATE_KEY), Date.now());
  if (result.status === 'none') return result;
  sessionStorage.removeItem(STATE_KEY);
  history.replaceState(null, '', `${location.pathname}${location.search}`);
  if (result.status === 'ok') {
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: result.token, expiresAt: result.expiresAt }));
  }
  return result;
}

/** @returns {string|null} */
function currentToken() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? 'null');
    if (saved && typeof saved.token === 'string' && saved.expiresAt > Date.now()) return saved.token;
  } catch (error) {
    console.error('[planner] bad gcal token', error);
  }
  sessionStorage.removeItem(TOKEN_KEY);
  return null;
}

/** @returns {boolean} */
export const isConnected = () => currentToken() !== null;

export function disconnect() {
  sessionStorage.removeItem(TOKEN_KEY);
}

async function call(url, options = {}) {
  const token = currentToken();
  if (!token) throw new GcalAuthError('구글 캘린더 연결이 끊겼다. 다시 연결해.');
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (res.status === 401) {
    disconnect();
    throw new GcalAuthError('구글 연결이 만료됐다. 다시 연결해.');
  }
  if (!res.ok) throw new Error(`구글 캘린더 오류 (${res.status}). 잠시 뒤 다시 해.`);
  return res.status === 204 ? null : res.json();
}

/** @param {string} weekStart Monday @returns {Promise<object[]>} events of that week */
export async function fetchWeek(weekStart) {
  const data = await call(buildListUrl(CALENDAR_ID, weekStart, addDays(weekStart, 7)));
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.map(toPlannerEvent).filter(Boolean);
}

/** @param {{title: string, date: string, start: string, end: string}} value validated */
export async function createEvent(value) {
  const url = `${GCAL_API}/calendars/${CALENDAR_ID}/events`;
  return toPlannerEvent(await call(url, { method: 'POST', body: JSON.stringify(buildEventBody(value)) }));
}

/** @param {string} id */
export async function deleteEvent(id) {
  await call(`${GCAL_API}/calendars/${CALENDAR_ID}/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
