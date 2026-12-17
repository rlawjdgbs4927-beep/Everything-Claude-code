// Builds everything the screens need from storage in one pass, after locking
// finished days and recording newly earned titles.

import { todayKey } from '../../../shared/store.js';
import { INACTIVE_APP_DAYS } from '../logic/constants.js';
import { addDays, minutesUntilDeadline, weekStart } from '../logic/dates.js';
import { buildHistory, lastRecordDates } from '../logic/history.js';
import { levelInfo } from '../logic/level.js';
import { totalXp } from '../logic/report.js';
import { streakStats, warningLevel, weakestApp } from '../logic/streak.js';
import { evaluateTitles, newlyEarned, titleContext } from '../logic/titles.js';
import {
  loadCerts, loadEarnedTitles, loadLedger, loadSettings, loadSnapshot, lockFinishedDays, readProfile, recordTitles,
} from './repo.js';

function inactiveApps(dailies, today) {
  const cutoff = addDays(today, -INACTIVE_APP_DAYS);
  return Object.entries(lastRecordDates(dailies)).filter(([, last]) => !last || last < cutoff).map(([id]) => id);
}

function syncTitles(finalDays, xp) {
  const evaluated = evaluateTitles(titleContext(finalDays, xp));
  const fresh = newlyEarned(evaluated, loadEarnedTitles());
  const lastDay = finalDays.at(-1)?.date;
  if (fresh.length && lastDay) recordTitles(fresh.map((t) => t.id), lastDay);
  const earned = new Map(loadEarnedTitles().map((row) => [row.titleId, row.date]));
  const titles = evaluated.map((t) => ({ ...t, earnedOn: earned.get(t.id) ?? null, done: earned.has(t.id) }));
  return { titles, fresh: lastDay ? fresh : [] };
}

/**
 * @param {Date} [now]
 * @returns {object} the hub model (see fields below)
 */
export function buildModel(now = new Date()) {
  const today = todayKey(now);
  const settings = loadSettings();
  const { dailies, chars } = loadSnapshot();
  if (settings.onboarded) lockFinishedDays(settings.startDate, dailies, today);
  const history = buildHistory({ ledger: loadLedger(), dailies, startDate: settings.onboarded ? settings.startDate : null, today });
  const finalDays = history.filter((d) => d.final);
  const todayDay = history.find((d) => d.date === today) ?? null;
  const stats = streakStats(finalDays);
  const warning = warningLevel(stats.failRun);
  const xpFinal = totalXp(finalDays);
  const { titles, fresh } = settings.onboarded ? syncTitles(finalDays, xpFinal) : { titles: [], fresh: [] };
  return {
    now, today, settings, dailies, history, finalDays, todayDay, stats, warning,
    weakest: warning === 'none' ? null : weakestApp(finalDays.slice(-stats.failRun)),
    streakWithToday: stats.current + (todayDay?.pass ? 1 : 0),
    xp: totalXp(history),
    level: levelInfo(totalXp(history)),
    titles,
    freshTitles: fresh,
    inactive: inactiveApps(dailies, today),
    weekStart: weekStart(today),
    minutesLeft: minutesUntilDeadline(now),
    profile: readProfile(),
    certs: loadCerts(),
    storageChars: chars,
  };
}
