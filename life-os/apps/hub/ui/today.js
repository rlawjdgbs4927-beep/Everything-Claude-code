// Today: the instrument panel. One big number (today's total), then what to do about it.

import { h, mount, progressBar } from '../../../shared/dom.js';
import { backupAgeDays } from '../logic/backup.js';
import { dDayText, upcomingExam } from '../logic/certs.js';
import { headline, warningCopy } from '../logic/coach.js';
import { BACKUP_STALE_DAYS, PASS_SCORE, PERFECT_SCORE, appById } from '../logic/constants.js';
import { dayOfWeek, lastNDays } from '../logic/dates.js';
import { rankName } from '../logic/level.js';
import { safeNote } from '../logic/metrics.js';
import { biggestGap, breakdown, passRoute } from '../logic/score.js';
import { appHref, card, contributionBar, dayHref, passMark, passTag, stat } from './parts.js';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

function warningBlock(model) {
  const copy = warningCopy(model.warning, model.stats.failRun, model.weakest);
  if (!copy) return null;
  const cleared = model.todayDay?.pass;
  return h('section', { class: `alert ${model.warning}`, role: 'alert', 'aria-label': '경고' },
    h('h2', { class: 'alert-title', text: copy.title }),
    h('p', { class: 'alert-body', text: cleared ? '오늘 통과선 넘었다. 자정에 경고 해제된다.' : copy.body }),
    !cleared && model.weakest
      ? h('a', { class: 'alert-action', href: appHref(model.weakest.id), text: `${copy.action} → ${model.weakest.name} 열기` })
      : h('p', { class: 'alert-body strong', text: cleared ? '끝까지 유지해라.' : copy.action }));
}

function hero(model) {
  const day = model.todayDay;
  const featured = model.titles.find((t) => t.id === model.settings.featuredTitle && t.done);
  return h('section', { class: 'hero', 'aria-label': '오늘 점수' },
    h('p', { class: 'hero-kicker' }, '오늘 총점', featured ? h('span', { class: 'featured', text: featured.name }) : null),
    h('div', { class: `hero-score ${day.pass ? 'pass' : 'fail'}` },
      h('span', { class: 'big num', text: String(day.total) }),
      h('span', { class: 'unit', text: '/100' }),
      passTag(day)),
    contributionBar(day.scores, `앱별 기여도. 통과선 ${PASS_SCORE}점`),
    h('p', { class: 'hero-sub', text: headline(day.total, model.minutesLeft) }));
}

function statStrip(model) {
  const { stats, level, todayDay } = model;
  const weekDays = model.history.filter((d) => d.date >= model.weekStart);
  const streakSub = todayDay.pass ? '오늘 포함' : `오늘 넘기면 ${stats.current + 1}일`;
  return h('dl', { class: 'stat-strip' },
    stat('연속', `${model.streakWithToday}일`, streakSub, model.streakWithToday > 0 ? 'hot' : ''),
    h('div', { class: 'stat' },
      h('dt', { text: '레벨' }),
      h('dd', {}, h('strong', { class: 'num', text: `Lv ${level.level}` }), h('span', { class: 'stat-sub', text: rankName(level.level) })),
      progressBar(level.ratio, `다음 레벨까지 ${level.toNext} XP`)),
    stat('이번 주', `${weekDays.filter((d) => d.pass).length}/${weekDays.length}`, '통과'));
}

