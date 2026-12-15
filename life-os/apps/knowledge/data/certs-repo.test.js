import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(i) { return [...this.#map.keys()][i] ?? null; }
  getItem(k) { return this.#map.has(k) ? this.#map.get(k) : null; }
  setItem(k, v) { this.#map.set(k, String(v)); }
  removeItem(k) { this.#map.delete(k); }
  clear() { this.#map.clear(); }
}

globalThis.localStorage = new MemoryStorage();
const certs = await import('./certs-repo.js');

const T = '2026-12-15';
beforeEach(() => globalThis.localStorage.clear());

test('add, block duplicates, edit, pass, remove', () => {
  certs.addCert({ name: '정보처리기사', examDate: '2027-03-01', targetHours: 100 }, T);
  assert.throws(() => certs.addCert({ name: '정보처리기사' }, T), /이미/);
  const [cert] = certs.listCerts();
  certs.updateCert(cert.id, { examDate: '2027-05-01' }, T);
  assert.equal(certs.listCerts()[0].examDate, '2027-05-01');
  assert.equal(certs.listCerts()[0].targetHours, 100);
  certs.passCert(cert.id, { grade: '합격', expiresDate: '' }, T);
  const passed = certs.listCerts()[0];
  assert.deepEqual([passed.status, passed.acquiredDate, passed.grade, passed.expiresDate], ['acquired', T, '합격', null]);
  certs.removeCert(cert.id);
  assert.equal(certs.listCerts().length, 0);
  assert.throws(() => certs.removeCert('nope'), /찾을 수 없다/);
});
