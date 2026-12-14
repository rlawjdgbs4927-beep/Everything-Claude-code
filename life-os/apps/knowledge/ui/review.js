// Review session: front -> reveal -> 다시/어려움/보통/쉬움. Re-renders after each answer.

import { h, mount, showMessage } from '../../../shared/dom.js';
import { gradeCard, listCards, storedScore } from '../data/repo.js';
import { GRADE_LABELS, GRADES } from '../logic/constants.js';
import { buildQueue, intervalLabel, previewIntervals } from '../logic/srs.js';
import { safe } from './common.js';

function doneView(ctx) {
  return h('div', { class: 'review-done' },
    h('p', { class: 'big num', text: '0' }),
    h('p', { class: 'hero-sub', text: `남은 카드 0장. 복습 끝. 지금 점수 ${storedScore(ctx.today) ?? 0}점.` }),
    h('div', { class: 'button-row' },
      h('a', { class: 'btn primary grow', href: '#/today', text: '오늘 화면' }),
      h('a', { class: 'btn grow', href: '#/cards', text: '카드 추가' })));
}

function gradeButtons(ctx, card) {
  const preview = previewIntervals(card);
  return h('div', { class: 'grades', role: 'group', 'aria-label': '기억한 정도' },
    GRADES.map((grade) => h('button', {
      type: 'button', class: `grade grade-${grade}`, 'data-grade': grade,
      onclick: safe(() => {
        gradeCard(card.id, grade, ctx.today);
        if (grade === 'again') showMessage('다시 나온다. 뒤로 보냈다', 'info');
        ctx.refresh();
      }),
    }, h('span', { class: 'grade-label', text: GRADE_LABELS[grade] }), h('span', { class: 'grade-next num', text: intervalLabel(preview[grade]) }))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: {newCardsPerDay: number}, refresh: () => void}} ctx
 */
export function renderReview(main, ctx) {
  const queue = buildQueue(listCards(), ctx.today, ctx.settings.newCardsPerDay);
  const cards = [...queue.due, ...queue.fresh];
  if (cards.length === 0) {
    mount(main, doneView(ctx));
    return;
  }
  const [card] = cards;
  const back = h('div', { class: 'review-back', hidden: true },
    h('p', { class: 'review-text', text: card.back || '(뒷면 없음) 소리 내서 설명해봐. 막히면 "다시".' }),
    gradeButtons(ctx, card));
  const reveal = h('button', { type: 'button', class: 'primary', text: '답 보기' });
  reveal.addEventListener('click', () => {
    back.hidden = false;
    reveal.hidden = true;
    back.querySelector('.grade-good')?.focus();
  });
  mount(main,
    h('div', { class: 'review-head' },
      h('a', { class: 'back', href: '#/cards', text: '← 그만' }),
      h('p', { class: 'review-count' },
        h('strong', { class: 'num', text: String(cards.length) }), ' 장 남음',
        h('span', { class: 'review-split', text: ` · 복습 ${queue.due.length} · 새 ${queue.fresh.length}` }))),
    h('article', { class: 'review-card', 'aria-live': 'polite' },
      h('p', { class: 'review-deck', text: `${card.deck}${card.state === 'new' ? ' · 새 카드' : ''}` }),
      h('p', { class: 'review-text front', text: card.front }),
      back),
    reveal);
  reveal.focus();
}
