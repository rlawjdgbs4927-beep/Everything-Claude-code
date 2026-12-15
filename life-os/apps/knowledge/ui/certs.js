// Certifications: preparing (D-day, study time toward a target) and acquired (grade, expiry).

import { h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { addCert, listCerts, passCert, removeCert, updateCert } from '../data/certs-repo.js';
import { listSessions } from '../data/repo.js';
import {
  CERT_STATUS, CERT_STATUS_LABELS, dDayLabel, expiryState, minutesPerDayNeeded, nextExam, splitCerts,
  studyMinutesFor, targetRatio,
} from '../logic/certs.js';
import { diffDays } from '../logic/dates.js';
import { confirmButton, field, safe, section, stat } from './common.js';

const EXPIRY_TEXT = { none: '만료 없음', ok: '유효', soon: '만료 임박', expired: '만료됨' };

/** @returns {HTMLElement} 독서 / 자격증 switch shown on both screens */
export function readingSubnav(active) {
  return h('nav', { class: 'subnav', 'aria-label': '책·자격증 화면' },
    h('a', { class: 'btn', href: '#/books', 'aria-current': active === 'books' ? 'page' : null, text: '독서' }),
    h('a', { class: 'btn', href: '#/certs', 'aria-current': active === 'certs' ? 'page' : null, text: '자격증' }));
}

function passForm(ctx, cert) {
  const date = field(`pass-date-${cert.id}`, '취득일', { type: 'date', max: ctx.today, value: ctx.today, required: true });
  const grade = field(`pass-grade-${cert.id}`, '점수·등급 (선택)', { maxlength: 30, placeholder: '예: 합격, 900점, 1급' });
  const expires = field(`pass-exp-${cert.id}`, '만료일 (선택)', { type: 'date' });
  const submit = safe((event) => {
    event.preventDefault();
    passCert(cert.id, { acquiredDate: date.input.value, grade: grade.input.value, expiresDate: expires.input.value }, ctx.today);
    showMessage(`${cert.name} 취득. 다음 목표 잡아라`, 'success');
    ctx.refresh();
  });
  const form = h('form', { class: 'editor sub-form', onsubmit: submit }, date.field, grade.field, expires.field,
    h('button', { type: 'submit', class: 'primary', text: '취득으로 옮기기' }));
  form.hidden = true;
  return form;
}

function examDateForm(ctx, cert) {
  const date = field(`exam-${cert.id}`, '새 시험일', { type: 'date', value: cert.examDate ?? '', required: true });
  const submit = safe((event) => {
    event.preventDefault();
    updateCert(cert.id, { examDate: date.input.value }, ctx.today);
    showMessage('시험일을 바꿨다', 'success');
    ctx.refresh();
  });
  const form = h('form', { class: 'inline-form sub-form', onsubmit: submit }, date.field, h('button', { type: 'submit', class: 'small', text: '저장' }));
  form.hidden = true;
  return form;
}

const toggle = (form) => () => { form.hidden = !form.hidden; };

function studyBlock(ctx, cert, minutes) {
  const ratio = targetRatio(minutes, cert.targetHours);
  const perDay = minutesPerDayNeeded(minutes, cert.targetHours, cert.examDate, ctx.today);
  return [
    h('p', { class: 'cert-study' },
      h('strong', { class: 'num', text: formatMinutes(minutes) }),
      cert.targetHours ? ` / 목표 ${cert.targetHours}시간` : ' 공부'),
    ratio === null ? null : progressBar(ratio, `${cert.name} 목표 공부 시간`),
    perDay ? h('p', { class: 'hint', text: `시험까지 하루 ${formatMinutes(perDay)}씩 해야 목표 채운다.` }) : null,
  ];
}

function preparingCard(ctx, cert, sessions) {
  const minutes = studyMinutesFor(cert, sessions);
  const label = dDayLabel(cert.examDate, ctx.today);
  const overdue = cert.examDate && cert.examDate < ctx.today;
  const pass = passForm(ctx, cert);
  const reschedule = examDateForm(ctx, cert);
  return h('article', { class: 'book cert' },
    h('div', { class: 'book-head' },
      h('h3', { class: 'book-title', text: cert.name }),
      h('span', { class: `cert-dday num${overdue ? ' bad' : ''}`, text: label })),
    h('p', { class: 'book-author', text: [cert.issuer, cert.examDate ? `시험 ${cert.examDate}` : null].filter(Boolean).join(' · ') || '시행 기관·시험일 미입력' }),
    overdue ? h('p', { class: 'notice warning', text: '시험 지났다. 결과 입력해라: 합격이면 "합격", 다시 보면 "시험일 변경".' }) : null,
    studyBlock(ctx, cert, minutes),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'small primary-soft', text: '합격', onclick: toggle(pass) }),
      h('button', { type: 'button', class: 'small', text: '시험일 변경', onclick: toggle(reschedule) }),
      confirmButton('삭제', '정말 삭제?', () => { removeCert(cert.id); ctx.refresh(); })),
    pass, reschedule);
}

