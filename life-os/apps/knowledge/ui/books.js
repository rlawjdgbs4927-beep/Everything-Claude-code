// Reading: yearly goal pace, books in progress (log pages/time, notes -> cards), queue, finished.

import { h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import {
  addBook, addNote, listBooks, listNotes, logReading, noteToCard, removeBook, removeNote, setBookStatus,
} from '../data/repo.js';
import { BOOK_STATUS, BOOK_STATUS_LABELS } from '../logic/constants.js';
import { bookProgress, readingPace } from '../logic/stats.js';
import { readingSubnav } from './certs.js';
import { confirmButton, field, safe, section, toCardForm } from './common.js';

function goalSection(ctx, books) {
  const year = ctx.today.slice(0, 4);
  const finished = books.filter((b) => b.status === 'done' && b.finishedDate?.startsWith(year)).length;
  const goal = ctx.settings.yearlyBooks;
  const pace = readingPace(finished, goal, ctx.today);
  const behind = pace.diff < 0;
  const wrap = section(`${year}년 독서 목표`,
    h('p', { class: 'metric' },
      h('strong', { class: 'metric-value num', text: String(finished) }),
      h('span', { class: 'metric-goal', text: ` / ${goal}권` })),
    progressBar(finished / goal, '연간 독서 목표 진행'),
    h('p', { class: behind ? 'pace bad' : 'pace ok', text: behind
      ? `오늘 기준 ${pace.expected}권이어야 한다. ${Math.abs(pace.diff)}권 뒤처졌다. 지금 페이스면 연말 ${pace.projected}권.`
      : `오늘 기준 ${pace.expected}권. 앞서 있다 (+${pace.diff}). 연말 예상 ${pace.projected}권.` }));
  wrap.classList.add('lead');
  return wrap;
}

function logForm(ctx, book) {
  const page = field(`page-${book.id}`, '지금 페이지', { type: 'number', inputmode: 'numeric', min: 0, max: book.totalPages, value: book.currentPage, required: true });
  const minutes = field(`min-${book.id}`, '읽은 시간(분)', { type: 'number', inputmode: 'numeric', min: 1, max: 720, placeholder: '30' });
  const submit = safe((event) => {
    event.preventDefault();
    const result = logReading(book.id, { page: page.input.value, minutes: minutes.input.value }, ctx.today);
    showMessage(result.finished ? `완독. ${book.title}` : `${result.pages}쪽 읽었다`, 'success');
    ctx.refresh();
  });
  return h('form', { class: 'pair-form', onsubmit: submit }, page.field, minutes.field,
    h('button', { type: 'submit', class: 'primary', text: '기록' }));
}

function noteRow(ctx, note) {
  const row = h('li', { class: 'til' },
    h('p', { class: 'til-text', text: note.page ? `p.${note.page} — ${note.text}` : note.text }));
  const actions = h('div', { class: 'row-actions' });
  if (note.cardId) {
    actions.append(h('span', { class: 'badge done', text: '카드 있음' }));
    row.append(actions);
  } else {
    const form = toCardForm(`note-${note.id}`, note.text, (input) => {
      noteToCard(note.id, input, ctx.today);
      showMessage('카드로 만들었다', 'success');
      ctx.refresh();
    });
    form.hidden = true;
    actions.append(h('button', { type: 'button', class: 'small', text: '카드로', onclick: () => { form.hidden = !form.hidden; } }));
    row.append(actions, form);
  }
  actions.append(confirmButton('삭제', '정말?', () => { removeNote(note.id); ctx.refresh(); }));
  return row;
}

function notesBlock(ctx, book) {
  const notes = listNotes(book.id);
  const text = field(`note-${book.id}`, '메모·밑줄', { multiline: true, rows: 2, maxlength: 500, required: true });
  const page = field(`note-page-${book.id}`, '페이지 (선택)', { type: 'number', inputmode: 'numeric', min: 1, max: book.totalPages });
  const submit = safe((event) => {
    event.preventDefault();
    addNote(book.id, { text: text.input.value, page: page.input.value });
    showMessage('메모했다', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'notes', open: notes.length > 0 ? true : null },
    h('summary', { text: `메모 ${notes.length}개` }),
    h('form', { class: 'editor', onsubmit: submit }, text.field, page.field, h('button', { type: 'submit', class: 'small', text: '메모 추가' })),
    notes.length ? h('ul', { class: 'til-list' }, notes.map((n) => noteRow(ctx, n))) : null);
}

function readingCard(ctx, book) {
  return h('article', { class: 'book' },
    h('div', { class: 'book-head' },
      h('h3', { class: 'book-title', text: book.title }),
      h('span', { class: 'num book-page', text: `${book.currentPage}/${book.totalPages}p` })),
    book.author ? h('p', { class: 'book-author', text: book.author }) : null,
    progressBar(bookProgress(book), `${book.title} 진행`),
    logForm(ctx, book),
    notesBlock(ctx, book),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'small', text: '완독 처리', onclick: safe(() => { setBookStatus(book.id, 'done', ctx.today); ctx.refresh(); }) }),
      h('button', { type: 'button', class: 'small', text: '나중에 읽기', onclick: safe(() => { setBookStatus(book.id, 'queue', ctx.today); ctx.refresh(); }) }),
      confirmButton('삭제', '책·메모 삭제?', () => { removeBook(book.id); ctx.refresh(); })));
}

