// Today: score, study time (timer + manual), review queue, today-I-learned, current book.

import { h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import {
  addSession, addTil, dayMetrics, listBooks, listCards, listSessions, listTil, removeTil, storedScore, tilToCard,
} from '../data/repo.js';
import { DEADLINE, WEIGHTS } from '../logic/constants.js';
import { coachLines, computeScore } from '../logic/score.js';
import { buildQueue } from '../logic/srs.js';
import { bookProgress, recentSubjects } from '../logic/stats.js';
import { listCerts } from '../data/certs-repo.js';
import { dDayLabel, nextExam, splitCerts, studyMinutesFor } from '../logic/certs.js';
import { confirmButton, field, safe, section, stat, toCardForm } from './common.js';
import { timerCard } from './timer.js';

function hero(ctx, metrics) {
  const recorded = storedScore(ctx.today) !== null;
  const { score, parts } = computeScore(metrics);
  const shown = recorded ? score : 0;
  const lines = coachLines(metrics);
  return h('div', { class: 'hero' },
    h('p', { class: 'hero-score' }, h('span', { class: 'big num', text: shown }), h('span', { class: 'unit', text: '/100' })),
    h('p', { class: 'hero-sub', text: recorded ? `마감 ${DEADLINE}` : `오늘 기록 0건 → 지금은 0점. 마감 ${DEADLINE}` }),
    h('div', { class: 'stat-row' },
      stat(`${parts.time}/${WEIGHTS.time}`, '학습 시간', parts.time === WEIGHTS.time ? 'ok' : ''),
      stat(`${parts.review}/${WEIGHTS.review}`, '복습', parts.review === WEIGHTS.review ? 'ok' : ''),
      stat(`${parts.til}/${WEIGHTS.til}`, '배운 것', parts.til === WEIGHTS.til ? 'ok' : '')),
    lines.length
      ? h('ul', { class: 'coach' }, lines.map((line) => h('li', { text: line })))
      : h('ul', { class: 'coach' }, h('li', { class: 'ok', text: '오늘 할 것 끝. 내일도 이렇게.' })));
}

function manualForm(ctx, subjects) {
  const minutes = field('manual-minutes', '분', { type: 'number', inputmode: 'numeric', min: 1, max: 720, required: true, placeholder: '45' });
  const subject = field('manual-subject', '과목', { list: 'subject-list', maxlength: 30, value: subjects[0] ?? '', autocomplete: 'off' });
  const submit = safe((event) => {
    event.preventDefault();
    const saved = addSession({ date: ctx.today, minutes: minutes.input.value, subject: subject.input.value }, ctx.today);
    showMessage(`${saved.subject} ${formatMinutes(saved.minutes)} 기록했다`, 'success');
    ctx.refresh();
  });
  return h('details', { class: 'manual' },
    h('summary', { text: '직접 입력' }),
    h('form', { class: 'pair-form', onsubmit: submit }, minutes.field, subject.field,
      h('button', { type: 'submit', class: 'primary', text: '기록' })));
}

function subjectSuggestions() {
  const certNames = splitCerts(listCerts()).preparing.map((c) => c.subject);
  return [...new Set([...recentSubjects(listSessions()), ...certNames])];
}

function studySection(ctx, metrics) {
  const subjects = subjectSuggestions();
  const ratio = metrics.studyMin / metrics.goalMin;
  const wrap = section('학습 시간',
    h('p', { class: 'metric' },
      h('strong', { class: 'metric-value num', text: formatMinutes(metrics.studyMin) }),
      h('span', { class: 'metric-goal', text: ` / ${formatMinutes(metrics.goalMin)}` })),
    progressBar(ratio, '학습 목표 진행'),
    timerCard(ctx, subjects),
    manualForm(ctx, subjects));
  wrap.classList.add('lead');
  return wrap;
}

function reviewSection(ctx, metrics) {
  const queue = buildQueue(listCards(), ctx.today, ctx.settings.newCardsPerDay);
  const total = queue.due.length + queue.fresh.length;
  const body = total === 0
    ? h('p', { class: 'hint', text: metrics.reviewed > 0 ? `오늘 ${metrics.reviewed}번 넘겼다. 복습 끝.` : '오늘 넘길 카드가 없다. 배운 걸 카드로 만들어라.' })
    : h('a', { class: 'btn primary', href: '#/review', text: `복습 시작 · ${total}장` });
  return section('복습 카드',
    h('div', { class: 'stat-row' },
      stat(String(metrics.dueLeft), '복습 남음', metrics.dueLeft === 0 ? 'ok' : 'bad'),
      stat(String(queue.fresh.length), '새 카드'),
      stat(String(metrics.reviewed), '오늘 넘김')),
    body);
}

function tilRow(ctx, til) {
  const row = h('li', { class: 'til' }, h('p', { class: 'til-text', text: til.text }));
  const actions = h('div', { class: 'row-actions' });
  if (til.cardId) {
    actions.append(h('span', { class: 'badge done', text: '카드 있음' }));
  } else {
    const form = toCardForm(`til-${til.id}`, til.text, (input) => {
      tilToCard(til.id, input, ctx.today);
      showMessage('카드로 만들었다', 'success');
      ctx.refresh();
    });
    form.hidden = true;
    actions.append(h('button', {
      type: 'button', class: 'small', text: '카드로',
      onclick: () => { form.hidden = !form.hidden; },
    }));
    row.append(form);
  }
  actions.append(confirmButton('삭제', '정말 삭제?', safe(() => { removeTil(til.id, ctx.today); ctx.refresh(); })));
  row.insertBefore(actions, row.children[1] ?? null);
  return row;
}

function tilSection(ctx) {
  const today = listTil().filter((t) => t.date === ctx.today);
  const input = field('til-text', '오늘 배운 것', { multiline: true, rows: 2, maxlength: 300, placeholder: '한 줄이면 된다. 예: 이분 탐색은 정렬된 배열에서만 쓴다' });
  const submit = safe((event) => {
    event.preventDefault();
    addTil(input.input.value, ctx.today, ctx.today);
    showMessage('적었다', 'success');
    ctx.refresh();
  });
  return section(`오늘 배운 것 · ${today.length}개`,
    h('form', { class: 'editor', onsubmit: submit }, input.field, h('button', { type: 'submit', class: 'primary', text: '적기' })),
    today.length ? h('ul', { class: 'til-list' }, today.map((t) => tilRow(ctx, t))) : null);
}

function certSection(ctx) {
  const next = nextExam(listCerts(), ctx.today);
  if (!next) return null;
  const minutes = studyMinutesFor(next, listSessions());
  return section('다음 자격증 시험', h('a', { class: 'book-mini-link', href: '#/certs' },
    h('span', { class: 'book-mini-title', text: next.name }),
    h('span', { class: 'cert-dday num', text: dDayLabel(next.examDate, ctx.today) })),
  h('p', { class: 'hint', text: `지금까지 ${formatMinutes(minutes)} 공부. 과목 이름을 "${next.subject}"로 기록해야 쌓인다.` }));
}

function readingSection() {
  const reading = listBooks().filter((b) => b.status === 'reading');
  if (reading.length === 0) {
    return section('독서', h('a', { class: 'btn', href: '#/books', text: '읽는 책 추가' }));
  }
  return section('읽는 중', h('ul', { class: 'book-mini' }, reading.slice(0, 3).map((b) => h('li', {},
    h('a', { href: '#/books', class: 'book-mini-link' },
      h('span', { class: 'book-mini-title', text: b.title }),
      h('span', { class: 'num book-mini-page', text: `${b.currentPage}/${b.totalPages}p` })),
    progressBar(bookProgress(b), `${b.title} 진행`)))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: object, refresh: () => void}} ctx
 */
export function renderToday(main, ctx) {
  const metrics = dayMetrics(ctx.today, ctx.today);
  mount(main, hero(ctx, metrics), studySection(ctx, metrics), reviewSection(ctx, metrics), tilSection(ctx), certSection(ctx), readingSection());
}
