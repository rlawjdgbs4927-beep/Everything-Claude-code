// 단타 금지 card on the today screen. Reads the money app's ban; never writes it.

import { formatWon } from '../../../shared/format.js';
import { readTradeBan } from '../data/repo.js';
import { HELP_LINE, pickLine, tradeStatus } from '../logic/daytrade.js';
import { h } from './dom.js';

const MONEY_URL = '../money/';

function counter(status) {
  if (!status.tracked) return h('p', { class: 'trade-count' }, h('span', { class: 'trade-days num', text: formatWon(status.lossWon) }), h('span', { text: ' 날렸다' }));
  return h('p', { class: 'trade-count' },
    h('span', { class: 'trade-days num', text: status.tradedToday ? '0일' : `${status.cleanDays}일째` }),
    h('span', { text: status.tradedToday ? ' · 오늘 또 쳤다' : ' 단타 안 침' }));
}

function footer(status) {
  if (!status.tracked) {
    return h('p', { class: 'hint' }, '돈 앱에서 단타 금지 모드를 켜면 버틴 날을 센다. ',
      h('a', { href: MONEY_URL, text: '돈 앱 열기 →' }));
  }
  if (status.tradedToday) {
    return h('p', { class: 'trade-help' }, `혼자 못 끊겠으면 ${HELP_LINE}에 전화해라. 부끄러운 거 아니다.`);
  }
  return h('div', { class: 'trade-foot' },
    h('span', { class: 'hint', text: `날린 돈 ${formatWon(status.lossWon)}` }),
    h('a', { class: 'btn small-link', href: MONEY_URL, text: '쳤으면 돈 앱에 기록' }));
}

/**
 * @param {string} today
 * @returns {HTMLElement}
 */
export function renderTradeCard(today) {
  const status = tradeStatus(readTradeBan(), today);
  return h('section', { class: `trade-card${status.tradedToday ? ' relapse' : ''}`, 'aria-labelledby': 'trade-title' },
    h('h2', { class: 'card-title', id: 'trade-title', text: '단타 금지' }),
    counter(status),
    h('p', { class: 'trade-line', role: status.tradedToday ? 'alert' : null, text: pickLine(today, status) }),
    footer(status));
}