function simpleList(ctx, books, kind) {
  return h('ul', { class: 'card-list' }, books.map((b) => h('li', { class: 'card-row' },
    h('div', { class: 'card-row-text' },
      h('p', { class: 'card-front', text: b.title }),
      h('p', { class: 'card-meta', text: kind === 'done' ? `${b.finishedDate ?? ''} 완독 · ${b.totalPages}p` : `${b.totalPages}p${b.author ? ` · ${b.author}` : ''}` })),
    kind === 'queue'
      ? h('button', { type: 'button', class: 'small', text: '읽기 시작', onclick: safe(() => { setBookStatus(b.id, 'reading', ctx.today); ctx.refresh(); }) })
      : confirmButton('삭제', '정말?', () => { removeBook(b.id); ctx.refresh(); }))));
}

function addBookForm(ctx) {
  const title = field('book-title', '제목', { maxlength: 120, required: true });
  const author = field('book-author', '저자', { maxlength: 60 });
  const pages = field('book-pages', '전체 페이지', { type: 'number', inputmode: 'numeric', min: 1, max: 20000, required: true });
  const status = h('select', { id: 'book-status' }, BOOK_STATUS.map((s) => h('option', { value: s, text: BOOK_STATUS_LABELS[s] })));
  const submit = safe((event) => {
    event.preventDefault();
    addBook({ title: title.input.value, author: author.input.value, totalPages: pages.input.value, status: status.value }, ctx.today);
    showMessage('책을 추가했다', 'success');
    ctx.refresh();
  });
  return section('책 추가', h('form', { class: 'editor', onsubmit: submit },
    title.field, author.field,
    h('div', { class: 'pair-form two' }, pages.field,
      h('div', { class: 'field' }, h('label', { for: 'book-status', text: '상태' }), status)),
    h('button', { type: 'submit', class: 'primary', text: '추가' })));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: {yearlyBooks: number}, refresh: () => void}} ctx
 */
export function renderBooks(main, ctx) {
  const books = listBooks();
  const by = (status) => books.filter((b) => b.status === status);
  const done = by('done').sort((a, b) => (b.finishedDate ?? '').localeCompare(a.finishedDate ?? ''));
  mount(main,
    readingSubnav('books'),
    goalSection(ctx, books),
    by('reading').length
      ? section('읽는 중', by('reading').map((b) => readingCard(ctx, b)))
      : section('읽는 중', h('p', { class: 'hint', text: '읽는 책이 없다. 한 권 골라라.' })),
    addBookForm(ctx),
    by('queue').length ? section(`읽을 책 · ${by('queue').length}권`, simpleList(ctx, by('queue'), 'queue')) : null,
    done.length ? section(`완독 · ${done.length}권`, simpleList(ctx, done, 'done')) : null);
}
