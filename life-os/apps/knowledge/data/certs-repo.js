// Certifications storage (collection lifeos:knowledge:certs). Certs do not change the daily score,
// so no daily summary is rewritten here. Study time toward a cert comes from sessions (repo.js).

import { addItem, readItems, removeItem, todayKey, updateItem } from '../../../shared/store.js';
import { APP_ID } from '../logic/constants.js';
import { cleanCert } from '../logic/validate.js';

const COLLECTION = 'certs';

function findCert(id) {
  const cert = readItems(APP_ID, COLLECTION).find((c) => c.id === id);
  if (!cert) throw new Error('자격증을 찾을 수 없다');
  return cert;
}

/** @returns {object[]} */
export function listCerts() {
  return readItems(APP_ID, COLLECTION);
}

/**
 * @param {object} input see cleanCert
 * @param {string} [today]
 * @returns {object} the cleaned cert
 */
export function addCert(input, today = todayKey()) {
  const clean = cleanCert(input, today);
  if (listCerts().some((c) => c.name === clean.name && c.status === clean.status)) {
    throw new Error(`${clean.name}은(는) 이미 목록에 있다`);
  }
  addItem(APP_ID, COLLECTION, clean);
  return clean;
}

/**
 * Edits a cert (fields not given keep their value).
 * @param {string} id
 * @param {object} patch
 * @param {string} [today]
 */
export function updateCert(id, patch, today = todayKey()) {
  const current = findCert(id);
  updateItem(APP_ID, COLLECTION, id, cleanCert({ ...current, ...patch }, today));
}

/**
 * Marks a preparing cert as acquired.
 * @param {string} id
 * @param {{acquiredDate?: string, grade?: string, expiresDate?: string}} result
 * @param {string} [today]
 */
export function passCert(id, result, today = todayKey()) {
  updateCert(id, { ...result, status: 'acquired' }, today);
}

/** @param {string} id */
export function removeCert(id) {
  findCert(id);
  removeItem(APP_ID, COLLECTION, id);
}