function routeCard(model) {
  const { scores, total } = model.todayDay;
  if (total >= PERFECT_SCORE) return null;
  if (total >= PASS_SCORE) {
    const gap = biggestGap(scores);
    return card('만점까지',
      h('a', { class: 'route-step', href: appHref(gap.id) },
        h('span', { class: `dot c-${gap.id}`, 'aria-hidden': 'true' }),
        h('span', { text: `${gap.name} ${gap.score} → 100점` }),
        h('strong', { class: 'num gain', text: `+${Math.round(gap.potential)}` })));
  }
  const route = passRoute(scores);
  return card('통과 경로',
    h('p', { class: 'hint', text: `가장 큰 구멍부터 메워라. 이대로 하면 ${PASS_SCORE}점이다.` }),
    h('ol', { class: 'route' }, route.steps.map((step) => h('li', {},
      h('a', { class: 'route-step', href: appHref(step.id) },
        h('span', { class: `dot c-${step.id}`, 'aria-hidden': 'true' }),
        h('span', { text: `${appById(step.id).name} ${step.from} → ${step.to}점` }),
        h('strong', { class: 'num gain', text: `+${step.gain}` }))))));
}

function appRow(row, model) {
  const summary = model.dailies[row.id]?.[model.today];
  const note = safeNote(summary?.note);
  const inactive = model.inactive.includes(row.id);
  const status = summary ? note : inactive ? '30일간 기록 없음 · 매일 0점' : '오늘 기록 없음';
  return h('li', {},
    h('a', { class: `app-row prog-${row.id}${summary ? '' : ' empty'}`, href: appHref(row.id) },
      h('span', { class: 'app-line' },
        h('span', { class: `dot c-${row.id}`, 'aria-hidden': 'true' }),
        h('span', { class: 'app-name-text', text: row.name }),
        h('span', { class: 'weight', text: `×${row.weight}` }),
        h('strong', { class: 'num app-score', text: `${row.score}` }),
        h('span', { class: 'num app-points', text: `+${Math.round(row.points * 10) / 10}` })),
      progressBar(row.score / PERFECT_SCORE, `${row.name} ${row.score}점`),
      h('span', { class: summary ? 'app-note' : 'app-note missing', text: status })));
}

function weekStrip(model) {
  const byDate = new Map(model.history.map((d) => [d.date, d]));
  const cells = lastNDays(model.today, 7).map((date) => {
    const day = byDate.get(date);
    const wd = WEEKDAY[dayOfWeek(date)];
    if (!day) return h('li', { class: 'cell none' }, h('span', { class: 'wd', text: wd }), h('span', { class: 'num', text: '–' }));
    const label = `${date} ${day.total}점 ${day.pass ? '통과' : day.final ? '미달' : '진행 중'}`;
    return h('li', {}, h('a', { class: `cell ${day.pass ? 'pass' : day.final ? 'fail' : 'live'}`, href: dayHref(date), 'aria-label': label },
      h('span', { class: 'wd', text: wd }), h('span', { class: 'num', text: String(day.total) }), h('span', { class: 'mark', text: passMark(day) })));
  });
  return card('최근 7일', h('ol', { class: 'week-strip' }, cells));
}

function notices(model) {
  const exam = upcomingExam(model.certs, model.today);
  const age = backupAgeDays(model.settings.lastBackupAt, model.now);
  const items = [
    exam ? h('a', { class: 'notice', href: appHref('knowledge') }, h('strong', { class: 'num', text: dDayText(exam.dDay) }), ` ${exam.name} 시험`) : null,
    age === null || age >= BACKUP_STALE_DAYS
      ? h('a', { class: 'notice warn', href: '#/settings' }, age === null ? '백업한 적 없다. 폰을 잃으면 전부 날아간다. 지금 내보내라.' : `마지막 백업 ${age}일 전. 지금 내보내라.`)
      : null,
  ].filter(Boolean);
  return items.length ? h('div', { class: 'notices' }, items) : null;
}

/**
 * @param {HTMLElement} main
 * @param {any} model from buildModel()
 */
export function renderToday(main, model) {
  const rows = breakdown(model.todayDay.scores);
  mount(main,
    warningBlock(model),
    hero(model),
    statStrip(model),
    routeCard(model),
    card('앱별 점수', h('ul', { class: 'app-rows' }, rows.map((row) => appRow(row, model)))),
    weekStrip(model),
    notices(model));
}
