// Record rows shared by 오늘 and 내역. Tapping a row opens the edit screen.

import { formatSigned, formatWon } from '../logic/format.js';
import { loadBuckets } from '../data/repo.js';
import { h } from './dom.js';

function bucketName(id, buckets) {
  return buckets.find((b) => b.id === id)?.name ?? '지운 칸';
}

function describe(tx, buckets) {
  switch (tx.type) {
    case 'income': return { title: tx.category, amount: formatSigned(tx.amount), kind: 'in', tag: bucketName(tx.bucketId, buckets) };
    case 'transfer': return { title: `${bucketName(tx.bucketId, buckets)} → ${bucketName(tx.toBucketId, buckets)}`, amount: formatWon(tx.amount), kind: 'move', tag: '옮김' };
    case 'adjust': return { title: `${bucketName(tx.bucketId, buckets)} 잔액 맞춤`, amount: formatSigned(tx.amount), kind: 'move', tag: '보정' };
    default: return {
      title: tx.category, amount: formatSigned(-tx.amount), kind: 'out',
      tag: tx.fixedId ? '고정비' : tx.need === false ? '욕구' : null,
    };
  }
}

/**
 * @param {any[]} txs
 * @returns {HTMLElement}
 */
export function txList(txs) {
  const buckets = loadBuckets();
  return h('ul', { class: 'tx-list' }, txs.map((tx) => {
    const d = describe(tx, buckets);
    const sub = [tx.memo, tx.reason].filter(Boolean).join(' · ');
    return h('li', {}, h('a', { class: `tx-row ${d.kind}`, href: `#/edit/${tx.id}` },
      h('span', { class: 'tx-main' }, h('span', { class: 'tx-title', text: d.title }), sub ? h('span', { class: 'tx-sub', text: sub }) : null),
      d.tag ? h('span', { class: `tag${d.tag === '욕구' ? ' want' : ''}`, text: d.tag }) : null,
      h('span', { class: 'tx-amount num', text: d.amount })));
  }));
}
