// 불편함 노트 screen: quick capture + filtered list.

import { addNote, listNotes, removeNote, toggleNoteDone } from '../data/repo.js';
import { MAX_LINE_LENGTH } from '../logic/constants.js';
import { formatKoreanDate } from '../logic/dates.js';
import { countByKind, filterNotes, NOTE_KINDS } from '../logic/notes.js';
import { guard, h, section, showMessage } from './dom.js';

const KIND_LABEL = Object.fromEntries(NOTE_KINDS.map((k) => [k.key, k.label]));
let view = { kind: NOTE_KINDS[0].key, filter: 'all', hideDone: false };

function pressGroup(container, attr, value) {
  container.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset[attr] === value)));
}

function captureForm(ctx) {
  const area = h('textarea', { id: 'note-text', rows: 3, maxlength: MAX_LINE_LENGTH, placeholder: NOTE_KINDS.find((k) => k.key === view.kind).placeholder });
  const kinds = h('div', { class: 'toggle-row', role: 'group', 'aria-label': '노트 종류' }, NOTE_KINDS.map((k) => h('button', {
    type: 'button', class: 'toggle', 'data-kind': k.key, 'aria-pressed': String(k.key === view.kind), text: k.label,
    onclick: () => {
      view = { ...view, kind: k.key };
      pressGroup(kinds, 'kind', k.key);
      area.placeholder = k.placeholder;
    },
  })));
  const submit = guard((event) => {
    event.preventDefault();
    addNote({ kind: view.kind, text: area.value }, ctx.today);
    showMessage(`${KIND_LABEL[view.kind]} 노트 적었다`, 'success');
    ctx.refresh();
  });
  return h('form', { class: 'field', onsubmit: submit, 'aria-label': '불편함 노트 적기' },
    kinds,
    h('label', { for: 'note-text', class: 'visually-hidden', text: '노트 내용' }),
    area,
    h('button', { type: 'submit', class: 'primary', text: '적기' }));
}

function filterBar(notes, redraw) {
  const counts = countByKind(notes);
  const options = [{ key: 'all', label: '전체' }, ...NOTE_KINDS];
  const hide = h('input', { id: 'hide-done', type: 'checkbox', checked: view.hideDone });
  hide.addEventListener('change', () => { view = { ...view, hideDone: hide.checked }; redraw(); });
  return h('div', { class: 'note-filters' },
    h('div', { class: 'chip-row', role: 'group', 'aria-label': '노트 거르기' }, options.map((o) => h('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(view.filter === o.key),
      onclick: () => { view = { ...view, filter: o.key }; redraw(); },
    }, `${o.label} `, h('span', { class: 'num', text: counts[o.key] })))),
    h('label', { class: 'check', for: 'hide-done' }, hide, ' 해결한 것 숨기기'));
}

function noteItem(note, ctx) {
  const remove = h('button', { type: 'button', class: 'danger-outline small', text: '삭제' });
  remove.addEventListener('click', guard(() => {
    if (remove.dataset.armed !== 'true') {
      remove.dataset.armed = 'true';
      remove.textContent = '진짜 삭제';
      return;
    }
    removeNote(note.id);
    showMessage('노트 지웠다', 'success');
    ctx.refresh();
  }));
  const toggle = guard(() => {
    toggleNoteDone(note.id);
    ctx.refresh();
  });
  return h('li', { class: `note${note.done ? ' done' : ''}`, 'data-kind': note.kind },
    h('div', { class: 'note-meta' },
      h('span', { class: 'note-kind', text: KIND_LABEL[note.kind] }),
      h('span', { class: 'note-date', text: formatKoreanDate(note.date) }),
      note.done ? h('span', { class: 'badge done', text: '해결' }) : null),
    h('p', { class: 'note-text', text: note.text }),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'small', text: note.done ? '되돌리기' : '해결함', onclick: toggle }),
      remove));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: () => void}} ctx
 */
export function renderNotes(main, ctx) {
  const notes = listNotes();
  const redraw = () => renderNotes(main, ctx);
  const shown = filterNotes(notes, view.filter, { hideDone: view.hideDone });
  main.replaceChildren(
    section('불편함 노트',
      h('p', { class: 'hint', text: '불편했던 것, 사람들이 불평하는 것, 있으면 좋겠다 싶은 것. 생각나면 바로 적어라.' }),
      captureForm(ctx)),
    filterBar(notes, redraw),
    shown.length
      ? h('ul', { class: 'note-list' }, shown.map((note) => noteItem(note, ctx)))
      : h('p', { class: 'hint empty', text: '아직 없다. 오늘 불편했던 거 하나 적어라.' }),
  );
}
