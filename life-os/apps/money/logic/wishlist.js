// 위시리스트 대기: an item can be bought only after the wait time has passed.

const HOUR_MS = 3_600_000;

/**
 * @param {{addedAt: number}} item
 * @param {number} now ms
 * @param {number} waitHours
 * @returns {number} ms left (0 when the wait is over)
 */
export function remainingMs(item, now, waitHours) {
  return Math.max(0, item.addedAt + waitHours * HOUR_MS - now);
}

/**
 * @param {{addedAt: number, status: string}} item
 * @param {number} now ms
 * @param {number} waitHours
 * @returns {boolean}
 */
export function canBuy(item, now, waitHours) {
  return item.status === 'waiting' && remainingMs(item, now, waitHours) === 0;
}

/**
 * @param {Array<{status: string, price: number}>} items
 * @returns {number} won not spent because the item was dropped
 */
export function savedByDropping(items) {
  return items.filter((i) => i.status === 'dropped').reduce((sum, i) => sum + i.price, 0);
}

/**
 * @param {Array<{status: string}>} items
 * @returns {any[]}
 */
export function waitingItems(items) {
  return items.filter((i) => i.status === 'waiting');
}
