import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateClientId, buildAuthUrl, parseAuthHash, buildListUrl, toPlannerEvent,
  validateEventInput, buildEventBody, eventsForDate, GCAL_SCOPE,
} from './gcal.js';

const CLIENT = '123-abc.apps.googleusercontent.com';

test('validateClientId accepts only Google OAuth web client ids', () => {
  assert.equal(validateClientId(` ${CLIENT} `).value, CLIENT);
  assert.equal(validateClientId('').ok, false);
  assert.equal(validateClientId('evil.com').ok, false);
  assert.equal(validateClientId('a b.apps.googleusercontent.com').ok, false);
});

test('buildAuthUrl requests a token for calendar events with state', () => {
  const url = new URL(buildAuthUrl({ clientId: CLIENT, redirectUri: 'https://x.dev/life-os/apps/planner/', state: 's1' }));
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('response_type'), 'token');
  assert.equal(url.searchParams.get('scope'), GCAL_SCOPE);
  assert.equal(url.searchParams.get('state'), 's1');
  assert.equal(url.searchParams.get('client_id'), CLIENT);
});

test('parseAuthHash checks state and computes expiry', () => {
  assert.equal(parseAuthHash('', 's1', 0).status, 'none');
  assert.equal(parseAuthHash('#error=access_denied&state=s1', 's1', 0).status, 'error');
  assert.equal(parseAuthHash('#access_token=t&state=other', 's1', 0).status, 'error');
  assert.equal(parseAuthHash('#access_token=t&state=s1', null, 0).status, 'error');
  const res = parseAuthHash('#access_token=t&expires_in=3599&state=s1', 's1', 1000);
  assert.deepEqual(res, { status: 'ok', token: 't', expiresAt: 1000 + 3539 * 1000 });
  assert.equal(parseAuthHash('#access_token=t&state=s1', 's1', 0).expiresAt, 3540 * 1000);
});

test('buildListUrl covers the Seoul-time range', () => {
  const url = new URL(buildListUrl('primary', '2026-12-07', '2026-12-14'));
  assert.equal(url.pathname, '/calendar/v3/calendars/primary/events');
  assert.equal(url.searchParams.get('timeMin'), '2026-12-07T00:00:00+09:00');
  assert.equal(url.searchParams.get('timeMax'), '2026-12-14T00:00:00+09:00');
  assert.equal(url.searchParams.get('singleEvents'), 'true');
});

test('toPlannerEvent maps timed, all-day and junk events', () => {
  assert.deepEqual(toPlannerEvent({
    id: 'e1', summary: '한국사 기말',
    start: { dateTime: '2026-12-15T04:00:00Z' }, end: { dateTime: '2026-12-15T04:50:00Z' },
  }), { id: 'e1', title: '한국사 기말', allDay: false, date: '2026-12-15', endDate: '2026-12-15', start: '13:00', end: '13:50' });
  assert.deepEqual(toPlannerEvent({ id: 'e2', start: { date: '2027-01-26' }, end: { date: '2027-01-27' } }),
    { id: 'e2', title: '(제목 없음)', allDay: true, date: '2027-01-26', endDate: '2027-01-27', start: null, end: null });
  assert.equal(toPlannerEvent({ id: 'e3', status: 'cancelled' }), null);
  assert.equal(toPlannerEvent({ id: 'e4', start: { dateTime: 'garbage' } }), null);
  assert.equal(toPlannerEvent(null), null);
});

test('validateEventInput and buildEventBody', () => {
  const good = { title: ' 스터디 ', date: '2026-12-12', start: '19:00', end: '21:00' };
  const res = validateEventInput(good);
  assert.equal(res.ok, true);
  assert.deepEqual(buildEventBody(res.value).start, { dateTime: '2026-12-12T19:00:00', timeZone: 'Asia/Seoul' });
  assert.equal(buildEventBody(res.value).summary, '스터디');
  assert.equal(validateEventInput({ ...good, end: '18:00' }).ok, false);
  assert.equal(validateEventInput({ ...good, start: '7pm' }).ok, false);
  assert.equal(validateEventInput({ ...good, date: 'x' }).ok, false);
});

test('eventsForDate includes multi-day all-day events, all-day first', () => {
  const events = [
    { id: 't', allDay: false, date: '2026-12-12', start: '09:00' },
    { id: 'a', allDay: true, date: '2026-12-11', endDate: '2026-12-13' },
    { id: 'b', allDay: true, date: '2026-12-13', endDate: '2026-12-14' },
    { id: 's', allDay: false, date: '2026-12-12', start: '08:00' },
  ];
  assert.deepEqual(eventsForDate(events, '2026-12-12').map((e) => e.id), ['a', 's', 't']);
});
