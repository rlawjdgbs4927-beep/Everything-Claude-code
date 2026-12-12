// Google Calendar schedule for one day: timeline, add, delete.
import { h, field } from './dom.js';
import { guard, notify, notifyError } from './notify.js';
import { loadWeekEvents } from './calendar-data.js';
import { startConnect, createEvent, deleteEvent } from './gcal-client.js';
import { eventsForDate, validateEventInput } from '../logic/gcal.js';
import { weekStartOf, zonedParts } from '../logic/dates.js';

/** @param {object} e @returns {string} */
export function eventTime(e) {
  if (e.allDay) return '종일';
  return e.endDate !== e.date ? `${e.start}~` : `${e.start}–${e.end}`;
}

function statusLine(result, ctx) {
  if (result.status === 'live') return null;
  const synced = result.fetchedAt ? ` 마지막 동기화 ${zonedParts(new Date(result.fetchedAt)).time}.` : '';
  const text = result.status === 'error' ? `${result.error}${synced}` : `구글 캘린더 연결이 필요하다.${synced}`;
  return h('div', { class: 'row status' }, h('p', { class: 'hint', text }),
    h('button', { type: 'button', class: 'btn sm', text: '연결', onclick: () => startConnect(ctx.settings.gcalClientId) }));
}

/**
 * @param {object} e event
 * @param {boolean} live connected, so delete is possible
 * @param {() => void} onChange called after a successful delete
 * @returns {HTMLElement}
 */
export function eventRow(e, live, onChange) {
  const remove = async () => {
    if (!confirm(`'${e.title}' 일정을 구글 캘린더에서 삭제한다.`)) return;
    try {
      await deleteEvent(e.id);
      notify('일정 삭제했다.', 'success');
      onChange();
    } catch (error) {
      notifyError(error);
    }
  };
  return h('li', { class: 'event' },
    h('span', { class: 'event-time num', text: eventTime(e) }),
    h('span', { class: 'event-title', text: e.title }),
    live ? h('button', { type: 'button', class: 'btn sm ghost', 'aria-label': `${e.title} 삭제`, text: '삭제', onclick: remove }) : null);
}

/**
 * @param {string} date
 * @param {() => void} onChange called after the event is created
 * @returns {HTMLElement}
 */
export function addEventForm(date, onChange) {
  const title = h('input', { type: 'text', maxlength: 100, required: true });
  const start = h('input', { type: 'time', value: '09:00', required: true });
  const end = h('input', { type: 'time', value: '10:00', required: true });
  const submit = async (ev) => {
    ev.preventDefault();
    const res = validateEventInput({ title: title.value, date, start: start.value, end: end.value });
    if (!res.ok) return notify(res.error, 'danger');
    try {
      await createEvent(res.value);
      notify('구글 캘린더에 넣었다.', 'success');
      onChange();
    } catch (error) {
      notifyError(error);
    }
  };
  return h('details', { class: 'add-event' }, h('summary', { text: '일정 추가' }),
    h('form', { class: 'stack', onsubmit: submit },
      field('일정', title), h('div', { class: 'row' }, field('시작', start), field('끝', end)),
      h('button', { type: 'submit', class: 'btn', text: '구글 캘린더에 저장' })));
}

function fill(body, result, date, ctx) {
  const events = eventsForDate(result.events, date);
  const live = result.status === 'live';
  body.replaceChildren(
    statusLine(result, ctx) ?? '',
    events.length
      ? h('ul', { class: 'events' }, events.map((e) => eventRow(e, live, ctx.refresh)))
      : h('p', { class: 'empty', text: '이날 일정 없음.' }),
    live ? addEventForm(date, ctx.refresh) : '');
}

/**
 * @param {string} date
 * @param {{settings: object, refresh: () => void, go: (tab: string) => void}} ctx
 * @returns {HTMLElement}
 */
export function calendarPanel(date, ctx) {
  const card = h('section', { class: 'card' }, h('h2', { class: 'card-title', text: '일정 (구글 캘린더)' }));
  if (!ctx.settings.gcalClientId) {
    card.append(h('p', { class: 'hint', text: '구글 캘린더가 아직 연결 안 됐다.' }),
      h('button', { type: 'button', class: 'btn', text: '설정에서 연결하기', onclick: () => ctx.go('settings') }));
    return card;
  }
  const body = h('div', { class: 'stack', 'aria-busy': 'true' }, h('p', { class: 'hint', text: '불러오는 중…' }));
  card.append(body);
  loadWeekEvents(weekStartOf(date), ctx.settings)
    .then((result) => { body.removeAttribute('aria-busy'); fill(body, result, date, ctx); })
    .catch((error) => guard(() => { throw error; }));
  return card;
}
