// The 3-line journal form + mood slider + tags + yesterday's promise check.
// Used by both the today screen and the past-date editor.

import { saveEntry } from '../data/repo.js';
import { DEADLINE, LINES, MAX_LINE_LENGTH, MAX_TAGS, MOOD_MAX, MOOD_MIN, MOOD_TAGS } from '../logic/constants.js';
import { addDays } from '../logic/dates.js';
import { mentionWarning } from '../logic/daytrade.js';
import { repeatWarning } from '../logic/patterns.js';
import { isComplete, missingItems, scoreEntry } from '../logic/score.js';
import { indexByDate } from '../logic/stats.js';
import { charCount } from '../logic/text.js';
import { guard, h, showMessage } from './dom.js';

const MOOD_DEFAULT_POSITION = 5;

function initialState(existing) {
  return {
    good: existing?.good ?? '',
    bad: existing?.bad ?? '',
    fix: existing?.fix ?? '',
    mood: existing?.mood ?? null,
    tags: existing?.tags ?? [],
    prevFixKept: existing?.prevFixKept ?? null,
  };
}

function promiseCard(previous, getState, update) {
  if (!previous?.fix) return null;
  const choice = (value, label) => h('button', {
    type: 'button',
    class: 'toggle',
    'aria-pressed': String(getState().prevFixKept === value),
    'data-kept': String(value),
    text: label,
    onclick: (event) => {
      const next = getState().prevFixKept === value ? null : value;
      update({ prevFixKept: next });
      event.currentTarget.parentElement.querySelectorAll('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.kept === String(next)));
      });
    },
  });
  return h('section', { class: 'card promise', 'aria-labelledby': 'promise-title' },
    h('h2', { class: 'card-title', id: 'promise-title', text: '어제 다짐' }),
    h('p', { class: 'promise-text', text: previous.fix }),
    h('div', { class: 'toggle-row', role: 'group', 'aria-label': '어제 다짐 지켰나' },
      choice(true, '지켰다'), choice(false, '못 지켰다')));
}

function lineField(line, getState, update, refs) {
  const id = `line-${line.key}`;
  refs.counters[line.key] = h('span', { class: 'counter num', 'aria-live': 'polite' });
  const field = h('div', { class: 'field' },
    h('div', { class: 'field-head' }, h('label', { for: id, text: line.label }), refs.counters[line.key]),
    h('textarea', {
      id, name: line.key, rows: 2, maxlength: MAX_LINE_LENGTH, placeholder: line.placeholder,
      value: getState()[line.key],
      oninput: (event) => update({ [line.key]: event.target.value }),
    }));
  if (line.key === 'bad') {
    refs.repeat = h('p', { class: 'repeat-warning', role: 'status', hidden: true });
    field.append(refs.repeat);
  }
  refs.trade[line.key] = h('p', { class: 'trade-warning', role: 'status', hidden: true });
  field.append(refs.trade[line.key]);
  return field;
}

function moodField(getState, update) {
  const output = h('output', { class: 'mood-value num', for: 'mood', text: getState().mood ?? '—' });
  const hint = h('span', { class: 'hint', text: getState().mood == null ? '아직 안 찍었다' : `/ ${MOOD_MAX}` });
  const set = (value) => {
    update({ mood: value });
    output.textContent = String(value);
    hint.textContent = `/ ${MOOD_MAX}`;
  };
  const slider = h('input', {
    id: 'mood', type: 'range', min: MOOD_MIN, max: MOOD_MAX, step: 1,
    value: getState().mood ?? MOOD_DEFAULT_POSITION,
    class: getState().mood == null ? 'unset' : '',
    oninput: (event) => { event.target.classList.remove('unset'); set(Number(event.target.value)); },
    onclick: (event) => { event.target.classList.remove('unset'); set(Number(event.target.value)); },
  });
  return h('div', { class: 'field mood' },
    h('div', { class: 'field-head' }, h('label', { for: 'mood', text: '감정 점수' }), h('span', {}, output, ' ', hint)),
    slider,
    h('div', { class: 'scale', 'aria-hidden': 'true' }, h('span', { text: `${MOOD_MIN} 최악` }), h('span', { text: `${MOOD_MAX} 최고` })));
}