function expiryText(cert, ctx) {
  const state = expiryState(cert.expiresDate, ctx.today);
  if (state === 'none') return { state, text: EXPIRY_TEXT.none };
  if (state === 'expired') return { state, text: `${EXPIRY_TEXT.expired} (${cert.expiresDate})` };
  const days = diffDays(ctx.today, cert.expiresDate);
  return { state, text: state === 'soon' ? `${EXPIRY_TEXT.soon} D-${days}` : `${EXPIRY_TEXT.ok} ~${cert.expiresDate}` };
}

function acquiredRow(ctx, cert) {
  const expiry = expiryText(cert, ctx);
  return h('li', { class: 'card-row' },
    h('div', { class: 'card-row-text' },
      h('p', { class: 'card-front cert-name' }, cert.name, cert.grade ? h('span', { class: 'cert-grade', text: ` · ${cert.grade}` }) : null),
      h('p', { class: 'card-meta', text: [cert.issuer, `${cert.acquiredDate} 취득`].filter(Boolean).join(' · ') }),
      h('span', { class: `badge expiry-${expiry.state}`, text: expiry.text })),
    confirmButton('삭제', '정말?', () => { removeCert(cert.id); ctx.refresh(); }));
}

function addForm(ctx) {
  const name = field('cert-name', '자격증 이름', { maxlength: 30, required: true, placeholder: '예: 정보처리기사' });
  const issuer = field('cert-issuer', '시행 기관 (선택)', { maxlength: 60 });
  const status = h('select', { id: 'cert-status' }, CERT_STATUS.map((s) => h('option', { value: s, text: CERT_STATUS_LABELS[s] })));
  const exam = field('cert-exam', '시험일 (선택)', { type: 'date' });
  const hours = field('cert-hours', '목표 공부 시간 (시간, 선택)', { type: 'number', inputmode: 'numeric', min: 1, max: 5000 });
  const acquired = field('cert-acquired', '취득일', { type: 'date', max: ctx.today, value: ctx.today });
  const grade = field('cert-grade', '점수·등급 (선택)', { maxlength: 30 });
  const expires = field('cert-expires', '만료일 (선택)', { type: 'date' });
  const prepFields = h('div', { class: 'pair-form two' }, exam.field, hours.field);
  const doneFields = h('div', { class: 'editor' }, acquired.field, h('div', { class: 'pair-form two' }, grade.field, expires.field));
  const sync = () => {
    prepFields.hidden = status.value !== 'preparing';
    doneFields.hidden = status.value !== 'acquired';
  };
  status.addEventListener('change', sync);
  sync();
  const submit = safe((event) => {
    event.preventDefault();
    const saved = addCert({
      name: name.input.value, issuer: issuer.input.value, status: status.value,
      examDate: exam.input.value, targetHours: hours.input.value,
      acquiredDate: acquired.input.value, grade: grade.input.value, expiresDate: expires.input.value,
    }, ctx.today);
    showMessage(`${saved.name} 추가했다`, 'success');
    ctx.refresh();
  });
  return section('자격증 추가', h('form', { class: 'editor', onsubmit: submit },
    name.field, issuer.field,
    h('div', { class: 'field' }, h('label', { for: 'cert-status', text: '상태' }), status),
    prepFields, doneFields,
    h('p', { class: 'hint', text: '공부할 때 타이머 과목을 자격증 이름과 똑같이 쓰면 공부 시간이 여기에 쌓인다.' }),
    h('button', { type: 'submit', class: 'primary', text: '추가' })));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: () => void}} ctx
 */
export function renderCerts(main, ctx) {
  const certs = listCerts();
  const sessions = listSessions();
  const { preparing, acquired } = splitCerts(certs);
  const next = nextExam(certs, ctx.today);
  mount(main,
    readingSubnav('certs'),
    h('div', { class: 'hero compact' }, h('div', { class: 'stat-row' },
      stat(String(preparing.length), '준비 중'),
      stat(String(acquired.length), '취득', acquired.length ? 'ok' : ''),
      stat(next ? dDayLabel(next.examDate, ctx.today) : '—', next ? next.name : '다음 시험'))),
    section(`준비 중 · ${preparing.length}개`, preparing.length
      ? preparing.map((c) => preparingCard(ctx, c, sessions))
      : h('p', { class: 'hint', text: '준비 중인 자격증이 없다. 목표 하나 잡아라.' })),
    section(`취득한 자격증 · ${acquired.length}개`, acquired.length
      ? h('ul', { class: 'card-list' }, acquired.map((c) => acquiredRow(ctx, c)))
      : h('p', { class: 'hint', text: '아직 없다.' })),
    addForm(ctx));
}
