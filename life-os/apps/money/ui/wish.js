// 위시리스트: 사고 싶은 건 먼저 올리고, 대기 시간이 지나야 산다.

import { InputError } from '../logic/errors.js';
import { canBuy, remainingMs, savedByDropping } from '../logic/wishlist.js';
import { formatRemaining, formatWon, parseAmount } from '../logic/format.js';
import { addWish, buyWish, deleteWish, dropWish, loadWishes } from '../data/repo.js';
import { amountInput, field, guard, h, section, showMessage, mount } from './dom.js';

const STATUS_LABEL = { bought: '샀다', dropped: '참았다' };

function addForm(ctx) {
  const name = h('input', { type: 'text', id: 'wish-name', maxlength: 20, class: 'text-input', placeholder: '예: 무선 이어폰' });
  const price = amountInput({ id: 'wish-price' });
  const add = guard(() => {
    const value = parseAmount(price.value);
    if (!value) throw new InputError('가격을 넣어라');
    addWish({ name: name.value, price: value }, Date.now());
    showMessage(`올렸다. ${ctx.settings.wishWaitHours}시간 뒤에도 원하면 사라`, 'success');
    ctx.refresh();
  });
  return section('사고 싶은 것 올리기',
    field('물건', name), field('가격 (만원)', price),
    h('button', { type: 'button', class: 'primary', onclick: add, text: '위시리스트에 올리기' }),
    h('p', { class: 'hint', text: `대기 ${ctx.settings.wishWaitHours}시간. 바로 사면 욕구 지출로 남는다. 설정에서 대기 시간을 바꾼다.` }));
}

function waitingRow(ctx, wish) {
  const now = Date.now();
  const ready = canBuy(wish, now, ctx.settings.wishWaitHours);
  const buy = guard(() => { buyWish(wish.id, Date.now(), ctx.today); showMessage(`${wish.name} 샀다. 욕구 지출로 기록했다`, 'success'); ctx.refresh(); });
  const drop = guard(() => { dropWish(wish.id, Date.now()); showMessage(`참았다. ${formatWon(wish.price)} 아꼈다`, 'success'); ctx.refresh(); });
  return h('li', { class: 'wish-row' },
    h('div', {}, h('strong', { text: wish.name }), ' ', h('span', { class: 'num', text: formatWon(wish.price) }),
      h('p', { class: `hint${ready ? ' ready' : ''}`, text: ready ? '대기 끝. 아직도 필요하면 사라' : `${formatRemaining(remainingMs(wish, now, ctx.settings.wishWaitHours))} 남음` })),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'small accent', disabled: !ready, 'aria-disabled': String(!ready), onclick: buy, text: ready ? '산다' : '대기 중' }),
      h('button', { type: 'button', class: 'small ghost', onclick: drop, text: '안 산다' })));
}

function doneRow(ctx, wish) {
  const remove = guard(() => { deleteWish(wish.id); ctx.refresh(); });
  return h('li', { class: 'wish-row done' },
    h('div', {}, h('span', { text: wish.name }), ' ', h('span', { class: 'num', text: formatWon(wish.price) })),
    h('span', { class: `tag${wish.status === 'dropped' ? ' ok' : ' want'}`, text: STATUS_LABEL[wish.status] }),
    h('button', { type: 'button', class: 'small ghost', 'aria-label': `${wish.name} 목록에서 지우기`, onclick: remove, text: '지우기' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderWish(main, ctx) {
  const wishes = loadWishes();
  const waiting = wishes.filter((w) => w.status === 'waiting');
  const done = wishes.filter((w) => w.status !== 'waiting');
  mount(main, 
    h('a', { class: 'back', href: '#/today', text: '← 오늘' }),
    h('section', { class: 'hero' },
      h('p', { class: 'hero-label', text: '참아서 아낀 돈' }),
      h('p', { class: 'hero-value num', text: formatWon(savedByDropping(wishes)) })),
    addForm(ctx),
    section(`대기 중 ${waiting.length}개`, waiting.length ? h('ul', { class: 'plain-list' }, waiting.map((w) => waitingRow(ctx, w))) : h('p', { class: 'hint', text: '대기 중인 게 없다.' })),
    done.length ? section('지난 결정', h('ul', { class: 'plain-list' }, done.map((w) => doneRow(ctx, w)))) : null,
  );
}
