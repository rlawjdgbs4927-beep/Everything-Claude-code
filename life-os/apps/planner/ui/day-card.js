// One day: Google Calendar events + tasks + quick add. Used by week and month views.
import { h } from './dom.js';
import { taskList, quickAdd } from './task-list.js';
import { eventRow, addEventForm } from './calendar-panel.js';
import { visibleTasks } from '../logic/tasks.js';
import { dayPlan } from '../logic/score.js';
import { eventsForDate } from '../logic/gcal.js';
import { formatDateLabel } from '../logic/dates.js';

function dayBody(date, ctx, allTasks, dayEvents, live, onEventsChange) {
  return [
    dayEvents.length ? h('ul', { class: 'events' }, dayEvents.map((e) => eventRow(e, live, onEventsChange))) : null,
    live ? addEventForm(date, onEventsChange) : null,
    taskList(visibleTasks(allTasks, date), ctx),
    date >= ctx.today ? quickAdd(date, ctx, `${formatDateLabel(date)} 할 일 추가`) : null,
  ];
}

/**
 * @param {string} date
 * @param {object} ctx
 * @param {object[]} allTasks
 * @param {object[]} events
 * @param {{open?: boolean, collapsible?: boolean, live?: boolean, onEventsChange?: () => void}} [opts]
 *   live: Google Calendar is connected, so events can be added and deleted here
 * @returns {HTMLElement}
 */
export function dayCard(date, ctx, allTasks, events, {
  open = date === ctx.today, collapsible = true, live = false, onEventsChange = ctx.refresh,
} = {}) {
  const plan = dayPlan(allTasks, date);
  const dayEvents = eventsForDate(events, date);
  const isToday = date === ctx.today;
  const head = [
    h('span', { class: 'day-name', text: formatDateLabel(date) }),
    h('span', { class: 'day-count num', text: `할 일 ${plan.done}/${plan.planned} · 일정 ${dayEvents.length}` }),
  ];
  if (!collapsible) {
    return h('section', { class: `day is-open${isToday ? ' is-today' : ''}`, 'aria-label': formatDateLabel(date) },
      h('h3', { class: 'day-head' }, head), dayBody(date, ctx, allTasks, dayEvents, live, onEventsChange));
  }
  return h('details', { class: `day${isToday ? ' is-today' : ''}`, open },
    h('summary', { class: 'day-head' }, head), dayBody(date, ctx, allTasks, dayEvents, live, onEventsChange));
}
