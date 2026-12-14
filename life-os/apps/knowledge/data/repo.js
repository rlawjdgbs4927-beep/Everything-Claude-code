// Data access for the knowledge app. Every write goes through shared/store.js and
// re-writes that day's hub summary (SPEC 6.1). UI code calls only these functions.

import {
  addItem, clearApp, exportData, importData, readDaily, readItems, removeDaily, removeItem,
  todayKey, updateItem, writeDaily,
} from '../../../shared/store.js';
import { APP_ID, DEFAULT_SETTINGS, LIMITS, READING_SUBJECT } from '../logic/constants.js';
import { migrateCard, migrateSettings } from '../logic/migrate.js';
import { buildNote, computeScore } from '../logic/score.js';
import { isDue, newCardState, schedule } from '../logic/srs.js';
import {
  checkKnowledgeBackup, cleanBook, cleanCard, cleanGoals, cleanNote, cleanPage, cleanSession, cleanTil,
} from '../logic/validate.js';

const C = Object.freeze({
  settings: 'settings', sessions: 'sessions', timer: 'timer', til: 'til',
  cards: 'cards', reviews: 'reviews', books: 'books', notes: 'book-notes',
});
const META = ['id', 'date', 'createdAt', 'updatedAt'];
const MS_PER_MIN = 60_000;

const items = (collection) => readItems(APP_ID, collection);
const sumMinutes = (list) => list.reduce((sum, s) => sum + s.minutes, 0);

function findOrThrow(collection, id, label) {
  const found = items(collection).find((item) => item.id === id);
  if (!found) throw new Error(`${label}을(를) 찾을 수 없다`);
  return found;
}

// ---------- Settings ----------

/** @returns {{dailyGoalMin: number, newCardsPerDay: number, yearlyBooks: number, onboarded: boolean, schemaVersion: number}} */
export function loadSettings() {
  const [stored] = items(C.settings);
  const plain = stored ? Object.fromEntries(Object.entries(stored).filter(([k]) => !META.includes(k))) : {};
  return migrateSettings(plain, DEFAULT_SETTINGS);
}

/**
 * Validates goal fields (when present) and saves. Re-scores today because the goal changed.
 * @param {object} patch
 * @param {string} [today]
 * @returns {ReturnType<typeof loadSettings>}
 */
export function saveSettings(patch, today = todayKey()) {
  const current = loadSettings();
  const goals = 'dailyGoalMin' in patch ? cleanGoals({ ...current, ...patch }) : {};
  const next = { ...current, ...patch, ...goals };
  const [stored] = items(C.settings);
  if (stored) updateItem(APP_ID, C.settings, stored.id, next);
  else addItem(APP_ID, C.settings, next);
  refreshDay(today, today);
  return loadSettings();
}

// ---------- Study sessions + timer ----------

/** @returns {object[]} */
export function listSessions() {
  return items(C.sessions);
}

/**
 * @param {{date: string, minutes: unknown, subject?: string, bookId?: string, pages?: number}} input
 * @param {string} [today]
 * @returns {object} the cleaned session
 */
export function addSession(input, today = todayKey()) {
  const clean = cleanSession(input, today);
  addItem(APP_ID, C.sessions, clean);
  refreshDay(clean.date, today);
  return clean;
}

/**
 * @param {string} id
 * @param {string} [today]
 */
export function removeSession(id, today = todayKey()) {
  const session = findOrThrow(C.sessions, id, '학습 기록');
  removeItem(APP_ID, C.sessions, id);
  refreshDay(session.date, today);
}

/** @returns {{id: string, startedAt: string, subject: string}|null} */
export function getTimer() {
  return items(C.timer)[0] ?? null;
}

/**
 * @param {string} subject
 * @param {Date} [now]
 */
export function startTimer(subject, now = new Date()) {
  if (getTimer()) throw new Error('타이머가 이미 돌고 있다');
  const clean = cleanSession({ date: todayKey(now), minutes: 1, subject }, todayKey(now));
  addItem(APP_ID, C.timer, { startedAt: now.toISOString(), subject: clean.subject });
}

/**
 * Stops the timer and records the session on the day it started.
 * @param {Date} [now]
 * @param {string} [today]
 * @returns {{saved: boolean, minutes: number}} saved=false when under one minute
 */
export function stopTimer(now = new Date(), today = todayKey(now)) {
  const timer = getTimer();
  if (!timer) throw new Error('돌고 있는 타이머가 없다');
  const started = new Date(timer.startedAt);
  const minutes = Math.min(LIMITS.sessionMin[1], Math.floor((now.getTime() - started.getTime()) / MS_PER_MIN));
  removeItem(APP_ID, C.timer, timer.id);
  if (minutes < 1) return { saved: false, minutes: 0 };
  addSession({ date: todayKey(started), minutes, subject: timer.subject }, today);
  return { saved: true, minutes };
}

/** Discards a running timer without recording it. */
export function cancelTimer() {
  const timer = getTimer();
  if (timer) removeItem(APP_ID, C.timer, timer.id);
}

// ---------- Today I learned ----------