function tagField(getState, update) {
  const toggle = (event) => {
    const tag = event.currentTarget.dataset.tag;
    const tags = getState().tags;
    if (!tags.includes(tag) && tags.length >= MAX_TAGS) {
      showMessage(`태그는 ${MAX_TAGS}개까지다`, 'danger');
      return;
    }
    const next = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
    update({ tags: next });
    event.currentTarget.setAttribute('aria-pressed', String(next.includes(tag)));
  };
  return h('fieldset', { class: 'field tags' },
    h('legend', { text: `기분 태그 (최대 ${MAX_TAGS}개)` }),
    h('div', { class: 'chip-row' }, MOOD_TAGS.map((tag) => h('button', {
      type: 'button', class: 'chip', 'data-tag': tag, 'aria-pressed': String(getState().tags.includes(tag)), text: tag, onclick: toggle,
    }))));
}

function refreshLive(state, ctx, refs) {
  const { minChars } = ctx.settings;
  LINES.forEach(({ key }) => {
    const n = charCount(state[key]);
    refs.counters[key].textContent = n >= minChars ? `${n}자 · 충족` : `${n} / ${minChars}자`;
    refs.counters[key].classList.toggle('ok', n >= minChars);
  });
  LINES.forEach(({ key }) => {
    const trade = mentionWarning(key, state[key]);
    refs.trade[key].hidden = !trade;
    refs.trade[key].textContent = trade ?? '';
  });
  const warning = repeatWarning(state.bad, ctx.others, ctx.date);
  refs.repeat.hidden = !warning;
  refs.repeat.textContent = warning ? `${warning}. 고칠 것에 막을 방법을 적어라.` : '';
  const missing = missingItems(state, minChars);
  refs.coach.replaceChildren(...(missing.length
    ? missing.map((text) => h('li', { text }))
    : [h('li', { class: 'ok', text: '3줄 다 채웠다. 저장해라.' })]));
  const completedOn = ctx.existing?.completedOn ?? (isComplete(state, minChars) ? ctx.today : null);
  const { score } = scoreEntry({ ...state, date: ctx.date, completedOn }, minChars);
  refs.preview.textContent = `저장 · ${score}점`;
}

function lateNotice(ctx) {
  if (ctx.date >= ctx.today || ctx.existing?.completedOn) return null;
  return h('p', { class: 'notice warning', text: `지난 날짜다. 마감(${DEADLINE})을 넘겨서 마감 점수 10점은 없다.` });
}

/**
 * @param {{date: string, today: string, settings: {minChars: number}, entries: any[], onSaved: () => void}} options
 * @returns {HTMLElement}
 */
export function renderEditor({ date, today, settings, entries, onSaved }) {
  const byDate = indexByDate(entries);
  const ctx = { date, today, settings, existing: byDate.get(date) ?? null, others: entries.filter((e) => e.date !== date) };
  let state = initialState(ctx.existing);
  const refs = { counters: {}, trade: {}, coach: h('ul', { class: 'coach', 'aria-live': 'polite' }), preview: h('span') };
  const getState = () => state;
  const update = (patch) => {
    state = { ...state, ...patch };
    refreshLive(state, ctx, refs);
  };
  const submit = guard((event) => {
    event.preventDefault();
    const { summary } = saveEntry({ ...state, date }, today);
    showMessage(summary ? `저장했다. ${summary.score}점` : '저장했다', 'success');
    onSaved();
  });
  const form = h('form', { class: 'editor', onsubmit: submit, 'aria-label': '회고 작성' },
    lateNotice(ctx),
    promiseCard(byDate.get(addDays(date, -1)), getState, update),
    h('section', { class: 'card' }, LINES.map((line) => lineField(line, getState, update, refs))),
    h('section', { class: 'card' }, moodField(getState, update), tagField(getState, update)),
    refs.coach,
    h('button', { type: 'submit', class: 'primary' }, refs.preview));
  refreshLive(state, ctx, refs);
  return form;
}
