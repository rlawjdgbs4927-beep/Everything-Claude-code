import { test } from 'node:test';
import assert from 'node:assert/strict';

// Minimal fake DOM: just enough for h/mount/progressBar.
class FakeNode {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.style = {}; this.listeners = {}; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  append(child) { this.children.push(child); }
  replaceChildren(...kids) { this.children = kids; }
}
globalThis.document = {
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_ns, tag) => new FakeNode(tag),
  createTextNode: (text) => ({ text }),
};
const { h, mount, progressBar } = await import('./dom.js');

test('h sets text, attributes and listeners, skipping empty values', () => {
  const click = () => {};
  const el = h('button', { class: 'btn', text: '저장', onclick: click, disabled: false, hidden: true, title: null });
  assert.equal(el.textContent, '저장');
  assert.equal(el.attrs.class, 'btn');
  assert.equal(el.attrs.hidden, '');
  assert.equal('disabled' in el.attrs, false);
  assert.equal('title' in el.attrs, false);
  assert.equal(el.listeners.click, click);
});

test('h turns strings into text nodes and flattens arrays', () => {
  const el = h('p', {}, '<b>x</b>', [null, 'a', [false, 'b']]);
  assert.deepEqual(el.children, [{ text: '<b>x</b>' }, { text: 'a' }, { text: 'b' }]);
});

test('h refuses the style prop because the CSP blocks it', () => {
  assert.throws(() => h('div', { style: 'width:10px' }), /CSP/);
});

test('mount replaces content and never prints null', () => {
  const box = h('div', {}, 'old');
  mount(box, null, 'new', false);
  assert.deepEqual(box.children, [{ text: 'new' }]);
});

test('progressBar clamps ratio and sets width via CSSOM', () => {
  const bar = progressBar(1.7, '단백질');
  assert.equal(bar.attrs['aria-valuenow'], '100');
  assert.equal(bar.attrs['aria-label'], '단백질');
  assert.equal(bar.children[0].style.transform, 'scaleX(1)');
  assert.equal(progressBar(-1, 'x').children[0].style.transform, 'scaleX(0)');
  assert.equal(progressBar(Number.NaN, 'x').attrs['aria-valuenow'], '0');
});
