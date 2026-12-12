// Loads a week of Google Calendar events, falling back to the local cache.
import { getCachedWeek, cacheWeek } from './repo.js';
import { fetchWeek, isConnected, GcalAuthError } from './gcal-client.js';
import { guard } from './notify.js';

/**
 * @typedef {object} WeekEvents
 * @property {'off'|'disconnected'|'live'|'error'} status
 * @property {object[]} events
 * @property {string} [fetchedAt]
 * @property {string} [error]
 */

/**
 * @param {string} weekStart
 * @param {{gcalClientId: string}} settings
 * @returns {Promise<WeekEvents>}
 */
export async function loadWeekEvents(weekStart, settings) {
  if (!settings.gcalClientId) return { status: 'off', events: [] };
  const cached = getCachedWeek(weekStart);
  const fallback = { events: cached?.events ?? [], fetchedAt: cached?.fetchedAt };
  if (!isConnected()) return { status: 'disconnected', ...fallback };
  try {
    const events = await fetchWeek(weekStart);
    guard(() => cacheWeek(weekStart, events));
    return { status: 'live', events };
  } catch (error) {
    const status = error instanceof GcalAuthError ? 'disconnected' : 'error';
    if (status === 'error') console.error('[planner] gcal fetch failed', error);
    return { status, error: error.message, ...fallback };
  }
}
