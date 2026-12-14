// 단타 금지 카드: 오늘 화면 맨 위. 버틴 날, 매일 바뀌는 경고, 솔직한 "단타 쳤다" 기록.

import { formatWon, parseAmount } from '../logic/format.js';
import { InputError } from '../logic/errors.js';
import { cleanDays, longestClean, pickLine } from '../logic/trade.js';
import { loadTradeBan, recordTrade, startTradeBan } from '../data/repo.js';
import { amountInput, field, guard, h, showMessage } from './dom.js';

/** Where to call when it gets out of hand (Korea, free, 24h). */
export const HELP_LINE = '1336 (한국도박문제예방치유원, 24시간 무료)';

function setupCard(ctx) {
  const loss = amountInput({ id: 'trade-loss', placeholder: '예: 300' });
  const start = guard(() => {
    const won = parseAmount(loss.value);
    if (!won) throw new InputError('단타로 날린 돈을 만원 단위로 넣어라');
    startTradeBan(won, ctx.today);
    showMessage('단타 금지 시작. 오늘이 0일째다', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'card trade setup' }, h('summary', { text: '단타 금지 모드 켜기' }),
    field('단타로 날린 돈 (만원)', loss, '매일 이 금액으로 경고한다.'),
    h('button', { type: 'button', class: 'primary', onclick: start, text: '오늘부터 단타 끊는다' }));
}

/**
 * @param {{today: string, refresh: () => void}} ctx
 * @returns {HTMLElement}
 */
export function tradeCard(ctx) {
  const ban = loadTradeBan();
  if (!ban) return setupCard(ctx);
  const days = cleanDays(ban, ctx.today);
  const tradedToday = ban.relapses.includes(ctx.today);
  let armed = false;
  const relapse = guard((event) => {
    if (!armed) { armed = true; event.currentTarget.textContent = '진짜 쳤냐? 솔직하게 한 번 더 눌러라'; return; }
    recordTrade(ctx.today);
    showMessage(`기록했다. 0일부터 다시. 지금 증권 앱부터 지워라. 혼자 못 끊겠으면 ${HELP_LINE}`, 'danger');
    ctx.refresh();
  });
  return h('section', { class: `card trade${tradedToday ? ' broke' : ''}`, 'aria-label': '단타 금지' },
    h('div', { class: 'trade-head' },
      h('p', { class: 'trade-count' }, h('span', { class: 'num', text: String(days) }), '일째 단타 안 침'),
      h('p', { class: 'hint', text: `최고 ${longestClean(ban, ctx.today)}일 · 날린 돈 ${formatWon(ban.lossWon)}` })),
    h('p', { class: 'trade-line', text: tradedToday ? `오늘 또 쳤다. ${formatWon(ban.lossWon)} 날린 걸로 부족하냐. 오늘은 더 손대지 마라.` : pickLine(ctx.today, ban.lossWon) }),
    tradedToday
      ? h('p', { class: 'hint', text: `혼자 안 되면 숨기지 말고 전화해라: ${HELP_LINE}` })
      : h('button', { type: 'button', class: 'small danger-outline', onclick: relapse, text: '오늘 단타 쳤다' }));
}