/** @returns {object[]} */
export function listTil() {
  return items(C.til);
}

/**
 * @param {string} text
 * @param {string} date
 * @param {string} [today]
 */
export function addTil(text, date, today = todayKey()) {
  const clean = cleanTil({ text, date }, today);
  addItem(APP_ID, C.til, clean);
  refreshDay(clean.date, today);
}

/**
 * @param {string} id
 * @param {string} [today]
 */
export function removeTil(id, today = todayKey()) {
  const til = findOrThrow(C.til, id, '배운 것');
  removeItem(APP_ID, C.til, id);
  refreshDay(til.date, today);
}

// ---------- Cards ----------

/** @returns {object[]} cards with every SRS field present */
export function listCards() {
  return items(C.cards).map(migrateCard);
}

/** @returns {object[]} */
export function listReviews() {
  return items(C.reviews);
}

/**
 * @param {{front: unknown, back?: unknown, deck?: unknown}} input
 * @param {{type: 'til'|'note', id: string}|null} [source]
 * @param {string} [today]
 * @returns {object} the new card
 */
export function addCard(input, source = null, today = todayKey()) {
  const list = addItem(APP_ID, C.cards, { ...cleanCard(input), ...newCardState(), source });
  refreshDay(today, today);
  return list[list.length - 1];
}

/**
 * @param {string} id
 * @param {string} [today]
 */
export function removeCard(id, today = todayKey()) {
  findOrThrow(C.cards, id, '카드');
  removeItem(APP_ID, C.cards, id);
  refreshDay(today, today);
}

/**
 * Answers a card, logs the review and re-scores today.
 * @param {string} id
 * @param {'again'|'hard'|'good'|'easy'} grade
 * @param {string} [today]
 * @returns {object} the scheduled card
 */
export function gradeCard(id, grade, today = todayKey()) {
  const card = migrateCard(findOrThrow(C.cards, id, '카드'));
  const patch = schedule(card, grade, today);
  updateItem(APP_ID, C.cards, id, patch);
  addItem(APP_ID, C.reviews, { date: today, cardId: id, grade });
  refreshDay(today, today);
  return { ...card, ...patch };
}

/**
 * @param {string} tilId
 * @param {{front: unknown, back?: unknown}} input
 * @param {string} [today]
 * @returns {object} the new card
 */
export function tilToCard(tilId, input, today = todayKey()) {
  findOrThrow(C.til, tilId, '배운 것');
  const card = addCard({ ...input, deck: 'TIL' }, { type: 'til', id: tilId }, today);
  updateItem(APP_ID, C.til, tilId, { cardId: card.id });
  return card;
}

/**
 * @param {string} noteId
 * @param {{front: unknown, back?: unknown}} input
 * @param {string} [today]
 * @returns {object} the new card
 */
export function noteToCard(noteId, input, today = todayKey()) {
  const note = findOrThrow(C.notes, noteId, '메모');
  const book = items(C.books).find((b) => b.id === note.bookId);
  const deck = (book?.title ?? '독서').slice(0, LIMITS.deck);
  const card = addCard({ ...input, deck }, { type: 'note', id: noteId }, today);
  updateItem(APP_ID, C.notes, noteId, { cardId: card.id });
  return card;
}

// ---------- Books ----------

/** @returns {object[]} */
export function listBooks() {
  return items(C.books);
}

/**
 * @param {{title: unknown, author?: unknown, totalPages: unknown, status?: string}} input
 * @param {string} [today]
 */
export function addBook(input, today = todayKey()) {
  const clean = cleanBook(input);
  addItem(APP_ID, C.books, {
    ...clean,
    currentPage: clean.status === 'done' ? clean.totalPages : 0,
    startedDate: clean.status === 'queue' ? null : today,
    finishedDate: clean.status === 'done' ? today : null,
  });
}

/**
 * Logs reading: moves the bookmark and (if minutes > 0) records study time under '독서'.
 * Reaching the last page marks the book finished.
 * @param {string} bookId
 * @param {{page: unknown, minutes?: unknown}} input
 * @param {string} [today]
 * @returns {{finished: boolean, pages: number}}
 */
export function logReading(bookId, input, today = todayKey()) {
  const book = findOrThrow(C.books, bookId, '책');
  const page = cleanPage(input.page, book.totalPages);
  const pages = Math.max(0, page - book.currentPage);
  const hasMinutes = input.minutes !== undefined && input.minutes !== '' && Number(input.minutes) !== 0;
  if (hasMinutes) addSession({ date: today, minutes: input.minutes, subject: READING_SUBJECT, bookId, pages }, today);
  const finished = page === book.totalPages && book.status !== 'done';
  updateItem(APP_ID, C.books, bookId, {
    currentPage: page,
    status: finished ? 'done' : book.status === 'queue' ? 'reading' : book.status,
    startedDate: book.startedDate ?? today,
    finishedDate: finished ? today : book.finishedDate,
  });
  return { finished, pages };
}

/**
 * @param {string} bookId
 * @param {'reading'|'queue'|'done'} status
 * @param {string} [today]
 */
