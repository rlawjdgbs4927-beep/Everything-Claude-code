// Cards: queue summary, add card, decks, card browser.

import { h, mount, showMessage } from '../../../shared/dom.js';
import { addCard, listCards, removeCard } from '../data/repo.js';
import { DEFAULT_DECK } from '../logic/constants.js';
import { diffDays } from '../logic/dates.js';
import { buildQueue, intervalLabel, isDue } from '../logic/srs.js';
import { confirmButton, field, safe, section, stat } from './common.js';

const BROWSE_LIMIT = 100;
let lastDeck = DEFAULT_DECK;
let filterDeck = '';

function deckStats(cards, today) {
  const byDeck = cards.reduce((acc, c) => {
    const cur = acc[c.deck] ?? { total: 0, due: 0, fresh: 0 };
    return {
      ...acc,
      [c.deck]: {
        total: cur.total + 1,
        due: cur.due + (isDue(c, today) ? 1 : 0),
        fresh: cur.fresh + (c.state === 'new' ? 1 : 0),
      },
    };
  }, {});
  return Object.entries(byDeck).sort(([a], [b]) => a.localeCompare(b, 'ko'));
}

function addForm(ctx, decks) {
  const deck = field('card-deck', '덱', { list: 'deck-list', maxlength: 30, value: lastDeck, autocomplete: 'off' });
  const front = field('card-front', '앞면 (질문)', { multiline: true, rows: 2, maxlength: 500, required: true });
  const back = field('card-back', '뒷면 (답)', { multiline: true, rows: 2, maxlength: 500 });
  const submit = safe((event) => {
    event.preventDefault();
    const card = addCard({ front: front.input.value, back: back.input.value, deck: deck.input.value }, null, ctx.today);
    lastDeck = card.deck;
    showMessage(`${card.deck}에 추가했다`, 'success');
    ctx.refresh();
    document.getElementById('card-front')?.focus();
  });
  return section('카드 추가',
    h('form', { class: 'editor', onsubmit: submit }, deck.field, front.field, back.field,
      h('datalist', { id: 'deck-list' }, decks.map(([name]) => h('option', { value: name }))),
      h('button', { type: 'submit', class: 'primary', text: '추가' })));
}

function deckSection(decks) {
  if (decks.length === 0) return null;
  return section('덱', h('ul', { class: 'deck-list' }, decks.map(([name, st]) => h('li', { class: 'deck-row' },
    h('span', { class: 'deck-name', text: name }),
    h('span', { class: 'deck-nums num', text: `복습 ${st.due} · 새 ${st.fresh} · 전체 ${st.total}` })))));
}

function nextLabel(card, today) {
  if (card.state === 'new') return '새 카드';
  const days = diffDays(today, card.due);
  return days <= 0 ? '오늘' : `${intervalLabel(days)} 뒤`;
}

function browser(ctx, cards, decks) {
  const select = h('select', { id: 'deck-filter' },
    h('option', { value: '', text: '전체 덱' }),
    decks.map(([name]) => h('option', { value: name, text: name, selected: name === filterDeck })));
  select.addEventListener('change', () => {
    filterDeck = select.value;
    ctx.refresh();
  });
  const shown = cards.filter((c) => !filterDeck || c.deck === filterDeck)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return section(`카드 목록 · ${shown.length}장`,
    h('label', { for: 'deck-filter', class: 'visually-hidden', text: '덱 고르기' }), select,
    h('ul', { class: 'card-list' }, shown.slice(0, BROWSE_LIMIT).map((c) => h('li', { class: 'card-row' },
      h('div', { class: 'card-row-text' },
        h('p', { class: 'card-front', text: c.front }),
        h('p', { class: 'card-meta', text: `${c.deck} · ${nextLabel(c, ctx.today)}${c.lapses ? ` · 까먹음 ${c.lapses}` : ''}` })),
      confirmButton('삭제', '정말?', () => { removeCard(c.id, ctx.today); ctx.refresh(); })))),
    shown.length > BROWSE_LIMIT ? h('p', { class: 'hint', text: `최근 ${BROWSE_LIMIT}장만 보여준다.` }) : null);
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: {newCardsPerDay: number}, refresh: () => void}} ctx
 */
export function renderCards(main, ctx) {
  const cards = listCards();
  const queue = buildQueue(cards, ctx.today, ctx.settings.newCardsPerDay);
  const decks = deckStats(cards, ctx.today);
  const total = queue.due.length + queue.fresh.length;
  if (filterDeck && !decks.some(([name]) => name === filterDeck)) filterDeck = '';
  mount(main,
    h('div', { class: 'hero compact' },
      h('div', { class: 'stat-row' },
        stat(String(queue.due.length), '복습 남음', queue.due.length === 0 ? 'ok' : 'bad'),
        stat(`${queue.fresh.length}`, `새 카드 (하루 ${ctx.settings.newCardsPerDay})`),
        stat(String(cards.length), '전체')),
      total > 0
        ? h('a', { class: 'btn primary', href: '#/review', text: `복습 시작 · ${total}장` })
        : h('p', { class: 'hint', text: '지금 넘길 카드 없음.' })),
    addForm(ctx, decks),
    deckSection(decks),
    cards.length ? browser(ctx, cards, decks) : null);
}
