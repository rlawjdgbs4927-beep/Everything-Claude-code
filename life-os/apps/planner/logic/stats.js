// Trend statistics over the planner's own daily summaries.

export const PASS_SCORE = 70;

const num = (v) => (Number.isFinite(v) ? v : 0);

/**
 * @typedef {object} SeriesPoint
 * @property {string} date
 * @property {number} score          0 when the day has no record (hub rule)
 * @property {boolean} recorded
 * @property {number} completionPct
 * @property {number} mitDone
 * @property {number} mitTotal
 * @property {number} postponed
 */

/**
 * @param {string[]} dates ascending
 * @param {(date: string) => any} readDay returns the stored daily summary or null
 * @returns {SeriesPoint[]}
 */
export function buildSeries(dates, readDay) {
  return dates.map((date) => {
    const d = readDay(date);
    const valid = Boolean(d) && Number.isFinite(d.score);
    const m = valid && d.metrics && typeof d.metrics === 'object' ? d.metrics : {};
    return {
      date,
      score: valid ? d.score : 0,
      recorded: valid,
      completionPct: num(m.completionPct),
      mitDone: num(m.mitDone),
      mitTotal: num(m.mitTotal),
      postponed: num(m.postponed),
    };
  });
}

/**
 * Consecutive days with every MIT done, counting back from today.
 * An unfinished today does not break the streak (the day is still running).
 * @param {SeriesPoint[]} series
 * @param {string} today
 * @returns {number}
 */
export function mitStreak(series, today) {
  const full = (p) => p.mitTotal > 0 && p.mitDone === p.mitTotal;
  let points = series;
  if (points.at(-1)?.date === today && !full(points.at(-1))) points = points.slice(0, -1);
  let streak = 0;
  for (let i = points.length - 1; i >= 0 && full(points[i]); i -= 1) streak += 1;
  return streak;
}

/**
 * @param {SeriesPoint[]} series
 * @param {string} today
 * @returns {{avgScore: number, passDays: number, recordedDays: number, mitRate: number|null, postponed: number, mitStreak: number}}
 */
export function summarize(series, today) {
  const sum = (fn) => series.reduce((acc, p) => acc + fn(p), 0);
  const mitTotal = sum((p) => p.mitTotal);
  return {
    avgScore: series.length ? Math.round(sum((p) => p.score) / series.length) : 0,
    passDays: series.filter((p) => p.score >= PASS_SCORE).length,
    recordedDays: series.filter((p) => p.recorded).length,
    mitRate: mitTotal ? Math.round((100 * sum((p) => p.mitDone)) / mitTotal) : null,
    postponed: sum((p) => p.postponed),
    mitStreak: mitStreak(series, today),
  };
}