export function setBookStatus(bookId, status, today = todayKey()) {
  const book = findOrThrow(C.books, bookId, '책');
  const patch = {
    reading: { status, startedDate: book.startedDate ?? today, finishedDate: null },
    queue: { status, finishedDate: null },
    done: { status, currentPage: book.totalPages, finishedDate: today, startedDate: book.startedDate ?? today },
  }[status];
  if (!patch) throw new Error('알 수 없는 상태');
  updateItem(APP_ID, C.books, bookId, patch);
}

/**
 * Removes a book and its notes. Reading time already logged stays (it was real study time).
 * @param {string} bookId
 */
export function removeBook(bookId) {
  findOrThrow(C.books, bookId, '책');
  items(C.notes).filter((n) => n.bookId === bookId).forEach((n) => removeItem(APP_ID, C.notes, n.id));
  removeItem(APP_ID, C.books, bookId);
}

/**
 * @param {string} [bookId]
 * @returns {object[]}
 */
export function listNotes(bookId) {
  return items(C.notes).filter((n) => !bookId || n.bookId === bookId);
}

/**
 * @param {string} bookId
 * @param {{text: unknown, page?: unknown}} input
 */
export function addNote(bookId, input) {
  const book = findOrThrow(C.books, bookId, '책');
  addItem(APP_ID, C.notes, { bookId, ...cleanNote(input, book.totalPages) });
}

/** @param {string} id */
export function removeNote(id) {
  findOrThrow(C.notes, id, '메모');
  removeItem(APP_ID, C.notes, id);
}

// ---------- Daily summary ----------

function hasActivity(date) {
  const onDate = (item) => item.date === date;
  return listSessions().some(onDate) || listTil().some(onDate) || listReviews().some(onDate);
}

function reviewState(date, today, reviewedIds) {
  if (date === today) {
    const cards = listCards();
    return {
      dueLeft: cards.filter((c) => isDue(c, today)).length,
      reviewCleared: cards.filter((c) => reviewedIds.has(c.id) && !isDue(c, today)).length,
    };
  }
  const snap = readDaily(APP_ID, date)?.metrics;
  if (snap && Number.isInteger(snap.reviewCleared) && Number.isInteger(snap.dueLeft)) {
    return { dueLeft: snap.dueLeft, reviewCleared: snap.reviewCleared };
  }
  // Backfill rule: the queue of a past day without a snapshot is unknown. Reviews that day count
  // as cleared; with no reviews but existing cards, count one card as left (no free points).
  const cardsExisted = listCards().some((c) => c.date <= date);
  return { reviewCleared: reviewedIds.size, dueLeft: reviewedIds.size === 0 && cardsExisted ? 1 : 0 };
}

/**
 * Numbers behind one day's score.
 * @param {string} date
 * @param {string} [today]
 * @returns {{studyMin: number, goalMin: number, readingMin: number, tilCount: number, reviewed: number, reviewCleared: number, dueLeft: number}}
 */
export function dayMetrics(date, today = todayKey()) {
  const sessions = listSessions().filter((s) => s.date === date);
  const reviews = listReviews().filter((r) => r.date === date);
  const snapGoal = date === today ? null : readDaily(APP_ID, date)?.metrics?.goalMin;
  return {
    studyMin: sumMinutes(sessions),
    goalMin: Number.isInteger(snapGoal) ? snapGoal : loadSettings().dailyGoalMin,
    readingMin: sumMinutes(sessions.filter((s) => s.bookId)),
    tilCount: listTil().filter((t) => t.date === date).length,
    reviewed: reviews.length,
    ...reviewState(date, today, new Set(reviews.map((r) => r.cardId))),
  };
}

/**
 * Writes (or removes, when the day has no records) the hub summary for one day.
 * @param {string} date
 * @param {string} [today]
 * @returns {object|null} the written summary
 */
export function refreshDay(date, today = todayKey()) {
  if (!hasActivity(date)) {
    removeDaily(APP_ID, date);
    return null;
  }
  const metrics = dayMetrics(date, today);
  return writeDaily(APP_ID, date, { score: computeScore(metrics).score, metrics, note: buildNote(metrics) });
}

/**
 * @param {string} date
 * @returns {number|null} stored score, null when the day has no records (hub shows 0)
 */
export function storedScore(date) {
  return readDaily(APP_ID, date)?.score ?? null;
}

// ---------- Backup / reset ----------

/** @returns {object} lifeos-backup with only knowledge keys */
export function exportKnowledge() {
  return exportData(APP_ID);
}

/**
 * Replaces all knowledge data with the backup. Restores the previous data if writing fails.
 * @param {unknown} backup
 * @returns {number} keys written
 */
export function importKnowledge(backup) {
  checkKnowledgeBackup(backup);
  const previous = exportKnowledge();
  try {
    clearApp(APP_ID);
    return importData(backup);
  } catch (error) {
    clearApp(APP_ID);
    importData(previous);
    throw error;
  }
}

/** @returns {number} keys removed */
export function resetKnowledge() {
  return clearApp(APP_ID);
}
