// Google Calendar mapping (pure). Network calls live in ui/gcal-client.js.
// Auth uses the OAuth 2.0 token (implicit) redirect flow, so no Google script
// is loaded: only fetch() to www.googleapis.com is needed (CSP connect-src).
import { isValidKey, isValidTime, minutesBetween, seoulIso, zonedParts, addDays, TIME_ZONE } from './dates.js';
import { validateTitle } from './tasks.js';
import { ok, fail } from './result.js';

export const GCAL_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
export const GCAL_API = 'https://www.googleapis.com/calendar/v3';
const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const CLIENT_ID_PATTERN = /^[A-Za-z0-9-]+\.apps\.googleusercontent\.com$/;
const DEFAULT_TOKEN_SECONDS = 3600;
const EXPIRY_MARGIN_SECONDS = 60;
const MAX_TITLE = 200;

/**
 * @typedef {object} PlannerEvent
 * @property {string} id
 * @property {string} title
 * @property {boolean} allDay
 * @property {string} date      start date (Seoul)
 * @property {string} endDate   all-day: exclusive end date; timed: end date
 * @property {string|null} start HH:MM
 * @property {string|null} end   HH:MM
 */

/** @param {unknown} raw @returns {{ok: boolean, value?: string, error?: string}} */
export function validateClientId(raw) {
  const id = typeof raw === 'string' ? raw.trim() : '';
  if (!CLIENT_ID_PATTERN.test(id)) return fail('클라이언트 ID 형식이 아니다. ...apps.googleusercontent.com 으로 끝나야 한다.');
  return ok(id);
}

/** @param {{clientId: string, redirectUri: string, state: string}} p @returns {string} */
export function buildAuthUrl({ clientId, redirectUri, state }) {
  const url = new URL(AUTH_ENDPOINT);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: GCAL_SCOPE,
    state,
    include_granted_scopes: 'true',
  }).toString();
  return url.toString();
}

/**
 * @param {string} hash location.hash after the OAuth redirect
 * @param {string|null} expectedState state saved before redirect
 * @param {number} nowMs
 * @returns {{status: 'none'} | {status: 'error', error: string} | {status: 'ok', token: string, expiresAt: number}}
 */
export function parseAuthHash(hash, expectedState, nowMs) {
  const params = new URLSearchParams(String(hash ?? '').replace(/^#/, ''));
  if (params.has('error')) return { status: 'error', error: `구글 연결 실패 (${params.get('error')})` };
  const token = params.get('access_token');
  if (!token) return { status: 'none' };
  if (!expectedState || params.get('state') !== expectedState) {
    return { status: 'error', error: '연결 요청이 일치하지 않는다. 다시 연결해.' };
  }
  const given = Number(params.get('expires_in'));
  const seconds = Number.isFinite(given) && given > 0 ? given : DEFAULT_TOKEN_SECONDS;
  return { status: 'ok', token, expiresAt: nowMs + (seconds - EXPIRY_MARGIN_SECONDS) * 1000 };
}

/** @param {string} calendarId @param {string} from @param {string} toExclusive @returns {string} */
export function buildListUrl(calendarId, from, toExclusive) {
  const url = new URL(`${GCAL_API}/calendars/${encodeURIComponent(calendarId)}/events`);
  url.search = new URLSearchParams({
    timeMin: seoulIso(from),
    timeMax: seoulIso(toExclusive),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
    timeZone: TIME_ZONE,
  }).toString();
  return url.toString();
}

function eventTitle(summary) {
  return typeof summary === 'string' && summary.trim() ? summary.trim().slice(0, MAX_TITLE) : '(제목 없음)';
}

function timedParts(value) {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : zonedParts(date);
}

/** @param {any} api Google Calendar event resource @returns {PlannerEvent|null} */
export function toPlannerEvent(api) {
  if (!api || typeof api.id !== 'string' || api.status === 'cancelled') return null;
  const title = eventTitle(api.summary);
  if (isValidKey(api.start?.date)) {
    const endDate = isValidKey(api.end?.date) ? api.end.date : addDays(api.start.date, 1);
    return { id: api.id, title, allDay: true, date: api.start.date, endDate, start: null, end: null };
  }
  const s = timedParts(api.start?.dateTime);
  if (!s) return null;
  const e = timedParts(api.end?.dateTime) ?? s;
  return { id: api.id, title, allDay: false, date: s.date, endDate: e.date, start: s.time, end: e.time };
}

/**
 * @param {{title?: unknown, date?: unknown, start?: unknown, end?: unknown}} input
 * @returns {{ok: boolean, value?: {title: string, date: string, start: string, end: string}, error?: string}}
 */
export function validateEventInput(input) {
  const title = validateTitle(input?.title);
  if (!title.ok) return title;
  if (!isValidKey(input.date)) return fail('날짜가 잘못됐다.');
  if (!isValidTime(input.start) || !isValidTime(input.end)) return fail('시간을 HH:MM으로 적어.');
  if (minutesBetween(input.start, input.end) <= 0) return fail('끝나는 시간이 시작보다 늦어야 한다.');
  return ok({ title: title.value, date: input.date, start: input.start, end: input.end });
}

/** @param {{title: string, date: string, start: string, end: string}} v @returns {object} */
export function buildEventBody(v) {
  return {
    summary: v.title,
    start: { dateTime: `${v.date}T${v.start}:00`, timeZone: TIME_ZONE },
    end: { dateTime: `${v.date}T${v.end}:00`, timeZone: TIME_ZONE },
    extendedProperties: { private: { lifeos: 'planner' } },
  };
}

/** @param {PlannerEvent[]} events @param {string} date @returns {PlannerEvent[]} */
export function eventsForDate(events, date) {
  return events
    .filter((e) => (e.allDay ? date >= e.date && date < e.endDate : e.date === date))
    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || String(a.start).localeCompare(String(b.start)));
}
