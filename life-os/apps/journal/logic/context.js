// Read-only view of other apps' daily summaries, used for the "오늘 요약" card.
// Weights mirror SPEC §6.2. The hub owns the real total; this is a preview only.

export const PASS_SCORE = 70;

export const LIFE_OS_APPS = Object.freeze([
  Object.freeze({ appId: 'body', name: '몸', weight: 25 }),
  Object.freeze({ appId: 'knowledge', name: '지식', weight: 25 }),
  Object.freeze({ appId: 'planner', name: '일정', weight: 15 }),
  Object.freeze({ appId: 'condition', name: '컨디션', weight: 15 }),
  Object.freeze({ appId: 'money', name: '돈', weight: 10 }),
  Object.freeze({ appId: 'journal', name: '회고', weight: 5 }),
  Object.freeze({ appId: 'career', name: '진로', weight: 5 }),
]);

function safeRead(read, appId) {
  try {
    return read(appId);
  } catch (error) {
    console.error(`[journal] ${appId} 요약을 읽지 못했다`, error);
    return null;
  }
}

/**
 * @param {(appId: string) => ({score: number, note?: string} | null)} read readDaily bound to today
 * @param {number|null} journalScore this app's own score today
 * @returns {{
 *   rows: Array<{appId: string, name: string, weight: number, score: number|null, note: string}>,
 *   projectedTotal: number, passing: boolean,
 * }}
 */
export function collectToday(read, journalScore) {
  const scores = LIFE_OS_APPS.map((app) => {
    const daily = app.appId === 'journal' ? null : safeRead(read, app.appId);
    const score = app.appId === 'journal' ? journalScore : (typeof daily?.score === 'number' ? daily.score : null);
    return { ...app, score, note: typeof daily?.note === 'string' ? daily.note : '' };
  });
  const projectedTotal = Math.round(scores.reduce((sum, app) => sum + (app.score ?? 0) * app.weight, 0) / 100);
  return {
    rows: scores.filter((app) => app.appId !== 'journal'),
    projectedTotal,
    passing: projectedTotal >= PASS_SCORE,
  };
}
